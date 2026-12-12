# Architecture and decisions

## Inspection and scope

On 2026-12-10 the supplied workspace contained only empty `work` and `outputs` directories. It was not a Git repository. No existing game, Light Cone webpage, reusable components, artwork, definitions or VRM/GLB/STL assets were present. Other projects and Downloads were not searched beyond the requested specification. The complete supplied master specification was read, including the initially truncated middle sections, and copied unchanged into this project's docs.

The user explicitly adopted that file as the master specification and requested incremental implementation. Its examples are design proposals, not evidence that assets or hardware exist. The user's proposed name is the working title. The first implementation adopts the suggested card-duel concept without defining new character canon. Typographic emblems are labeled placeholders.

## Modules and state

`src/data.js`: configurable balance, character definitions, declarative abilities and branding. No external asset URLs.

`src/characters.js`: version 1 validated persistent saves, loaded working copies, session-only reward deduplication. A save contains only schema version, definition and instance IDs, owner/nickname, XP, level and revision. Future build fields require a deliberate schema change/migration; unknown fields currently fail closed.

`src/engine.js`: pure deterministic transitions. `act` clones its input and returns a new battle; a supplied RNG makes tests reproducible. It has no reader, DOM, persistence or network imports. Every battle snapshots normalized public stats and transient HP, energy, cooldowns and guard. Rules are frozen in a local page lifetime; there is no hot-updating service worker. A coin toss chooses the first player for each duel and rematch. The opening result is kept in the temporary combat log. Actions have fixed self/enemy targets in this initial two-player ruleset. Guard prevents half the next hit until the defender's next turn. Cooldowns decrement at the owner's next turn. Defend and Recover also receive the normal subsequent turn regeneration. All matches end by knockout or 120 actions. No permanent result records.

`src/reader.js`: synchronous mock adapter with explicit connect/disconnect/read/write/verify and test-only tag presentation/removal. No presence listener, heartbeat, automatic switch or automatic write. Production async capability discovery/cancellation/permission handling are deferred to real adapters. A matching instance plus exact base payload is required before writing. A prepared payload survives errors in memory. A retry recognizes an already-written prepared payload and verifies it without another write. If additional XP was earned after that write, it remains pending for the next explicit save.

`src/ui.js`: DOM orchestration, AI scheduler, accessible text/buttons, explicit local storage, downloads and simulated reader controls. Imported text is rendered with `textContent`, never evaluated or inserted as HTML. Switching/loading participants during a live match is blocked; tag presentation itself is harmless. AI/training opponents do not mutate the collection. Abandon confirmation awards no XP; earlier rewards survive. Completed matches remain visible until rematch/abandon/page close; logs never enter character saves.

## Persistence semantics

Working states are represented by `value`, immutable committed `base`, `dirty`, session `rewardIds`, optional `prepared`, and `source`. Failures never remove `value`. Digital explicit local save establishes a local base; exporting is a snapshot and conservatively does not clear pending status. For physical simulations, saving locally does not clear pending physical status. No storage is written until the player requests it.

Current local storage uses a small explicit JSON collection in `localStorage`; IndexedDB is unnecessary for this bounded first prototype and remains planned for larger collections/recovery. Storage errors are displayed. Reloading browser-local snapshots restores **digital** characters, not an asserted live physical revision. Versioned recovery envelopes preserving original physical base and reward IDs across restarts are not implemented. Exported JSON preserves XP but is not yet a physical write-back recovery protocol. Simulator tags and uncertain-write recovery disappear at page close. The UI warns on closing dirty characters where browser behavior permits; export before closing.

No permanent match history, win/loss tracking, online database, accounts, ads, monetization, telemetry, paid assets or mandatory service. The stylesheet and scripts load locally. Future online rooms must use temporary RAM state and the same pure engine.

## Cross-platform and deployment

Static relative paths permit a folder or later static hosting under a subpath. No build process or runtime dependencies. The interface uses responsive grids, system fonts, explicit labels, visible HP/energy, keyboard-focus styles, 44px controls and reduced-motion handling. Modern browser support is a target, not a verified compatibility claim. File-origin local storage may vary. PWA offline reload, phone NFC and serial require separate milestones and real-device validation. No real NDEF capacity, atomic write, secure ownership or hardware compatibility claims are made.

## Grand Duel update

The current ruleset and concept-art provenance are documented in GRAND_DUEL.md. Engine participants now include match-only focus, evasion, retaliation, barrier and shard fields; transient events supply UI feedback. attackPreview is shared with resolution. The portable save schema and reader module are unchanged. CSS and SVG assets are local, with no external requests.

The arena takes the engine's next state once per action and reveals it after the scene. The coin uses CSS 3D transforms and the D20 uses a local Canvas 2D icosahedron that settles on the engine's roll. The 2× control halves the next scene or AI pause. System reduced motion and the Effects setting can skip reveals. Cancelling a duel clears its scene timer and animation frame.
