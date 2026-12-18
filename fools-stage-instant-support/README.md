# Fool’s Stage Instant

A local-first fantasy card duel prototype. Pick Alias, Corvin or Bonak, play a dice-driven match, earn XP and take your character away as JSON. Working title supplied by the user; configurable in `src/data.js` (static HTML branding should be updated alongside it).

## Grand Duel update — 0.2.0

Three signature abilities per character, blank artwork frames, a theater battle interface, accurate hit previews, status indicators and recent dice results. See [Grand Duel design and verification](docs/GRAND_DUEL.md).

## Play

Open [Fool’s Stage Instant](https://pmog.creatorpromote.com/fools-stage-instant) online or open `../fools-stage-instant.html` directly from the repository. Keep the `fools-stage-instant-support` folder beside the HTML file. The game uses classic scripts and needs no install or build step. Browser storage behavior varies when opening the file directly. Export JSON to keep a portable backup.

1. Select two distinct characters in **The stage**.
2. Choose AI, passive training, or two-player local mode and **Raise the curtain**.
3. Use actions until a character reaches zero HP. AI moves automatically; local players alternate on one device.
4. Open **My characters** to save locally or export a portable character JSON.
5. Local saves are loaded only when requested. Creating/importing characters never uploads anything.

To test the scan-once workflow: open **Portal simulator**, connect, present a tag and choose **Load once**. Remove the tag, disconnect the simulator, and play. To save pending XP, reconnect, present the same tag and choose **Save to simulated tag** in My characters. Simulation is in memory only; no physical NFC or serial access exists yet.

## Try a Private Duel

Select **Private Duel** on the PMOG game page to open the [hosted game](https://fools-stage-instant-online.creatorpromote.com/). On the hosted page, **Private Duel** opens the room lobby. The hosted server serves the game at its root and redirects older `/fools-stage-instant` and `/fools-stage-instant.html` links there. Existing links keep their invite code in the browser.

To take a character along, open **My characters** on PMOG and click **Play online** on their card. The online lobby opens in a new tab with that character selected. The two tabs pass the character snapshot directly, and the online lobby keeps a newer local save for the same character when available. Choose **Save locally** on the online site after the duel to keep its progress there. A handoff from an NFC character loads a digital snapshot. Writing to a physical tag still requires an explicit save from a scanned character.

From the repository root, run `node fools-stage-instant-support/server/index.cjs` with Node.js 24 and open [the local game](http://127.0.0.1:8787/). Open **Private Duel**, choose a character, and create a room. Send the code or copy the link into a second browser tab on the same machine. The guest chooses a character and presses **Join duel**. A successful join uses up the invite, and unused invites expire after ten minutes.

The room server generates rolls and validates turns. The browser checks for turns using short HTTP requests. Each player receives a separate session token for rejoining from the same tab after a refresh. This preview listens on the loopback address by default. AI and hot-seat play still work when the server is unavailable.

### Host Private Duel for friends

The Node server can host both the game and its rooms at one HTTPS address. On [Render](https://render.com/docs/web-services), create a **Web Service** from this repository after pushing the changes. Choose **Node**, select the **Free** plan, and leave **Root Directory** blank to use the repository root.

| Render setting | Value |
|---|---|
| Build Command | `node --test fools-stage-instant-support/tests/*.test.cjs` |
| Start Command | `node fools-stage-instant-support/server/index.cjs` |
| Health Check Path | `/healthz` |

Render supplies the public HTTPS URL and port. Open the `onrender.com` address, create a room, and copy the invite from that page. Friends can join using the public link from home. A server restart clears active rooms. Render's Free plan can take roughly a minute to wake after fifteen minutes without traffic. [Render Free limits](https://render.com/docs/free)

To use the existing GitHub Pages game as the front end later, set the `fsi-room-server` meta tag in `fools-stage-instant.html` to the room server's HTTPS origin. Add `https://pmog.creatorpromote.com` to the server's `ALLOWED_ORIGINS`. Deployments on other hosts should set `HOST`, `PORT`, and the HTTPS origins explicitly.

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

The prototype includes temporary private rooms for local testing. Real artwork, talent and build editing, collection tools, best-of series, offline installation, public matchmaking, ownership transfer, recovery envelopes and production hardware work are later milestones. No permanent wins or losses are saved. AI and training award XP only to the human seat. Local play rewards both characters, and online players earn XP for their own character.

Next: playtest the Grand Duel on desktop and phone, tune the kits and approve character artwork, then Phase 2 customization and printable cards. See [roadmap/checklist](docs/ROADMAP.md), [architecture](docs/ARCHITECTURE.md), [test report](docs/TEST_REPORT.md), [changes](docs/CHANGELOG.md), and the unchanged [master specification](docs/MASTER_SPEC.md).
