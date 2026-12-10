# Changes

## 0.1.0 — Phase 1 implementation pass

- Added `index.html` and `src/style.css`: fantasy card interface, navigation, responsive layouts and motion controls.
- Added `src/data.js`: starter definitions, action rules and configurable balance.
- Added `src/engine.js`: shared pure dice/combat state machine and AI action selection.
- Added `src/characters.js`: validated portable saves, working copies and progression.
- Added `src/reader.js`: explicit simulated reader operations and verified-save conflict/retry logic.
- Added `src/ui.js`: game flows, local persistence, JSON portability and simulator controls.
- Added `tests/game.test.cjs` and `package.json`: dependency-free tests and syntax-check commands.
- Added README, architecture, phased roadmap/checklist, test report and unchanged master specification.

All files are new under `outputs/fools-stage-instant`; no existing project was modified. No artwork was borrowed, hardware used, service deployed or port exposed. See test report for actual verification and pending manual checks.
