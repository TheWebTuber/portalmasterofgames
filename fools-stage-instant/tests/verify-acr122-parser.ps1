$ErrorActionPreference = 'Stop'
$readerSource = Get-Content -LiteralPath (Join-Path $PSScriptRoot '../tools/Acr122Reader.cs') -Raw
$contactTests = @'
public static class FsiContactChecks
{
    public static void CheckTagDescriptions()
    {
        var classic = new byte[] { 0x3B, 0x8F, 0x80, 1, 0x80, 0x4F, 0x0C, 0xA0, 0, 0, 3, 6, 3, 0, 1, 0, 0, 0, 0, 0x6A };
        if (!FsiAcr122Reader.DescribeAtr(classic).Contains("Classic 1K"))
            throw new Exception("Classic code was not recognized.");
        classic[14] = 3;
        if (!FsiAcr122Reader.DescribeAtr(classic).Contains("Ultralight or NTAG"))
            throw new Exception("Ultralight code was not recognized.");
        var desfire = new byte[] { 0x3B, 0x86, 0x80, 1, 6, 0x75, 0x77, 0x81, 2, 0x80, 0 };
        if (!FsiAcr122Reader.DescribeAtr(desfire).Contains("14443 Part 4"))
            throw new Exception("Part 4 style ATR was not recognized.");
        if (!FsiAcr122Reader.DescribeAtr(new byte[] { 0x3B, 2, 1, 0 }).Contains("Unknown"))
            throw new Exception("An unknown tag was guessed.");
    }

    public static void CheckPageReads()
    {
        int calls = 0;
        var binaryResult = FsiAcr122Reader.ReadFourPages(command => {
            calls++;
            if (command[1] != 0xB0 || command[3] != 3 || command[4] != 16)
                throw new Exception("Wrong Read Binary request.");
            var reply = new byte[18];
            reply[0] = 0xE1;
            reply[16] = 0x90;
            return reply;
        }, 3);
        if (calls != 1 || binaryResult.Length != 16 || binaryResult[0] != 0xE1)
            throw new Exception("Read Binary response was not used.");

        calls = 0;
        var directResult = FsiAcr122Reader.ReadFourPages(command => {
            if (++calls == 1) return new byte[] { 0x63, 0 };
            if (command[5] != 0xD4 || command[8] != 0x30 || command[9] != 3)
                throw new Exception("Wrong direct read fallback.");
            var reply = new byte[21];
            reply[0] = 0xD5;
            reply[1] = 0x41;
            reply[3] = 0xE1;
            reply[19] = 0x90;
            return reply;
        }, 3);
        if (calls != 2 || directResult.Length != 16 || directResult[0] != 0xE1)
            throw new Exception("Direct reply was not unpacked.");

        try {
            FsiAcr122Reader.ReadFourPages(command => command[1] == 0xB0
                ? new byte[] { 0x63, 0 }
                : new byte[] { 0xD5, 0x41, 1, 0x90, 0 }, 3);
            throw new Exception("Expected a failed read.");
        }
        catch (InvalidOperationException error) {
            if (!error.Message.Contains("page 0x03") || !error.Message.Contains("SW 6300") ||
                !error.Message.Contains("PN532 0x01")) throw;
        }
    }

    public static void Run()
    {
        int attempts = 0;
        var result = FsiAcr122Reader.ReadDuringContact(() => {
            if (++attempts == 1) FsiAcr122Reader.CheckTagContact(unchecked((int)0x80100069), "Connect");
            return new byte[] { 42 };
        }, 2000);
        if (attempts != 2 || result[0] != 42) throw new Exception("Card removal was not retried.");

        attempts = 0;
        try {
            FsiAcr122Reader.ReadDuringContact(() => {
                attempts++;
                FsiAcr122Reader.CheckTagContact(unchecked((int)0x80100069), "Connect");
                return new byte[0];
            }, 1);
            throw new Exception("Expected scan timeout.");
        }
        catch (TimeoutException error) {
            if (!error.Message.Contains("0x80100069") || attempts != 1) throw;
        }

        attempts = 0;
        try {
            FsiAcr122Reader.ReadDuringContact(() => {
                attempts++;
                FsiAcr122Reader.CheckTagContact(5, "Connect");
                return new byte[0];
            }, 2000);
            throw new Exception("Expected an access error.");
        }
        catch (InvalidOperationException error) {
            if (!error.Message.Contains("denied") || attempts != 1) throw;
        }
    }
}
'@
Add-Type -TypeDefinition ($readerSource + [Environment]::NewLine + $contactTests)

function New-Record([byte]$TypeNameFormat, [string]$Type, [byte[]]$Payload) {
    $name = [Text.Encoding]::ASCII.GetBytes($Type)
    if ($Payload.Length -le 255) {
        return [byte[]](@((0xD0 -bor $TypeNameFormat), $name.Length, $Payload.Length) + $name + $Payload)
    }
    return [byte[]](@((0xC0 -bor $TypeNameFormat), $name.Length, 0, 0,
            ($Payload.Length -shr 8), ($Payload.Length -band 255)) + $name + $Payload)
}

function Wrap-Ndef([byte[]]$Record) {
    $header = if ($Record.Length -lt 255) { @(0, 3, $Record.Length) }
    else { @(0, 3, 255, ($Record.Length -shr 8), ($Record.Length -band 255)) }
    return [byte[]]($header + $Record + @(0xFE))
}

$sample = '{"schemaVersion":1,"characterId":"alias","instanceId":"test","owner":"","nickname":"Moon","xp":30,"level":1,"saveRevision":0}'
$mime = 'application/vnd.fsi.character+json'
$utf8 = [Text.Encoding]::UTF8
$payload = [byte[]](@(2, 101, 110) + $utf8.GetBytes($sample))
$cases = @(
    @{ Type = 'T'; Format = 1; Data = $payload; Expected = $sample }
    @{ Type = $mime; Format = 2; Data = $utf8.GetBytes($sample + (' ' * 180)); Expected = $sample + (' ' * 180) }
    @{ Type = 'U'; Format = 1; Data = $payload; Expected = $null }
)
foreach ($case in $cases) {
    $message = Wrap-Ndef (New-Record $case.Format $case.Type $case.Data)
    $result = [FsiAcr122Reader]::CharacterRecords($message)
    if ($null -eq $case.Expected) {
        if ($result.Length) { throw 'Unexpected record accepted.' }
    } elseif ($result.Length -ne 1 -or $result[0] -cne $case.Expected) {
        throw 'NDEF record did not round-trip.'
    }
}

$rejected = $false
try { [void][FsiAcr122Reader]::CharacterRecords([byte[]]@(3, 16, 0xD1)) }
catch { $rejected = $true }
if (!$rejected) { throw 'Truncated record accepted.' }
'4 ACR122 parser checks passed.'
[FsiContactChecks]::Run()
'3 ACR122 contact retry checks passed.'
[FsiContactChecks]::CheckPageReads()
'3 ACR122 read command checks passed.'
[FsiContactChecks]::CheckTagDescriptions()
'4 ACR122 tag family checks passed.'
