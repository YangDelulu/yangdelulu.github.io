# Yang Lu's website

A personal website built with React, TypeScript, and Vite, hosted on GitHub Pages
at https://yangdelulu.github.io/.

It includes a portfolio, twelve browser-based tools, and a story reader for Destiny
and Arknights. The reader combines chapter navigation, optional side stories,
character portraits, image galleries, dialogue, and source links.

## Development

Use Node.js 22.12 or newer. Clone the source and install dependencies locally:

```bash
git clone https://github.com/YangDelulu/yangdelulu.github.io.git
cd yangdelulu.github.io
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. Routes use hash navigation; the story library is at
`/#/stories`. Stop the development server with Ctrl+C.

The Braille art generator at `/#/tools/braille-art` converts images to six-dot
Unicode text in the browser. Adjust the width, copy the result or save a text file.

The Dota 2 item calculator is at `/#/tools/dota`. It compares single-target attack
DPS and marginal DPS per gold, including inventory upgrades and hero attack effects.
All heroes have configurable burst comparisons alongside right-click DPS, with
explicit spell timing, cooldowns, charges and item efficiency. Unsupported effects
are marked and excluded from reliable burst rankings.
See [calculator scope and data updates](src/features/dota/README.md).

The Deadlock breakpoint planner is at `/#/tools/deadlock`. Plan item purchases
alongside soul levels and ability upgrades, including hero stat growth and
category investment bonuses. It supports saving checkpoints, purchase delays,
dragging, selling, and automatic browser saving. Its illustrated shop and numbered
ability grid show purchase/upgrade overlap; purchases can align directly to a
planned ability breakpoint. A soul slider previews cumulative hero stats at the
top of the planner. Draggable egg pops show estimated hold time, expected farming,
payout and investment removal. See
[planner scope and data updates](src/features/deadlock/README.md).

Campaign Rush covers all ten Path of Exile acts at `/#/tools/poe1` and all
six Path of Exile 2 acts at `/#/tools/poe2`. The map and walkthrough share
progress for each game in this browser. Select a marker for instructions,
right-click to toggle it, or check the step in the walkthrough. Follow the
highlighted route to the next numbered objective. A ↩ indicates a return
to a waypoint, junction or hub.

Numbered steps include story objectives, permanent bonuses and essential
unlocks. Trials, Faustus, Lilly, Renly’s bench and Ange stay on the route
in Rush mode. Blue + detours such as the first hideout and Quicksilver
Flask never affect completion. Rush mode hides them and keeps their checks.
If an unlock is already available, mark it done.

For PoE1 Act 2, pick a reward before fighting. The guide tracks each
encounter and counts only the amulets needed for that choice. Mark
**Apex received** after the hand-in to complete one step. Uncheck it to
correct the plan. Check the patch shown on each page before following
its route.

## Verification

```bash
npm run build
npm run lint
PLAYWRIGHT_BROWSERS_PATH="$PWD/.tools/playwright" npx playwright install chromium
npm test
```

Browser tests build the site and start a temporary preview on port 4173. That port
must be available. Test output is written to `test-results/`.

To inspect the production build locally:

```bash
npm run preview -- --host 127.0.0.1
```

## Project layout

- `src/pages/`: portfolio and browser tools.
- `src/features/stories/`: shared story reader and collection routes.
- `src/features/dota/`: Dota 2 calculator, combat model, and effect coverage checks.
- `src/features/deadlock/`: purchase/ability breakpoint planner and game-data rules.
- `scripts/`: repeatable data imports; Dota refresh uses Python 3's standard library.
- `src/content/`: story manuscripts, references, and credited media metadata.
- `src/components/`, `src/hooks/`, `src/lib/`: shared UI and supporting logic.
- `public/`: static images copied into the build.
- `tests/`: browser and logic checks.

## Deployment and attribution

GitHub Pages serves the build produced by the
[release workflow](.github/workflows/site-release.yml). The workflow runs daily
and can be dispatched manually. It always builds from `site-release`, the
approved source for the live site. Regular development pushes to `main` leave
the live site on the approved source.

For each game, the workflow fetches, audits, and tests changed data independently.
It keeps the last validated snapshot if a source is unavailable, mechanics
need review, or a candidate fails the checks. Open the latest Actions run
summary and check its warnings even if deployment succeeded. The one-day
`game-data-review` artifact contains `status.json`, per-game reports and the
list of legacy heroes and limited items. States are `updated`, `unchanged`,
`review` or `error`. A patch can change without a version bump.

The site shows the saved version, date and calculation limits. Job results
and review notes stay out of the site bundle. Actions logs and artifacts
follow the public repository’s access settings. Keep confidential notes local.

Validated snapshots are committed to `site-release`. For a source release,
merge the current `site-release` into the revision you have approved for
publication, test it, and fast-forward `site-release` to that revision. To
retry the current release, run **Refresh game data and publish site** under
GitHub Actions. The legacy `gh-pages` branch remains available as a rollback
source in GitHub Pages settings.

The workflow uses standard GitHub-hosted runners only while this repository is
public. It needs no external API keys or paid hosting. Reports and the Pages
upload expire after one day.

Story summaries link their sources. Game stories, characters, and externally
hosted artwork belong to their respective creators. Media metadata records
credits and usage limitations; public availability does not grant a reuse license.

Dependencies, browser binaries, caches, build output, and test results remain
project-local and are excluded from Git.
