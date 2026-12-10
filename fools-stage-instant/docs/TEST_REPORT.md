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

- [ ] Open index.html in Chrome/Edge; confirm no startup errors and complete an AI match.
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
