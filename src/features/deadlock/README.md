# Deadlock breakpoint planner

Open `/#/tools/deadlock`. Choose a hero, click shop items, and optionally queue
ability unlocks and tiers to align purchases with power spikes. The build timeline supports
minimum soul requirements, saving checkpoints, reordering, removal, and selling.
Select any checkpoint to inspect its level, earned/unspent AP, ability tiers,
owned items, investment bonuses, and baseline hero stats. Builds stay in browser
local storage automatically, including purchase order and ability priorities.

The ability table follows the game's point-order layout: abilities run down the
left and all 16 choices (four unlocks plus twelve upgrades) run across the top.
Click **+** in the next column to queue an unlock or upgrade. A **◇ Unlock**
marker uses a separate unlock point; numbered markers cost 1/2/5 AP. The ultimate
can be queued after the other three abilities are unlocked in the plan. Unlock
order and upgrade priority run independently: choosing all four unlocks first
still spends your first AP on the first queued upgrade as soon as its ability
is unlocked. Upgrades retain their chosen priority and wait for enough AP or
their own ability unlock. Unlock points continue to be used independently.
The table automatically sorts choices by their earliest achievable soul level.

The souls/level footer shows each choice's earliest breakpoint, and green markers
indicate choices reached at the current preview. Click a filled marker to undo
that choice **and every later choice**. Click the ability icon/name to inspect
bonuses, queue more levels, or review scaled values. Unallocated unlock points
and AP remain visible. Saved builds retain their unlock and upgrade priorities and use the
same automatic scheduling when loaded.

The illustrated shop places its four price tiers in a **2×2 grid** beside the
purchase timeline, with five compact items per row in each tier and Weapon, Vitality and
Spirit tabs. Both panels share a height and scroll with the page. Search covers all
categories. Each item previews the level and unspent AP after buying it at the
end of the build. On phones, Shop and Plan tabs keep both views usable, and shop
tiers stack vertically.

The character card's **Souls earned** slider previews the build cumulatively from
0 to its last timeline event. It defaults to the end and follows
new purchases while there. Scrubbing earlier pins the preview at that soul total
while editing. The preview includes purchases at or before that total, plus
levels and ability points earned while farming between purchases. All purchases
at the same soul total are included; click an individual timeline item to inspect
that exact step instead. Health, spirit, bullet damage, ammo and investment totals
appear in the character card. **Stats & inventory** opens the full breakdown and
selling controls. The lower panel contains build settings.

Each ability unlock, tier, purchase and category bonus change gets its own
sequential timeline event with its soul total. Abilities appear before purchases
at the same soul count; investment changes follow the purchase, including bonus
decreases from sales. Starting unlocks appear at 0 souls. Saving and sale steps
use checkpoint labels.

After buying **Golden Goose Egg**, choose **Plan egg pop** in the timeline or
inventory. New pops default to a **1,200-soul payout**, currently a **10-minute
hold**. The initial hold derives from the loaded base value, growth and tick rate;
later placement can yield more. Drag the pop among purchases and edit its minimum hold time.
Each pop shows **Held 5:00 · expects 5,000 souls farmed**, its payout and how much
advances levels. Build settings contains an estimated farm rate (default 1,000
souls/min); this is a planning assumption, not a measured player average. Moving
the event or changing the rate recalculates the estimate. A minimum hold adds
both elapsed time and expected farming, so a long hold cannot occur without its
corresponding income. Estimates assume the hero stays alive throughout.

Popping consumes the egg, removes its owned-item stats and Spirit investment,
and adds its payout to the wallet. Accrued income advances levels at the pop;
ability milestones caused by that payout follow the pop and precede subsequent
purchases. The slider treats the payout as one event rather than partial income;
arrow keys can cross that boundary. The initial 400 souls' XP treatment is
**not client-verified**: the default treats it as a refund, with an option in pop
settings to also count it toward levels. Random permanent buffs are excluded.
Trophy Collector details and timeline explain that its passive income advances
levels; include that income in the estimated farm rate. No stacks or kills are
invented, and buying it adds no immediate XP.

Drag a purchase to a gap or above/below another item to reorder it. Its old delay
is cleared and the build recalculates its earliest affordable timing, recipe
credits, wallet, levels, skills and investment bonuses. Drop on an ability card
to align to that milestone's soul total; upcoming planned spikes also appear as
drop targets while moving an item. A milestone is a minimum: buying still waits
until sufficient funds are available. Saving checkpoints keep their own soul
target when reordered. Dropping back in the same place preserves an item's
existing timing. Editing/resetting the build cancels an active move.

On phones, use the grip handle to drag while the rest of the timeline remains
scrollable. The same handle supports **Space** to pick up, **arrow keys** to select
a position or milestone, **Enter** to drop, and **Escape** to cancel. Selecting a
purchase still inspects its full checkpoint above; recipe replacements and AP
remaining are available in its hover description.

The planner includes the heroes marked released and enabled in its pinned Valve
game files, and standard-mode tier 1–4 items. It uses each hero's own progression,
stat growth, spirit scaling, and category investment tables. No API key or server
is required, and the calculation snapshot does not change during a session.

## Data and maintenance

Valve's [public Steam Web API catalog](https://api.steampowered.com/ISteamWebAPIUtil/GetSupportedAPIList/v1/)
did not expose a Deadlock/Citadel game-data interface when checked on 2026-10-10.
The community assets service at `assets.deadlock-api.com` was unreachable during
implementation. The importer instead uses extracted Valve definitions from
[SteamTracking/GameTracking-Deadlock](https://github.com/SteamTracking/GameTracking-Deadlock).
This is a community mirror of Valve files, not a Valve-operated API. It can lag
the game, and native game code is not fully described by the extracted data.

```bash
npm run data:deadlock -- --check
npm run data:deadlock
python3 -m unittest discover -s tests -p deadlock_importer_test.py
npm run build
npx playwright test tests/deadlock.spec.mjs tests/home.spec.mjs
```

The refresh resolves one Git commit, fetches every file at that revision, validates
catalog completeness, references, recipes, level/AP/unlock budgets and investment
curves, then writes the snapshot atomically. Network or validation failure retains
the previous snapshot. The standard shop excludes non-purchasable grants and
seasonal Christmas Broker offers, which can also carry normal item tiers.
Missing names or unknown categories on regular items still block a refresh.
Numeric changes refresh automatically. Formula signatures
compare ability identities, scaling functions/stat dependencies, upgrade operations,
ability units, passive stat mappings, Golden Goose Egg and Trophy Collector income, hero scaling
dependencies and shared rules. Structural changes
retain the previous snapshot and write a candidate, both signatures and a change
report to `.context/deadlock/`. A refresh does not publish the website.

Review the actual candidate diff and update the calculation code/tests as needed.
After that review, explicitly promote with a recorded reason:

```bash
npm run data:deadlock -- --revision FULL_40_CHARACTER_COMMIT --accept-mechanics "Reviewed the formula changes; updated the engine and tests"
```

Unknown ability scale functions are withheld from numeric results even after
promotion. Changes to hardcoded mechanics below require reviewing the game client,
patch notes and engine; a schema guard cannot detect a native-only behavior change.

`--revision SHA` pins a source revision. `--offline DIRECTORY --revision SHA` reads
previously fetched files without networking. Downloads live in the ignored
`.tools/deadlock-cache/SHA/` directory. `--output PATH` selects another snapshot;
`--report-directory PATH` selects a location for generated review artifacts.

The daily release workflow in `.github/workflows/site-release.yml` refreshes game
data, rematches bundled artwork, and runs importer tests, a production build, and
planner and homepage browser tests. It saves review artifacts for one day and
publishes validated snapshots through GitHub Pages. If the importer flags a
structural change or a candidate fails regression tests, the live site continues
to serve the last validated snapshot. Check the Actions summary and
`game-data-review/status.json` for review or feed failures.

## Calculation scope

See [mechanics and evidence](MECHANICS.md) for formulas, source fields and review
boundaries. Health, spirit power, bullet damage and ammo are baseline estimates
from stat boons, applicable always-on item properties and investment bonuses.
Hero-specific spirit-to-stat contributions are shown separately. Linear ability
properties include supported additive upgrades and explicit spirit/stat factors.
Other functions show the source base with scaling excluded.

This is a purchase/ability breakpoint planner, not a combat damage simulator.
Target defenses, item procs, conditional passives, activated effects, permanent
pickups/stacks, enhanced/corrupted items, and imbues are not simulated. Source
properties remain available in item details without pretending these effects are
always active. The inventory limit is 12; objective-dependent slot availability
is not inferred from a soul total.

## Artwork

Hero portraits, ability glyphs and all current shop item illustrations are bundled
locally in `public/images/deadlock/`, so browsing a build needs no live image API.
They come from [Deadlock Open Assets](https://github.com/0xThiagoAmaral/deadlock-open-assets/tree/26717892fd7e6b78f3e75a41f3ad5eea494b456d),
an archive of extracted Valve artwork. `src/data/deadlock-art.json` records the art
revision, matching game revision, paths, SHA-256 hashes and unavailable images.
Six heroes (Baba, Deadman Danny, Nurse Harrow, Rat King, Solomon, and Violet)
use labeled portrait and ability art fallbacks in the pinned artwork archive.

After a game-data refresh, run `npm run data:deadlock-art`. It maps item/ability
images from the pinned Valve definitions and reuses verified local files. It
validates PNG downloads, replaces the manifest after successful downloads, and
cleans up only files previously managed by that manifest. To review a newer art
archive, pass `-- --revision FULL_40_CHARACTER_COMMIT`. New unavailable art uses
the same stable UI fallback. Download caches and generated files stay inside the
project; no global packages or game installations are required.

Game names, definitions and artwork belong to Valve. The archive's tooling
license does not change ownership of the game artwork. This tool and the source
mirrors are not affiliated with Valve.
