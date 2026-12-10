# The Grand Duel — 0.2.0

## Playable scope

One polished duel loop: choose two characters, play AI/training or hot-seat, see rolls and effects, finish, earn XP, rematch or choose a new cast, then explicitly save/export. Existing schema-1 saves remain valid. No storage or reader architecture was changed.

## Character identities

| Character | Approach | Signature decisions |
|---|---|---|
| Alias | Protect and retaliate | Wolf’s bite restores up to 2 HP on a hit. Sentinel’s oath halves one hit and returns 3 damage. Last wolf gains 6 damage at half HP or below. |
| Corvin | Prepare and reposition | Survey grants 4 accuracy and 4 damage to the next attack attempt. Planned shot gains 3 accuracy. Emergency route restores 6 HP and grants 4 evasion until the next own turn. |
| Bonak | Build and release | Gather gains 2 shards (cap 3) and 1 energy. Fracture consumes shards for 3 extra damage each. Prismatic ward absorbs 8 damage without stacking. |

Everyone retains Strike, Defend, Second wind and Recover. Signature actions are exclusive to the corresponding character. Second wind has a four-turn cooldown. Full rules and values live in `src/data.js`; ability descriptions appear directly on action cards.

Focus and shards are consumed on an attack attempt, including a miss. Guard, retaliation and evasion expire at the beginning of the owner's next turn. A missed attack does not trigger retaliation. Retaliation triggers on a landed attack even when a barrier absorbs its damage. Barrier damage is absorbed after guard. Retaliation resolves before life drain; a knocked-out attacker is not revived by drain. Simultaneous knockout is a draw. Shields, focus and shards last only within the match. Critical hits double attack damage, not healing or retaliation.

## Presentation

Midnight/plum theater palette, gold framing, original local SVG concept illustrations, arched collectible cards, character strategy summaries, energy pips and text-labeled status chips. Active battle hides the casting area and hero to focus on the duel. The two most recent actions remain visible, including D20, accuracy, target difficulty, damage die, damage/healing and critical results. The engine supplies the hit-chance preview used by UI and resolution alike, correcting the old UI's subtraction of defense.

Animations are short and do not gate actions or engine progression. System reduced motion and the explicit effects toggle suppress motion. AI has a short fixed thinking delay; it uses the same legal-action checks and rules as players. There is no sound/autoplay requirement, external font, downloaded framework or remotely loaded art.

Illustrations are code-authored vector concepts, not final approved character canon. The website contains existing card/art image files, but no verified mapping or permission metadata tied them to these three characters, so they were not repurposed. No other site section was edited.

## Verification

21 automated tests pass: original digital/save/scan-once cases, new abilities/status expiry/retaliation/preview checks, all AI pairings, and DOM-contract flow tests for completion, rematch, local saving and simulated scan/disconnect/play. DOM-contract tests are not browser rendering tests.

300 deterministic AI matches per distinct pairing (seeds 1–300):

| Pair | First wins | Second wins | Draws | Mean actions |
|---|---:|---:|---:|---:|
| Alias / Corvin | 170 | 130 | 0 | 25.4 |
| Alias / Bonak | 159 | 139 | 2 | 29.0 |
| Corvin / Bonak | 176 | 123 | 1 | 16.5 |

These are heuristic-AI comparisons, not evidence of human balance or fun. Human pacing, mobile layout, actual rendering, focus behavior and sensory feedback still need browser playtesting. A previous local-file browser automation attempt was policy-blocked; no bypass was used for this pass.

## Next milestone

Playtest this specific duel before adding more systems. Collect observations about readable abilities, useful defensive turns, enjoyable combinations and match length. Then tune the three kits and approve/replace concept art. Talent trees, workshop, printing, online play, PWA and real hardware remain independent later phases.
