const { test } = require("node:test");
const assert = require("node:assert/strict");
for (const file of ["data", "characters", "engine", "reader"])
  require("../src/" + file + ".js");
const make = (id) => FSI.createCharacter(id, undefined, crypto.randomUUID());
function finish(a, b, id = "match", seed = 42) {
  const rng = FSI.seeded(seed);
  let battle = FSI.newBattle([a, b], id, rng);
  while (!battle.finished) {
    const action = FSI.aiAction(battle);
    battle = FSI.act(
      battle,
      battle.turn,
      action,
      FSI.abilities[action].target === "self" ? battle.turn : 1 - battle.turn,
      rng,
    );
  }
  return battle;
}
test("all supported dice are bounded and seed reproducible", () => {
  for (const sides of [4, 6, 8, 10, 12, 20, 100]) {
    const a = FSI.seeded(123),
      b = FSI.seeded(123);
    for (let i = 0; i < 1000; i++) {
      const roll = FSI.roll(sides, a);
      assert.equal(roll, FSI.roll(sides, b));
      assert.ok(roll >= 1 && roll <= sides);
    }
  }
  assert.throws(() => FSI.roll(3, Math.random));
});
test("engine rejects illegal turn, target, cost, cooldown and finished actions without mutation", () => {
  const b = FSI.newBattle([make("alias"), make("corvin")], "x"),
    before = structuredClone(b),
    s = b.turn;
  assert.throws(() => FSI.act(b, 1 - s, "attack", s, Math.random));
  assert.throws(() => FSI.act(b, s, "attack", s, Math.random));
  b.participants[s].energy = 0;
  assert.throws(() => FSI.act(b, s, "heal", s, Math.random));
  b.participants[s].energy = 8;
  b.participants[s].cooldowns.heal = 2;
  assert.throws(() => FSI.act(b, s, "heal", s, Math.random));
  const original = structuredClone(before);
  FSI.act(before, s, "attack", 1 - s, FSI.seeded(1));
  assert.deepEqual(before, original);
  const end = finish(make("alias"), make("bonak"));
  assert.throws(() => FSI.act(end, end.turn, "pass", end.turn, Math.random));
});
test("critical, miss, defense, healing and energy behave as documented", () => {
  let b = FSI.newBattle([make("corvin"), make("alias")], "x", () => 0);
  const miss = FSI.act(b, 0, "attack", 1, () => 0);
  assert.equal(miss.participants[1].hp, 42);
  const crit = FSI.act(b, 0, "attack", 1, () => 0.999);
  assert.equal(crit.participants[1].hp, 26);
  b = FSI.act(b, 0, "defend", 0, () => 0);
  b = FSI.act(b, 1, "attack", 0, () => 0.999);
  assert.equal(b.participants[0].hp, 27);
  assert.equal(b.participants[0].guard, false);
  b = FSI.act(b, 0, "heal", 0, () => 0.999);
  assert.equal(b.participants[0].hp, 36);
  assert.equal(b.participants[0].cooldowns.heal, 4);
});
test("digital end to end: battle, XP exactly once, export and reload, normalized stats", () => {
  const a = FSI.loadCharacter(make("alias")),
    b = FSI.loadCharacter(make("bonak"));
  const match = finish(a.value, b.value);
  for (const [i, w] of [a, b].entries()) {
    assert.ok(FSI.reward(w, match, i) > 0);
    assert.equal(FSI.reward(w, match, i), 0);
    assert.ok(w.dirty);
    const restored = FSI.loadCharacter(FSI.parseSave(FSI.exportSave(w)));
    assert.deepEqual(restored.value, w.value);
    assert.equal("hp" in restored.value, false);
    assert.equal("rewardIds" in restored.value, false);
  }
  const leveled = { ...a.value, xp: 1900, level: 20 };
  assert.equal(FSI.newBattle([leveled, b.value], "new").participants[0].hp, 42);
});
test("sequential scan, remove, disconnect, three matches, accumulated XP, separate verified saves", () => {
  const reader = new FSI.MockReader();
  reader.connect();
  const tags = [make("alias"), make("corvin")],
    players = tags.map((t) => {
      reader.present(t);
      const w = FSI.readOnce(reader);
      reader.remove();
      return w;
    });
  reader.disconnect();
  const calls = reader.calls.length;
  for (let i = 0; i < 3; i++) {
    const match = finish(players[0].value, players[1].value, "match" + i, i);
    players.forEach((w, s) => FSI.reward(w, match, s));
  }
  assert.equal(reader.calls.length, calls);
  assert.equal(reader.calls.includes("write"), false);
  assert.ok(players.every((w) => w.value.xp >= 90));
  reader.connect();
  players.forEach((w, i) => {
    reader.present(tags[i]);
    FSI.saveToReader(w, reader);
    assert.equal(w.dirty, false);
    assert.equal(reader.tag.xp, w.value.xp);
    assert.equal(reader.tag.saveRevision, 1);
    reader.remove();
  });
});
test("different presented tag and disconnected reader cannot mutate battle", () => {
  const r = new FSI.MockReader();
  r.connect();
  r.present(make("alias"));
  const w = FSI.readOnce(r),
    b = FSI.newBattle([w.value, make("corvin")], "x"),
    copy = structuredClone(b);
  r.present(make("bonak"));
  r.disconnect();
  assert.deepEqual(b, copy);
  FSI.act(b, b.turn, "attack", 1 - b.turn, FSI.seeded(4));
  assert.equal(r.calls.length, 1);
});
test("wrong tag, conflicting revision, capacity and uncertain verification preserve progression", () => {
  const r = new FSI.MockReader();
  r.connect();
  const tag = make("alias");
  r.present(tag);
  const w = FSI.readOnce(r);
  FSI.reward(w, finish(w.value, make("bonak")), 0);
  const xp = w.value.xp;
  r.present(make("alias"));
  assert.throws(() => FSI.saveToReader(w, r), /Wrong tag/);
  r.present({ ...tag, saveRevision: 2 });
  assert.throws(() => FSI.saveToReader(w, r), /Conflict/);
  r.present(tag);
  r.capacity = 1;
  assert.throws(() => FSI.saveToReader(w, r), /capacity/);
  assert.deepEqual(r.tag, tag);
  r.capacity = 8192;
  r.failVerify = true;
  assert.throws(() => FSI.saveToReader(w, r), /uncertain/);
  assert.equal(w.dirty, true);
  assert.equal(w.value.xp, xp);
  const writes = r.calls.filter((c) => c === "write").length;
  r.failVerify = false;
  FSI.saveToReader(w, r);
  assert.equal(r.calls.filter((c) => c === "write").length, writes);
  assert.equal(w.value.saveRevision, 1);
  assert.equal(w.value.xp, xp);
  assert.equal(w.dirty, false);
});
test("progress earned after an uncertain write survives reconciliation", () => {
  const r = new FSI.MockReader();
  r.connect();
  r.present(make("alias"));
  const w = FSI.readOnce(r);
  FSI.reward(w, finish(w.value, make("corvin"), "one"), 0);
  r.failVerify = true;
  assert.throws(() => FSI.saveToReader(w, r));
  const first = w.value.xp;
  FSI.reward(w, finish(w.value, make("bonak"), "two"), 0);
  r.failVerify = false;
  FSI.saveToReader(w, r);
  assert.equal(w.dirty, true);
  assert.ok(w.value.xp > first);
  FSI.saveToReader(w, r);
  assert.equal(w.dirty, false);
  assert.equal(r.tag.xp, w.value.xp);
  assert.equal(w.value.saveRevision, 2);
});
test("save validation rejects corrupt, oversized, unknown and transient data", () => {
  const s = make("alias");
  for (const v of [
    { ...s, hp: 3 },
    { ...s, xp: -1 },
    { ...s, level: 10 },
    { ...s, schemaVersion: 9 },
    { ...s, nickname: "x".repeat(33) },
    { ...s, characterId: "missing" },
  ])
    assert.throws(() => FSI.validateSave(v));
  assert.throws(() => FSI.parseSave("{bad"));
  assert.throws(() => FSI.parseSave(" ".repeat(9000)));
});
test("pass-only battle draws at configured bound and resets transient state", () => {
  let b = FSI.newBattle([make("alias"), make("corvin")], "draw");
  for (let i = 0; i < FSI.config.maxTurns; i++)
    b = FSI.act(b, b.turn, "pass", b.turn, Math.random);
  assert.equal(b.finished, true);
  assert.equal(b.winner, null);
  const reset = FSI.newBattle([make("alias"), make("corvin")], "again");
  assert.equal(reset.turns, 0);
  assert.deepEqual(reset.participants[0].cooldowns, {});
});
