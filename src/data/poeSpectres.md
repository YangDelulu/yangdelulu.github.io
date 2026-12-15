# PoE 2 spectres for an Impale Infernalist

Patch 1.0 · 14 December 2026 · T15+ mapping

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
- [Revival](https://www.reddit.com/r/PathOfExile2/comments/1jlq7i0/lets_talk_about_ribrattle_in_poe2/)
  and [weapon swaps that recreate the minion](https://note.com/corin0724/n/n12aad89b2075)
  can reportedly reroll it. Older accounts of [zone changes](https://www.aoeah.com/news/4092--poe-2-best-spectres-tier-list-03-the-third-edict)
  and [timed rotation](https://note.com/tarkey1982/n/n6d57a641d560) remain unverified in 1.0.
  [PoE 1 Ribrattle](https://poedb.tw/us/Ribrattle) also has all three skills.
  A fixed curse on capture remains unsubstantiated.
- **Enfeeble** reduces enemy damage. **Temporal Chains** slows enemies.
  **Despair** lowers chaos resistance, useful for cactus poison but of little
  direct value to physical Reavers and Impale. Slow movement can cost aura uptime.
- **Try one cactus and one Ribrattle** for 70 base Spirit, 14 more than two
  cheap cacti. Keep the extractors. Check defensive coverage during normal play
  without rerolling. [Brutus' Brain](https://poe2k.com/db/gems/supports/brutus-brain)
  can prevent deaths from damage. It offers no guarantee of a particular aura.

To test in 1.0, isolate one Ribrattle and watch the enemy's curse icon in range.
Check uninterrupted play, then toggle the count 1 → 0 → 1 several times in the
same area. Test zoning separately without toggling or losing the spectre.
A different curse from that same gem rules out a fixed roll on capture.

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
| [Vaal Embalmed Bearer](https://poe2spectrewiki.com/vaal-embalmed-bearer-details/) | 57 | Modest regeneration aura |
| [Foul Blacksmith](https://poe2spectrewiki.com/foul-blacksmith-details/) | 60 | One projectile heals allies. Coverage depends on where it lands. |
| [Twilight Order Officer](https://poe2db.tw/us/Twilight_Order_Officer) | 71 | Arastas. Smite grants a temporary lightning aura. The spectre has a 12s Smite cooldown. Lightning does not increase stored physical damage. |
| [Serpent Shaman](https://poe2db.tw/us/Serpent_Shaman) | 84 | Keth. Its curse gives 30% increased physical damage taken for 4s on a 6s cooldown. Ideal recasts and the [unique curse penalty](https://poe2db.tw/us/Curses) imply about 10% increased physical damage taken on average. |
