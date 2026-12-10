// Browser hardware adapters. Only explicit portal actions call these APIs.
(() => {
  const mimeType = "application/vnd.fsi.character+json";
  const protocol = "fsi-portal/1";

  FSI.readNdefCharacter = records => {
    for (const record of records) {
      const mime = record.recordType === "mime" && record.mediaType === mimeType;
      if ((!mime && record.recordType !== "text") || !record.data || record.data.byteLength > 8192) continue;
      try {
        const encoding = mime ? "utf-8" : record.encoding || "utf-8";
        const text = new TextDecoder(encoding, { fatal: true }).decode(record.data);
        return FSI.parseSave(text.trim());
      } catch {
        // A tag may contain multiple records. Only a valid character record counts.
      }
    }
    throw Error("This tag has no valid Fool’s Stage character. Try a prepared tag or import a character file.");
  };

  FSI.scanPhone = (signal, Reader = globalThis.NDEFReader) => new Promise((resolve, reject) => {
    if (!Reader) {
      reject(Error("Phone NFC is unavailable in this browser."));
      return;
    }
    const scanner = new Reader();
    const scan = new AbortController();
    let finished = false;
    const stop = error => finish(error);
    const cancelled = () => stop(Error("Scan cancelled."));
    const timeout = setTimeout(() => stop(Error("No tag found. Check that NFC is on and try another tap.")), 20000);

    function finish(error, value) {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      signal?.removeEventListener("abort", cancelled);
      scanner.onreading = null;
      scanner.onreadingerror = null;
      scan.abort();
      if (error) reject(error);
      else resolve(value);
    }
    if (signal?.aborted) {
      cancelled();
      return;
    }
    signal?.addEventListener("abort", cancelled, { once: true });
    scanner.onreading = event => {
      try {
        finish(null, FSI.readNdefCharacter(event.message.records));
      } catch (error) {
        stop(error);
      }
    };
    scanner.onreadingerror = () => stop(Error("Could not read the tag. Move it away and try again."));
    try {
      scanner.scan({ signal: scan.signal }).catch(error => {
        if (error.name === "NotAllowedError") stop(Error("Allow NFC access in your browser and try again."));
        else stop(error);
      });
    } catch (error) {
      stop(error);
    }
  });

  FSI.UsbPortal = class {
    constructor(serial, onDisconnect) {
      this.serial = serial;
      this.port = null;
      this.connected = false;
      this.requestId = 0;
      this.busy = false;
      this.onDisconnect = onDisconnect;
    }
    async connect() {
      if (this.connected) return;
      if (!this.serial?.requestPort) throw Error("USB portal access is unavailable in this browser.");
      const port = await this.serial.requestPort();
      await port.open({ baudRate: 115200 });
      this.port = port;
      try {
        const hello = await this.request("hello", {}, 3000);
        if (hello.protocol !== protocol) throw Error("This device does not speak the Fool’s Stage USB portal protocol.");
        this.connected = true;
        port.addEventListener("disconnect", () => {
          if (this.port !== port) return;
          this.port = null;
          this.connected = false;
          this.onDisconnect?.();
        }, { once: true });
      } catch (error) {
        await this.disconnect();
        throw error;
      }
    }
    async disconnect() {
      const port = this.port;
      this.port = null;
      this.connected = false;
      if (port) await port.close().catch(() => undefined);
    }
    async request(command, args = {}, limit = 14000) {
      const port = this.port;
      if (!port?.readable || !port.writable) throw Error("Connect a USB portal first.");
      if (this.busy) throw Error("Finish the current portal operation first.");
      this.busy = true;
      let reader, writer, deadline, expired = false;
      const id = ++this.requestId;
      const decoder = new TextDecoder();
      try {
        reader = port.readable.getReader();
        writer = port.writable.getWriter();
        deadline = setTimeout(() => {
          expired = true;
          void reader.cancel().catch(() => undefined);
          void writer.abort().catch(() => undefined);
        }, limit);
        await writer.write(new TextEncoder().encode(JSON.stringify({ protocol, id, command, ...args }) + "\n"));
        let line = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done || expired) throw Error("The USB portal did not respond. Reconnect it and try again.");
          line += decoder.decode(value, { stream: true });
          if (line.length > 16384) throw Error("The USB portal sent more data than expected.");
          const lines = line.split("\n");
          line = lines.pop();
          for (const reply of lines) {
            let response;
            try { response = JSON.parse(reply); } catch { continue; }
            if (response?.id !== id) continue;
            if (response.protocol !== protocol) throw Error("USB portal protocol mismatch.");
            if (response.ok !== true) {
              const messages = {
                wrong_tag: "Wrong character tag. Progress is still pending.",
                conflict: "The tag has a different save revision or contents. Progress is still pending.",
                no_tag: "No tag found. Hold the card or figure near the reader and try again.",
                write_failed: "The portal could not verify the write. Keep your progress and retry with the same tag.",
                no_space: "The tag has insufficient writable space.",
                read_only: "This tag is read-only.",
              };
              throw Error(Object.hasOwn(messages, response.error) ? messages[response.error] : "The USB portal could not complete the request.");
            }
            return response;
          }
        }
      } finally {
        clearTimeout(deadline);
        reader?.releaseLock();
        writer?.releaseLock();
        this.busy = false;
        if (expired) await this.disconnect();
      }
    }
    async read() {
      const response = await this.request("read_once");
      return FSI.validateSave(response.save);
    }
    async save(working) {
      const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
      let prepared = working.usbPrepared;
      if (prepared) {
        const current = await this.read();
        if (same(current, prepared)) {
          this.commit(working, prepared);
          return;
        }
        if (!same(current, working.base)) throw Error("The tag differs from the original save. Progress is still pending.");
      }
      prepared = FSI.validateSave({ ...working.value, saveRevision: working.base.saveRevision + 1 });
      working.usbPrepared = prepared;
      const response = await this.request("write_verified", { expected: working.base, save: prepared });
      if (!same(FSI.validateSave(response.save), prepared)) throw Error("Write verification failed. Progress is still pending.");
      this.commit(working, prepared);
    }
    commit(working, verified) {
      working.base = structuredClone(verified);
      working.value = FSI.validateSave({ ...working.value, saveRevision: verified.saveRevision });
      working.dirty = JSON.stringify(working.value) !== JSON.stringify(working.base);
      working.usbPrepared = null;
    }
  };
})();
