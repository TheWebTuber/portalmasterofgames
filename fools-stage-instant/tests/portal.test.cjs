const { test } = require("node:test");
const assert = require("node:assert/strict");
for (const name of ["data", "characters", "portal"]) require("../src/" + name + ".js");

const character = () => FSI.createCharacter("alias", "Moon",
  "abcdefghijklmnopqrstuvwxyz0123456789");
const encode = value => new TextEncoder().encode(JSON.stringify(value));
const textRecord = save => ({ recordType: "text", encoding: "utf-8", data: encode(save) });

test("phone reads one valid NDEF character and stops scanning", async () => {
  let active;
  class PhoneReader {
    constructor() { active = this; }
    async scan({ signal }) { this.signal = signal; }
  }
  const expected = character();
  const pending = FSI.scanPhone(undefined, PhoneReader);
  const uncachedCallback = active.onreading;
  uncachedCallback({ message: { records: [
    { recordType: "url", data: encode(expected) },
    textRecord({ bad: true }),
    textRecord(expected),
  ] } });
  assert.deepEqual(await pending, expected);
  assert.equal(active.onreading, null);
  assert.equal(active.signal.aborted, true);
  assert.throws(() => FSI.readNdefCharacter([{ recordType: "url", data: encode(expected) }]), /no valid/);
  assert.deepEqual(FSI.readNdefCharacter([{ recordType: "mime", mediaType: "application/vnd.fsi.character+json", data: encode(expected) }]), expected);
});

test("phone cancellation and denied permission stop NFC cleanly", async () => {
  let active;
  class PhoneReader {
    constructor() { active = this; }
    async scan({ signal }) { this.signal = signal; }
  }
  const controller = new AbortController();
  const pending = FSI.scanPhone(controller.signal, PhoneReader);
  controller.abort();
  await assert.rejects(pending, /cancelled/);
  assert.equal(active.signal.aborted, true);
  class DeniedReader extends PhoneReader {
    async scan() { throw new DOMException("Denied", "NotAllowedError"); }
  }
  await assert.rejects(FSI.scanPhone(undefined, DeniedReader), /Allow NFC/);
});

function fakePortal(save) {
  const port = new EventTarget();
  const protocol = "fsi-portal/1";
  const state = { writes: 0, save, uncertain: false };
  let input;
  port.open = async options => {
    assert.equal(options.baudRate, 115200);
    port.readable = new ReadableStream({ start(controller) { input = controller; } });
    port.writable = new WritableStream({
      write(bytes) {
        const request = JSON.parse(new TextDecoder().decode(bytes));
        const response = { protocol, id: request.id, ok: true };
        assert.equal(request.protocol, protocol);
        if (request.command === "read_once") response.save = state.save;
        if (request.command === "write_verified") {
          if (JSON.stringify(request.expected) !== JSON.stringify(state.save)) {
            response.ok = false;
            response.error = "wrong_tag";
          } else {
            state.save = request.save;
            state.writes++;
            if (state.uncertain) {
              response.ok = false;
              response.error = "write_failed";
            } else response.save = state.save;
          }
        }
        const line = new TextEncoder().encode(JSON.stringify(response) + "\n");
        input.enqueue(line.subarray(0, 9));
        input.enqueue(line.subarray(9));
      },
    });
  };
  port.close = async () => { input.close(); };
  return { port, state, serial: { requestPort: async () => port } };
}

test("USB scans first, then explicitly verifies a write and keeps later progression", async () => {
  const testDevice = fakePortal(character());
  const portal = new FSI.UsbPortal(testDevice.serial);
  await portal.connect();
  const working = FSI.loadCharacter(await portal.read());
  assert.equal(testDevice.state.writes, 0);
  working.value.xp = 30;
  working.dirty = true;
  testDevice.state.uncertain = true;
  await assert.rejects(portal.save(working), /verify/);
  assert.equal(working.value.saveRevision, 0);
  working.value.xp = 60;
  await portal.save(working);
  assert.equal(testDevice.state.writes, 1);
  assert.equal(working.value.xp, 60);
  assert.equal(working.value.saveRevision, 1);
  assert.equal(working.dirty, true);
  testDevice.state.uncertain = false;
  await portal.save(working);
  assert.equal(testDevice.state.save.xp, 60);
  assert.equal(working.dirty, false);
  await portal.disconnect();
  assert.equal(portal.connected, false);
});

test("USB rejects writes to a different tag and keeps unsaved progression", async () => {
  const testDevice = fakePortal(character());
  const portal = new FSI.UsbPortal(testDevice.serial);
  await portal.connect();
  const working = FSI.loadCharacter(await portal.read());
  working.value.xp = 30;
  working.dirty = true;
  testDevice.state.save = FSI.createCharacter("bonak");
  await assert.rejects(portal.save(working), /Wrong character/);
  assert.equal(testDevice.state.writes, 0);
  assert.equal(working.value.xp, 30);
  await portal.disconnect();
});
