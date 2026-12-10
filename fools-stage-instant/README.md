# Fool’s Stage Instant

A local-first fantasy card duel prototype. Pick Alias, Corvin or Bonak, play a dice-driven match, earn XP and take your character away as JSON. Working title supplied by the user; configurable in `src/data.js` (static HTML branding should be updated alongside it).

## Grand Duel update — 0.2.0

Three signature abilities per character, blank artwork frames, a theater battle interface, accurate hit previews, status indicators and recent dice results. See [Grand Duel design and verification](docs/GRAND_DUEL.md).

## Play

Open `index.html` in a modern desktop browser. There are no packages to install, remote assets, accounts, API keys, build step or services. Keep the `src` folder beside the HTML file. The game uses classic scripts so its entry point can be opened directly from disk. Browser file-origin storage behavior varies; JSON export is the portable backup path. Browser execution still needs the manual verification below.

1. Select two distinct characters in **The stage**.
2. Choose AI, passive training, or two-player local mode and **Raise the curtain**.
3. Use actions until a character reaches zero HP. AI moves automatically; local players alternate on one device.
4. Open **My characters** to save locally or export a portable character JSON.
5. Local saves are loaded only when requested. Creating/importing characters never uploads anything.

To test the scan-once workflow: open **Portal simulator**, connect, present a tag and choose **Load once**. Remove the tag, disconnect the simulator, and play. To save pending XP, reconnect, present the same tag and choose **Save to simulated tag** in My characters. Simulation is in memory only; no physical NFC or serial access exists yet.

## Verify

From this directory, with Node 24 (tested):

```powershell
node --test tests/*.test.cjs
node --check src/ui.js
node --check src/engine.js
node --check src/characters.js
node --check src/reader.js
```

`npm test` and `npm run check` are also defined for environments with npm. npm was unavailable in the implementation environment; direct Node commands succeeded. No dependency installation is needed.

## Implemented in this pass

Responsive character cards with optional pointer tilt, three data-defined starters, AI/training/local play, D20 attacks and seven supported dice sizes, healing/guard/energy/cooldowns, temporary combat logs, bounded draws, rematches, normalized stats, XP/level progression, creation, strict JSON import/export, explicit browser-local storage and deletion. Simulated one-shot reads and explicit verified saves reject mismatched or changed tags and preserve working progress after failed writes.

## Limits and next step

This is the Phase 1 implementation, with browser acceptance pending. Real artwork, talent/build editing, collection tools, best-of series, PWA installation/cache, private online rooms, ownership transfer, recovery envelopes, real NFC/NDEF encoding and ESP32 are later milestones. No deployment or listening port was started. No permanent wins/losses are saved. AI/training awards only the human seat; local play rewards both. All progression is casual and editable; no strong anti-cheat or global replay prevention is claimed.

Next: playtest the Grand Duel on desktop and phone, tune the kits and approve character artwork, then Phase 2 customization and printable cards. See [roadmap/checklist](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md), [test report](docs/TEST_REPORT.md), [changes](docs/CHANGELOG.md), and the unchanged [master specification](docs/MASTER_SPEC.md).
