# Implementation roadmap

Master requirements: [MASTER_SPEC.md](MASTER_SPEC.md). Working title: Fool's Stage Instant. This is a staged hobby game, not a commitment to implement all optional expansions at once.

## Phase 1 — Digital MVP (current pass)
- [x] Inspect workspace and authorized assets; record assumptions.
- [x] Three configurable starter definitions and declarative abilities.
- [x] Pure seeded combat, dice, legal actions, cooldowns, energy, healing, defense, terminal results.
- [x] Responsive cards, keyboard controls, reduced motion and optional tilt.
- [x] AI/training and two-player hot-seat matches; rematch.
- [x] Working character copies, XP/levels and once-per-match rewards.
- [x] Validated digital import/export and explicit local saving/loading/deletion.
- [x] Mock one-shot reader; verified explicit save and conflict handling.
- [x] Scan-once, disconnected battle and failed-save regression coverage.
- [x] Document results, rules, architecture and remaining manual checks.

- [ ] Real browser acceptance: render, play, export/reload and mobile checks (automation blocked local file URLs).

## Phase 2 — Customization and cards
- [ ] Skills/talents/equipment, reversible builds and respec.
- [ ] Validated definition workshop with sandbox preview.
- [ ] Collection filters, approved art, printable 63 × 88 mm cards.

## Phase 3 — Offline PWA
- [ ] Manifest/icons/cache versioning, installation and offline reload tests.
- [ ] Optional IndexedDB recovery and collection management.

## Phase 4 — Temporary private online play
- [x] Local private-room preview using HTTP, server-side turns and dice, single-use codes and links, refresh recovery, and room expiration.
- [x] Direct character handoff from the PMOG collection to the hosted Private Duel lobby.
- [ ] Verify the character handoff after both public pages have the updated files.
- [ ] Authoritative shared engine, WebSocket server, RAM-only rooms.
- [ ] Invite/reconnect tokens, expiry, limits and two-client tests.
- [ ] Temporary best-of series; no persistent win/loss history.

## Phase 5 — Smartphone NFC
- [x] Browser-side one-shot Web NFC reader, prepared-tag loading, and cancel flow with simulated-device verification.
- [ ] Measured NDEF payload, checksum, schema migration and capacity accounting.
- [ ] Explicit initialization/load/check/save, ownership transfer and conflict comparison.
- [ ] Verified real-device read/write, uncertain-write recovery and cross-device backups.

## Phase 6 — Optional ESP32 portal
- [x] Browser-side Web Serial handshake, explicit load and verified save client, and versioned firmware contract.
- [ ] Versioned protocol, serial adapter, cancellation and timeouts.
- [ ] Verified BOM, wiring/power, firmware, enclosure and optional LEDs.

## Phase 7 — Select optional expansions
- [ ] Co-op, encounters, challenges, DM mode, optional 3D previews.

No phase may require tag presence in combat, accounts, paid services or a permanent online database. No deployment authorized.


## Grand Duel polish — 0.2.0
- [x] Three signature abilities per starter; character-aware AI.
- [x] Original local SVG concept cards, theatrical stage and active-turn HUD.
- [x] Shared accurate hit preview, dice results, effects and visible statuses.
- [x] Retaliation, focus, evasion, barriers and shards with match-only lifetimes.
- [x] 21 automated tests, including DOM contracts and scan-once regressions.
- [x] 900 seeded matchup simulations and initial balance pass.
- [ ] Real-browser visual, keyboard and mobile verification.
- [ ] Human playtest and approval/replacement of concept character art.
