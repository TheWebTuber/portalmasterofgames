FSI.validateSave = (value) => {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error("Expected a character object");
  const allowed = [
    "schemaVersion",
    "characterId",
    "instanceId",
    "owner",
    "nickname",
    "xp",
    "level",
    "saveRevision",
  ];
  if (Object.keys(value).some((k) => !allowed.includes(k)))
    throw Error("Unexpected save fields; combat state is not portable");
  if (value.schemaVersion !== 1) throw Error("Unsupported schema version");
  FSI.definition(value.characterId);
  for (const [key, max] of [
    ["instanceId", 80],
    ["owner", 32],
    ["nickname", 32],
  ])
    if (
      typeof value[key] !== "string" ||
      value[key].length > max ||
      (key !== "owner" && !value[key].trim())
    )
      throw Error("Invalid " + key);
  for (const [key, max] of [
    ["xp", 1900],
    ["level", 20],
    ["saveRevision", 1000000],
  ])
    if (!Number.isSafeInteger(value[key]) || value[key] < 0 || value[key] > max)
      throw Error("Invalid " + key);
  if (
    value.level !==
    Math.min(
      FSI.config.levelCap,
      1 + Math.floor(value.xp / FSI.config.xpPerLevel),
    )
  )
    throw Error("Level does not match XP");
  return Object.fromEntries(allowed.map((k) => [k, value[k]]));
};
FSI.createCharacter = (
  id,
  nickname,
  instanceId = globalThis.crypto.randomUUID(),
) =>
  FSI.validateSave({
    schemaVersion: 1,
    characterId: id,
    instanceId,
    owner: "",
    nickname: nickname || FSI.definition(id).name,
    xp: 0,
    level: 1,
    saveRevision: 0,
  });
FSI.loadCharacter = (save) => {
  const value = FSI.validateSave(save);
  return {
    base: structuredClone(value),
    value,
    dirty: false,
    rewardIds: new Set(),
    source: "digital",
    prepared: null,
  };
};
FSI.reward = (working, battle, seat) => {
  if (
    !battle.finished ||
    battle.participants[seat].instanceId !== working.value.instanceId
  )
    throw Error("Invalid reward");
  return FSI.awardMatchXp(working, battle.id, battle.winner === seat);
};
FSI.awardMatchXp = (working, matchId, won) => {
  if (working.rewardIds.has(matchId)) return 0;
  working.rewardIds.add(matchId);
  const before = working.value.xp;
  working.value.xp = Math.min(
    1900,
    before + (won ? FSI.config.winXP : FSI.config.playXP),
  );
  working.value.level = Math.min(
    FSI.config.levelCap,
    1 + Math.floor(working.value.xp / FSI.config.xpPerLevel),
  );
  working.dirty = working.dirty || working.value.xp !== before;
  return working.value.xp - before;
};
FSI.parseSave = (text) => {
  if (typeof text !== "string" || text.length > 8192)
    throw Error("Save exceeds 8 KB limit");
  return FSI.validateSave(JSON.parse(text));
};
FSI.exportSave = (working) =>
  JSON.stringify(FSI.validateSave(working.value), null, 2);
