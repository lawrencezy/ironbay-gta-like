# Working in this repository

铁湾 Iron Bay: an original open-world city crime game in one HTML file, for phones (landscape) and desktop browsers.
Live at https://lawrencezy.github.io/ironbay-gta-like/. The owner reads on a phone: reply in Chinese, briefly.

**Work in progress: the v0.6 visual upgrade. Read `HANDOFF.md` first** - the goal, the working rules (branch `dev`, small
commits pushed often, release to `main` by stage), the technical notes and the ordered task list. Update its log before you stop.

- **Build**: `node build.js` concatenates `src/NN_*.js` in number order into an IIFE inside `src/shell.html` -> `dist/index.html`
  (`dist/` is not committed). Module map: README.md -> 开发.
- **Test** (Playwright + Chrome with SwiftShader, `cd test`): `smoke.py` after any change; `./all.sh` runs the thirteen scripts and
  prints ok / FAIL for each (about five minutes); `story.py`, `missions.py`, `extras.py`,
  `combat.py`, `combat2.py`, `fight.py` (the gang fights played for real), `gunfeel.py` (what a shot looks and sounds like, how hard the story fights are), `fun.py`, `cars.py`, `life.py` when their area changes; `drive.py <model>` prints handling numbers; `views.py` / `ui.py` take screenshots
  into `test/out/` - look at them; `carview.py <model>`, `pedview.py` and `cam.py <name> x,y,z,tx,ty,tz` show a vehicle, the people
  and any view of the city (options in each file's first lines). Tests drive the game through `window.__ib` (exported at the end of `src/90_main.js`) with
  `window.__NOLOOP=true`; keep those hooks working.
- **Real GPU / phone check**: the owner's Mac through lawrencezy/win-ai-2 (skill win-ai-devbox; read that repository's
  `CLAUDE.md` first). One job does it: in the win-ai-2 clone, `export RELAY_BY=ironbay` and
  `python relay/ctl.py run <here>/test/realgpu.job.json --attach <here>/dist/index.html <here>/test/realgpu.py --timeout 900 --get`.
  `test/realgpu.py` plays four scenes at the three quality levels and on a phone-sized screen in headless Chrome on the real card
  and ends with `REALGPU OK` or the reasons; `ctl.py show <id> --step 1` prints the frame rates, the pictures land in `.relay-ctl/<id>/`.
  Give it a second build as one more argument of the step to compare two versions. Safari's engine on an iPhone-sized touch screen: `test/webkit.py` (its first lines say how). Sound: record `__ib.AU.out` with MediaRecorder and run win-ai-2's `examples/listen/run.py` on it.
- **Deploy**: `.github/workflows/pages.yml` builds and publishes on push to `main` - but a push from a Claude session does not
  start it (measured 2026-12-12). After pushing game changes, start it yourself:
  `gh api -X POST repos/lawrencezy/ironbay-gta-like/actions/workflows/pages.yml/dispatches -f ref=main`, then wait for
  `gh api repos/lawrencezy/ironbay-gta-like/actions/runs --jq '.workflow_runs[0].conclusion'` to say `success`.
- **The city must not move**: it is generated from seeded random numbers (`R0`, `DT`); one call more or fewer in the
  generators shifts every later building and prop and breaks missions, saves and tests. `smoke.py` compares `__ib.worldSig()`.
- **Meshes** (v0.6): besides cubes the renderer draws procedural meshes with the same instance format - `src/12_mesh.js`
  (`Geo`, `meshBatch`, `staticMesh`), vehicles in `src/34_carmesh.js` (`CARSPEC`), materials `M.CAR` / `M.SOFT` in `src/10_gl.js`.
- **Feature modules** plug in through `HOOKS` in `src/00_core.js` (step, draw, hud, ctx, reset, map, ib) and keep their own
  saved data with `kv(name)` / `kvSet(name,obj)`; parallel work in separate worktrees merged cleanly this way (v0.5).
- **Versions**: `CHANGELOG.md`, `VER` in `src/00_core.js`, and a branch `version/<x.y.z>` per release (sessions cannot push tags).
- **Originality**: no other company's game names, trademarks or logos anywhere (repo, page text, README, game). No
  characters, story, music, map or signature UI (star wanted level, WASTED/BUSTED screens). Signs and ads use invented brands.
