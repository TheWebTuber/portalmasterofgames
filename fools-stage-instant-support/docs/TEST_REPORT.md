# Verification — 2026-12-10

## Automated engine and persistence checks

Executed `node --test tests/game.test.cjs` with Node v24.22.3: **10 tests passed, 0 failed**.

- Seven supported dice ranges and seeded reproducibility.
- Turn/target/energy/cooldown/terminal action rejection and immutable input.
- Natural critical/miss, defense, healing and energy behavior.
- Complete digital duel, once-only rewards, export/reload and normalized stats.
- Two characters loaded sequentially on one mock reader, removed and disconnected, three complete matches without any extra reader calls; separate verified saves afterward.
- Different tag presentation/disconnect leaves battle participants unchanged.
- Wrong instance, conflicting save, insufficient capacity and uncertain verification retain progression.
- Progress earned after an uncertain write survives reconciliation.
- Malformed/oversized/version-mismatched/transient save fields rejected.
- Bounded draw and new-match transient reset.

Syntax checks passed for UI, engine, characters and reader. `npm test`/`npm run check` were attempted but npm is not available; the equivalent direct Node commands above succeeded.

## Browser and device checks — pending

Browser automation was attempted. Chrome was unavailable through the browser tool, and the available in-app browser rejected the local `file:` URL under its security policy. No UI render, browser interaction or physical hardware test is claimed. No alternative route bypassing that policy was used.

- [ ] Open the repository’s `fools-stage-instant.html` in Chrome/Edge, confirm no startup errors, and complete an AI match.
- [ ] Complete local match; both gain XP; rematch does not duplicate prior reward.
- [ ] Export/download/import into a fresh page; explicit local save/load/delete.
- [ ] Simulated scan, remove, disconnect, duel, reconnect, matching-tag save.
- [ ] Keyboard-only navigation, visible focus, screen-reader announcements.
- [ ] Phone/tablet touch layout and Safari digital file workflow.
- [ ] Reduced motion, tilt disabled and small viewport layout.
- [ ] Storage denial/quota errors and unsaved-page-close warning.
- [ ] PWA offline reload (Phase 3; not implemented).
- [ ] Actual NFC/serial/write interruption (Phases 5–6; not implemented).

## Acceptance status

Phase 1 core engine/save acceptance is automated and passing. The playable UI is implemented but awaits real browser acceptance. Mandatory scan-once tests that depend on online play, a true best-of series, durable physical recovery records or real hardware remain future milestone checks, not passed by the mock tests.

## Grand Duel update — 0.2.0

Executed node --test tests/*.test.cjs: 21 passed, 0 failed. Includes 135 complete seeded AI pairings within tests and three lightweight DOM-contract integration tests. Separate 900-match tuning sample is recorded in GRAND_DUEL.md. Syntax checks pass. Browser rendering and real hardware remain unverified; DOM contract tests are not browser tests.

## Blank artwork and responsive checks

All 21 automated tests pass after blanking the artwork. In headless Microsoft Edge 158 on Windows, the game passed checks at 320, 390, 768, 1024, and 1440 CSS pixels. At each width, both cast and duel cards rendered blank artwork frames. The check changed the rival, completed a local duel, and saved progress in browser storage. The cast, duel, results, collection, portal, and rules screens fit without horizontal scrolling. The Strike button measured at least 44 CSS pixels high.

These checks use viewport sizes in one browser engine. Safari, Firefox, real touch input, and physical phones and tablets still need direct testing.

## Opening coin toss

All 22 automated tests pass. The opening coin test covers both sides of the 50/50 cutoff and checks that the first move passes control to the other player. The UI tests cover a fresh toss on rematch and a computer opponent taking the opening turn. Headless Edge confirmed both outcomes, completed duels and rematches at viewport widths from 320 to 1440 pixels, and displayed the result with animation disabled at 320 pixels.

## Duel playback speed

All 24 automated tests pass. The new tests cover both sets of timings, duplicate input during a reveal, turning motion off during a toss, and abandoning during a roll. Headless Edge rendered the two-sided coin, confirmed that the D20 canvas changed frames, and checked that the combat result matched the engine roll. The 320 and 768 pixel viewports ran at 2× and the 1440 pixel viewport ran at normal speed. All three checked combat feedback, immediate resolution with motion off, and horizontal fit.

## Summoning Portal and longer normal-speed effects

All 28 automated tests passed. Headless Edge exercised simulator loading, phone scan and cancellation, USB connection, scan, verified save, disconnect, and playing a scanned character after disconnect at 320, 768, and 1440 CSS pixels. Phone and USB flows used simulated device APIs. The 390 pixel run checked the real browser’s unavailable-NFC fallback. The three gameplay viewport runs verified the current coin and die timings and the motion-off path. No physical hardware was attached during testing.

## Standard ACS ACR122 reader

Windows PnP listed a started ACS ACR122 smart-card reader and no serial ports. The native helper compiled and passed four parser checks under Windows PowerShell and PowerShell 7. A live call to the Windows smart-card service returned access denied in the coding session. The hardware read itself still needs verification from a normal Windows PowerShell session with a prepared tag.
