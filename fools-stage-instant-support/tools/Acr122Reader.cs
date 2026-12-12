using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;

public static class FsiAcr122Reader
{
    internal sealed class TagContactException : InvalidOperationException
    {
        internal TagContactException(int result)
            : base(String.Format("Windows lost contact with the tag (0x{0:X8}).", result)) { }
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct IoRequest { public uint Protocol; public uint Size; }

    [DllImport("winscard.dll")]
    private static extern int SCardEstablishContext(uint scope, IntPtr reserved1, IntPtr reserved2, out IntPtr context);
    [DllImport("winscard.dll")]
    private static extern int SCardReleaseContext(IntPtr context);
    [DllImport("winscard.dll", EntryPoint = "SCardListReadersW", CharSet = CharSet.Unicode)]
    private static extern int ListReaders(IntPtr context, string groups, [Out] byte[] names, ref uint length);
    [DllImport("winscard.dll", EntryPoint = "SCardConnectW", CharSet = CharSet.Unicode)]
    private static extern int Connect(IntPtr context, string reader, uint shareMode, uint protocols, out IntPtr card, out uint protocol);
    [DllImport("winscard.dll")]
    private static extern int SCardDisconnect(IntPtr card, uint disposition);
    [DllImport("winscard.dll")]
    private static extern int SCardGetAttrib(IntPtr card, uint attribute, [Out] byte[] value, ref uint length);
    [DllImport("winscard.dll")]
    private static extern int SCardTransmit(IntPtr card, ref IoRequest sendInfo, byte[] command, uint commandSize,
        IntPtr receiveInfo, [Out] byte[] response, ref uint responseSize);

    private static void Check(int result, string operation)
    {
        if (result == 0) return;
        if ((uint)result == 0x8010001D || (uint)result == 0x8010001E)
            throw new InvalidOperationException("Windows Smart Card service is unavailable.");
        if (result == 5 || (uint)result == 0x80070005)
            throw new InvalidOperationException("Windows denied access to the smart-card service. Run the helper from your own PowerShell window.");
        throw new InvalidOperationException(String.Format("{0} failed (0x{1:X8}).", operation, result));
    }

    internal static void CheckTagContact(int result, string operation)
    {
        switch ((uint)result) {
            case 0x8010000C: // No card has been presented.
            case 0x80100067: // The tag lost power.
            case 0x80100068: // The tag was reset.
            case 0x80100069: // Windows lost contact with the tag.
                throw new TagContactException(result);
        }
        Check(result, operation);
    }

    private static IntPtr OpenContext()
    {
        IntPtr context;
        Check(SCardEstablishContext(0, IntPtr.Zero, IntPtr.Zero, out context), "Opening the Windows smart-card service");
        return context;
    }

    public static string[] Readers()
    {
        IntPtr context = OpenContext();
        try {
            uint length = 0;
            int result = ListReaders(context, null, null, ref length);
            if ((uint)result == 0x8010002E || (result == 0 && length == 0)) return new string[0];
            Check(result, "Listing readers");
            if (length > 16384) throw new InvalidOperationException("Windows returned an unexpected reader list.");
            var names = new byte[length * 2];
            Check(ListReaders(context, null, names, ref length), "Listing readers");
            return Encoding.Unicode.GetString(names, 0, (int)length * 2).Split(new char[] { '\0' }, StringSplitOptions.RemoveEmptyEntries);
        }
        finally { SCardReleaseContext(context); }
    }

    public static byte[] ReadType2(string reader, int waitMilliseconds)
    {
        return WithTag(reader, waitMilliseconds, ReadType2Once);
    }

    public static string InspectTag(string reader, int waitMilliseconds)
    {
        var atr = WithTag(reader, waitMilliseconds, (card, protocol) => ReadAtr(card));
        return DescribeAtr(atr);
    }

    internal static byte[] ReadDuringContact(Func<byte[]> attempt, int waitMilliseconds)
    {
        var elapsed = Stopwatch.StartNew();
        TagContactException contactFailure;
        do {
            try {
                return attempt();
            }
            catch (TagContactException error) {
                contactFailure = error;
                long remaining = waitMilliseconds - elapsed.ElapsedMilliseconds;
                if (remaining > 0) Thread.Sleep((int)Math.Min(200, remaining));
            }
        } while (elapsed.ElapsedMilliseconds < waitMilliseconds);
        throw new TimeoutException(
            contactFailure.Message + " Lift the tag, then place it flat in the center of the reader and hold it still through the scan.",
            contactFailure);
    }

    private static byte[] WithTag(string reader, int waitMilliseconds, Func<IntPtr, uint, byte[]> operation)
    {
        IntPtr context = OpenContext();
        try {
            return ReadDuringContact(() => {
                IntPtr card;
                uint protocol;
                CheckTagContact(Connect(context, reader, 2, 3, out card, out protocol), "Connecting to the tag");
                try { return operation(card, protocol); }
                finally { SCardDisconnect(card, 0); } // Leave the tag unchanged.
            }, waitMilliseconds);
        }
        finally { SCardReleaseContext(context); }
    }

    private static byte[] ReadAtr(IntPtr card)
    {
        const uint atrStringAttribute = 0x00090303;
        var atr = new byte[36];
        uint received = (uint)atr.Length;
        CheckTagContact(SCardGetAttrib(card, atrStringAttribute, atr, ref received), "Reading the tag type reported by Windows");
        if (received == 0 || received > atr.Length)
            throw new InvalidOperationException("Windows did not provide a valid tag type response.");
        Array.Resize(ref atr, (int)received);
        return atr;
    }

    internal static string DescribeAtr(byte[] atr)
    {
        // ACS stores the PC/SC card name after the standard byte in its Part 3 ATR.
        if (atr.Length == 20 && atr[0] == 0x3B && atr[1] == 0x8F &&
            atr[5] == 0x4F && atr[6] == 0x0C && atr[7] == 0xA0 &&
            atr[8] == 0 && atr[9] == 0 && atr[10] == 3 && atr[11] == 6) {
            int cardCode = (atr[13] << 8) | atr[14];
            switch (cardCode) {
                case 0x0001: return "MIFARE Classic 1K (PC/SC card code 0001).";
                case 0x0002: return "MIFARE Classic 4K (PC/SC card code 0002).";
                case 0x0003: return "Ultralight or NTAG family (PC/SC card code 0003). Exact chip model is not reported.";
                case 0x0026: return "MIFARE Mini (PC/SC card code 0026).";
                case 0xF004: return "Topaz or Jewel (PC/SC card code F004).";
                case 0xF011:
                case 0xF012: return String.Format("FeliCa (PC/SC card code {0:X4}).", cardCode);
                default: return String.Format("Unknown contactless tag (PC/SC card code {0:X4}).", cardCode);
            }
        }
        if (atr.Length > 5 && atr[0] == 0x3B && (atr[1] & 0xF0) == 0x80 &&
            atr.Length == (atr[1] & 0x0F) + 5 && atr[2] == 0x80 && atr[3] == 1)
            return "ISO 14443 Part 4 style (for example DESFire). The Type 2 loading command does not apply.";
        return "Unknown tag response. The reader detected a tag but did not report a recognized family.";
    }

    private static byte[] ReadType2Once(IntPtr card, uint protocol)
    {
        var framing = new IoRequest { Protocol = protocol, Size = 8 };
        Func<byte[], byte[]> exchange = command => Transmit(card, framing, command);
        var header = ReadFourPages(exchange, 3);
        int size = header[2] * 8;
        if (header[0] != 0xE1 || (header[1] >> 4) != 1 || (header[3] >> 4) != 0 || size == 0 || size > 888)
            throw new InvalidOperationException("The reader can read this tag, but it has no supported Type 2 NDEF header. Check its format and model.");
        var data = new byte[size];
        for (int offset = 0; offset < size; offset += 16) {
            var pages = ReadFourPages(exchange, (byte)(4 + offset / 4));
            Array.Copy(pages, 0, data, offset, Math.Min(16, size - offset));
        }
        return data;
    }

    private static byte[] Transmit(IntPtr card, IoRequest framing, byte[] command)
    {
        var response = new byte[64];
        uint received = (uint)response.Length;
        CheckTagContact(SCardTransmit(card, ref framing, command, (uint)command.Length, IntPtr.Zero, response, ref received), "Reading the tag");
        Array.Resize(ref response, (int)received);
        return response;
    }

    internal static byte[] ReadFourPages(Func<byte[], byte[]> exchange, byte page)
    {
        // ACS Read Binary returns four 4-byte pages for an Ultralight / Type 2 tag.
        var binary = exchange(new byte[] { 0xFF, 0xB0, 0, page, 16 });
        if (binary.Length == 18 && Success(binary)) return PageBytes(binary, 0);

        // Fall back to the reader's direct PN532 transport.
        var direct = exchange(new byte[] { 0xFF, 0, 0, 0, 5, 0xD4, 0x40, 1, 0x30, page });
        bool pn532Reply = direct.Length >= 5 && direct[0] == 0xD5 && direct[1] == 0x41;
        if (direct.Length == 21 && pn532Reply && direct[2] == 0 && Success(direct))
            return PageBytes(direct, 3);

        string controller = pn532Reply ? String.Format(", PN532 0x{0:X2}", direct[2]) : "";
        throw new InvalidOperationException(String.Format(
            "Type 2 page 0x{0:X2} could not be read (Read Binary: {1}; Direct: {2}{3}). Check whether this is an NTAG215/216 or another tag type.",
            page, ReplyStatus(binary), ReplyStatus(direct), controller));
    }

    private static bool Success(byte[] reply)
    {
        return reply.Length >= 2 && reply[reply.Length - 2] == 0x90 && reply[reply.Length - 1] == 0;
    }

    private static string ReplyStatus(byte[] reply)
    {
        return reply.Length < 2
            ? String.Format("{0} bytes", reply.Length)
            : String.Format("SW {0:X2}{1:X2}, {2} bytes", reply[reply.Length - 2], reply[reply.Length - 1], reply.Length);
    }

    private static byte[] PageBytes(byte[] reply, int start)
    {
        var pages = new byte[16];
        Array.Copy(reply, start, pages, 0, pages.Length);
        return pages;
    }

    public static string[] CharacterRecords(byte[] data)
    {
        int next = 0;
        while (next < data.Length) {
            int type = data[next++];
            if (type == 0) continue;
            if (type == 0xFE) break;
            int length = TakeByte(data, ref next, data.Length);
            if (length == 255) {
                length = TakeByte(data, ref next, data.Length) << 8;
                length |= TakeByte(data, ref next, data.Length);
            }
            if (length > data.Length - next) throw InvalidNdef();
            if (type == 3 && length > 0) return ReadRecords(data, next, next + length);
            next += length;
        }
        return new string[0];
    }

    private static string[] ReadRecords(byte[] data, int next, int end)
    {
        var texts = new List<string>();
        while (next < end) {
            int flags = TakeByte(data, ref next, end);
            if ((flags & 0x20) != 0) throw new InvalidOperationException("Chunked NDEF records are unsupported.");
            int typeLength = TakeByte(data, ref next, end);
            long payloadLength = 0;
            int lengthBytes = (flags & 0x10) != 0 ? 1 : 4;
            for (int byteIndex = 0; byteIndex < lengthBytes; byteIndex++)
                payloadLength = (payloadLength << 8) + TakeByte(data, ref next, end);
            int idLength = (flags & 8) != 0 ? TakeByte(data, ref next, end) : 0;
            if (typeLength + idLength + payloadLength > end - next) throw InvalidNdef();
            string type = Encoding.ASCII.GetString(data, next, typeLength);
            next += typeLength + idLength;
            int size = (int)payloadLength;
            var utf8 = new UTF8Encoding(false, true);
            try {
                if ((flags & 7) == 2 && type == "application/vnd.fsi.character+json")
                    texts.Add(utf8.GetString(data, next, size));
                if ((flags & 7) == 1 && type == "T" && size > 0) {
                    int start = 1 + (data[next] & 0x3F);
                    if (start > size) throw InvalidNdef();
                    Encoding encoding = utf8;
                    if ((data[next] & 0x80) != 0) {
                        bool littleEndian = size - start >= 2 && data[next + start] == 0xFF && data[next + start + 1] == 0xFE;
                        encoding = new UnicodeEncoding(!littleEndian, false, true);
                    }
                    texts.Add(encoding.GetString(data, next + start, size - start).TrimStart('\uFEFF'));
                }
            }
            catch (DecoderFallbackException) { /* Another record may contain a character. */ }
            next += size;
            if ((flags & 0x40) != 0) break;
        }
        return texts.ToArray();
    }

    private static int TakeByte(byte[] data, ref int next, int end)
    {
        if (next >= end) throw InvalidNdef();
        return data[next++];
    }

    private static InvalidOperationException InvalidNdef()
    {
        return new InvalidOperationException("The tag contains an incomplete NDEF record.");
    }
}
