// Pure engine: no DOM, persistence, network, reader, or hardware dependencies.
FSI.seeded = (seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
FSI.roll = (sides, rng) => {
  if (![4, 6, 8, 10, 12, 20, 100].includes(sides))
    throw Error("Unsupported die");
  const n = rng();
  if (n < 0 || n >= 1 || !Number.isFinite(n))
    throw Error("Invalid random source");
  return 1 + Math.floor(n * sides);
};
FSI.newBattle = (saves, id) => {
  if (saves.length !== 2 || saves[0].instanceId === saves[1].instanceId)
    throw Error("Choose two distinct character instances");
  const participants = saves.map((s) => {
    FSI.validateSave(s);
    const d = FSI.definition(s.characterId);
    return {
      ...structuredClone(s),
      stats: structuredClone(d),
      hp: d.hp,
      energy: d.energy,
      guard: false,
      cooldowns: {},
    };
  });
  return {
    id,
    participants,
    turn: participants[0].stats.speed >= participants[1].stats.speed ? 0 : 1,
    turns: 0,
    finished: false,
    winner: null,
    log: [
      "Curtain up. All combat statistics are normalized; progression never locks out a friend.",
    ],
  };
};
FSI.actions = (p) => ["attack", "defend", "heal", p.stats.special, "pass"];
FSI.actionError = (b, seat, id, target) => {
  if (b.finished) return "This match is finished";
  if (seat !== b.turn) return "Not your turn";
  const p = b.participants[seat],
    a = FSI.abilities[id];
  if (!a || !FSI.actions(p).includes(id)) return "Unknown ability";
  if (target !== (a.target === "self" ? seat : 1 - seat))
    return "Illegal target";
  if (p.energy < a.cost) return "Not enough energy";
  if (p.cooldowns[id] > 0) return "Ability is cooling down";
  return "";
};
FSI.act = (original, seat, id, target, rng) => {
  const error = FSI.actionError(original, seat, id, target);
  if (error) throw Error(error);
  const b = structuredClone(original),
    p = b.participants[seat],
    q = b.participants[target],
    a = FSI.abilities[id];
  p.energy -= a.cost;
  let line = `${p.nickname}: ${a.name}. `;
  if (a.effect === "guard") {
    p.guard = true;
    p.energy = Math.min(p.stats.energy, p.energy + 2);
    line += "Guard raised; +2 energy.";
  } else if (a.effect === "recover") {
    p.energy = Math.min(p.stats.energy, p.energy + 3);
    line += "+3 energy.";
  } else if (a.effect === "heal") {
    const amount = Math.min(p.stats.hp - p.hp, FSI.roll(a.die, rng) + a.power);
    p.hp += amount;
    line += `Restored ${amount} HP (${p.hp}/${p.stats.hp}).`;
  } else {
    const die = FSI.roll(20, rng),
      modifier = p.stats.accuracy + (a.accuracy || 0),
      difficulty = 10 + q.stats.defense,
      hit = die === 20 || (die !== 1 && die + modifier >= difficulty);
    line += `D20 ${die} + ${modifier} vs ${difficulty}: `;
    if (hit) {
      let damage = Math.max(
        1,
        FSI.roll(a.die, rng) + p.stats.attack + a.power - q.stats.defense,
      );
      if (die === 20) damage *= 2;
      if (q.guard) {
        damage = Math.ceil(damage / 2);
        q.guard = false;
      }
      q.hp = Math.max(0, q.hp - damage);
      line += `${die === 20 ? "CRITICAL! " : ""}${damage} damage; ${q.nickname} ${q.hp}/${q.stats.hp} HP.`;
    } else line += "Miss.";
  }
  p.cooldowns[id] = a.cooldown;
  b.turns++;
  b.log.push(line);
  if (q.hp === 0) {
    b.finished = true;
    b.winner = seat;
  } else if (b.turns >= FSI.config.maxTurns) {
    b.finished = true;
    b.winner = null;
    b.log.push("Turn limit reached: draw.");
  }
  if (!b.finished) {
    b.turn = 1 - seat;
    const next = b.participants[b.turn];
    next.guard = false;
    next.energy = Math.min(next.stats.energy, next.energy + 1);
    for (const key of Object.keys(next.cooldowns))
      next.cooldowns[key] = Math.max(0, next.cooldowns[key] - 1);
  }
  return b;
};
FSI.aiAction = (b) => {
  const p = b.participants[b.turn];
  return p.hp < p.stats.hp / 2 && !FSI.actionError(b, b.turn, "heal", b.turn)
    ? "heal"
    : !FSI.actionError(b, b.turn, p.stats.special, 1 - b.turn)
      ? p.stats.special
      : "attack";
};
