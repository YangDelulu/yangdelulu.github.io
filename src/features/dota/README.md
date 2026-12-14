# Dota 2 item calculator

Open `/#/tools/dota` to select a hero and level, equip six items, enable supported
buffs, and compare purchases by added DPS per 1,000 additional gold. Purchases
consume owned recipe components, including subcomponents and alternate recipes.
Free combinations remain available. The shop's Equip action adds the complete
item directly; clicking a comparison row (including its name/icon or numeric
cells) performs a recipe-aware purchase/upgrade. The row’s ⓘ button opens details.
Buff toggles, the Treads attribute badge, and Desolator inputs do not purchase.
The item-name purchase button supports keyboard activation.

Supported item buffs default to on for comparisons during their active window.
DPS and gold efficiency exclude their cooldown downtime; on-hit proc cooldowns
(such as Witch Blade’s poison) still apply where modeled. This distinction is
shown beside the results, in the shop, and in item details. Buffs come
with individual toggles in purchase rows, shop cards, and inventory slots. Purchases copy the preview state; subsequent preview changes
leave equipped items alone. Click the Power Treads attribute badge (or its equipped inventory icon) to cycle
Strength, Agility, and Intelligence, with matching Valve icons. Desolator's
Soul Stealer bonus damage defaults to +12 and can be edited beside the item, up to
the snapshot cap.
Finite active-item buttons show **On/Off | duration | uptime%**. Uptime is the
buff duration divided by its effective cooldown, capped at 100%; it describes
availability and never scales the displayed DPS. Cooldown reduction applies.
Maintained effects such as Armlet/Radiance say Toggle; instant Dagon shows its
cooldown. Inventory icons keep the same information in their tooltips.
The DPS card shows the shortest selected buff window and names the limiting buff.
Attack-charge limits can shorten a window. Fresh buffs/stacks are assumed; expiry
refreshes and unknown timing are identified rather than assigned a made-up duration.

Item details open in a floating side popup (bottom popup on mobile), preserving
the list position. They show cost, labeled passive stats with units, selected item
state, and ability descriptions populated from snapshot values. Conditional bonuses
are separate from equipped stats, and calculator coverage is identified below them.
Close with Escape, the close button, or an outside click.
Echo Strike and Bash details distinguish passive cooldowns from upgraded item
actives, including which timers accept cooldown reduction. Marci's Unleash uses
flurries and recovery for sustained DPS; its discrete burst and cooldown-sensitive
item interactions remain explicitly unranked. Echo Sabre/Harpoon's temporary
attack speed is unmodeled. Witch Blade/Parasma with clustered attacks also
withhold rankings. See [reviewed mechanics](MECHANICS.md#marci-unleash-and-item-cooldowns).
Blessing, Aghanim’s Shard, and consumed Moon Shard have three always-visible icon
toggles below inventory; they do not occupy any of the six slots.
Scepter/Shard shop rows also show modeled upgrade-buff toggles, such as Lina's
Flame Cloak and Laguna supercharge. They default on and share the hero control's
setting, with compact copies on equipped Scepters and consumed-upgrade icons.
Selections can be made before purchase, but effects require upgrade ownership
and applicable hero levels. Passive upgrades remain automatic; buffs requiring
stacks or other scenario inputs still use those hero controls.

Shard is a consumable purchase in both shop views: it spends its listed cost,
enables Shard ownership without taking a slot, and disappears from comparisons
once owned. Its row compares both attack and supported burst effects. The All
items view uses **Consume** rather than Equip. Buff toggles and ownership buttons
are independent. Lina's supercharge toggle describes starting/held supercharge;
casting Laguna in her burst can also grant it, even with that starting buff off.

Attribute bonus is shown as seven orbs, each adding +2 to all attributes. A standard
skill build fills them at levels 15, 16, 17, 19, 20, 21, and 22 after prioritizing
ability ranks. Since patch 7.40, talents use separate points and do not reduce the
ability/attribute budget. Click orbs to allocate earlier within the level cap;
automatic points form the minimum, and early allocations are not added twice.
Automatic allocation counts the hero’s learnable skill ranks, merging linked
buttons such as Morphling’s two shifts. Invoker’s bonus orb points are included;
his first automatic attribute point is at level 22. Burst rank allocation shares points with attributes and local attack skills;
talents have an independent budget. Explicit overallocations pause burst comparisons; this is still a scenario
calculator rather than a validator for every possible in-game skill build.

The **Talents** tree sits above the attribute orbs, with two choices around each
level marker and level 25 at the top. It displays all eight snapshot talents with
resolved labels. Clicking a choice switches sides within its tier; both sides are
available at levels 27/28/29/30 for the 10/15/20/25 tiers. Click again to deselect.
Lowering the level removes conflicting double selections. Greyed talents remain
selectable: they have no modeled damage change in the current scenario, which can
change with learned skills or items. Unavailable tiers are disabled. Lina's spell
and attack talents share this tree; utility choices use the same independent
talent points as damage choices.

DPS and target settings share a compact row on wide screens and stay visible while
scrolling the purchase area. Narrow screens stack them. The longer target
explanation lives under Defense guidance.
The **Skills** panel beneath that row groups burst controls, hero abilities,
and local buffs. Lina's Fiery Soul and upgrade buffs live alongside her
cast sequence; every other hero has spell controls alongside its attack controls.
Skill controls requiring Scepter/Blessing or Shard are greyed and disabled until
owned. Shop-row upgrade toggles remain available to preview a purchase.
The former buff panel below inventory is reserved for **External buffs**, marked
WIP; external buff selection is not implemented yet.

The dummy defaults to rough stage-based defenses, maximum HP and maximum MP.
The further progression of hero level or equipped gold (including consumed
upgrades) determines the estimate:

| Level | Equipped gold | Armor | Magic resistance | Maximum HP | Maximum MP |
| --- | --- | --- | --- | --- | --- |
| 1 | 0 | 3 | 25% | 600 | 300 |
| 6 | 1,500 | 6 | 27% | 1,000 | 500 |
| 12 | 5,000 | 10 | 30% | 1,600 | 750 |
| 18 | 10,000 | 16 | 33% | 2,300 | 1,000 |
| 25 | 20,000 | 23 | 36% | 3,200 | 1,400 |
| 30 | 30,000 | 28 | 40% | 4,000 | 1,800 |

Intermediate values are interpolated. These are deliberately broad heuristics,
not measured match averages or matchup predictions. Editing either defense holds
both defenses fixed. Maximum HP and MP each have an independent manual override;
all overrides survive purchases, level changes and hero changes. **Use recommended
values** restores automatic maxima and defenses while preserving current-resource
percentages. Every candidate faces the same current dummy. Equipping a purchase
can advance the automatic estimates after the comparison.

A level/gold pair cannot identify enemy defenses. The gold input is **your**
equipped item value, not enemy net worth; whichever input implies a later stage
wins, so level 18 uses 16 armor even with no equipment, and 30,000 equipped gold
uses the level-30 estimate even at low level. The anchors implicitly include
unspecified defensive equipment and are unsuitable as exact enemy stats.

For example, stat-only level-18 builds from snapshot 7.41f, with three automatic
attribute points and no defense talents or active barriers:

| Opponent and inventory | Gold | Armor | Magic resistance | HP | MP |
| --- | ---: | ---: | ---: | ---: | ---: |
| Crystal Maiden: Tranquils, Glimmer, Force, Aether Lens, Wand, Ghost | 9,485 | 10.10 | 48.01% | 1,800 | 1,576 |
| Terrorblade: AGI Treads, Manta, BKB (inactive) | 10,100 | 28.17 | 31.22% | 1,836 | 821 |
| Tidehunter: Phase Boots, Shiva's, Pipe (including its passive aura) | 9,675 | 28.75 | 48.84% | 2,186 | 734 |

These are explicit arithmetic scenarios, not observed build frequencies or match
averages. Use the actual opponent's stats for a matchup. Lower HP and higher
armor/resistance can coexist; a single uniformly increasing curve cannot capture
that difference. Natural level-one roster median resistance is 27%, so the 25%
anchor describes standard base resistance without intelligence, rather than a
median hero. See [Valve's attribute rules](https://www.dota2.com/datafeed/patchnotes?version=7.33&language=english).

Current HP and MP percentages default to 100%. Maximum, current and missing
resource damage all use these shared settings, including attack modifiers and
spells. The dummy replenishes to the selected values for every hit/tick; this is
not a depletion or kill simulation. Replenishing mana off means zero current MP,
while maximum MP remains available for effects based on maximum or missing mana.
Editing current MP enables replenishment again. Mana Break and EMP are capped by
available current mana; each modeled burn reads the held pool independently.

## Patch versions

The calculator opens on the **7.42a** shop with 26 current hero profiles and
190 shop entries. The other 101 heroes show **legacy calculation from 7.41f**
and use that patch's shop, stats, and mechanics together. The **Patch version**
menu starts a new comparison on a saved patch, and the chosen archive can be
linked with `/#/tools/dota?patch=7.41f`. See the
[7.42a mechanics review](MECHANICS.md#patch-742a-shop-and-attack-effects).

## Interpreting item efficiency

Rankings measure marginal single-target damage per additional gold for the
selected build and held buffs. They do not price farming speed, survival,
mobility, mana sustain, team utility, or the risk of losing Divine Rapier.
A high position is a damage-efficiency result, not a general build recommendation.

Desolator defaults to **+12 earned Soul Stealer damage** in addition to its
snapshot base damage; set its bonus to zero to compare a newly purchased item.
Its armor reduction improves existing physical damage as well as its own added
attack damage. High attack speed favors damage purchases over further attack
speed, especially near the cap; it does not inherently favor Desolator over
other items that add only physical damage or critical strikes. Existing hero
crits can further reduce the marginal benefit of buying another crit source.

Armor materially changes these comparisons. The automatic curve is a broad
heuristic, not calibrated match data. Use a manual value for a particular enemy,
and compare several armor values when choosing an item for multiple matchups.
The physical multiplier is `1 - 0.06 × armor / (1 + 0.06 × |armor|)`; reducing
16 armor to 10 changes the multiplier from about 0.5102 to 0.625, increasing
otherwise-identical physical damage by 22.5%. See the
[armor mechanics reference](https://liquipedia.net/dota2/Armor).

## Burst comparison

All 128 heroes have a spell catalog and burst controls across the current
and saved calculation versions. Bex & Bogg use the current catalog. See
[mechanics](MECHANICS.md) for their timing assumptions and limits. Unsupported spells default off; selecting
one explains the missing mechanic and pauses burst rankings. This is broad spell
coverage, not a claim that every ability or interaction matches the game client.

One configurable duration field accepts 0.1–120 seconds. The default fits the
selected opening combo's direct impacts and channel time. A periodic-only cast
includes its first tick; lingering damage and later recasts do not extend the
default. Unknown timing, held auras and attack-only builds fall back to 3 seconds.
The cutoff is exclusive, so a computed default reserves the next hundredth after
the last impact. The suggestion remains visible after editing. Manual duration
stays fixed through build changes; selecting another hero resets it. Candidate
purchases all use the baseline build's window and dummy defenses.

The result shows damage before the cutoff beside sustained right-click DPS. The
shop adds **+Burst**, burst-increase sorting and burst-per-gold sorting. Item
details show total burst and marginal burst per 1,000 additional gold after
consuming recipe components. On small screens DPS-per-gold is hidden to fit;
its sort remains available.

Spell cards default to the hero’s Valve ability-slot order (Lina: Dragon Slave,
Light Strike Array, Laguna Blade). The snapshot order was checked against all
127 original pinned raw hero definitions and the later Bex & Bogg definition. Select spells and arrange their cast priority. Ranks can be explicit or automatic;
unchecking a cast retains its learned rank. Automatic allocation reserves local
attack skills and attributes, then prioritizes ultimate ranks
and the displayed combo order. Shared ability ranks consume points only once.
Relevant support passives, such as Ogre's Multicast, have rank controls too.
Selected ranks exceeding the budget pause burst comparisons.

The timeline starts facing a stationary target with selected local buffs, stacks
and debuffs held active. It cancels cast backswing, includes cast points and known
travel/delays, and attacks between casts. Ready spells repeat in priority order
with cooldown talents and item reduction. Channels occupy their full duration;
charge-based abilities consume a stock and restore charges sequentially. Casts
interrupt unreleased attack windups; recovery and flying projectiles continue.
Spell damage uses its physical, magical or pure type and applicable amplification.
Periodic damage uses discrete ticks, with refresh groups and preserved tick phase
where specified. Held aura damage continues through casts.

Spell-specific inputs describe a fixed scenario: target health, existing stacks,
nearby units, projectile distance, or similar conditions. The generic timeline
does not evolve the target's health, armor or selected buff stacks as spells land.
Caster mana is unlimited; details show casting cost. Target replenishing mana is
a separate Mana Break setting. Expected crits and ordinary random attack procs
are averages, not a predicted roll sequence. Unverified short-window proc timing
is identified and pauses burst rankings rather than borrowing sustained rates.

Enabled Dagon fires at the start and repeats when ready between casts. Selected
item buffs stay active without averaging cooldown downtime. Refresher/Rearm resets,
unresolved damaging item actives and poison timing are not modeled. Many forced
attacks, summons/illusions, movement-dependent spells and feedback effects remain
explicit unsupported entries. Modeled special units such as Death Ward and Nimbus
have their own packet rules. Invoker does not schedule Invoke slot changes; selecting
more than two starting spells produces a warning. Supported right-click comparisons
remain available when only burst coverage is incomplete.

Projectile travel is a point-to-point approximation; turn time, collision radii,
dodging, status resistance and retaliation are not simulated. The right-click
number represents selected held buffs, not the exact temporary state after the
combo. This is not a kill simulation or a full combat client.

### Lina-specific state

Lina retains her dedicated timeline for Dragon Slave, Light Strike Array and Laguna
Blade. Spell hits add Fiery Soul stacks, and generated stacks expire after their
refreshed duration; selected starting stacks stay held. Shard supercharge starts
on Laguna cast and expires unless selected as a held starting buff. Flame Cloak
requires Scepter or Blessing. It fills Fiery Soul only in the 7.41f archive. Slow Burn uses separate one-second ticks for each
spell beginning one second after impact, and does not apply to Dagon. Talents are
shared with the two-sided talent tree. Automatic ranks reserve Fiery Soul and attributes
before prioritizing Laguna, Dragon Slave and Light Strike Array. Talents spend
separate points.

### Implementation

`burst.ts` owns public burst types, Lina's timeline and shared purchase comparisons.
`heroBurst.ts` schedules the remaining heroes through the `spells/` catalog.
`spellBuild.ts` resolves shared rank budgets, ownership and spell selection.
`progressionRules.ts` centralizes global progression policy; `skillOrder.ts` derives
default slots from the snapshot. `buffTiming.ts` maps controls to duration/cooldown
fields and is shared by item labels and the DPS window. `calculationData.ts` resolves
current versus coherent archived data for each hero.
`burstSchedule.ts` plans cooldowns, charges and channel occupancy; `burstWindow.ts`
resolves the suggested duration. `BurstControls.tsx` and `HeroBurstControls.tsx`
render the Skills controls and event breakdowns.

Damage, cast and upgrade values come from the pinned snapshot. Attack points and
projectile speeds for all heroes come from the same pinned raw definitions.
Adapters declare packet timing and explicit limits where raw fields are insufficient.
Lina's one-second Slow Burn tick and three-second crit-debuff rule were cross-checked
with [Lina's mechanics reference](https://liquipedia.net/dota2/Lina). Regression
fixtures verify implementation behavior, not parity with a matching game client.

## Right-click calculation scope

The target is a stationary hero-type dummy with configurable HP, MP, armor and magic
resistance, no evasion, and no retaliation. Physical attacks, supported on-hit
effects, and their poison damage contribute to the result. Buffs are held in their
selected state; spell damage, casting time, cooldown downtime of selected buffs,
illusions, other units, and neutral items are excluded.
Radiance Burn defaults on, adds snapshot `aura_damage` as magical DPS, and assumes
the dummy remains in its radius. Its item toggle controls Burn independently of
attack damage. Magic resistance and applicable spell amplification affect Burn;
attack speed, crits, and Focus Fire’s attack reduction do not. Multiple copies
provide only one burn aura. The DPS card identifies the burn contribution.
Hydra's Breath Miasma adds maximum-HP-based magical damage. Sustained DPS uses
one refreshing poison, with uptime capped by attack rate and its duration; extra
copies do not stack. Spell amplification and magic resistance apply. Burst starts
one-second ticks one second after the first landed attack, preserves tick phase
on refresh, includes the final expiry tick, and excludes ticks at/after the window
cutoff. This follows the [Miasma mechanics reference](https://liquipedia.net/dota2/Hydra%27s_Breath).
The snapshot supplies percentage damage and duration. Ranged Polycephaly's
primary-hit and modifier interactions remain explicitly partial and unranked;
melee builds can compare the supported poison and passive stats.

- All 128 snapshot heroes have attack models or an explicit description
  of why their skills do not affect their own stationary attacks. The shared
  engine covers attribute conversions, attack damage and speed, critical strikes,
  pure/magical/physical on-hit effects, armor and resistance debuffs, attack forms,
  extra attacks, cooldown procs, and selected Scepter/Shard effects.
- Hero controls select trained ranks, active buff windows, stacks, and conditions
  such as target health or distance. Passive ranks default to their legal maximum;
  temporary buffs are opt-in. Shop upgrade buffs can be selected before purchase so comparisons include their
  planned state; the corresponding Skills controls require ownership. Read the hero’s **Attack assumptions** for special
  cases. Innates scale automatically from the snapshot’s raw level metadata.
- In the right-click figure, spells only contribute when they modify the chosen attack scenario: a maintained
  armor debuff, a self-buff, or a proc caused by an attack. Spell rotations, summon
  and illusion attacks, and damage from incoming attacks remain excluded. Any
  selected effect with unresolved interactions shows a partial estimate and pauses
  purchase rankings.
- Batrider’s Resin/Napalm interactions and Jakiro’s enabled Liquid Frost bonus
  damage triggers remain partial. The UI identifies these cases and withholds
  rankings until their event interactions are validated.
- Item effects include common crits, Monkey King Bar Pierce, Chain Lightning,
  Mana Break, poison, armor reduction, self auras, Butterfly, and selected item buffs.
  Focus Fire changes attack damage and applies patch-specific Item Potency.
  Pierce sources can trigger together with lightning. In the 7.41f archive,
  duplicate Javelins and Bloodthorns stack. Duplicate MKB passives do not. The earliest-equipped
  Maelstrom/Mjollnir supplies Chain Lightning. See [reviewed mechanics](MECHANICS.md)
  for source links, review timestamps, regression examples, and remaining limits.
- Bash, melee Echo Strike, Phantom Critical, Specialist's Array, ranged Hydra's Breath,
  and some amplification combinations remain unverified. They can
  be equipped, but a partial result is labeled and comparisons pause. Ranged heroes
  can use Echo Sabre/Harpoon's stats because Echo Strike is melee-only.
- Expected critical damage accounts for competing independent rolls; this is a
  sustained expectation, not a simulation of short-window pseudo-random sequences
  or server ticks. Chain Lightning's hidden cooldown reduces sustained proc rates
  for evenly spaced attacks above the cooldown threshold (currently 5 attacks/s).
  Item details expose the cooldown and explain its independence from cooldown
  reduction and Pierce. Clustered/modified attack streams and affected short-window
  burst comparisons remain withheld pending event-timing validation.

## Data and maintenance

`src/data/dota.json` is a checked-in snapshot, loaded with the lazy calculator
route. Visitors do not call a game-data API. Artwork is requested from Valve's
CDN; text controls remain usable if it fails. Dota 2 data and artwork belong to Valve.

Refresh with Python 3 and internet access; no dependencies or API keys are needed:

```bash
npm run data:dota
python3 -m unittest discover -s tests -p 'dota*_test.py'
npm test -- tests/dota*.spec.mjs
```

The importer reads Valve's `herolist`, `herodata`, `itemlist`, `itemdata`, and
`patchnoteslist` feeds. It supplements them with commit-pinned
[Dotabuff game definitions](https://github.com/dotabuff/d2vpkr) for raw base attack
damage/speed, attack point and projectile speed, ability ranks, innate scaling, signed upgrade operations, shop
eligibility, and recipes. Valve's website damage fields include
primary-attribute damage for standard heroes but omit universal attribute damage;
using raw base damage avoids that inconsistency.

Sources and retrieval time are embedded in the snapshot. Four concurrent requests,
retries, and a one-hour cache in `.tools/dota-cache/` allow interrupted imports to
resume. Failed imports retain the existing snapshot; replacement is atomic after
validation. Delete that cache to force a full refetch or reclaim its space.

### Automatic updates and manual review

`npm run data:dota` now audits before installing refreshed data. It compares the
previous and fetched snapshots and reads every intervening Valve patch, including
major versions and skipped letter patches. Patch notes supply review evidence;
structured hero/item data supplies the numbers. English prose is never executed
as a damage formula or used to guess a replacement skill's implementation.

Automatically handled cases include existing numeric stat/value changes, item
costs and recipes, current talent labels/layout, and narrowly supported flat-stat
talent replacements. A plain Strength-to-Agility talent replacement can use the
generic stat engine when its structured records and ownership/rank contract match.
Unique talents, unfamiliar operations and Lina/Windranger's legacy talent bindings
still require review. Numeric notes are classified conservatively; ambiguous text
remains visible for inspection.

The importer flags added/removed skills and items, changed special-value fields,
rank/innate/ownership links, damage types, behavior, charge modes, timing-sensitive
values, effect descriptions and global rules. It recursively reads nested facet,
ability and talent sections. Unknown note shapes, missing patch history and failed
note requests also produce review findings. Major versions always request a shared
mechanics review, even if individual records look unchanged. A patch rollover
while fetching rejects the mixed snapshot.

Reports are JSON plus Markdown, by default in the ignored project-local
`.context/dota-update-report.json` and `.md`. Findings are grouped by hero/item/global
scope and have stable IDs, paths, before/after values, reasons and source links.
Installed data carries `maintenance.issues`; no-op refreshes do not erase findings.

When a maintainer stages a flagged candidate, `compatibility.heroVersions` points the affected hero
to its last compatible saved dataset. `heroPatches` records which patch the
calculation supports. The selector labels it **outdated**, and the status below
shows **legacy calculation from [patch]**. Both hero and item values—including
consumed upgrades, recipe costs and comparison candidates—come from that saved
patch. Unresolved global or shop changes retain old datasets for all heroes.
After reviewing the shop, maintainers can record an item-specific limit. The item
remains available to inspect and equip, and only affected rankings are withheld.
Missing/new heroes with no usable saved model remain visibly partial and unranked.
Removed heroes remain selectable when an archived calculation exists. Selecting
another hero rebinds equipped items by key and drops unavailable items with a
message. Selecting a patch from the patch menu starts a fresh comparison.

Historical datasets are stored once and referenced by affected heroes. An archive
listed in `compatibility.retainedVersions` stays selectable after all heroes are
promoted. Unreferenced archives outside that list are pruned. Archives never
contain nested archives. A subsequent
patch cannot overwrite an unresolved hero’s saved baseline. No external database
or service is required. Normal unsupported-effect warnings still apply within a
legacy calculation. Formula fingerprints must match before a saved model is used.

The command exits **0** when no pending importer findings remain, **2** when the
report has pending manual work, and nonzero on an import failure. Pending or
failed updates keep the installed snapshot. For local adapter work, run
`npm run data:dota -- --stage-review` in a clean development checkout to
install the candidate with its findings and saved fallbacks. This still exits
**2** for pending findings. The scheduled workflow never uses this option.

```bash
# Fetch and inspect without replacing the current snapshot.
npm run data:dota -- --audit-only

# Revisit particular historical rules without installing data.
python3 scripts/refresh-dota.py --audit-patch 7.40 --audit-patch 7.41

# Reproduce an audit from saved candidate/patch JSON; never installs the candidate.
python3 scripts/refresh-dota.py --candidate /path/to/candidate.json \
  --patch-notes /path/to/patch.json

# After fixing and validating an installed finding, record the manual decision.
python3 scripts/refresh-dota.py --acknowledge ISSUE_ID \
  --reason "Validated the changed mechanic and its regression case"

# After updating only the affected reviewed fingerprints, enable current hero data.
python3 scripts/refresh-dota.py --promote-hero lina \
  --reason "Updated the adapter and validated its regression cases"
```

`--report PATH` selects a different report location. Repeat `--patch-notes`,
`--audit-patch`, `--acknowledge` or `--promote-hero` for several explicit
files/versions/IDs/hero keys. Promotion requires the project’s Node/TypeScript
dependencies to verify actual hero and item signature functions. It rejects
unreviewed fingerprints and pending findings. A deferred hero finding must be
acknowledged once its current mechanics pass review. Acknowledgement
alone never switches a hero away from its saved legacy calculation. Offline
candidates crossing patches flag history completeness because arbitrary saved
files cannot prove the entire release interval was supplied.

Review findings and calculation coverage are separate checks. `coverage.json`
records reviewed item structures; `heroCoverage.json` uses a v2 hero signature
covering ability/talent contracts, raw scaling identifiers and operators, ranks,
behavior, damage types, facets and attribute-skill metadata. Numeric magnitudes
remain refreshable. Supported generic talent replacements and dynamic tier moves
avoid unnecessary adapter reviews; unsupported replacements stay blocked.
Acknowledging an importer finding does **not** bless an unknown formula or rewrite
these fingerprints. After implementing and validating a changed entity, update
only its reviewed signature using `effectSignature` or `heroEffectSignature`.
Never regenerate all signatures simply to silence a new patch's warnings.

Keep baseline fingerprints in the existing hero and item maps. Add reviewed
changes under a `patches` object keyed by patch series or exact patch. An exact
patch override takes precedence for that hero or item. Older archives resolve
their own profiles, and ordinary balance changes can reuse an unchanged
fingerprint. The manual promotion command checks the same profiles as the UI.

The audit intentionally favors an explicit review over inferring a new mechanic.
It cannot prove that data feeds and raw definitions match every server-side rule,
or that every effect in prose is represented. Fingerprints and tests supplement
manual validation; they do not establish game-client parity.

The regression suite includes examples tied to the checked-in patch. If a balance
update changes a golden result, verify the patch change before updating the test.
Tests check our formulas and UI; they do not establish complete game-client parity.
The daily site release workflow uses public-repository GitHub Actions and Pages,
with no paid runner, data API, or database. It publishes a candidate only after
the audit and calculator tests pass. The run summary and `game-data-review/status.json`
identify held candidates, including same-patch changes. The public calculator
keeps the prior release snapshot and shows its actual calculation patch.

## Source references

- [Valve hero feed: Lina](https://www.dota2.com/datafeed/herodata?language=english&hero_id=25)
- [Valve hero feed: Windranger](https://www.dota2.com/datafeed/herodata?language=english&hero_id=21)
- [Valve item feed: Monkey King Bar](https://www.dota2.com/datafeed/itemdata?language=english&item_id=135)
- [Valve patch data: seven automatic attribute levels, 7.29](https://www.dota2.com/datafeed/patchnotes?version=7.29&language=english)
- [Valve patch data: universal attribute coefficient, 7.38](https://www.dota2.com/datafeed/patchnotes?version=7.38&language=english)
- [Valve patch data: 7.41f](https://www.dota2.com/datafeed/patchnotes?version=7.41f&language=english)

Item notes retained in the snapshot document restrictions such as Corrosion not
stacking with Desolator. Hero buff values, talent bonuses, item values, and recipe
costs are read from the snapshot rather than copied into UI calculation code.

## Hero implementation

`heroEngine.ts` defines scenario controls and typed effects. The adapters in
`heroes/` read the snapshot through `ctx.v`, which resolves rank, selected talent,
innate scaling and signed upgrade changes. Effects enter the common calculation
pipeline in `model.ts`; adapters do not implement their own item rankings.

`HeroControls.tsx` renders each adapter’s controls. `attributeSkills.ts` handles
automatic spare attribute points. Tests include hand-calculated shared-engine
examples, hero-specific interaction checks, and full-roster level/upgrade checks.

Use `python3 scripts/refresh-dota.py --heroes-only` to refresh hero metadata while
retaining existing items, provided the live patch still matches the snapshot.
A patch change requires a full refresh. Never infer a current ability from an
unreferenced raw definition: game files retain obsolete abilities and upgrade
localization after their removal.
