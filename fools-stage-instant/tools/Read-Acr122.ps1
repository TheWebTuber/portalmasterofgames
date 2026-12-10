[CmdletBinding()]
param(
    [switch]$ListReaders,
    [switch]$InspectTag,
    [string]$Reader,
    [string]$OutputPath,
    [ValidateRange(1, 60)]
    [int]$WaitSeconds = 15
)

$ErrorActionPreference = 'Stop'
if (-not ('FsiAcr122Reader' -as [type])) {
    Add-Type -LiteralPath (Join-Path $PSScriptRoot 'Acr122Reader.cs')
}
$readers = [FsiAcr122Reader]::Readers()
if ($ListReaders) {
    $readers
    return
}

$supported = @($readers | Where-Object { $_ -match 'ACR122' })
if (!$Reader) {
    if ($supported.Count -ne 1) {
        throw 'Connect one ACS ACR122 reader, or run with -ListReaders and specify its exact name using -Reader.'
    }
    $Reader = $supported[0]
} elseif ($Reader -notin $supported) {
    throw 'The specified ACR122 reader was not found. Run with -ListReaders to check its name.'
}

Write-Host "Place one tag flat on the reader and keep it there until the scan finishes. Waiting up to $WaitSeconds seconds."
try {
    if ($InspectTag) {
        Write-Output ("Tag type: " + [FsiAcr122Reader]::InspectTag($Reader, $WaitSeconds * 1000))
        return
    }
    $tagBytes = [FsiAcr122Reader]::ReadType2($Reader, $WaitSeconds * 1000)
} catch [System.Management.Automation.MethodInvocationException] {
    $reported = $_.Exception.InnerException
    [Console]::Error.WriteLine($reported.Message)
    exit 1
}
$fields = @('schemaVersion', 'characterId', 'instanceId', 'owner', 'nickname', 'xp', 'level', 'saveRevision')
foreach ($record in [FsiAcr122Reader]::CharacterRecords($tagBytes)) {
    try { $character = $record | ConvertFrom-Json -ErrorAction Stop } catch { continue }
    if ($character -isnot [pscustomobject] -or $character.schemaVersion -ne 1) { continue }
    $names = @($character.PSObject.Properties.Name)
    if ($names.Count -ne $fields.Count -or @($fields | Where-Object { $_ -cnotin $names }).Count) { continue }

    # The game's import runs the full character and progression validation.
    $json = $character | ConvertTo-Json -Depth 3 -Compress
    if (!$OutputPath) {
        $json
        return
    }
    $expandedPath = [Environment]::ExpandEnvironmentVariables($OutputPath)
    $file = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($expandedPath)
    $bytes = [Text.UTF8Encoding]::new($false).GetBytes($json)
    $stream = [IO.File]::Open($file, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write)
    try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Dispose() }
    Write-Output "Character scanned. Remove the tag and import this file: $file"
    return
}
throw "The tag has no Fool's Stage character. Write a character JSON into an NDEF Text record first."
