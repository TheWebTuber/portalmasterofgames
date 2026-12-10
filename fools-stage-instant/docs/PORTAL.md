# Summoning Portal

The portal loads a character once. Remove the tag or unplug the reader after loading, then play. USB writing requires a separate save action in **My characters**.

## Scan with a phone

Open the game over HTTPS in Chrome on an NFC-enabled Android phone. Turn on NFC, open **Portal**, choose **Tap to scan**, and hold your prepared tag against the back of the phone. Remove it when the game shows the character name. iPhone and iPad browsers can use the JSON import and simulator. Browser and device requirements are described in [Chrome’s Web NFC documentation](https://developer.chrome.com/docs/capabilities/nfc).

Use an NDEF-formatted tag containing a valid Fool’s Stage character. Start by exporting the character JSON from **My characters**. Use an NDEF writer to put the JSON into an NDEF Text record as text, or into a MIME record of type `application/vnd.fsi.character+json` as UTF-8 bytes. Compact whitespace if the tag is small. A URL record pointing to a save file is insufficient. Real tag capacity varies, and this pass does not measure storage on physical tags.

Phone scans are read-only. Web NFC writes cannot be pinned to the physical tag read during a previous operation. Retain progress with JSON export or save through a compatible USB portal that performs the identity check and verification itself.

## Connect a USB serial portal

Use a desktop browser with Web Serial such as Chrome or Edge. Open **Portal**, choose **Connect serial portal**, select the port, and use **Scan via USB**. The device must implement the protocol below and have a working NFC reader. A reader that exposes only a smart-card or keyboard interface uses a separate integration. [Chrome’s Web Serial documentation](https://developer.chrome.com/docs/capabilities/serial)

To save a scanned character, reconnect the USB portal if needed, select **Save to tag via USB** for the character in **My characters**, and hold its matching tag in range until verification finishes. Export JSON if you need to close the game before committing your progress.

## Windows ACR122

The ACS ACR122 connects to Windows as a smart-card reader. Use the local helper with an NDEF-formatted Type 2 character tag such as a prepared NTAG215 or NTAG216. From PowerShell in the game folder, first check which reader Windows sees:

```powershell
& .\tools\Read-Acr122.ps1 -ListReaders
```

Run the scan, then place one prepared tag flat in the center of the reader:

```powershell
& .\tools\Read-Acr122.ps1 -OutputPath (Join-Path $env:TEMP 'fools-stage-scan.json')
```

The helper waits up to 15 seconds for a stable read. If Windows reports lost contact, lift the tag and place it back in the center of the reader. Use one tag and keep it still until the scan completes. Once it finishes, remove the tag and import the JSON file in **My characters**. Pick a fresh filename for each scan because the helper preserves existing files.

The helper tries ACS Read Binary first and uses the direct PN532 read as a fallback. If both commands fail, the error shows the first unreadable page and the reader status codes. If the read succeeds and the tag has no supported NDEF header, check its model and format.

To see which tag family Windows reports, run `.\tools\Read-Acr122.ps1 -InspectTag` and place the tag on the reader. This checks the reader's card recognition response, without reading character data, a unique identifier, or writing to the tag. Some chips report a family such as Ultralight or NTAG without distinguishing specific models.

The helper loads characters and exports JSON. Tag preparation and character write-back on the ACR122 still require a separate writer. The game’s browser picker is for serial portal firmware. [ACS ACR122 specifications](https://www.acs.com.hk/en/products/3/acr122u-nfc-reader/)

## USB firmware contract

The browser client uses 115200 baud with Web Serial’s default 8N1 framing. Each line is a UTF-8 JSON object, ending in LF. Each request includes `protocol: "fsi-portal/1"`, integer `id`, and `command`. Reply with the same protocol and ID and `ok: true`, or `ok: false` plus an error code. Replies must fit within 16 KiB. The browser allows three seconds for a handshake and fourteen seconds per tag request; firmware should complete a tag operation in at most twelve seconds. Process only explicit requests and emit no continuous tag events.

| Command | Request fields | Successful reply |
|---|---|---|
| `hello` | None | Protocol, request ID, and `ok` |
| `read_once` | None | `save` containing the validated character object |
| `write_verified` | Full `expected` committed character and full replacement `save` | `save` actually read back after writing |

For `write_verified`, verify the full expected save and revision, retain the same tag identity throughout the operation, confirm that the medium has enough capacity, and accept only the corresponding instance with the next revision. Write the new NDEF payload and read it back before replying. Never treat a write acknowledgment alone as verification. Return `wrong_tag`, `conflict`, `no_tag`, `no_space`, `read_only`, or `write_failed` as appropriate.

The firmware side is pending a target board and NFC module. The browser side was verified against simulated NDEF and stream devices. A real device and writable tag are still needed to verify scan distance, write timing, and recovery after a tag moves during writing.
