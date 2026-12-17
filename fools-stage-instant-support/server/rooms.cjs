const { randomBytes, randomInt, randomUUID } = require("node:crypto");

for (const name of ["data", "characters", "engine"]) require("../src/" + name + ".js");
const game = globalThis.FSI;
const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
const second = 1000;

class RoomError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function createRooms({ now = Date.now, random = () => randomInt(0, 2 ** 32) / 2 ** 32 } = {}) {
  const rooms = new Map();
  const invitations = new Map();
  const sessions = new Map();

  function sweep() {
    for (const [id, room] of rooms) {
      if (room.expires > now()) continue;
      rooms.delete(id);
      if (invitations.get(room.code) === room) invitations.delete(room.code);
      for (const player of room.players) sessions.delete(player.token);
    }
  }

  function addPlayer(room, profile) {
    let character;
    try {
      // Character progression and NFC data stay on the player's device.
      if (typeof profile?.nickname !== "string") throw Error();
      character = game.createCharacter(profile.characterId, profile.nickname.trim(), randomUUID());
    } catch {
      throw new RoomError(400, "Choose a valid character before joining.");
    }
    const player = { token: randomBytes(32).toString("base64url"), character };
    const seat = room.players.length;
    room.players.push(player);
    const session = { room, seat };
    sessions.set(player.token, session);
    return { player, session };
  }

  function getSession(token) {
    sweep();
    const session = sessions.get(token);
    if (!session) throw new RoomError(410, "That room expired or is no longer available.");
    return session;
  }

  function snapshot({ room, seat }, since = -1) {
    if (since === room.revision) return null;
    return {
      seat,
      phase: room.phase,
      revision: room.revision,
      expires: room.expires,
      code: room.phase === "waiting" && seat === 0 ? room.code : null,
      battle: room.battle,
    };
  }

  return {
    create(profile) {
      sweep();
      if (rooms.size >= 100) throw new RoomError(503, "All rooms are occupied. Try again shortly.");
      let code;
      do {
        code = [...randomBytes(8)].map(byte => alphabet[byte & 31]).join("");
      } while (invitations.has(code));
      const room = {
        id: randomUUID(), code, phase: "waiting", players: [], battle: null,
        revision: 0, expires: now() + 10 * 60 * second,
      };
      const { player, session } = addPlayer(room, profile);
      rooms.set(room.id, room);
      invitations.set(code, room);
      return { token: player.token, state: snapshot(session) };
    },

    join(invite, profile) {
      sweep();
      const code = typeof invite === "string" ? invite.trim().toUpperCase().replace(/^FSI-/, "") : "";
      const room = invitations.get(code);
      if (!room) throw new RoomError(404, "This invite was used, expired, or could not be found.");
      const { player, session } = addPlayer(room, profile);
      invitations.delete(code);
      room.battle = game.newBattle(room.players.map(entry => entry.character), room.id, random);
      room.phase = "playing";
      room.revision++;
      room.expires = now() + 45 * 60 * second;
      return { token: player.token, state: snapshot(session) };
    },

    state(token, since) {
      return snapshot(getSession(token), since);
    },

    move(token, ability, turn) {
      const session = getSession(token);
      const { room, seat } = session;
      if (room.phase !== "playing") throw new RoomError(409, "This duel is no longer accepting moves.");
      if (turn !== room.battle.turns) throw new RoomError(409, "The turn has changed. See the latest roll.");
      const action = typeof ability === "string" && Object.hasOwn(game.abilities, ability) ? game.abilities[ability] : null;
      if (!action) throw new RoomError(400, "Choose an ability from your card.");
      const target = action.target === "self" ? seat : 1 - seat;
      const error = game.actionError(room.battle, seat, ability, target);
      if (error) throw new RoomError(409, error);
      room.battle = game.act(room.battle, seat, ability, target, random);
      room.phase = room.battle.finished ? "finished" : "playing";
      room.expires = now() + (room.battle.finished ? 5 : 45) * 60 * second;
      room.revision++;
      return snapshot(session);
    },

    leave(token) {
      const { room } = getSession(token);
      if (invitations.get(room.code) === room) invitations.delete(room.code);
      if (room.phase !== "finished" && room.phase !== "closed") {
        room.phase = "closed";
        room.revision++;
        room.expires = now() + 60 * second;
      }
    },

    sweep,
  };
}

module.exports = { createRooms, RoomError };
