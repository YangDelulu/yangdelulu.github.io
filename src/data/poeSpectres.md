# PoE 2 spectres for an Impale Infernalist

Patch 1.0 · 14 December 2026 · T15+ mapping

## Spectre lookup

The [JSON index](poeSpectres.json) groups 731 names from [Part-Time Exile](https://www.parttimeexile.com/minions),
[Path of Muffins](https://pathofmuffins.com/spectres) and the [Spectre Wiki](https://poe2spectrewiki.com/all-spectres-cost-type-and-locations/).
It includes the [Acts 5–6 list](https://poe2spectrewiki.com/1-0-new-spectres-act-56/).
Use `spectres[name]` for costs by source, roles, skill IDs and variants.
Check `status` for bosses, uncertain corpses and historical listings. Roles combine
all forms. Confirm the zone and skills of the bound form before spending Spirit.
The index screens game data. Only the field tests below have build measurements.

### Candidates to test

- [Flamehorn Gladiator](https://poe2db.tw/us/Flamehorn_Gladiator) costs 50 Spirit
  in The Grand Arena. Its ally buff has a 15s cooldown. Check if a Reaver gets
  the buff and whether its damage changes when the horn sounds.
- [Drudge Osseodon](https://poe2db.tw/us/Drudge_Osseodon) costs 99 Spirit in
  The Bone Pits. Its Sunder lists 10,000 armour break on hit. Compare the time
  to first full break against the cactus pair on the same boss without other
  break sources. Check recasts and keep a source of poison for Impale.
- [Slab-clotted Crawler](https://poe2db.tw/us/Slab-clotted_Crawler) costs 44 or
  53 Spirit in Plaza of Patrons. Its Ensnaring Arrow is a ranged attack. Check
  whether it reduces the boss Impale counter with Excision.

## Parasitic Cacti for ranged armour break

Bind [Parasitic Cacti](https://poe2db.tw/us/Parasitic_Cacti) in Act 5, Gardens of Cecilia.
Look for packs with Carnivorous Thorns. **One cactus was enough** with just three
supports, **Armour Demolisher II, Corrosion and Escalating Poison**. Adding a
second made armour break more consistent.

The pair broke **1,500–2,000 armour per second** in one player's maps. That was
faster and steadier than Ravenous Swarm and allowed the player to stay farther
from bosses. Swarm extracted Impales faster. No solo rate was reported.

| Quantity | Value | Basis |
| --- | ---: | --- |
| Spirit per cactus | 28 | The player observed the lower [Spectre Wiki listing](https://poe2spectrewiki.com/1-0-new-spectres-act-56/). PoE2DB lists 44. Check reservation in game. |
| Base Spirit for the pair | 56 | 26 more than [Ravenous Swarm](https://poe2db.tw/us/Ravenous_Swarm) before efficiency |
| Time for two cacti to break 10,000 armour | 5–6.7 s | Target armour divided by the observed rate, assuming uninterrupted damage |

Spike hits guarantee poison with 100% more magnitude. Basic attacks lack that
guarantee. [Escalating Poison](https://poe2k.com/db/gems/supports/escalating-poison)
allows one additional poison and reduces the default duration from 4 to 3.2 seconds.
Projectile count alone cannot establish how many poisons are active on a boss.

[Corrosion](https://poe2k.com/db/gems/supports/corrosion) adds armour break
equal to 30% of poison damage. [Armour Demolisher II](https://poe2k.com/db/gems/supports/armour-demolisher-ii)
multiplies that break by 1.7. Before other modifiers, the expected break per second
is **0.51 × the combined DPS of active poisons from the supported skill**.

## Keeping up with Reavers without extra casts

The 340 Spirit build used Skeletal Reavers with Rage, Minion Splash, Muster and
Impale, alongside level 22 Wolf Pack, level 24 Infernal Hound, two level 9 Skeletal
Warriors and level 23 Pain Offering. Extraction fell behind after Swarm was removed.

- Compare Reaver hits per second during Enrage with successful extracting attack
  hits on the same target. [Excision](https://poe2k.com/db/gems/supports/excision)
  lets wolves, hounds or Warriors extract up to two Impales per hit. Hits capable of
  inflicting Impale cannot extract it. A sustained [20-stack cap](https://mobalytics.gg/poe-2/guides/impale)
  suggests extraction is falling behind.
- [Wolf Pack](https://poe2k.com/db/gems/spirit/wolf-pack) summons six wolves at
  level 22 and seven at level 25. Quality adds another at 20%.
- For automatic ranged extraction, try [Skeletal Arsonist](https://poe2db.tw/us/Skeletal_Arsonist)
  with Excision, Rapid Attacks II and Multishot II. Check the stack counter on a
  single boss. Multiple projectiles may not all hit it.
- [Heavy Swing](https://poe2k.com/db/gems/supports/heavy-swing) is an untested
  fifth Reaver support. Its 35% more melee physical damage and 10% less attack
  speed should produce larger Impales at a lower rate.

## Ribrattle for passive defence

Bind the [Act 1 Freythorn variant](https://poe2spectrewiki.com/ribrattle-freythorn-details/)
near the Ritual altars. It costs 42 base Spirit. The [Bone Pits variant](https://poe2spectrewiki.com/ribrattle-bone-pits-details/)
lacks the curses. The captured 1.0 gem lists all three, matching the
[skill data](https://poe2db.tw/us/Ribrattle).

- **Expect one aura per body.** [Players saw different curses from one gem](https://www.reddit.com/r/pathofexile2builds/comments/1jsvvvh/lich_curse_build_blasphemy_question/).
  [Truditoru's demonstration](https://www.youtube.com/watch?v=roTns_iSKWo&t=135s)
  shows three copies on one gem and several curses on one target. There is little
  reason to farm separate gems for specific curses.
- **Observed in 1.0** — entering an instance and dying followed by revival both
  rerolled the curse on the same gem. The curses helped in T15+ maps. A reroll
  can repeat the same curse. [Weapon swaps that recreate the minion](https://note.com/corin0724/n/n12aad89b2075)
  reportedly reroll it too. [Timed rotation](https://note.com/tarkey1982/n/n6d57a641d560)
  while continuously alive in one instance remains unverified.
- **Eight-Ribrattle test (1.0)** — at least two distinct curses were visible
  together. Temporal Chains seemed uncommon. The maximum simultaneous curse
  count and the individual roll weights remain unknown.
- With eight independent, equally likely rolls, the chance of missing Temporal
  Chains specifically is (2/3)⁸ ≈ 3.9%. The chance of missing any one or more
  of the three is 11.7%. Visible icons only reflect auras reaching the target.
  To check weighting, track one Ribrattle over fresh instances, counting repeats
  and recording the first identifiable curse before a death.
- **Enfeeble** reduces enemy damage. **Temporal Chains** slows enemies.
  **Despair** lowers chaos resistance, useful for cactus poison but of little
  direct value to physical Reavers and Impale. Slow movement can cost aura uptime.
- **Try one cactus and one Ribrattle** for 70 base Spirit, 14 more than two
  cheap cacti. Keep the extractors. Check defensive coverage during normal play
  without manual rerolls. A second Ribrattle costs 42 more base Spirit and can
  duplicate the first curse. Assuming equal independent rolls, the chance of
  at least one defensive curse rises from 2/3 to 8/9.
- Start with **Meat Shield II, Elemental Army and Last Gasp**. Skip Elemental
  Army if capped. [Brutus' Brain](https://poe2k.com/db/gems/supports/brutus-brain)
  prevents damage deaths but cannot preserve a roll across instances.
- Coverage experiment after Brutus' Brain — [Magnified Area II](https://poe2k.com/db/gems/supports/magnified-area-ii)
  and [Minion Splash II](https://poe2k.com/db/gems/supports/minion-splash-ii)
  give 45% and 20% increased area respectively. [A player recommends both](https://www.reddit.com/r/pathofexile2builds/comments/1urlddu/is_djinn_build_able_to_farm_expedition/).
  If both apply with no other increased area, that means about 28% more radius.
  Actual aura reach in 1.0 remains unmeasured.

## Alternative spectres

Listed Spirit costs are per spectre before efficiency. These are research
candidates without measurements from the same build.

| Spectre | Spirit | Role and limitations |
| --- | ---: | --- |
| [Venomous Crab](https://poe2db.tw/us/Venomous_Crab) | 38 | Ranged poison from spike attacks |
| [Vault Lurker](https://poe2db.tw/us/Vault_Lurker) | 46 | Melee poison and ranged snare |
| [Azak Fledgling](https://poe2spectrewiki.com/azak-fledgling-details/) | 50 | Three-dart poison bursts. Extraction depends on how many land. |
| [Tawhoa Mystic](https://poe2spectrewiki.com/tawhoa-mystic-details/) | 50 | Healing aura triggered by a low-life ally with a [20s cooldown](https://poe2db.tw/us/Tawhoa_Mystic) |
| [Slitherspitter](https://poe2db.tw/us/Slitherspitter) | 53 | Its poison spray is a spell and cannot extract Impales. |
| [Vaal Embalmed Bearer](https://poe2spectrewiki.com/vaal-embalmed-bearer-details/) | 57 | Act 3, The Molten Vault. Nearby allies reportedly regenerate 1% of life per second. |
| [Foul Blacksmith](https://poe2spectrewiki.com/foul-blacksmith-details/) | 60 | One projectile heals allies. Coverage depends on where it lands. |
| [Twilight Order Officer](https://poe2db.tw/us/Twilight_Order_Officer) | 71 | Arastas. Smite grants a temporary lightning aura. The spectre has a 12s Smite cooldown. Lightning does not increase stored physical damage. |
| [Serpent Shaman](https://poe2db.tw/us/Serpent_Shaman) | 84 | Act 2, Keth. Its curse lists 30% increased physical damage taken for 4s on a 6s cooldown. Ideal recasts and the [unique curse penalty](https://poe2db.tw/us/Curses) imply 10% average increased physical damage taken. Verify boss uptime alongside Ribrattle. |
| [Filthy Crone](https://poe2spectrewiki.com/filthy-crone-details/) | 93 | Act 3, Apex of Filth. Reportedly alternates Vulnerability, Temporal Chains and Despair. [Skill data](https://poe2db.tw/us/Filthy_Crone) also lists an Enfeeble summon. Simultaneous coverage is unverified. |

Keep the extractors and test Serpent Shaman for boss damage. Its listed physical
damage taken modifier can still help after full armour break. [Growing Swarm](https://poe2db.tw/us/Growing_Swarm)
alone would bring a 6s cooldown to 5s if applicable. [Cooldown Recovery II](https://poe2k.com/db/gems/supports/cooldown-recovery-ii)
explicitly excludes minion skills.

For a persistent offensive buff, a [tamed rare beast](https://raiddex.com/en/path-of-exile-2/guides/tame-beast)
can carry [Extra Physical Damage Aura](https://poe2db.tw/us/Extra_Physical_Damage_Aura)
(40% increased physical damage) or [Haste Aura](https://poe2db.tw/us/Haste_Aura)
(20% increased attack and cast speed, 10% increased movement speed) within 5m.
It competes with Wolf Pack for the default companion slot. [Packleader](https://poe2db.tw/us/Packleader)
excludes non-pack companions.
