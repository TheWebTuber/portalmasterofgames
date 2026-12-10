# PMOG — Portal of Adventures

## Master development brief for Codex

**Status:** Proposed hobby project; implement incrementally.  
**Working title:** PMOG — Portal of Adventures (configurable).  
**Core concept:** Physical NFC collectibles are portable character save files. Scan to load, remove to play, scan again only when reading fresh information or explicitly saving changes.

---

## 1. Project introduction

Build a personal, noncommercial, cross-platform game inspired by Pokémon-style progression, Dungeons & Dragons-style dice combat, Skylanders-style physical figures and portals, Amiibo-style NFC storage, and collectible trading cards. Do not copy proprietary assets or branding. The game is for myself and friends, not a company or monetized service.

Players can use a 3D-printed figurine, an NFC trading card, or a digital character file interchangeably. The physical object carries the character's persistent progression. A simple, attractive card-based interface provides the battle experience. Players should be able to enjoy quick battles in 5–15 minutes without needing a DM, expensive hardware, or an entire evening.

**Design philosophy:** The character belongs to its player. The portal loads and saves it; the portal does not run the battle. Dice and game rules determine the adventure.

## 2. Instructions for Codex

- Inspect the repository and existing assets first, including any existing Light Cone webpage, 3D hover effects, reusable artwork, character data, VRM/GLB/STL assets and website components. Do not assume they are present. Reuse suitable authorized assets; otherwise use clearly labeled placeholders.
- Do not modify unrelated projects or websites. Preserve existing functionality and avoid destructive changes. Keep branding, URLs, game statistics and rules configurable.
- Create or update README, architecture documentation, roadmap and implementation checklist. Record decisions and assumptions. Use this file as the master specification; identify planned versus implemented features.
- Prefer simple, maintainable code and a runnable end-to-end prototype over elaborate mockups. Do not add a framework merely for novelty. Follow existing project conventions where reasonable.
- Start with Phase 1 (digital MVP), run relevant tests/builds, fix failures, and leave the repository runnable. Subsequent phases are independent milestones; do not try to implement all optional features simultaneously.
- Do not introduce paid external services, required accounts or a permanent remote database. Do not deploy, modify production servers, expose ports, or use credentials without explicit authorization.
- Do not claim real hardware/browser testing unless performed. Provide a simulated hardware adapter and clearly label simulation. Record manual tests still needed.
- At the end of each implementation pass, summarize changes, changed files, run/test commands, actual test results, limitations and the next phase. If an environment or dependency blocks a task, explain it and continue with feasible work.

## 3. Non-negotiable requirement: scan once, play without NFC

**NFC is an import/export mechanism, not a continuous gameplay dependency.** This requirement supersedes any design that requires figures to stay on the reader during battle.

A figure/card must only be brought to the NFC scanner for an explicit operation: initial loading, a fresh information check, initialization, recovery, ownership change, build changes that need saving, or writing progression. A player may immediately remove it after the read or verified write finishes. A single tap/read for loading and a single presentation for an update should normally be enough (the latter may perform read, write and verification while the tag is in range).

### Normal player workflow

1. Choose **Scan / Load Character** and present a figure or card to an available reader (USB portal or compatible phone).
2. Read and validate its save payload; resolve the public character definition; create an in-memory playable character snapshot. Display a successful load and the instruction **You can remove your character now**.
3. Remove the figure, put it on a desk, put the card back in a wallet, or disconnect the scanner entirely.
4. Use the loaded character in training, local multiplayer, online battles, co-op or subsequent matches without any NFC hardware present. Combat HP, turns, dice, cooldowns and scores update in software only.
5. Calculate earned progression when a battle or match is finalized. Keep it as pending changes in the working character; provide an optional local recovery record. Do not immediately write NFC or require a scan.
6. Players may continue playing multiple matches, change equipped skills/talents, and inspect the loaded information before saving. Clearly indicate that the working copy may differ from the physical tag.
7. When ready, choose **Save to Figure/Card**. Present the correct tag once, check its identity and revision, write the updated payload and read it back to verify. Remove the character after confirmation.
8. If no reader/tag is available at that moment, offer **Save later**, **Export recovery JSON**, or use another supported reader with the recovery file. Do not discard progression because NFC is unavailable.

### Strict runtime rules

- Never poll for tag presence as a battle requirement. Tag removal is normal and must not pause, forfeit, disconnect, unload or invalidate the character or battle.
- Never require a new scan at each turn, action, roll, round, rematch or XP award.
- Never require a dedicated NFC reader for each combatant. Two or more local players can sequentially load characters using the same single reader, remove them, play, and save each one separately afterward.
- The player can disconnect the USB portal, revoke reader permission, or turn off NFC after loading. The combat engine must still function. Online battles require the network, not the NFC reader.
- Do not automatically switch active characters when a different tag is placed near the reader. A deliberate load/switch action is required, especially during a match. Keep the active battle snapshot fixed; equipment/build changes take effect in subsequent matches unless a rule explicitly permits a temporary combat action.
- Do not automatically write when a tag is detected. Require an explicit save or initialization action, with appropriate confirmation. Never save combat HP, round counters or transient status effects to the physical tag.
- If a scanner has event reporting, use tag detected/removed only for scan UI and optional LED behavior. No hardware callback may mutate the battle engine's active participants.
- An information check of the loaded snapshot does not need NFC. Offer **Read from tag / Refresh** when the user explicitly wants to verify the current physical save.
- The scanner and portal lights are optional peripherals. The game works even if no NFC hardware is connected throughout its entire lifetime using digital characters.

### Example: one scanner, two players

```text
Scan Alice's figure -> load character A -> remove figure
Scan Bob's card    -> load character B -> remove card
Disconnect reader  -> play one or several matches
                   -> temporary battle score; pending XP for A and B
Reconnect reader   -> save character A to its matching figure -> remove
                   -> save character B to its matching card   -> remove
```

### State separation

Keep these independent:

| State | Where it lives | Lifetime |
|---|---|---|
| Character definition | Versioned public game assets | Until updated |
| Committed physical save | NFC tag | Until explicitly rewritten |
| Loaded working character | Client memory, with optional local recovery | Current play session; recoverable if saved locally |
| Pending progression | Working copy and optional local recovery | Until explicitly committed, exported or discarded |
| Battle snapshot | Combat engine / online room | One match |
| Score, turns, HP, dice, status | Combat engine / online room | Temporary only |
| Reader connection and tag presence | Hardware adapter | Scan/write operation only |

Use a separate persistence state machine, for example `unloaded -> loading -> loaded_clean -> loaded_dirty -> saving -> loaded_clean`. On write failure return to `loaded_dirty`, retaining all pending changes. A battle is allowed whenever a valid character is loaded, regardless of reader connection or tag presence. A separate reader state machine handles connection, permission, reading, writing and errors.

## 4. Architecture and recommended technology

Use one responsive frontend for desktop, laptop, Android phone/tablet, iPhone and iPad. Static hosting (including GitHub Pages) should be possible. An optional lightweight backend handles remote multiplayer only.

Suggested stack (adapt to repository): HTML/CSS, TypeScript or JavaScript, lightweight build tooling, pure shared combat engine, Node.js/WebSocket backend, PWA service worker, IndexedDB for optional local saves/recovery, Web NFC on supported Android browsers, Web Serial on supported desktop browsers, ESP32 Arduino C++ or PlatformIO firmware, JSON for definitions and backups. No mandatory external APIs.

```text
Physical card / figure --explicit read--> Loaded working character
Digital JSON / local save ---------------> Loaded working character
                                             |
                                     Shared combat engine
                                     /                   \
                               Local/AI play       Online room (RAM)
                                     \                   /
                                      Pending progression
                                             |
                   explicit save to matching NFC tag OR digital file
```

The combat engine must not import NFC or serial modules. UI invokes hardware adapters explicitly. Define a common adapter interface (capabilities, connect, disconnect, read, write, verify, optional animation) with mock, Web NFC, serial and digital implementations as appropriate. Do not make a hardware adapter a required dependency for a battle.

## 5. Scope, privacy and exclusions

- No mandatory accounts, subscriptions, microtransactions, advertisements, permanent remote player database, leaderboards or match histories.
- No permanent tracking of wins or losses. Temporary score exists only during a match or selected best-of series. Persistent XP, skills and levels are allowed.
- No mandatory internet for offline play and no required purchase or manufacture of figures.
- No blockchain/NFTs, elaborate real-time 3D battles, paid APIs, expensive infrastructure or unnecessary large downloads.
- Local storage is optional and user-controlled, not an online database. Do not silently upload collections or personal information. Clearly distinguish local recovery from committed NFC saves.
- Online rooms may hold the minimum needed session state in RAM. Avoid logging character payloads, private codes or unnecessary personal information. Delete temporary room state after expiry.

## 6. Main menu and navigation

Create a polished responsive interface: Play, Quick Battle, Online Battle, Local Multiplayer, Singleplayer, Cooperative Adventures (later), My Characters, Collection, Scan Character, Create Character, Character Workshop, Portal Settings, Game Rules, Settings and About. Clearly label planned/experimental features; do not present nonfunctional buttons as implemented.

Show online/offline state, reader capability/connection status (not a gameplay lock), selected loaded character, saved/dirty/pending status, and game version. Provide a visible path from scan to playable character, as well as an accessible save-later flow.

## 7. Physical and digital character formats

### Figurines

Support 3D-printed models, decorative pedestals, reusable portal/platform designs, a common mounting hole or connector where appropriate, and a hidden NFC sticker under the base. Character-specific floating stones, magical cubes, terrain and decorations are cosmetic by default. Keep model and pedestal STL assets separate where practical. Do not assume a final set of physical dimensions; document a standard and make it configurable.

### Trading cards

Support printed front artwork, thin NFC sticker between layers, printed backing and protective lamination. Suggested standard playing card size is 63 × 88 mm. Avoid metallic materials around the antenna; verify actual read distance and durability on sample cards. A card and a figure use the same save protocol.

### Digital characters

Allow creating, importing, exporting and locally saving characters without hardware. Digital characters are first-class. Support migration to an NFC tag, and explicit duplication for testing only with clear warnings: two copies can diverge. Do not imply that copying or transferring a tag can erase every existing copy.

## 8. Character definition and save formats

Separate public character definitions (art, lore, class, element, statistics, skill/talent definitions, starting equipment, rarity, colors, sound and 3D assets, balance version) from individual progression (instance ID, definition ID, owner, nickname, level, XP, points, selected skills, unlocked talents, equipment and save revision).

Example logical save (not necessarily exact tag encoding):

```json
{
  "schemaVersion": 1,
  "characterId": "alias",
  "instanceId": "example-unique-id",
  "owner": "Portal",
  "nickname": "Alias",
  "level": 5,
  "xp": 1250,
  "skillPoints": 2,
  "equippedSkills": [1, 3, 5, 7],
  "unlockedTalents": [2, 4],
  "equipment": [1, 0, 3],
  "saveRevision": 12
}
```

Use stable identifiers, versioned schemas, input bounds, validation and migrations. Keep full art, descriptions and game rules in the game assets, not on NFC. Do not persist temporary score or combat state in this save. Optional cosmetics/titles can be represented compactly. Imported custom definitions and saves are untrusted data; do not execute scripts from them.

## 9. Statistics, classes and elements

Start with a small understandable set of stats: health, attack, defense, speed, accuracy, energy/mana. Support optional magic power, resistance, critical chance and evasion if useful. Provide tooltips and avoid redundant stats.

Potential classes: Warrior, Guardian, Ranger, Navigator, Mage, Healer, Assassin, Summoner, Support and Trickster. Potential elements: physical, fire, water, earth, wind, lightning, ice, nature, light, shadow, arcane and spirit. Add elemental rules only when they improve tactical choices. Use data files for balancing, not scattered hardcoded numbers.

## 10. Starter character concepts

Use three configurable test characters. Alias, Bonak and Corvin are suggested concepts, not a verified list of the three existing printed figures. Inspect available assets and let the user replace them. Respect character lore and artwork permissions; never overwrite canon.

- **Alias — Wolf Guardian:** defensive hybrid fighter, wolves/shadows, survival, protection, counterattacks.
- **Corvin — Navigator:** practical caretaker, ranged tactical support, maps and hazard assessment. Potential abilities: Survey the Battlefield, Planned Shot, Emergency Route, Protective Formation. Flavor: terrible navigation jokes delivered seriously.
- **Bonak — Arcane Wanderer:** floating magical cubes, fragmented stone, arcane magic, battlefield control and temporary effects. Use approved assets or placeholders.

Initially aim for roughly four abilities per character; keep all statistics and skills configurable. These are game adaptations, not D&D character sheet imports unless explicitly mapped through a separate conversion tool.

## 11. Combat engine

Implement turn-based combat as a pure, testable shared engine, independent of UI, storage and hardware. A turn: choose action, choose target, roll, evaluate success, calculate effect, update state, advance turn. Provide deterministic seeded randomness for tests; production online rolls are generated/validated by the server, not client-reported. Offline rolls can use normal local randomness. Optional physical dice entry is explicitly labeled trusted/casual mode.

Support D4, D6, D8, D10, D12, D20 and D100. D20 is the main resolution die. Example configurable rule: `d20 + accuracy modifier >= target difficulty`. Natural 1/20 may be critical failure/success where appropriate, not universal to every action. Support guaranteed effects for certain support skills. Clearly show hit chance, roll, modifiers, damage, effect and resulting HP in a readable temporary combat log.

Start with basic attack, defend, heal, special ability and pass. Extend to heavy/magical attacks, buffs, debuffs, dodge, counterattack, taunt, charge, recover energy and character-specific abilities as needed. Validate legal targets, turns, costs, cooldowns and conditions; confirm forfeits. Define victory, defeat, draw and disconnect behavior. Do not use any NFC reads in the combat code.

## 12. Abilities and status effects

Abilities are declarative data: ID, name, description, cost, accuracy, dice, damage/effect, cooldown, element, target type, min level and talent requirements. Provide a shared validator. Avoid arbitrary imported code.

Support extensible statuses such as poisoned, burning, frozen, stunned, weakened, shielded, regenerating, slowed, empowered, marked, protected and vulnerable. Each defines duration, strength, stacking, removal and visual indicator. Specify when durations tick and prevent infinite loops. Reset transient conditions between battles except if an explicit adventure mode rule carries them within that temporary session.

## 13. Character progression and build management

Earn XP through completed singleplayer, local, private online and later cooperative encounters. Define reward rules and award exactly once per finalized match. Suggested configurable level cap: 20. Unlock skill/talent points, equipment slots, passives, alternative artwork, cosmetic titles and portal colors. Favor horizontal progression and interesting choices over exponential stat growth.

Offer offense/defense/support/utility/specialization branches, reversible build customization and a respec feature. Do not permanently kill a character or erase its progress on losing by default. Offer normalized-level friendly battles to make mismatched characters enjoyable.

A reward modifies the loaded working copy and marks it dirty, never triggers automatic NFC writing. Aggregate rewards over multiple matches and show pending XP/build updates. Repeated rematch or result events must not duplicate rewards within the active session. Use a unique reward/match ID in the temporary session and local pending record if recovery is enabled. Clearly document that permanent replay prevention across devices/restarts cannot be guaranteed without stronger persistent infrastructure.

## 14. Game modes

- **Singleplayer:** AI opponents, adjustable difficulty, training dummy, ability practice, short challenges, tutorial.
- **Local multiplayer:** hot-seat or shared-device play. Load figures/cards sequentially with one reader, or use digital characters. No reader required after loading. Support mixed formats.
- **Private online battles:** create/join a temporary room using a short unpredictable code, e.g. `PMOG-7X29KD`. Code expires and is single-use per invited joining slot; use distinct temporary reconnect tokens. Private friend battles are the first online priority.
- **Quick matchmaking (optional later):** temporary queue with normalized or comparable levels, no permanent rankings.
- **Co-op boss battles (later):** shared enemy, phases, teamwork, support abilities, temporary objectives and rewards. Separate party slots, invite codes as appropriate.
- **Quick battle:** target 5–15 minutes, not a forced deadline. Offer best-of-one, best-of-three or best-of-five with temporary score.
- **Adventure mode (later):** short text encounters, branching choices, dice checks, enemies, treasure and random events, playable without a DM.

## 15. Online backend without a permanent database

Use an optional lightweight Node.js WebSocket server; the frontend must still work when it is unavailable. Keep active rooms, invite codes, temporary player IDs, connection tokens, character snapshots, battle state, dice, scores and outcomes in RAM only. Clean up completed and abandoned rooms after bounded expiry. Server restart may lose active matches; communicate this.

Server validates ruleset/definition versions, actions, targets, turn order and rewards, and is authoritative for the active match. Do not trust client-calculated outcomes. Never require an NFC reader or continuous scan to join, remain connected, or complete an online battle. A loaded character snapshot is enough; hardware state is irrelevant to the server.

Implement bounded room counts, input/message size limits, rate limiting, secure random invitation/session tokens, expiry, reconnect behavior, allowed origins and HTTPS/WSS in production. Do not expose private character collections. Validate imported/custom definition compatibility; either use matching approved definitions or explicitly agree on a supported ruleset. Prevent duplicate in-room actions and reward delivery; handle reconnects without double-applying rewards on the client.

Ordinary writable NFC tags and digital saves can be modified or copied. With no trusted permanent account/progression database, do not claim strong anti-cheat, secure ownership or global replay prevention. This is a casual friend game. Use normalized stats and server-validated actions for reasonable fairness. Do not introduce a database as a workaround without user approval.

## 16. Temporary scoring

Show current round, rounds won/lost, current HP, match score, best-of format and result. At the end show rewards and offer rematch, save later, save to NFC/digital file, or return to menu. Score and combat logs disappear after the session; no permanent wins/losses, global rankings or match history. XP and chosen build persist only when the player commits their character save (or explicitly exports a recovery copy).

## 17. NFC encoding and tag storage

Initially target writable NDEF-compatible tags, preferably NTAG215/216; evaluate NTAG216 as the larger development target. Advertised user memory is not identical to usable payload after formatting/record overhead. Measure the actual serialized payload and test on target hardware. Do not assume every tag supports the same capacity or commands.

Use a versioned NDEF payload with compact JSON initially, or a documented binary format (e.g. CBOR) if necessary and supported across all adapters. Store instance ID, definition ID, owner/nickname, level, XP, points, equipped skills/items, unlocked talents, save revision and integrity checksum. Bound lengths and list sizes so the maximum supported save fits. No artwork, 3D models, descriptions, credentials, personal contact data, score or battle log on tags.

Provide encoding/decoding, schema validation, migrations, byte-size calculator including actual NDEF overhead, storage indicator, and corruption detection. A checksum detects accidental damage, not deliberate cheating. Do not describe ordinary tags as secure or unclonable. Never permanently lock a tag as part of normal gameplay.

## 18. Explicit read, write and verification workflow

### Read / load

- User chooses Scan / Load, selects a supported reader and grants required permission.
- Read one tag, validate payload, resolve definition and capture instance ID, base revision, and where reliably available, hardware UID. Stop the read operation/listening after success; display **Loaded — remove figure/card**.
- Store a software snapshot independent of the reader. If an unknown definition or invalid payload is encountered, explain the problem and offer safe import/recovery; do not overwrite automatically.
- A fresh info check is optional: **Read from tag / Refresh**. Distinguish the physical committed save from the current working copy. If the working copy is dirty, do not overwrite it silently; offer compare, cancel, or explicit conflict resolution.

### Save / update

- Show a preview of pending XP, level, owner, skills and equipment changes. User explicitly chooses Save to Figure/Card.
- Ask for the intended figure/card; compare instance ID and base revision (and UID where available) against the loaded record. If different, reject writing and keep pending changes. If a newer or conflicting revision appears, show a conflict and require resolution rather than blindly overwriting.
- Prepare a recovery backup before attempting the write. Validate capacity and serialize the proposed save with the next revision.
- Write and read back for verification during the same presentation of the tag where practical. Instruct the player to keep it in range only during this brief operation. On verified success, promote the working save to committed state and clear its pending status. Display **Saved — remove figure/card**.
- If writing succeeds but verification fails or the tag disappears, mark the result uncertain, keep the recovery data, and ask to rescan. Do not double-apply XP or increment the revision repeatedly when retrying the same prepared save. If readback already matches the pending serialized save, recognize it as committed instead of writing again.
- If the API cannot guarantee tag identity throughout a write, explicitly document the limitation and mitigate through confirmation, matching and post-write verification. Never silently overwrite an unrelated tag. Blank tag initialization is a separate confirmed workflow.
- Handle unsupported/read-only tags, insufficient space, denied permissions, failed verification, interrupted write, disconnected hardware, corrupt/older payloads and revision conflicts. Preserve pending progression after any error. Do not claim atomic writes on ordinary tags.
- Batch changes; avoid unnecessary writes. No polling, continuous NFC presence or automatic writing during combat.

## 19. Ownership and trading

Store an optional owner nickname on the character. Provide **Transfer Ownership**: load existing character, enter new nickname, preview, confirm, then explicitly save to the correct tag with verification. Preserve instance ID, level, XP, skills, talents and equipment. Nickname and owner are separate. Allow gifting/trading cards or figures without accounts.

Ownership is friendly identification, not legal or cryptographic proof. A nickname is not authentication. Transferring a physical tag cannot revoke digital copies or backups. Do not claim otherwise. If a transfer is only staged, show the pending state and do not claim it is committed until write verification succeeds.

## 20. Local storage, recovery and backups

Use optional IndexedDB for digital characters, preferences, collection snapshots and recovery of pending physical progression. Keep a minimal recovery record (instance ID, original revision, intended new revision/payload and pending changes); do not store long-term battle history. Make retention and deletion visible and configurable.

Support import/export individual JSON, entire local collection, restore, rename, delete, copy for testing, migrate to NFC and recover failed writes. Give explicit warnings on duplication and revision conflicts. Keep tag save authoritative for physical characters unless the player explicitly commits a new working version. A cached collection is a snapshot, not proof of the current physical tag contents.

A loaded character should remain playable in the current session even with local persistence disabled. If the player leaves or reloads while changes are unsaved, warn where possible and offer save/export. Browser storage can be cleared or evicted, and page-close warnings are not guaranteed; encourage backups. A player on a device with no NFC support can play with an exported character file and later import pending changes on a compatible device for write-back. Do not present an exported snapshot as automatically synchronized with the physical tag.

## 21. ESP32 physical portal (optional accessory)

Use the existing ESP32 if available, a suitable PN532-compatible NFC module or other verified reader/writer, USB communication, optional WS2812B addressable LED ring, 3D-printed enclosure, optional translucent diffuser, button or buzzer. USB power is preferred where safe. Document BOM, wiring, configurable GPIO, firmware build/upload, assembly and troubleshooting. Check actual board/module voltage and interface, common ground, decoupling, power budget, data logic-level requirements and current limits. Do not assume every USB port supports full LED brightness.

The portal reads or writes a figure only when requested. It is not a dock that must remain occupied while playing. Support sequential scanning of multiple players. Portal can be physically disconnected after a successful load. Provide a simulated adapter and test UI before requiring hardware.

## 22. Portal serial protocol

Use a documented versioned request/response protocol over USB serial (newline-delimited JSON is fine initially). Include request IDs, protocol and firmware versions, capability discovery, payload limits, timeouts and structured errors. Example messages (illustrative, not final API):

```json
{"id":"1","command":"ping"}
{"id":"2","command":"read_once"}
{"id":"3","command":"write","expectedInstanceId":"example-id","expectedRevision":12,"payload":"encoded-save"}
{"id":"4","command":"animation","type":"level_up","color":"#FFC64B"}
```

```json
{"id":"2","event":"read_result","uid":"example-uid","payload":"encoded-save"}
{"id":"3","event":"write_verified","revision":13}
{"id":"3","event":"error","code":"WRONG_TAG"}
```

Add operation cancellation and disconnection handling. Make the game hardware-agnostic through adapters. Use Web Serial where supported; optional local bridge/native companion later. Never require continuous serial heartbeat to permit a battle. Never send live HP/turn data to the portal as a gameplay dependency. Optional event lighting commands should be best-effort and must not block combat.

## 23. Portal lighting and sound

A small magical summoning platform: subtle LED animations for explicit interactions. Suggested states: idle slow blue breathing; reading blue sweep; loaded character-specific pulse; writing amber sweep; verified green pulse; level-up gold celebration; ownership transfer purple/gold; error soft red warning; removed/operation complete return to idle. Optional victory/defeat lighting if the portal happens to be connected, even if no figure is present. Provide brightness, disable animation, disable flashing, mute and test controls. Avoid rapid flashing; no compulsory sound or effects. A disconnected portal never prevents gameplay or reward calculation.

## 24. Phone, tablet and desktop support

Use feature detection and fallback behavior; verify current compatibility against target devices during implementation. Do not assume every NFC-enabled device exposes the same browser APIs.

| Platform | Digital gameplay | Physical load/save options |
|---|---|---|
| PC/laptop | Responsive web/PWA | USB ESP32 portal via supported browser or optional bridge |
| Android phone/tablet | Responsive web/PWA | Web NFC/NDEFReader where supported and hardware present |
| iPhone | Responsive web/PWA | Digital fallback; future optional native Core NFC companion on supported hardware |
| iPad | Responsive web/PWA | Digital fallback; supported external portal/bridge integration later |

Use HTTPS in production; request NFC/serial permission through explicit user interaction. Handle denied/unavailable permissions gracefully. Safari should not be assumed to provide Web NFC or Web Serial; iPad should not be assumed to have a general-purpose NFC reader. A USB cable alone does not guarantee browser access. A future network-connected portal must have authenticated, appropriately secured local communication, not an unauthenticated public endpoint. Prioritize a digital file fallback on all devices.

## 25. Offline PWA

Provide manifest, icons, service worker, offline fallback, cached frontend/rules/character definitions and optional downloaded artwork. After initial successful caching, offline mode should support training, AI, local multiplayer, character management and supported NFC/serial operations. Show remote play unavailable when network/backend is down. Do not require hardware access or internet for offline combat. Handle updates carefully: keep ruleset versions consistent for an active match, avoid interrupting battles, and never delete saves on cache refresh. Document browser/storage limitations and test offline reloads.

## 26. Digital trading card design

Aim for premium fantasy collectible cards, not generic admin panels. A card contains artwork, name, class, level, element, rarity, HP, primary stats, selected abilities, symbol, decorative frame and optional flavor text. Provide full artwork, compact battle, detailed stats, collection thumbnail and printable variants. Make card theme configurable via CSS variables/data. Show a clear battle HUD (turn, actions, energy, HP and status) without cluttering art. Use responsive layouts, touch targets, accessible typography and keyboard support.

## 27. Light Cone-style visual effects

If my existing Light Cone webpage is available, reuse its applicable hover/tilt techniques. Use CSS perspective, mouse-following 3D tilt, parallax layers, holographic reflections, rarity highlights, glows and subtle optional particles. On mobile/tablet, use touch/drag interaction or static visuals; no hover dependency. Optional device orientation only with permission and support. Prefer CSS/JS over WebGL for basic effects. Provide reduced motion, low-power and disable-effects settings. No need for flashy attack animations: a simple card nudge, impact flash, damage number, shield indicator, dice roll and status icon are enough. Keep all effects nonblocking and skippable.

## 28. Character artwork and 3D assets

Support PNG/WebP/AVIF/SVG portraits, optional transparent foreground and background layers, alternative artwork/skins, optional GLB/glTF/VRM previews and printable STL downloads. Lazy-load large files, never require them for basic combat. Respect artist/VTuber asset permissions, licenses and intended use. No copying proprietary Pokémon, D&D, Skylanders or Amiibo artwork. Keep third-party assets credited as appropriate. Do not invent existing filenames or assume a model is present before inspecting the repository.

## 29. Printable card generator

Generate print-friendly front/back art, name, class, element, base stats, short description, NFC placement guide, cut guides, margins, optional public-definition QR code and calibration square. Support multiple 63 × 88 mm cards per A4 page and actual-size print instructions. Separate front/back alignment and allow custom size if useful. Avoid printing mutable XP unless a snapshot is requested. QR is not proof of ownership and should not include private progression by default. Allow normal digital print layouts without requiring a chip.

## 30. Character Workshop

Provide editor for definitions: name, class, element, appearance/art, statistics, abilities, talent tree, lore/personality, card colors and portal effects, optional 3D assets. Live card preview and import/export JSON. Separate definition changes from individual progression, warn about incompatible IDs or talent changes, version definitions and provide sandbox testing. Validate everything, including numeric bounds, text lengths, asset types and references. No arbitrary executable custom scripts. Online battles require an agreed compatible ruleset/definition set.

## 31. Fun and useful optional features

These are optional, not dependencies of the MVP.

- Character dialogue/flavor lines on load, victory, defeat, level-up, critical success/failure. Corvin example: "Call me the Navigator, for I always take the right path... never left." Additional dad jokes can live in data files.
- Cosmetic titles (The Navigator, Guardian of the Portal, The Unlucky, Critical Failure Specialist, Legendary Cartographer, Master of Terrible Jokes), unlocked by progression or self-contained challenges without permanent server tracking.
- Locally seeded daily challenge with no streak pressure, account or remote database.
- Random encounters (ruins, forests, magical academies, castles, merchants, bosses, hazards, treasure).
- Optional DM/host mode to configure enemies, events, dialogue, encounters and rewards for co-op.
- Dice customization: colors, visual style, optional sound/animation, nonanimated mode; physical dice entry only for trusted games.
- Challenge creator: import/export validated JSON encounters for sharing with friends.
- Character display mode: scan once to show art, title, level, lore and skills. Remove figure immediately; optional lighting pulse then idle. No always-on tag required.
- Collection gallery with class/element/rarity/level/owner/physical-or-digital filters; clearly label cached snapshots. Favorites, search and sorting are local options.
- Quick rematches, normalized-level friend battles and configurable team selection. Optional random opponent/character button for casual fun.
- Printable quick-start rules and offline tutorial. Export/share a character file without sharing the whole collection.
- Optional short co-op encounters, party synergies, tactical environmental effects and boss phases. Keep them data-driven and avoid requiring a full campaign.

## 32. User experience and accessibility

A new player should open the game, choose a starter, play a tutorial/training match, learn dice rules, earn XP and save without any account or physical reader. Provide searchable rules, tooltips, visible turn/target selection, keyboard navigation, screen-reader labels, adjustable text, high contrast, colorblind-friendly indicators, touch-sized controls, sound and reduced-motion options. Never communicate vital state through color alone.

For physical characters, use explicit UI messages: **Ready to scan**, **Loaded — you can remove it**, **Playing without reader**, **Progress pending**, **Save later**, **Present matching character to save**, **Saving — keep near reader**, **Saved and verified — you can remove it**, **Write failed — progress retained**, **Conflict — compare saves**. Distinguish hardware disconnected from character unloaded; a disconnected reader is not an error during battle.

## 33. Suggested repository structure

```text
portal-of-adventures/
  frontend/
    public/assets/          # artwork, models, icons, character definitions
    src/
      components/          # cards, dice, HUD, accessible controls
      screens/             # menu, battle, workshop, collection, hardware
      game/                # UI orchestration, AI and local game state
      characters/          # loaded snapshots and working copies
      storage/             # digital and optional recovery stores
      nfc/                 # explicit Web NFC adapter
      portal/              # serial/mock adapters and optional effects
      multiplayer/         # online room client
      styles/
    manifest.webmanifest
    service-worker.js
  shared/
    schemas/
    combat-engine/         # pure rules, no reader or browser imports
    character-format/
    rules/
    protocol/
  server/src/              # optional WebSocket rooms, validation, match state
  firmware/esp32-portal/   # reader/LED firmware, configurable pins
  hardware/                # BOM, wiring, enclosure and STL assets
  docs/                    # architecture, rules, NFC, portal, deployment, tests
  tests/
  README.md
```

Adapt this layout to the existing repository. Keep one shared combat engine for local and online mode. Separate character repository/persistence, battle orchestration and reader state. Avoid duplicated rules or coupling game UI to hardware events.

## 34. Automated and manual tests

### Engine and saves

Test dice ranges/seeded rolls, hit/damage calculations, critical effects, healing, statuses, cooldowns, energy, turn order, XP, leveling, talent rules, normalized combat, definition validation, save encoding/decoding, schema migrations, size limits, corrupt payloads, ownership transfer, conflicting revisions and duplicate reward application.

### Mandatory scan-once regression tests

- Load a mock NFC character, remove tag, play a full match and earn XP. Assert zero reader calls after loading until explicit save.
- Load two characters sequentially with one reader, remove both, disconnect reader, play best-of-three, reconnect, save each matching tag separately.
- Play several matches after one scan; pending progression accumulates correctly without writes or new scans.
- Unplug reader or deny permissions during a match: combat, turns and online connection remain unaffected.
- Present another figure mid-battle: no automatic participant switch, unload or mutation.
- Refresh cached info with reader absent: works; requesting fresh physical data prompts for scan only then.
- Attempt save with wrong instance, wrong revision or insufficient capacity: no overwrite, no lost pending changes.
- Simulate tag removal or power loss during write; recovery remains intact; retry reconciles an already-written payload without duplicate XP.
- Decline save and export recovery JSON; restore it later and write to the matching tag after verification.
- Test all-digital local and online matches on a browser without NFC/serial APIs.
- Ensure transient HP, status, score and match history never leak into the persistent character payload.

### Multiplayer

Test create/join/expiry, random codes, connection tokens, turn validation, duplicate actions/rewards, disconnect/reconnect, cleanup, input limits, unsupported or mismatched definitions, and no dependency on NFC. Test two actual browser clients where practical.

### Manual checklist

Windows Chrome/Edge, relevant other desktop browsers, Android Chrome with compatible NFC, iPhone/iPad Safari digital fallback, responsive/touch/keyboard layout, offline reload, actual read and verified write, one-tap load/remove/play, ESP32 disconnection, LED events, wrong-tag and interrupted-write handling. Mark tests unavailable in the environment as pending, not passed.

## 35. Deployment and documentation

Static frontend deployable to GitHub Pages or another host with configurable base path/domain. Optional separate Node.js backend suitable for a modest home server, NucBox or VPS. Environment configuration for ports, allowed origins, WSS endpoint and room limits. Provide local development/build/test instructions, example environment file without secrets, static deployment guidance, optional Docker/reverse proxy, health endpoint and clean shutdown. No public deployment or firewall changes without explicit approval.

Documentation should cover game rules, architecture, data format, NFC payload capacity and recovery, reader capability matrix, portal serial protocol, hardware BOM/wiring/firmware, accessibility, offline behavior, known anti-cheat limitations and implementation roadmap.

## 36. Development phases

### Phase 1 — Digital MVP (start here)

Main menu, responsive cards, simple 3D tilt, three configurable starter characters, shared dice/combat engine, AI/training, local multiplayer, XP/level progression, digital import/export/local saves. Design loaded working copies and pending rewards independently of storage and hardware from the beginning. Add mock reader and scan-once regression tests early.

**Acceptance:** Two digital characters complete a battle, gain XP, save and reload. Mock NFC characters can load, be removed, battle with no reader and retain pending XP.

### Phase 2 — Customization and cards

Skills, talents, equipment, respec, workshop, improved card effects, collection and printable cards. Keep data definitions versioned.

### Phase 3 — Offline

PWA, cached assets/rules, offline training/local battle, digital saves and optional local recovery. Verify offline reload and no hardware dependency.

### Phase 4 — Temporary online multiplayer

WebSocket server, private battle codes, shared combat validation, RAM-only rooms and score, reconnect, rewards, cleanup. Play with loaded snapshots, never with live tag presence. No permanent database.

### Phase 5 — Smartphone NFC

Capability detection, initialize/read once, remove/play, explicit save later, readback verification, transfer ownership, conflict handling and recovery. Implement and measure supported NDEF formats and size limits. Digital fallback always available.

### Phase 6 — ESP32 illuminated portal

Firmware, USB protocol, Web Serial integration where supported, explicit one-shot read/write, shared reader support, optional LEDs, hardware documentation and enclosure design. Test actual hardware when available.

### Phase 7 — Optional expansions

Co-op bosses, text adventures, custom challenges, DM mode, additional characters, optional public matchmaking, native mobile companion, network portal, optional 3D previews. Select features based on usefulness; do not turn every suggestion into a mandatory deliverable.

## 37. Final core acceptance criteria

A player can open the game on computer, phone or tablet; select a digital character or scan a supported physical character; see an interactive card; remove the figure and even disconnect the reader; customize a working build; play AI, local or private online matches; use dice-based combat; earn and accumulate XP; save later to the matching tag or a digital file; transfer ownership; export recovery/backup; and continue using the character on another compatible device. Offline gameplay works after required assets are cached. An illuminated portal is optional.

No NFC scanner must be present for battles, including online battles. One reader can serve multiple figures sequentially. Physical data is read or written only during explicit user operations. Permanent progression is portable; combat scores and history are temporary. No mandatory account, permanent online database, subscription or expensive service.

## 38. Final instructions and philosophy

Treat this as a hobby project, not a commercial platform. Keep the hardware affordable and the rules fun. A figure on a desk, a card in a wallet or a digital file can all represent the same kind of character. Hardware should make the experience more magical, never become a barrier. Use simple effects and accessible gameplay rather than chasing expensive animation or infrastructure.

**Scan it. Put it away. Play. Save when ready.**

Inspect the repository, plan the implementation and begin Phase 1. Deliver functioning code rather than only mockups. Update the roadmap and report real test results and known limitations after every phase. Ask before changing the non-negotiable storage, ownership, score or scan-once requirements. All example names, stats, components and technology choices are proposals unless already established in the repository or explicitly confirmed by the user.
