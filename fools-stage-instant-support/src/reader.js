// Simulated peripheral only. No callbacks or polling can reach the combat engine.
FSI.MockReader = class {
  constructor() {
    this.connected = false;
    this.tag = null;
    this.calls = [];
    this.capacity = 8192;
    this.failVerify = false;
  }
  connect() {
    this.connected = true;
  }
  disconnect() {
    this.connected = false;
    this.tag = null;
  }
  present(save) {
    this.tag = structuredClone(save);
  }
  remove() {
    this.tag = null;
  }
  read() {
    this.calls.push("read");
    if (!this.connected || !this.tag)
      throw Error("Present a simulated tag and connect reader");
    return FSI.validateSave(this.tag);
  }
  write(save) {
    this.calls.push("write");
    if (!this.connected || !this.tag) throw Error("Reader unavailable");
    if (new TextEncoder().encode(JSON.stringify(save)).length > this.capacity)
      throw Error("Insufficient capacity");
    this.tag = structuredClone(save);
  }
  verify(save) {
    this.calls.push("verify");
    if (
      this.failVerify ||
      !this.connected ||
      JSON.stringify(this.tag) !== JSON.stringify(save)
    )
      throw Error(
        "Write uncertain — progress retained; retry with matching tag",
      );
  }
};
FSI.readOnce = (reader) => {
  const w = FSI.loadCharacter(reader.read());
  w.source = "mock";
  return w;
};
FSI.saveToReader = (w, reader) => {
  const current = reader.read();
  if (current.instanceId !== w.base.instanceId)
    throw Error("Wrong tag — progress retained");
  const next = FSI.validateSave({
    ...w.value,
    saveRevision: w.base.saveRevision + 1,
  });
  if (w.prepared && JSON.stringify(current) === JSON.stringify(w.prepared)) {
    reader.verify(w.prepared);
    w.base = structuredClone(w.prepared);
    w.value.saveRevision = w.base.saveRevision;
    w.prepared = null;
    w.dirty = JSON.stringify(w.value) !== JSON.stringify(w.base);
    return;
  }
  if (JSON.stringify(current) !== JSON.stringify(w.base))
    throw Error("Conflict — physical save differs from loaded base");
  w.prepared = next; // Retain original base + proposed payload until verification succeeds.
  reader.write(next);
  reader.verify(next);
  w.base = structuredClone(next);
  w.value = structuredClone(next);
  w.dirty = false;
  w.prepared = null;
};
