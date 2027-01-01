# Reviewed calculator mechanics

## Bex & Bogg · 7.42a, checked 2026-12-14

[Valve hero data](https://www.dota2.com/datafeed/herodata?language=english&hero_id=150)
and [pinned definitions](https://github.com/dotabuff/d2vpkr/blob/3cd8a145430885bdebfe95be569238bf23fc7388/dota/scripts/npc/heroes/npc_dota_hero_bex.txt)
supply the ability values. The burst test cases in `tests/dota-current.spec.mjs`
cover these single-target assumptions.

- Cosmic Horrors has 0.75 seconds of travel after release. Eldritch Grasp
  stays connected for six half-second damage packets starting at 0.25 seconds.
  Pull damage follows the latch and travel to the ally.
- Shriek estimates 20 evenly spaced projectiles from channel start. It uses
  normal projectile speed and the entered distance. The transformed radial
  wave and target movement are outside this timing estimate.
- The Howling Mass is optional. Assume the barrier lasts for the duration and
  the target stays in contact from cast completion. Each 0.25-second tick
  deals a quarter of the listed DPS. Attacks pause while spell casts continue.
- The level 20 talent uses a fixed stack count, applying 0.2% magic resistance
  reduction per stack with the calculator's multiplicative resistance rule.
  The estimate excludes Madness buildup and decay, forced attacks, summons, Engorge
  invulnerability and ejection. Selecting Tendril or Engorge pauses burst
  rankings. These are data-based estimates without a live combat replay.

The [later 7.42a definitions](https://github.com/dotabuff/d2vpkr/blob/9616c6a738593484f55bf25d7944bf61e5b38aad/dota/scripts/npc/heroes/npc_dota_hero_bex.txt)
retain the same values. The English tooltip now explains the recovery delay
and rate. Grasp's slow refers to movement and the Madness attack speed bonus
applies to the affected unit. Neither heading changes the caster's attack rate.

## Patch 7.42a shop and attack effects

The current snapshot has 190 shop entries. It removes Javelin and Khanda even
though Valve's item feed still lists them. Helm of the Overlord and Revenant's
Brooch are also absent. It adds Bloodslinger, Caduceus, Ristul's Devotion,
Sabatons of Mordiggian, Skypiercer, and Starforge. Two Mantles count independently
toward a Bloodslinger purchase. [Valve 7.42 patch notes](https://www.dota2.com/patches/7.42),
[Valve 7.42a patch notes](https://www.dota2.com/patches/7.42a).

- Butterfly adds 30 flat attack speed. Phase Boots give 15 attack damage to
  either attack type. Bloodthorn loses passive Pierce. Monkey King Bar retains
  Pierce and uses its new recipe. Solar Crest applies 50% of Shine's attack-speed
  and movement-speed bonus when self-cast (+30 and +7.5%, respectively).
- Sabatons of Mordiggian give +40 passive damage and another +40 damage and +30
  Strength while Mordiggian's Oath is enabled. Ristul's Devotion applies its
  +18% base-damage aura to the hero. The Armlet/Sabatons and Vladmir/Ristul
  combinations withhold comparisons pending interaction checks.
- Bloodslinger and Caduceus use their attack stats, and their actives withhold
  burst comparisons. Starforge, Devastator, Gleipnir, and Hydra's Breath appear
  in the shop with individual limits and withhold affected attack comparisons.

Hero maximum health uses each hero's base health and 20 health per Strength
on 7.42. The fallback base is 200. The 7.41 archive keeps 120 and 22 per Strength.
Item and talent health are added afterward. The dummy uses configured resistance
and its own level-and-gold estimate. [Valve 7.42 patch notes](https://www.dota2.com/patches/7.42).

Item Potency defaults to 100%. Omitting the override and setting it to 100%
produce the same values. Current Windranger Focus Fire attacks use 75%. Riki's
behind-target attacks use 110%, rising to 120% at level 15 and 130% at level 30.
Potency scales Corruption armor reduction, Mana Break burn, Chain Lightning
chance, and Monkey King Bar's Pierce chance. Attack frequency and proc damage
use their own values. Lina's level-15 damage talent gives +30 attack damage and
Flame Cloak no longer fills Fiery Soul stacks on cast.
[Valve 7.42 patch notes](https://www.dota2.com/patches/7.42),
[Valve 7.42a patch notes](https://www.dota2.com/patches/7.42a).

Swashbuckle's 60% strike potency, Riki's Tricks of the Trade, Weaver's Geminate
bonus, Sniper's Assassinate bonus, Juggernaut's 75% Scepter Blade Fury attacks,
and illusion attacks still need event-level validation. Current profiles expose supported scenarios and
flag unsupported spell/attack sequences. Heroes awaiting patch review use the
full 7.41f snapshot, including its item recipes and mechanics.
[Valve 7.42 patch notes](https://www.dota2.com/patches/7.42),
[Valve 7.42a patch notes](https://www.dota2.com/patches/7.42a).

This reference records calculator behavior and the game data behind it.
The interaction and numerical examples below were reviewed for the 7.41f
archive. They include the original Javelin/Bloodthorn procs and Butterfly's
original attack-speed formula. The current data and regression tests are in
`src/data/dota.json` and `tests/dota-742.spec.mjs`.

## Attack-item proc rules

PROC-01–03 and PROC-05 last reviewed **2026-09-28 02:35:39 UTC**.
PROC-04 and PROC-06 last reviewed **2026-09-28 02:50:15 UTC**.

| ID | Documented rule | Calculator behavior | Evidence |
| --- | --- | --- | --- |
| PROC-01 | Pierce from Javelin, MKB, and Bloodthorn can trigger on the same attack and coexist with Chain Lightning. | Add each eligible passive's expected damage; no cross-family suppression. | [Attack Modifier](https://liquipedia.net/dota2/Attack_Modifier), [Bloodthorn: Pierce](https://liquipedia.net/dota2/Bloodthorn#Pierce) |
| PROC-02 | Multiple Javelins and multiple Bloodthorns retain their separate Pierce sources. Multiple MKBs provide only one Pierce source. | Count every Javelin/Bloodthorn; count the first MKB once. All copies still contribute their ordinary stats. | [Javelin](https://liquipedia.net/dota2/Javelin), [Bloodthorn](https://liquipedia.net/dota2/Bloodthorn), [Attack Modifier](https://liquipedia.net/dota2/Attack_Modifier) |
| PROC-03 | Competing Maelstrom-family items use the oldest inventory source, without preferring the stronger upgrade. | The first Maelstrom/Mjollnir in acquisition order provides lightning. New purchases append after surviving inventory items; upgrades remove consumed components first. | [Maelstrom](https://liquipedia.net/dota2/Maelstrom#Chain_Lightning), [Mjollnir](https://liquipedia.net/dota2/Mjollnir#Chain_Lightning) |
| PROC-04 | Chain Lightning has a 0.2-second internal proc cooldown, unaffected by cooldown reduction. It cannot bounce back to a target already hit by that chain. | Count one hit on the single dummy; apply the cadence calculation below using the snapshot cooldown. Pierce remains independent. | [Valve 7.00 gameplay notes](https://www.dota2.com/700/gameplay/), [Maelstrom](https://liquipedia.net/dota2/Maelstrom#Chain_Lightning), [Mjollnir](https://liquipedia.net/dota2/Mjollnir#Chain_Lightning) |
| PROC-05 | Pierce and Chain Lightning use pseudo-random distribution; the proc decision occurs at the attack point. | Ordinary proc damage is a long-run expectation applied to landed attacks, not a prediction of the next few rolls. | [Bloodthorn](https://liquipedia.net/dota2/Bloodthorn#Pierce), [Maelstrom](https://liquipedia.net/dota2/Maelstrom#Chain_Lightning) |
| PROC-06 | PRD counters do not advance or reset during cooldown. Successful rolls reset the counter; failed eligible rolls advance it. | Ineligible attacks during the internal cooldown contribute neither a lightning roll nor PRD progress. | [Random Distribution: Definition and Example](https://liquipedia.net/dota2/Pseudo_Random_Distribution) |

The current family contains Maelstrom and Mjollnir. Do not reintroduce Gleipnir's
removed passive from an archived abilities page; its present effects require
their own review. Inventory order represents acquisition order, not arbitrary
slot order. Removing and re-equipping an item makes it the newest source; backpack
cycling and in-game modifier recreation are outside this model.

## Marci Unleash and item cooldowns

Reviewed **2026-10-09 UTC**. Numbers below match the pinned 7.41f data;
documentation review does not establish exact engine callback or server-tick timing.

| ID | Documented rule | Calculator behavior | Evidence |
| --- | --- | --- | --- |
| MARCI-01 | Unleash removes the attack-speed cap, uses five attacks per flurry, and applies 1.5 seconds of recovery. Recovery overrides attack rate to 2 seconds until the next flurry replaces it. | Sustained rate is `5 / (4 / withinFlurryRate + 1.5)`. Added speed shortens the flurry, not recovery. Discrete burst remains withheld. | [Marci: Unleash](https://liquipedia.net/dota2/Marci#Unleash), [pinned game definitions](https://github.com/dotabuff/d2vpkr/blob/c3bcdfce88f21373d0f79e94afc765fd12f09f02/dota/scripts/npc/heroes/npc_dota_hero_marci.txt) |
| MARCI-02 | Echo Strike grants +490 attack speed until the next regular melee attack's attack point. It is not an instant attack; only the triggering attack slows. Echo Sabre uses its normal 5-second item cooldown. Harpoon uses a separate 5-second internal timer, unaffected by cooldown manipulation; Draw Forth has its own 19-second cooldown. | Show separate passive timers and reduction rules. Both items retain unmodeled warnings. Do not add a sixth Unleash strike or shorten recovery by assumption. | [Echo Sabre](https://liquipedia.net/dota2/Echo_Sabre#Echo_Strike), [Harpoon](https://liquipedia.net/dota2/Harpoon#Echo_Strike), [reported cooldown-acceleration difference](https://github.com/ValveSoftware/Dota2-Gameplay/issues/30392) |
| MARCI-03 | Skull Basher has a 2.3-second item cooldown; Abyssal's 2.3-second Bash timer is internal and unaffected by cooldown manipulation. Overwhelm starts Bash's timer. Bash does not crit. | Expose timers separately from the active. Both Bash sources remain unmodeled; never award five independent 25% rolls per flurry. | [Skull Basher](https://liquipedia.net/dota2/Skull_Basher#Bash), [Abyssal Blade](https://liquipedia.net/dota2/Abyssal_Blade#Bash), [Cooldown](https://liquipedia.net/dota2/Cooldown#Unaffected_by_Cooldown_Manipulation) |
| MARCI-04 | Proc cooldowns do not become ready just because a new flurry starts. Closely spaced strikes can occur while a timer is running. | Chain Lightning and Witch Blade/Parasma with clustered attacks withhold sustained rankings. Cooldown-free MKB/Pierce and ordinary crit expectations remain available. | PROC-04–06 above; [Witch Blade](https://liquipedia.net/dota2/Witch_Blade), [Parasma](https://liquipedia.net/dota2/Parasma) |

The restriction in MARCI-04 is a consequence of nonuniform event spacing, not a
claim that the uniform-cadence formula simulates Unleash. Numerical output with a
warning remains a partial estimate, excluded from purchase rankings.

Echo Strike readiness can occur on different flurry strikes. The exact outcome
when its buff crosses the final strike/recovery boundary, simultaneous Sabre and
Harpoon, stored buffs, and inventory cycling remain unverified. Public bug tracker
searches found no direct Marci/Sabre/Harpoon report establishing those cases. The
Time Zone report above corroborates different cooldown systems, not Marci behavior;
issue status alone is not evidence of a fix. Do not promote these combinations
without recorded attack timestamps in a current game-client demo.

Parasma's poison uses `AbilityCooldown` (7 seconds), not the stale
`passive_cooldown` value (4) still present in the supplemental definitions.
The [pinned item definitions](https://github.com/dotabuff/d2vpkr/blob/c3bcdfce88f21373d0f79e94afc765fd12f09f02/dota/scripts/npc/items.txt)
declare the item passive and its normal cooldown; the current Parasma page places
the poison on that timer. Both Witch Blade and Parasma now resolve this field
explicitly. No snapshot fields were removed or refreshed.

`tests/dota-marci-items.spec.mjs` covers flurry rate, independent Pierce damage,
equipped/candidate guards, burst withholding, Parasma's actual timer, CDR, and the
separate Echo Strike/Bash timing panels.

## Chain Lightning cooldown calculation

This is a mathematical consequence of the documented proc/cooldown rules for
**evenly spaced attacks**, not an independently measured game-client result.
Let `r` be attacks per second, `c` the internal cooldown, and `p` the nominal
probability on eligible attacks. Each proc prevents
`b = max(0, ceil(c × r) − 1)` subsequent attacks from rolling. The PRD distribution
averages `1/p` eligible attempts per success, so:

`expected lightning procs/second = r / (b + 1/p)`

Multiply this by the snapshot's per-proc damage, then apply the existing damage
modifiers. Failed rolls do not start cooldown. Do not use `min(r × p, 1/c)`:
that ceiling misses lost opportunities immediately following a proc. Do not
shorten `c` with Octarine or other cooldown reduction.

At 25% with a 0.2-second cooldown:

| Attack rate | Blocked attacks after a proc | Expected procs/second |
| --- | --- | --- |
| 4/s | 0 | 1 |
| 5/s | 0 | 1.25 |
| 7/s | 1 | 1.4 |
| 10/s | 1 | 2 |

At 7 attacks/second, Mjollnir contributes `1.4 × 180 = 252` raw DPS instead of
315. MKB and Bloodthorn at that same rate still contribute their separate
`7 × 56` and `7 × 24` expectations. The 5/s value is the attack-rate threshold
for cooldown interference, not the expected lightning frequency.

The calculation treats an attack exactly at expiry as eligible and uses ideal
continuous time. It does not reproduce server-frame rounding, projectile queues,
or a specific first-roll state. The item page places the roll at the attack point,
but the precise cooldown clock's engine callback has not been independently
verified; do not extend this formula to projectile-timing or burst simulations.
Ordinary capped Lina and Windranger attacks stay below this threshold in 7.41f.
Marci flurries, Weaver's extra attacks, and other modified proc streams require
actual event spacing rather than their average rate; those combinations remain
explicitly unrankable. Short-window comparisons also remain withheld when the
cooldown can suppress attacks, even when sustained DPS is rankable.

## Critical strikes and attack cadence audit

Reviewed **2026-10-02 UTC** against the pinned 7.41f snapshot. Fixed independent
crit rolls use the highest successful multiplier; they do not multiply together.
One 30% / 225% source averages 1.375× attack damage; two average 1.6375×, since
either can succeed with probability 51%. PA's 17% / 450% plus Daedalus averages
`0.17×4.5 + 0.83×(0.3×2.25 + 0.7) = 1.90625`. Variable crit ranges compete on
individual outcomes, rather than their mean. These are long-run expectations;
held guaranteed-next-hit controls do not predict subsequent random rolls.

Raw attack speed is clamped to the hero's floor/cap before dividing by
`100 × effective BAT`. Base attack speed is hero-specific. Butterfly's percentage
applies to base plus agility speed; flat item/ability bonuses stay outside it.
At 700 speed, Lina (1.6 BAT) attacks 4.375 times/s and Windranger (1.5 BAT)
4.6667 times/s. Additional streams can raise hit count without raising raw speed.

**Audit fix:** `irregularAttackTiming` identifies Jakiro's two heads, Time Lock,
Gunslinger, Shard Fervor extra hits and Scepter Dream Coil attacks. These streams
were previously treated as uniformly spaced solely because they used an average
`attackRateMultiplier`. Their ordinary sustained attack/crit expectations remain
available, but Chain Lightning combinations and short burst rankings are withheld
until event spacing is modeled. Genuine cadence multipliers such as Omnislash
remain eligible. The snapshot's Double Trouble delay (0.2s), Time Lock delay
(0.4s), and Gunslinger secondary-shot notes establish why averaged rates alone
cannot certify cooldown suppression or burst cutoff counts. This is a correction
to calculator coverage, not an event simulation or game-client measurement.

Sources: pinned Valve ability/item descriptions in `src/data/dota.json`,
[Valve hero feed](https://www.dota2.com/datafeed/herodata?language=english&hero_id=64),
[Valve item feed](https://www.dota2.com/datafeed/itemdata?language=english&item_id=135).
The existing mechanics references above retain the general proc rules. New
`tests/dota-damage-audit.spec.mjs` enumerates joint crit outcomes independently,
checks speed/BAT/cap examples, a discrete Lina attack timeline, and guards both
candidate purchases and already-equipped lightning. It also verifies that
turning off optional extra attacks restores comparisons.

## Implementation and verification

- `attackItemProcs.ts` resolves passive sources and expected raw damage once for
  both sustained DPS (`model.ts`) and Lina's timeline (`burst.ts`). The generic
  timeline (`heroBurst.ts`) consumes the shared DPS result.
- `tests/dota-proc-interactions.spec.mjs` checks cross-family combinations,
  duplicates, both lightning orders, upgrades, both burst engines, numeric snapshot
  changes, and ranking eligibility.
- `tests/dota-lightning-cooldown.spec.mjs` checks cooldown boundaries, independently
  enumerated PRD waiting times, CDR independence, unchanged Pierce damage, numeric
  updates, sustained versus burst eligibility, irregular attacks, and item details.
- `ItemDetails.tsx` shows internal cooldown and eligible-attack chance separately
  from active-ability costs, with the attack-rate threshold and modeling limits.
- Snapshot 7.41f examples before mitigation: MKB contributes `0.80 × 70 = 56`,
  Javelin `0.25 × 60 = 15`, Bloodthorn `0.40 × 60 = 24`, Maelstrom
  `0.25 × 110 = 27.5`, and Mjollnir `0.25 × 180 = 45` damage per attack.
  Thus MKB + Bloodthorn + Mjollnir contributes **125** expected passive damage per
  attack; two Javelins contribute **30**, while two MKBs still contribute **56**.

## Boundaries and remaining reviews

- Bloodthorn's Soul Rend is a separate active. This review verifies passive
  stacking only; its burst warning remains. Mjollnir's retaliatory Static Charge
  is excluded because the dummy does not attack the hero.
- High-rate **uniform sustained** lightning now includes cooldown. Initial PRD
  state, server ticks, misses/evasion, instant extra attacks, projectile timing,
  and short-window distributions still need event-level verification.
- Existing amplification/mitigation behavior is unchanged by this stacking
  review. Do not infer spell-amplification eligibility merely from magical damage
  type or from a stacking rule; review those interactions separately.
- These rules do not certify every attack modifier. Bash, Echo Strike, and other
  unsupported effects retain their existing coverage limits. Poison priority
  interactions have not been verified in this review.

## Updating this reference

1. Check the current interaction page and each relevant item page, using current
   abilities rather than archived versions. Record disagreements as unresolved.
2. Update the relevant stable rule ID, source links, review timestamp, and patch.
   Add new rows with their own review timestamps when reviews happen separately.
3. Change the shared resolver and independent numeric regression examples together.
   Recheck sustained DPS, both burst paths, recipe replacement, and rankings.
4. Review `coverage.json` and snapshot maintenance flags if the item's effect
   structure changed. A numeric data refresh does not itself reverify mechanics.
5. Run the Dota test suite, build, and lint. Record session-specific results in
   ignored `.context/` notes; keep reusable mechanics here.
