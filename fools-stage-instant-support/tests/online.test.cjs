const assert = require("node:assert/strict");
const { once } = require("node:events");
const { test } = require("node:test");
const { createDuelServer } = require("../server/index.cjs");
const { createRooms } = require("../server/rooms.cjs");
require("../src/online.js");

const alias = { characterId: "alias", nickname: "A" };
const bonak = { characterId: "bonak", nickname: "B" };

async function fixture(t, options) {
  const server = createDuelServer(options);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise(resolve => server.close(resolve)));
  const origin = "http://127.0.0.1:" + server.address().port;
  const request = async (command, { token, data, from } = {}) => {
    const headers = {};
    if (token) headers.Authorization = "Bearer " + token;
    if (data) headers["Content-Type"] = "application/json";
    if (from) headers.Origin = from;
    const response = await fetch(origin + "/api/duels/" + command, {
      method: data ? "POST" : "GET",
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });
    const body = response.status === 204 ? null : await response.json();
    return { status: response.status, body };
  };
  return { request, origin };
}

test("two clients complete the same match using a single-use invite and reconnect tokens", async t => {
  const { request, origin } = await fixture(t, { rooms: createRooms({ random: () => 0.99 }) });
  assert.equal((await fetch(origin + "/fools-stage-instant")).status, 200);
  const host = (await request("create", { data: { character: alias } })).body;
  assert.match(host.state.code, /^[A-Z0-9]{8}$/);
  assert.equal(host.state.phase, "waiting");
  assert.equal((await request("state?since=0", { token: host.token })).status, 204);
  const invitation = { code: "FSI-" + host.state.code };
  const invalid = await request("join", { data: { ...invitation, character: {} } });
  assert.equal(invalid.status, 400);
  const joins = await Promise.all([bonak, alias].map(character => request("join", { data: { ...invitation, character } })));
  assert.deepEqual(joins.map(response => response.status).sort(), [200, 404]);
  const guest = joins.find(response => response.status === 200).body;
  assert.notEqual(guest.token, host.token);
  assert.equal(guest.state.code, null);
  assert.equal(guest.state.phase, "playing");
  assert.equal((await request("state", { token: host.token })).body.code, null);
  assert.equal((await request("state")).status, 410);

  const tokens = [host.token, guest.token];
  let state = guest.state;
  const first = state.battle.turn;
  const invalidMove = await request("move", { token: tokens[1 - first], data: { ability: "attack", turn: 0 } });
  assert.equal(invalidMove.status, 409);
  while (state.phase === "playing") {
    const data = { ability: "attack", turn: state.battle.turns };
    const action = { token: tokens[state.battle.turn], data };
    const next = await request("move", action);
    assert.equal(next.status, 200);
    state = next.body;
    assert.equal((await request("move", action)).status, 409);
    const returningPlayer = await request("state", { token: tokens[state.battle.turn] });
    assert.deepEqual(returningPlayer.body.battle, state.battle);
  }
  assert.equal(state.phase, "finished");
  assert.equal(state.battle.events[0].roll, 20);
});

test("expired invites close, abandoned rooms update both clients, and origins are checked", async t => {
  let clock = 0;
  const { request, origin } = await fixture(t, { rooms: createRooms({ now: () => clock }) });
  assert.equal((await request("create", { data: { character: alias }, from: "https://other.invalid" })).status, 403);
  const old = (await request("create", { data: { character: alias }, from: origin })).body;
  clock += 600_001;
  assert.equal((await request("join", { data: { code: old.state.code, character: bonak } })).status, 404);
  assert.equal((await request("state", { token: old.token })).status, 410);
  const host = (await request("create", { data: { character: alias } })).body;
  const guest = (await request("join", { data: { code: host.state.code, character: bonak } })).body;
  await request("leave", { token: guest.token, data: {} });
  assert.equal((await request("state", { token: host.token })).body.phase, "closed");
});

test("the hosted game serves the site root and redirects previous game links", async t => {
  const publicOrigin = "https://fools-stage-example.onrender.com";
  const { request, origin } = await fixture(t, { allowedOrigins: [publicOrigin] });
  const landing = await fetch(origin + "/", { redirect: "manual" });
  assert.equal(landing.status, 200);
  assert.equal(landing.headers.get("location"), null);
  assert.deepEqual(await (await fetch(origin + "/healthz")).json(), { ok: true });

  for (const oldPath of ["/fools-stage-instant", "/fools-stage-instant.html"]) {
    const oldLink = await fetch(origin + oldPath + "?source=pmog#invite=ABCDEFGH", { redirect: "manual" });
    assert.equal(oldLink.status, 302);
    assert.equal(oldLink.headers.get("location"), "/?source=pmog");
  }

  const page = await landing.text();
  const configured = /<meta id="room-server" name="fsi-room-server" content="([^"]*)" \/>/.exec(page)?.[1];
  assert.equal(configured, "same-origin");
  const script = /<script src="([^"]+\/online\.js[^"]*)"/.exec(page)?.[1];
  assert.ok(script);
  assert.equal((await fetch(new URL(script, landing.url))).status, 200);
  assert.equal(FSI.roomClient(configured, new URL(publicOrigin)).endpoint, publicOrigin);
  assert.equal(FSI.roomClient("", new URL("https://pmog.creatorpromote.com")).available, false);
  assert.equal((await request("create", { data: { character: alias }, from: publicOrigin })).status, 201);
});
