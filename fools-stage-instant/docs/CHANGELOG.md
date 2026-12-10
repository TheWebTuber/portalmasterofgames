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

## 0.2.0 — The Grand Duel

Updated data.js, engine.js and ui.js for nine signature skills, tactical AI, shared hit previews and richer battle feedback. Updated index.html and added grand-duel.css plus three original SVG portraits. Added duel.test.cjs and ui.test.cjs; updated the healing cooldown assertion in game.test.cjs. Version bumped in package.json. Digital saves and reader modules are unchanged. See GRAND_DUEL.md for rules, balance and limitations.
