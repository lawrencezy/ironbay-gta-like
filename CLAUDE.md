# Working in this repository

铁湾 Iron Bay: an original GTA-like open-world game in one HTML file, for phones (landscape) and desktop browsers.
Live at https://lawrencezy.github.io/ironbay-gta-like/. The owner reads on a phone: reply in Chinese, briefly.

- **Build**: `node build.js` concatenates `src/NN_*.js` in number order into an IIFE inside `src/shell.html` -> `dist/index.html`
  (`dist/` is not committed). Module map: README.md -> 开发.
- **Test** (Playwright + Chrome with SwiftShader, `cd test`): `smoke.py` after any change; `story.py`, `missions.py`, `extras.py`,
  `combat.py`, `fight.py` (the gang fights played for real) when missions, jobs, combat or the economy change; `drive.py <model>` prints handling numbers; `views.py` / `ui.py` take screenshots
  into `test/out/` - look at them. Tests drive the game through `window.__ib` (exported at the end of `src/90_main.js`) with
  `window.__NOLOOP=true`; keep those hooks working.
- **Real GPU / phone check**: the owner's Mac through lawrencezy/win-ai-2 (skill win-ai-devbox): attach `dist/index.html`, serve
  it with `http.server`, open it in headless Chrome (`channel='chrome'`, `--use-angle=metal`), measure frames with
  requestAnimationFrame. Sound: record `__ib.AU.out` with MediaRecorder and run win-ai-2's `examples/listen/run.py` on it.
- **Deploy**: `.github/workflows/pages.yml` builds and publishes on push to `main` - but a push from a Claude session does not
  start it (measured 2026-12-12). After pushing game changes, start it yourself:
  `gh api -X POST repos/lawrencezy/ironbay-gta-like/actions/workflows/pages.yml/dispatches -f ref=main`, then wait for
  `gh api repos/lawrencezy/ironbay-gta-like/actions/runs --jq '.workflow_runs[0].conclusion'` to say `success`.
- **Versions**: `CHANGELOG.md`, `VER` in `src/00_core.js`, and a branch `version/<x.y.z>` per release (sessions cannot push tags).
- **Originality**: "GTA" appears only to describe the genre (repo name, descriptions). No Rockstar/Take-Two names, logos,
  characters, story, music, map or signature UI (star wanted level, WASTED/BUSTED screens). Signs and ads use invented brands.
