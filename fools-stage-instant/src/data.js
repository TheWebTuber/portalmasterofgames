// Grand Duel 0.2 — versioned public definitions, separate from portable progression.
globalThis.FSI = globalThis.FSI || {};
FSI.config = {
  "title": "Fool’s Stage Instant",
  "version": "0.2.0",
  "levelCap": 20,
  "xpPerLevel": 100,
  "winXP": 60,
  "playXP": 30,
  "maxTurns": 120
};
FSI.abilities = {
  "attack": {
    "name": "Strike",
    "description": "D6 + attack against enemy defense.",
    "cost": 0,
    "die": 6,
    "power": 0,
    "target": "enemy",
    "cooldown": 0
  },
  "defend": {
    "name": "Defend",
    "description": "Halve the next incoming attack until your next turn. Recover 2 energy.",
    "cost": 0,
    "target": "self",
    "effect": "guard",
    "cooldown": 0
  },
  "heal": {
    "name": "Second wind",
    "description": "Restore D6 + 4 health. Costs 3 energy.",
    "cost": 3,
    "die": 6,
    "power": 4,
    "target": "self",
    "effect": "heal",
    "cooldown": 4
  },
  "shadow": {
    "name": "Wolf’s bite",
    "description": "D8 + attack + 1. Restore up to 2 HP on hit.",
    "cost": 3,
    "die": 8,
    "power": 1,
    "drain": 2,
    "target": "enemy",
    "cooldown": 2,
    "icon": "☽"
  },
  "shot": {
    "name": "Planned shot",
    "description": "D8 + attack + 4, with +3 accuracy. Combine with Survey the stage.",
    "cost": 3,
    "die": 8,
    "power": 4,
    "accuracy": 3,
    "target": "enemy",
    "cooldown": 2,
    "icon": "➶"
  },
  "cube": {
    "name": "Fracture",
    "description": "D10 + attack + 2, with +3 accuracy. Spend all shards for +3 damage each, even on a miss.",
    "cost": 4,
    "die": 10,
    "power": 2,
    "target": "enemy",
    "cooldown": 2,
    "consumeShards": true,
    "icon": "◆",
    "accuracy": 3
  },
  "pass": {
    "name": "Recover",
    "description": "Pass your turn and recover 3 energy.",
    "cost": 0,
    "target": "self",
    "effect": "recover",
    "cooldown": 0
  },
  "oath": {
    "name": "Sentinel’s oath",
    "description": "Halve the next hit and retaliate for 3 damage. Recover 2 energy. Expires next turn.",
    "cost": 2,
    "target": "self",
    "effect": "guard",
    "riposte": 3,
    "restore": 2,
    "cooldown": 3,
    "icon": "♜"
  },
  "hunt": {
    "name": "Last wolf",
    "description": "D8 + attack. Deal +6 damage while at half health or below.",
    "cost": 3,
    "die": 8,
    "power": 0,
    "woundedBonus": 6,
    "target": "enemy",
    "cooldown": 3,
    "icon": "✦"
  },
  "survey": {
    "name": "Survey the stage",
    "description": "Your next attack gains +4 accuracy and +4 damage. Consumed even on a miss.",
    "cost": 1,
    "target": "self",
    "effect": "focus",
    "cooldown": 2,
    "icon": "⌖"
  },
  "route": {
    "name": "Emergency route",
    "description": "Restore 6 HP and gain +4 evasion until your next turn.",
    "cost": 3,
    "target": "self",
    "effect": "escape",
    "heal": 6,
    "evasion": 4,
    "cooldown": 3,
    "icon": "↗"
  },
  "gather": {
    "name": "Gather fragments",
    "description": "Gain 2 arcane shards (maximum 3) and 1 energy. Fuel your next Fracture.",
    "cost": 0,
    "target": "self",
    "effect": "gather",
    "cooldown": 2,
    "icon": "◇"
  },
  "ward": {
    "name": "Prismatic ward",
    "description": "Create an 8-point barrier. Persists until broken; does not stack.",
    "cost": 2,
    "target": "self",
    "effect": "barrier",
    "shield": 8,
    "cooldown": 3,
    "icon": "⬡"
  }
};
FSI.definitions = [
  {
    "id": "alias",
    "name": "Alias",
    "class": "Wolf Guardian",
    "element": "Shadow",
    "symbol": "☽",
    "color": "#9bbbf5",
    "lore": "A quiet sentinel at the edge of the lantern light.",
    "hp": 42,
    "attack": 5,
    "defense": 3,
    "speed": 3,
    "accuracy": 4,
    "energy": 7,
    "special": "shadow",
    "skills": [
      "shadow",
      "oath",
      "hunt"
    ],
    "role": "PROTECT / RETALIATE",
    "tagline": "Let them strike first. Make them regret it.",
    "tip": "Sentinel’s oath answers a heavy attack. Last wolf becomes stronger below half health.",
    "art": "assets/alias.svg"
  },
  {
    "id": "corvin",
    "name": "Corvin",
    "class": "Navigator",
    "element": "Wind",
    "symbol": "✧",
    "color": "#8ed8c0",
    "lore": "“I always take the right path. Never left.”",
    "hp": 36,
    "attack": 5,
    "defense": 2,
    "speed": 5,
    "accuracy": 6,
    "energy": 8,
    "special": "shot",
    "skills": [
      "survey",
      "shot",
      "route"
    ],
    "role": "PLAN / OUTMANEUVER",
    "tagline": "Every great escape begins with a plan.",
    "tip": "Survey, then Planned shot for a precise burst. Emergency route buys breathing room.",
    "art": "assets/corvin.svg"
  },
  {
    "id": "bonak",
    "name": "Bonak",
    "class": "Arcane Wanderer",
    "element": "Arcane",
    "symbol": "◇",
    "color": "#c6a3ef",
    "lore": "Every fractured stone remembers a different sky.",
    "hp": 38,
    "attack": 6,
    "defense": 1,
    "speed": 4,
    "accuracy": 4,
    "energy": 10,
    "special": "cube",
    "skills": [
      "gather",
      "cube",
      "ward"
    ],
    "role": "GATHER / UNLEASH",
    "tagline": "A thousand broken worlds. One perfect spell.",
    "tip": "Gather fragments before Fracture. Use Prismatic ward to absorb a dangerous hit.",
    "art": "assets/bonak.svg"
  }
];
FSI.definition = id => {const d=FSI.definitions.find(d=>d.id===id);if(!d)throw Error('Unknown character definition');return d;};
