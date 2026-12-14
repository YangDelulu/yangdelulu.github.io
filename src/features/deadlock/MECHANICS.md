# Deadlock planner mechanics

On 2026-12-14 the [pinned definitions](https://github.com/SteamTracking/GameTracking-Deadlock/tree/f01138fa6ce761352d3e3cc76661d6b9731602ad/game/citadel/pak01_dir/scripts)
preserved all 44 heroes’ progression, 155 items and numerical planner values.
Property labels and units use `m_strLocTokenOverride` with per-field fallback
to the underlying property key. Stalker's Mark bleeds for 2% of current
health per second plus 0.015 percentage points per Spirit and 1.5 points at
tier 3. At 100 Spirit the rate rises from 3.5% to 5%. The target's health
can change during the bleed, so the planner reports the rate only.
See `tests/deadlock.spec.mjs` for the calculation.

The earlier data was reviewed on 2026-12-02 against
[`23282b5ce8d57fc8455c529f34a33486dce18b3c`](https://github.com/SteamTracking/GameTracking-Deadlock/tree/23282b5ce8d57fc8455c529f34a33486dce18b3c).
The checked-in snapshot records the exact file hashes and retrieval time.
The installed client build 6894 had identical parsed hero, ability, and
generic-data definitions. Native behavior is assessed separately from data
definitions. The validation used installed files, official patch notes,
arithmetic checks, and the browser planner.

| Rule | Model / evidence |
| --- | --- |
| Soul progression | Highest reached `m_mapLevelInfo.m_unRequiredGold`; add `EAbilityPoints`, `EAbilityUnlocks` and `m_bUseStandardUpgrade` independently. Current source has 36 levels, 35 stat boons, 32 AP and 4 unlocks. |
| Opening funds | Default wallet 600 from `citadel_player_starting_gold` in `DumpSource2/convars.txt`. Excluded from farmed XP; configurable, including 0 for planning solely against cumulative item cost. |
| Purchases | Farm only `max(0, marginalPrice − wallet)` and any minimum earned-soul delay. Farming increases XP and wallet; spending only decreases wallet. |
| Soul preview | Clamp to 0 through the final purchase/saving checkpoint. Use all transactions at or before that soul total, then farm the difference for wallet, levels and skills. Future purchases are excluded. At a shared soul count, ability events appear before purchases and category bonuses follow them. Selecting a timeline row inspects that exact transaction instead of all transactions sharing its souls. |
| Item prices | Full tier price from `generic_data.vdata:m_nItemPricePerTier` (800/1600/3200/6400 in this snapshot). Deduct the full value of owned recipe descendants from `m_vecComponentItems`, remove those components, and add the finished item. Cannot own an item together with an ancestor/descendant upgrade. |
| Sales | Half full price, rounded down. The game's `Citadel_Shop_Destroy_Item_Confirm` explicitly describes half purchase price. The permanent-sale model does not simulate the temporary undo/refund grace period. Refund adds wallet only; earned souls and levels remain. |
| Estimated time | Farming advances elapsed seconds by `souls / farmSoulsPerMinute × 60`. Default 1,000 souls/min is an adjustable planning estimate. Purchases, refunds and egg payouts take no elapsed time. No death downtime or changing farm rate within a build is inferred. |
| Egg age and payout | `upgrade_goose_egg` provides `StartingGold=400`, `BonusGoldPerMinute=80`, `ThinkRate=3`, `BonusBuffsPerGold=80`. Track time since its most recent purchase. Project accrued income as `floor(heldSeconds / ThinkRate) × ThinkRate × BonusGoldPerMinute / 60`. Minimum hold farms `ceil(remainingSeconds / 60 × farmRate)` before popping. New pops target 1,200 total souls: round the required growth up to complete ticks to derive their initial hold (600 seconds currently). Existing saved holds remain unchanged. Whole ticks measured from purchase are a projection; native tick phase is unverified. The UI shows held time and expected farmed souls separately from the payout. |
| Egg consumption and XP | Wallet gains base + accrued; earned souls gain accrued, optionally base. Remove the egg and its entire investment/stat contribution. Stored value is not spendable before pop. Default base-as-refund is an inference, **not client-verified XP behavior**; each pop exposes an override. Source localization confirms consumption/payout and alive-only growth, but does not settle the base XP rule. Random permanent buffs are excluded from totals. Rebuying starts a new age. Legacy saved egg sales migrate to pops. |
| Egg event/preview boundary | Ability milestones crossed by the lump payout follow the pop at its resulting soul total, before any subsequent purchase. Soul requests inside the XP jump snap to the pre-pop state; the payout is atomic. Arrow-right/up crosses from that boundary to the full payout; arrow-left returns to the pre-pop total. Exact-row inspection still distinguishes later purchases at the same soul total. |
| Trophy Collector | `upgrade_trophy_collector.StackingGoldPerMinute=16` per kill/assist stack in this snapshot. Its income advances levels, disclosed in item details and timeline. No kill schedule or stacks are simulated; the user's average farm estimate must include this income. No instant income on purchase. |
| Ability tiers | Three sequential upgrades at 1/2/5 AP (8 total per skill). This client behavior is a reviewed constant, not encoded in `m_vecAbilityUpgrades`. Ultimate uses the fourth unlock. The combined 16-choice queue explicitly includes unlocks (separate currency, 0 AP) and upgrades. Unlock order and AP upgrade priority run independently. Use available unlock points in their chosen order, then spend available AP on the next upgrade if its ability is unlocked and its cost is affordable. A future unlock never delays an affordable upgrade; an expensive/locked next upgrade still holds its place in AP priority. Table choices are normalized to the resulting chronological events. Unused currency remains banked. |
| Category investment | Sum full value of currently owned items by category, including finished upgrades once. Use this hero's `m_MapModCostBonuses`; select the greatest reached `nGoldThreshold`, using `flBonus` as the total, not an increment. No interpolation. |
| Category bonus units | Weapon: % damage; Vitality: % base health; Spirit: flat spirit. `citadel_main` labels/tooltips identify Base Health and weapon/health/spirit investment. Full curves come from the hero, never from an obsolete per-item tier table. |
| Base stats | `m_mapStartingStats` plus the count of standard stat boons times `m_mapStandardLevelUpUpgrades`. Weapon base bullet/clip values come from the hero's bound primary weapon. |
| Spirit | `(baseSpirit + boonSpirit + categorySpirit + flatItemSpirit) × (1 + itemSpiritPercent/100)`. |
| Health | `((startingHealth + boonHealth) × (1 + (vitalityBonus + itemBaseHealthPercent)/100) + flatItemHealth) × (1 + itemMaxHealthPercent/100)`. |
| Bullet damage | `(weaponBaseBullet + boonBullet + heroSpiritBulletScaling) × (1 + (weaponCategoryBonus + alwaysOnItemWeaponDamage)/100)`, per pellet before defenses, range, crits or procs. |
| Ammo | Floor of `(weaponClip + heroSpiritAmmoScaling) × (1 + itemClipPercent/100)`. |
| Hero spirit scaling | `m_mapScalingStats.eScalingStat/flScale`; all current entries depend on `ETechPower`. Direct stat contributions are displayed, including ammo, bullet damage, movement, fire rate, regen, melee or resistance. Resistance/fire-rate contributions are not a simulation of effective stacking or sustained DPS. |
| Always-on items | Only top-level `m_AutoIntrinsicModifiers.m_vecAutoRegisterModifierValueFromAbilityPropertyName` properties are eligible for aggregation. Other properties may describe a proc, an active or another conditional effect. Show them in details, do not add them to baseline stats. |
| Ability values | `m_mapAbilityProperties`, explicit linear damage, single-stat, and healing Spirit factors with known input stats. Healing estimates are before Heal Amp. Additive tier upgrades apply to the base or a matching scale stat. A disabled scale stays off when a tier changes its coefficient. Unsupported functions/operations, including multiplicative functions, use a labeled base-only readout. |

Primary data locations in that revision:

- `game/citadel/pak01_dir/scripts/heroes.vdata`
- `game/citadel/pak01_dir/scripts/abilities.vdata`
- `game/citadel/pak01_dir/scripts/generic_data.vdata`
- `game/citadel/resource/localization/{citadel_heroes,citadel_mods,citadel_attributes,citadel_main,citadel_gc_hero_names,citadel_gc_mod_names}/`
- `DumpSource2/convars.txt`

Egg patch recheck, 2026-10-11: Valve's [September 16 notes](https://store.steampowered.com/news/app/1422450/view/698776157349216434)
reduced growth from 90 to 80 souls/min, raised the damage penalty to 15%, and
included stored souls in net worth/comeback calculations. Valve's public Steam
news API (`ISteamNews/GetNewsForApp/v2`, app 1422450) returned no egg changes in
the later City Never Sleeps or October 5 announcements. This agrees with the
pinned snapshot. The 1,200 target is a planner default, not a claim about measured
player popularity; it currently corresponds to 10 accrued permanent-buff rolls.

## November planner changes

The release roster adds Deadman Danny, Nurse Harrow, and Violet. The previous
41 heroes retain their level, AP, unlock, and investment tables. Item recipes,
category rules, and the Golden Goose Egg income fields were checked against
the previous snapshot. Healing Booster keeps its 1,600-soul price and loses
the Extra Regen component and its auto-registered flat regen.
Current tier readouts use the new Ivy, Shiv, Mina, and Warden upgrades. The
previous values remain in the October snapshot in Git history.
[November 26 update](https://store.steampowered.com/news/app/1422450/view/680768104678032838)
and [November 29 update](https://store.steampowered.com/news/app/1422450/view/680768104678033485).

Mina's Rake changes from the older damage scale to the dedicated healing
scale. Its baseline heal at 50 Spirit is 40 HP before amplification. Kelvin's
Arctic Beam DPS property represents its full-effect value. Valve describes an
initial 25% value and a 2.5-second ramp. The planner exposes the source
properties and leaves time-dependent combat outside the calculation. Venator's
multiple-stat damage scaling remains base-only pending a verified formula.
[November 26 update](https://store.steampowered.com/news/app/1422450/view/680768104678032838)
and [November 29 update](https://store.steampowered.com/news/app/1422450/view/680768104678033485).

Review checklist after a patch: AP tier costs and unlock restrictions; opening
funds/XP semantics; recipe marginal pricing; full and temporary sale refunds;
inventory/objective-slot rules; investment threshold semantics; egg base XP,
alive-only accumulation, native tick phase/rounding and random buffs; Trophy Collector
income/stack behavior; and native stat stacking, scaling and rounding. These engine behaviors cannot be proved from the
mere presence of a data field. Automatic import guards cover data structures,
while the mechanics checklist remains necessary for native changes.

`tests/deadlock.spec.mjs` covers fixed independent progression/stat examples,
all-hero growth/scaling finiteness, full AP spending, unlock timing, upgrades,
refunded purchases, exact category thresholds, invalid saved builds, inclusive table undo, legacy build migration at every roster
level, independent AP scheduling, cumulative soul preview, sequential ability-before-item
events, mouse/keyboard/touch dragging, local persistence and responsive UI.
Egg cases cover fixed payout arithmetic, minimum hold/farming, tick boundaries,
rate/placement changes, consumption/investment loss, base-XP options, rebuying,
invalid ordering, saved migration, atomic slider keyboard navigation, payout-caused
ability ordering and a narrow phone dialog.
`tests/deadlock_importer_test.py` covers parser behavior, catalog validation and
numeric/formula signature distinctions. Both are required before promoting data.
