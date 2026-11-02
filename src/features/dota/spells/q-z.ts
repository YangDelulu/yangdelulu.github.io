import type { HeroSpells, SpellContext, SpellPacket, SpellSpec } from './types'

const magic = (amount: number, delay = 0): SpellPacket => ({ amount, delay, type: 'magical' })
const pure = (amount: number, delay = 0): SpellPacket => ({ amount, delay, type: 'pure' })
const travel = (c: SpellContext, key: string, speed: string) => c.distance / Math.max(1, c.v(key, speed))
const input = (key: string, label: string, value: number, max: number, min = 0, step = 1) => ({ key, label, default: value, min, max, step })
const direct = (key: string, field = 'damage', speed?: string, type: SpellPacket['type'] = 'magical'): SpellSpec => ({
  key, packets: c => [{ amount: c.v(key, field), type, delay: speed ? travel(c, key, speed) : 0 }],
})
const unavailable = (key: string, unsupported: string, requires?: 'scepter' | 'shard'): SpellSpec => ({ key, unsupported, requires, defaultEnabled: false })
const ticks = (amount: number, interval: number, duration: number, delay = interval, type: SpellPacket['type'] = 'magical'): SpellPacket => ({
  amount, type, delay, interval, count: Math.max(0, Math.floor((duration + 1e-7) / interval)),
})
const dot = (key: string, dps: string, duration: string, interval = 1): SpellSpec => ({
  key, packets: c => [{ ...ticks(c.v(key, dps) * interval, interval, c.v(key, duration)), refresh: key }],
})
const fixedHealthNote = 'Dummy health is held at the selected value; damage does not reduce it during this scenario.'
// Valve's Death Ward tooltip notes supply the 0.22s attack period; these are unit attacks, not amplified spells.
const wardPackets = (c: SpellContext, duration: number, interval: number, distance: number): SpellPacket[] => [{
  amount: c.v('witch_doctor_death_ward', 'damage'), type: 'pure', spellAmplified: false, incomingAmplified: false,
  delay: distance / 1000, interval, count: Math.ceil(duration / interval - 1e-7),
}]

export const qZSpells: HeroSpells = {
  queenofpain: [
    {
      key: 'queenofpain_shadow_strike', packets: c => {
        const k = 'queenofpain_shadow_strike', hit = travel(c, k, 'projectile_speed'), interval = c.v(k, 'damage_interval')
        return [magic(c.v(k, 'strike_damage'), hit), { ...ticks(c.v(k, 'duration_damage'), interval, c.v(k, 'duration'), hit + interval), refresh: k, refreshDelay: hit }]
      },
      notes: ['The lone dummy has no nearby allies, so Scepter expiry Screams have no additional target to trigger on.'],
    },
    { ...direct('queenofpain_blink', 'shard_damage'), requires: 'shard', notes: ['One Shard Blink endpoint hits the dummy; the second endpoint is not assumed to overlap.'] },
    direct('queenofpain_scream_of_pain', 'damage', 'projectile_speed'),
    {
      key: 'queenofpain_sonic_wave', packets: c => {
        const k = 'queenofpain_sonic_wave', interval = c.v(k, 'tick_rate'), duration = c.v(k, 'knockback_duration')
        return [ticks(c.v(k, 'damage') * interval / duration, interval, duration, travel(c, k, 'speed'), 'pure')]
      }, notes: ['Sonic Wave damage arrives in 0.1-second ticks over its knockback; the dummy remains available to later spells.'],
    },
  ],
  razor: [
    {
      key: 'razor_plasma_field', inputs: [input('plasma_damage_pct', 'Plasma Field distance damage % (0 = minimum)', 50, 100)],
      packets: c => {
        const k = 'razor_plasma_field', fraction = Math.max(0, Math.min(1, c.param('plasma_damage_pct', 50) / 100))
        const amount = c.v(k, 'damage_min') + (c.v(k, 'damage_max') - c.v(k, 'damage_min')) * fraction
        const half = c.v(k, 'total_ability_time') / 2, outward = half * fraction
        const packets = [magic(amount, outward), magic(amount, 2 * half - outward)]
        if (c.v(k, 'second_ring_delay') > 0) packets.push(...packets.map(p => magic(p.amount * (1 - c.v(k, 'second_ring_reduction') / 100), p.delay! + c.v(k, 'second_ring_delay'))))
        return packets
      }, notes: ['Both ring passes hit. Distance damage is an explicit approximation; the client ring has a nontrivial width and offset.'],
    },
    {
      ...dot('razor_eye_of_the_storm', 'damage', 'duration'), packets: c => {
        const k = 'razor_eye_of_the_storm', interval = c.v(k, 'strike_interval')
        return [ticks(c.v(k, 'damage'), interval, c.v(k, 'duration'), interval, 'physical')]
      }, unsupported: 'Eye of the Storm needs increasing armor reduction per strike; selected armor stacks currently stay fixed.', defaultEnabled: false,
    },
  ],
  riki: [
    unavailable('riki_blink_strike', 'Blink Strike performs an attack with Backstab and item procs; a spell-only packet would omit those effects.'),
    unavailable('riki_tricks_of_the_trade', 'Tricks attacks already use the local-buff attack model; a separate cast requires finite forced attacks and proc timing.'),
  ],
  ringmaster: [
    { key: 'ringmaster_tame_the_beasts', channel: c => c.v('ringmaster_tame_the_beasts', 'AbilityChannelTime'), packets: c => [magic(c.v('ringmaster_tame_the_beasts', 'damage_max'), c.v('ringmaster_tame_the_beasts', 'AbilityChannelTime'))], notes: ['Fully charged whip; the target stays within its area.'] },
    {
      key: 'ringmaster_impalement', packets: c => {
        const k = 'ringmaster_impalement', hit = travel(c, k, 'dagger_speed'), interval = c.v(k, 'tick_interval')
        return [magic(c.v(k, 'damage_impact'), hit), { ...ticks(c.targetMaxHealth * c.v(k, 'bleed_health_pct') / 100 * interval, interval, c.v(k, 'bleed_duration'), hit + interval), refresh: k, refreshDelay: hit }]
      }, notes: [fixedHealthNote, 'Daggers hit the same hero; reapplication refreshes its bleed.'],
    },
    unavailable('ringmaster_wheel', 'Wheel damage and explosion timing depend on dummy facing, gaze accumulation and when mesmerize ends.'),
    unavailable('ringmaster_the_box', 'Escape Act Scepter explosion and radial daggers need an ally position and box-release timing.', 'scepter'),
    unavailable('ringmaster_summon_unicycle', 'Unicycle damage needs a movement path, speed and repeated collision timing.'),
    unavailable('ringmaster_funhouse_mirror', 'Souvenir illusions are separate units; their attacks are outside this hero-only timeline.'),
  ],
  rubick: [
    direct('rubick_fade_bolt'),
    { key: 'rubick_telekinesis', defaultEnabled: false, packets: c => [magic(c.v('rubick_telekinesis', 'landing_damage'), c.v('rubick_telekinesis', 'lift_duration') + c.v('rubick_telekinesis', 'fall_duration'))], unsupported: 'Telekinesis landing damage is area damage around the lifted target; a second unit and landing position are needed.' },
    unavailable('rubick_spell_steal', 'Choose a stolen spell and its rank before a Spell Steal combo can be simulated.'),
  ],
  sand_king: [
    direct('sandking_burrowstrike', 'AbilityDamage', 'burrow_speed'),
    { key: 'sandking_sand_storm', packets: c => {
      const k = 'sandking_sand_storm', interval = c.v(k, 'damage_tick_rate')
      return [{ ...ticks(c.v(k, 'sand_storm_damage') * interval, interval, c.v(k, 'AbilityDuration')), refresh: k }]
    }, notes: ['Dummy stays inside Sand Storm. Caustic Finale death explosions are excluded.'] },
    unavailable('sandking_scorpion_strike', 'Stinger performs an attack with item procs and inner-radius amplification; forced attacks need their own timeline.'),
    { key: 'sandking_epicenter', packets: c => {
      const k = 'sandking_epicenter', count = c.v(k, 'epicenter_pulses'), interval = c.v(k, 'AbilityDuration') / count
      return [ticks(c.v(k, 'epicenter_damage'), interval, c.v(k, 'AbilityDuration'), 0)]
    }, unsupported: c => c.scepter || c.shard ? 'Epicenter upgrade explosions require positions and movement; only the base pulses are implemented.' : undefined, notes: ['Dummy remains within all Epicenter pulses.'] },
  ],
  shadow_demon: [
    { ...direct('shadow_demon_shadow_poison', 'hit_damage', 'speed'), unsupported: 'Shadow Poison hit damage is known, but accumulating stacks and choosing release time are not yet simulated.', defaultEnabled: false },
    { key: 'shadow_demon_demonic_purge', packets: c => [magic(c.v('shadow_demon_demonic_purge', 'purge_damage'), c.v('shadow_demon_demonic_purge', 'AbilityDuration'))], notes: ['Purge damage occurs when its debuff expires; earlier dispels are not assumed.'], unsupported: c => c.v('shadow_demon_demonic_purge', 'apply_poison_stacks') > 0 ? 'Demonic Purge talent adds Shadow Poison stacks that need a release timeline.' : c.scepter ? 'Scepter Purge charges need same-target reapplication and expiry-damage validation.' : undefined },
    unavailable('shadow_demon_disruption', 'Disruption needs target invulnerability, created illusions and their attacks.'),
    unavailable('shadow_demon_disseminate', 'Disseminate needs feedback from accumulated damage during its debuff.'),
  ],
  nevermore: [
    {
      key: 'nevermore_shadowraze1', inputs: [input('raze_stacks', 'Existing Shadowraze stacks (held constant)', 0, 20)],
      packets: c => [magic(c.v('nevermore_shadowraze1', 'shadowraze_damage') + c.n('souls', 20) * c.v('nevermore_shadowraze1', 'damage_per_soul') + c.param('raze_stacks', 0) * c.v('nevermore_shadowraze1', 'stack_bonus_damage'))],
      unsupported: 'The snapshot exposes only one of three Shadowrazes; shared rank, independent cooldowns and growing damage stacks need review.', defaultEnabled: false,
    },
    {
      key: 'nevermore_requiem', inputs: [input('requiem_lines', 'Requiem lines hitting dummy', 1, 20)],
      packets: c => [magic(c.v('nevermore_requiem', 'AbilityDamage') * Math.min(c.param('requiem_lines', 1), c.n('souls', 20), c.v('nevermore_requiem', 'max_soul_release')), travel(c, 'nevermore_requiem', 'requiem_line_speed'))],
      unsupported: c => c.scepter ? 'Scepter returning Requiem lines need their return path and timing.' : undefined,
      notes: ['Only selected outgoing lines hit; use the local buff for a held Requiem resistance debuff.'],
    },
  ],
  shadow_shaman: [
    direct('shadow_shaman_ether_shock'),
    { key: 'shadow_shaman_shackles', channel: c => c.v('shadow_shaman_shackles', 'channel_time'), packets: c => {
      const k = 'shadow_shaman_shackles', interval = c.v(k, 'tick_interval')
      return [ticks(c.v(k, 'total_damage') * interval / c.v(k, 'AbilityChannelTime'), interval, c.v(k, 'channel_time'), 0)]
    }, notes: ['Full Shackles channel. Scepter radial Ether Shock hits other units, so it adds no damage to the shackled lone dummy.'] },
    { ...direct('shadow_shaman_urnaconda', 'impact_damage', 'speed'), requires: 'shard', unsupported: 'Urnaconda impact is known; its Massive Serpent Ward attack timing is absent from the snapshot.', defaultEnabled: false },
    unavailable('shadow_shaman_mass_serpent_ward', 'Serpent Ward attack timing, placement and survival are not in the hero snapshot.'),
  ],
  silencer: [
    { key: 'silencer_curse_of_the_silent', packets: c => {
      const k = 'silencer_curse_of_the_silent'
      return [magic(c.v(k, 'application_damage')), { ...ticks(c.v(k, 'damage'), 1, c.v(k, 'duration')), refresh: k }]
    }, notes: ['Dummy does not cast spells, so Arcane Curse receives no cast penalties.'] },
    { key: 'silencer_last_word', inputs: [input('target_intelligence', 'Dummy Intelligence', 80, 1000)], packets: c => {
      const k = 'silencer_last_word'
      return [magic(c.v(k, 'damage') + Math.max(0, c.attributes[2] - c.param('target_intelligence', 80)) * c.v(k, 'int_multiplier'), c.v(k, 'debuff_duration'))]
    }, notes: ['Dummy does not cast; Last Word triggers at debuff expiry. Intelligence difference is held constant.'] },
    { key: 'silencer_global_silence', defaultEnabled: false, packets: () => [], unsupported: c => c.v('silencer_global_silence', 'applies_curse') > 0 ? 'Global Silence Arcane Curse application needs its secondary spell timeline.' : undefined, notes: ['Global Silence alone causes no damage to an idle dummy.'] },
  ],
  skywrath_mage: [
    { key: 'skywrath_mage_arcane_bolt', packets: c => [magic(c.v('skywrath_mage_arcane_bolt', 'bolt_damage') + c.attributes[2] * c.v('skywrath_mage_arcane_bolt', 'int_multiplier'), travel(c, 'skywrath_mage_arcane_bolt', 'bolt_speed'))], notes: ['Extra bolts seek other targets; they do not multiply single-target damage.'] },
    direct('skywrath_mage_concussive_shot', 'damage', 'speed'),
    { key: 'skywrath_mage_mystic_flare', packets: c => {
      const k = 'skywrath_mage_mystic_flare', duration = c.v(k, 'duration'), interval = c.v(k, 'damage_interval')
      return [ticks(c.v(k, 'damage') * interval / duration, interval, duration, interval)]
    }, notes: ['The dummy is the only hero in Mystic Flare for its full duration. Scepter secondary Flare seeks another target.'] },
  ],
  slardar: [direct('slardar_slithereen_crush', 'crush_damage', undefined, 'physical')],
  slark: [
    { key: 'slark_dark_pact', packets: c => {
      const k = 'slark_dark_pact'
      return [{ ...magic(c.v(k, 'total_damage') / c.v(k, 'total_pulses'), c.v(k, 'delay')), interval: c.v(k, 'pulse_interval'), count: c.v(k, 'total_pulses') }]
    }, notes: ['Dummy stays within Dark Pact; self-damage is excluded.'] },
  ],
  snapfire: [
    { key: 'snapfire_scatterblast', packets: c => {
      const k = 'snapfire_scatterblast', pointBlank = c.distance <= c.v(k, 'point_blank_range') || c.v(k, 'bonus_applies_at_long_range') > 0
      return [magic(c.v(k, 'damage') * (1 + (pointBlank ? c.v(k, 'point_blank_dmg_bonus_pct') + c.v(k, 'shard_bonus_point_blank_dmg_pct') : 0) / 100), travel(c, k, 'blast_speed'))]
    } },
    { key: 'snapfire_firesnap_cookie', packets: c => [magic(c.v('snapfire_firesnap_cookie', 'impact_damage'), c.v('snapfire_firesnap_cookie', 'self_cast_delay') + c.v('snapfire_firesnap_cookie', 'jump_duration'))], unsupported: c => c.shard ? 'Shard Cookie also launches a Mortimer projectile; its trajectory needs a separate timeline.' : undefined, notes: ['Self-cast Cookie lands beside the dummy.'] },
    unavailable('snapfire_mortimer_kisses', 'Mortimer projectiles need an aimed firing sequence, lob travel times and nonstacking ground-fire refreshes.'),
    unavailable('snapfire_spit_creep', 'Spit Out needs a swallowed unit, landing position and projectile travel path.', 'scepter'),
  ],
  sniper: [
    { key: 'sniper_shrapnel', packets: c => {
      const k = 'sniper_shrapnel'
      return [{ ...ticks(c.v(k, 'shrapnel_damage'), 1, c.v(k, 'duration') + 1, c.v(k, 'damage_delay')), refresh: k, refreshDelay: c.v(k, 'damage_delay') }]
    }, notes: ['Dummy stays inside Shrapnel; overlapping fields refresh rather than stack damage.'], unsupported: c => c.v('sniper_shrapnel', 'fast_tick') > 0 ? 'Fast-tick Shrapnel requires its altered tick timing.' : undefined },
    { ...direct('sniper_concussive_grenade'), requires: 'shard', notes: ['Grenade hits the dummy; knockback does not change subsequent range.'] },
    unavailable('sniper_assassinate', 'Assassinate combines spell damage with a forced attack and item procs; that attack must not be treated as spell damage.'),
  ],
  spectre: [
    direct('spectre_spectral_dagger', 'damage', 'speed'),
    unavailable('spectre_shadow_step', 'Shadow Step creates a separate attacking illusion; illusion damage is outside this hero-only timeline.'),
    unavailable('spectre_haunt', 'Haunt creates separate attacking illusions and needs target/Reality selection.'),
  ],
  spirit_breaker: [
    { key: 'spirit_breaker_nether_strike', packets: c => {
      const bonus = (c.on('spirit_breaker_bulldoze_active') ? c.v('spirit_breaker_bulldoze', 'movement_speed') : 0) + c.n('bull_rush_stacks') * c.v('spirit_breaker_bull_rush', 'hero_movespeed_percent')
      return [magic(c.v('spirit_breaker_nether_strike', 'damage') + c.speedWithBonusPercent(bonus) * c.v('spirit_breaker_greater_bash', 'damage') / 100)]
    }, notes: ['Includes its guaranteed Greater Bash using the selected movement-speed scenario.'] },
    unavailable('spirit_breaker_charge_of_darkness', 'Charge needs travel speed, travel distance, Greater Bash collisions and movement buff timing.'),
  ],
  storm_spirit: [
    { key: 'storm_spirit_static_remnant', packets: c => [magic(c.v('storm_spirit_static_remnant', 'static_remnant_damage'), travel(c, 'storm_spirit_static_remnant', 'static_remnant_travel_speed') + c.v('storm_spirit_static_remnant', 'static_remnant_delay'))], notes: ['Remnant walks the selected distance and detonates on the stationary dummy. Overload stays at its chosen local-buff setting.'] },
    { key: 'storm_spirit_ball_lightning', channel: c => travel(c, 'storm_spirit_ball_lightning', 'ball_lightning_move_speed'), packets: c => [magic(c.v('storm_spirit_ball_lightning', 'AbilityDamage') * c.distance / 100, travel(c, 'storm_spirit_ball_lightning', 'ball_lightning_move_speed'))], cooldown: () => 0, defaultEnabled: false, notes: ['One straight initial zip ends at the dummy. Travel mana and repeated zip positions are not simulated.'] },
  ],
  sven: [
    { key: 'sven_storm_bolt', inputs: [{ ...input('storm_hammer_travel', 'Scepter travel cast (0 = normal, 1 = travel)', 1, 1), requires: 'scepter' }], packets: c => [magic(c.v('sven_storm_bolt', 'AbilityDamage') + (c.scepter && c.param('storm_hammer_travel', 1) > 0 ? c.v('sven_storm_bolt', 'scepter_bonus_damage') : 0), travel(c, 'sven_storm_bolt', 'bolt_speed'))], notes: ['Scepter travel cast adds spell damage. Its travel position does not change later target distance.'], unsupported: c => c.v('sven_storm_bolt', 'bonus_damage_pct') > 0 ? 'Storm Hammer Strength-scaling talent needs its source-defined damage basis verified.' : undefined },
  ],
  techies: [
    { key: 'techies_sticky_bomb', packets: c => [magic(c.v('techies_sticky_bomb', 'damage'), travel(c, 'techies_sticky_bomb', 'speed') + c.v('techies_sticky_bomb', 'countdown'))], notes: ['Bomb lands directly on the dummy; no additional chase time.'] },
    { key: 'techies_reactive_tazer', packets: c => [magic(c.v('techies_reactive_tazer', 'damage'), c.v('techies_reactive_tazer', 'duration'))], notes: ['Tazer expires naturally beside the dummy; the dummy does not attack it.'] },
    { key: 'techies_suicide', channel: c => c.v('techies_suicide', 'duration'), packets: c => [magic(c.v('techies_suicide', 'damage'), c.v('techies_suicide', 'duration'))] },
    unavailable('techies_land_mines', 'Proximity Mines need placement spacing, arm/trigger timing and a changing magic-resistance debuff.'),
    unavailable('techies_minefield_sign', 'Minefield Sign damage requires enemy movement; a stationary dummy does not trigger travel damage.', 'scepter'),
  ],
  templar_assassin: [
    unavailable('templar_assassin_meld', 'Meld damage belongs on its invisibility-breaking attack with item procs; existing local stacks only model the armor debuff.'),
    { key: 'templar_assassin_psionic_trap', packets: c => {
      const k = 'templar_assassin_psionic_trap', interval = c.v(k, 'damage_tick_rate'), duration = c.v(k, 'trap_duration')
      return [{ ...ticks(c.v(k, 'trap_bonus_damage') * interval / duration, interval, duration, c.v(k, 'trap_max_charge_duration') + interval), refresh: k, refreshDelay: c.v(k, 'trap_max_charge_duration') }]
    }, notes: ['A newly placed trap charges fully, then detonates; preplaced traps and early detonation are excluded.'] },
    unavailable('templar_assassin_trap_teleport', 'Psionic Projection requires an existing trap and its location, then detonation on arrival.', 'scepter'),
  ],
  terrorblade: [
    { key: 'terrorblade_terror_wave', requires: 'scepter', packets: c => [magic(c.v('terrorblade_terror_wave', 'damage'), c.v('terrorblade_terror_wave', 'scepter_spawn_delay') + travel(c, 'terrorblade_terror_wave', 'scepter_speed'))], notes: ['Use the local Metamorphosis setting for the resulting form; fear movement is not simulated.'] },
    unavailable('terrorblade_reflection', 'Reflection requires the dummy hero and its illusion attack stats.'),
    unavailable('terrorblade_conjure_image', 'Conjure Image creates separate units; illusion attacks are outside this hero-only timeline.'),
    unavailable('terrorblade_sunder', 'Sunder exchanges current health; it is not a spell-damage packet.'),
  ],
  tidehunter: [
    direct('tidehunter_gush', 'gush_damage', 'projectile_speed'),
    unavailable('tidehunter_anchor_smash', 'Anchor Smash performs attacks with bonus damage and item procs; forced attacks require a separate event.'),
    direct('tidehunter_ravage', 'AbilityDamage', 'speed'),
  ],
  shredder: [
    { key: 'shredder_whirling_death', inputs: [input('whirling_trees', 'Trees cut per Whirling Death', 0, 30)], packets: c => [pure(c.v('shredder_whirling_death', 'whirling_damage') + c.param('whirling_trees', 0) * c.v('shredder_whirling_death', 'tree_damage_scale'))], notes: ['Direct damage only; select existing target-attribute debuffs in local buffs.'] },
    { ...direct('shredder_timber_chain', 'damage', 'speed', 'pure'), channel: c => travel(c, 'shredder_timber_chain', 'speed'), notes: ['A valid tree lies beyond the dummy; chain crosses it once.'] },
    { ...dot('shredder_flamethrower', 'damage_per_second', 'duration', 0.5), requires: 'shard', notes: ['Dummy stays in the flame cone.'] },
    unavailable('shredder_chakram', 'Chakram needs self-disarm until return, outgoing/return hits and its stationary damage duration.'),
    unavailable('shredder_reactive_armor', 'Scepter Reactive Armor explosion depends on barrier growth, nearby heroes and damage absorbed.', 'scepter'),
  ],
  tinker: [
    { ...direct('tinker_laser', 'laser_damage', undefined, 'pure'), unsupported: c => c.scepter ? 'Scepter Laser health reduction requires the target maximum/current health change before its damage.' : undefined },
    { ...direct('tinker_warp_grenade'), requires: 'shard' },
    unavailable('tinker_march_of_the_machines', 'March requires machine collision paths; all spawned machines cannot be assumed to hit one dummy.'),
    unavailable('tinker_deploy_turrets', 'Turret placement, shot targeting and launch timing need a separate summoned-unit timeline.'),
    unavailable('tinker_rearm', 'Rearm resets spell cooldowns; cooldown reset events are not yet supported.'),
  ],
  tiny: [
    { key: 'tiny_avalanche', packets: c => {
      const k = 'tiny_avalanche'
      return [{ ...magic(c.v(k, 'avalanche_damage') / c.v(k, 'tick_count'), travel(c, k, 'projectile_speed')), interval: c.v(k, 'tick_interval'), count: c.v(k, 'tick_count') }]
    }, notes: ['Avalanche alone; damage amplification while the dummy is Tossed is not included.'] },
    { key: 'tiny_toss', packets: c => [magic(c.v('tiny_toss', 'toss_damage') + c.v('tiny_grow', 'toss_bonus_damage'), c.v('tiny_toss', 'duration'))], unsupported: 'Toss requires choosing the grabbed unit and tracks doubled Avalanche ticks while airborne.', defaultEnabled: false },
    unavailable('tiny_tree_channel', 'Tree Volley performs forced attacks from available trees; item procs, tree depletion and projectile times need a timeline.', 'scepter'),
    unavailable('tiny_toss_tree', 'Tree Throw consumes a held tree and delivers a forced attack; it cannot use a plain spell packet.'),
  ],
  treant: [
    { key: 'treant_natures_grasp', packets: c => {
      const k = 'treant_natures_grasp', cellDelay = Math.floor(c.distance / c.v(k, 'vine_spawn_interval')) * c.v(k, 'creation_interval')
      return [{ ...ticks(c.v(k, 'damage_per_second') / 4, 0.25, c.v(k, 'vines_duration'), cellDelay + c.v(k, 'initial_latch_delay') + 0.25), refresh: k }]
    }, notes: ['Dummy remains in the vines; cell placement delay is estimated from distance. Leech Seed is already in the attack model.'] },
    dot('treant_overgrowth', 'damage', 'duration'),
  ],
  troll_warlord: [
    { ...direct('troll_warlord_whirling_axes_ranged', 'axe_damage', 'axe_speed'), notes: ['One ranged axe hit per cast. Both axe forms are separately castable with a stance change.'] },
    direct('troll_warlord_whirling_axes_melee'),
  ],
  tusk: [
    { ...direct('tusk_ice_shards', 'shard_damage', 'shard_speed'), unsupported: c => c.v('tusk_ice_shards', 'aghs_shard_damage') > 0 ? 'Ice Shards upgrade ground damage needs its area-entry and tick timing.' : undefined },
    { key: 'tusk_snowball', channel: c => travel(c, 'tusk_snowball', 'snowball_speed'), packets: c => [magic(c.v('tusk_snowball', 'snowball_damage'), travel(c, 'tusk_snowball', 'snowball_speed'))], notes: ['Launch Snowball immediately with no allies collected; chosen distance determines travel.'] },
    { ...direct('tusk_walrus_kick'), requires: 'scepter', notes: ['Walrus Punch is already included in the local attack model; Kick displacement does not alter later range.'] },
  ],
  abyssal_underlord: [
    { key: 'abyssal_underlord_firestorm', packets: c => {
      const k = 'abyssal_underlord_firestorm', interval = c.v(k, 'wave_interval'), count = c.v(k, 'wave_count'), burnInterval = c.v(k, 'burn_interval')
      return [{ ...magic(c.v(k, 'wave_damage'), interval), interval, count }, { ...ticks(c.targetMaxHealth * c.v(k, 'burn_damage') / 100 * burnInterval, burnInterval, (count - 1) * interval + c.v(k, 'burn_duration'), interval + burnInterval), refresh: k, refreshDelay: interval }]
    }, notes: [fixedHealthNote, 'Dummy remains under every wave. Wave burns refresh and do not stack.'] },
    { key: 'abyssal_underlord_pit_of_malice', packets: c => {
      const k = 'abyssal_underlord_pit_of_malice', interval = c.v(k, 'pit_interval')
      return [ticks(c.v(k, 'pit_damage'), interval, c.v(k, 'pit_duration') + interval, 0)]
    }, notes: ['Dummy stays in Pit and is rooted again whenever its per-target cooldown ends.'] },
  ],
  undying: [
    { ...direct('undying_decay', 'decay_damage'), notes: ['Counts spell damage, not maximum-health loss from stolen Strength. Selected Decay stacks remain fixed for attacks.'] },
    { key: 'undying_soul_rip', inputs: [input('soul_rip_units', 'Other nearby units counted by Soul Rip', 0, 30)], packets: c => [magic(Math.min(c.param('soul_rip_units', 0), c.v('undying_soul_rip', 'max_units')) * c.v('undying_soul_rip', 'damage_per_unit'))], notes: ['Soul Rip excludes Undying and its target; the lone dummy setup has no other units by default.'] },
    unavailable('undying_tombstone', 'Tombstone spawns attacking zombies; their spawn, attack and survival timeline is separate from the hero.'),
  ],
  ursa: [
    { key: 'ursa_earthshock', channel: c => c.v('ursa_earthshock', 'hop_duration'), packets: c => [magic(c.v('ursa_earthshock', 'AbilityDamage'), c.v('ursa_earthshock', 'hop_duration'))], notes: ['Earthshock lands beside the dummy; existing Fury Swipes stacks remain at the local setting.'] },
  ],
  vengefulspirit: [
    direct('vengefulspirit_magic_missile', 'magic_missile_damage', 'magic_missile_speed'),
    direct('vengefulspirit_wave_of_terror', 'damage', 'wave_speed', 'pure'),
    direct('vengefulspirit_nether_swap'),
  ],
  venomancer: [
    { key: 'venomancer_venomous_gale', packets: c => {
      const k = 'venomancer_venomous_gale', hit = travel(c, k, 'speed'), interval = c.v(k, 'tick_interval')
      return [magic(c.v(k, 'strike_damage'), hit), { ...ticks(c.v(k, 'tick_damage'), interval, c.v(k, 'duration'), hit + interval), refresh: k, refreshDelay: hit }]
    } },
    { key: 'venomancer_snakebite', packets: c => {
      const k = 'venomancer_snakebite', interval = c.v(k, 'damage_interval')
      return [magic(c.v(k, 'base_damage')), { ...ticks(c.v(k, 'tick_damage') * interval, interval, c.v(k, 'duration')), refresh: k }]
    }, notes: ['Idle dummy does not attack, so Snakebite has no retaliation damage.'] },
    { key: 'venomancer_noxious_plague', packets: c => {
      const k = 'venomancer_noxious_plague', hit = travel(c, k, 'projectile_speed'), interval = c.v(k, 'damage_tick_rate')
      return [magic(c.v(k, 'impact_damage'), hit), { ...ticks(c.targetMaxHealth * c.v(k, 'damage_per_second') / 100 * interval, interval, c.v(k, 'debuff_duration'), hit + interval), refresh: k, refreshDelay: hit }]
    }, notes: [fixedHealthNote, 'Spreading to other units is excluded.'] },
    unavailable('venomancer_plague_ward', 'Plague Ward attacks need summoned-unit attack timing and their independent Poison Sting application.'),
  ],
  viper: [
    { key: 'viper_nethertoxin', packets: c => {
      const k = 'viper_nethertoxin', hit = travel(c, k, 'projectile_speed'), interval = 0.5, duration = c.v(k, 'duration')
      return Array.from({ length: Math.floor(duration / interval) }, (_, i) => ({ ...magic((c.v(k, 'min_damage') + (c.v(k, 'max_damage') - c.v(k, 'min_damage')) * Math.min(1, i * interval / c.v(k, 'max_duration'))) * interval, hit + (i + 1) * interval), refresh: k, refreshDelay: hit }))
    }, notes: ['Dummy remains in Nethertoxin; damage ramps to maximum over four seconds.'] },
    { key: 'viper_viper_strike', packets: c => {
      const k = 'viper_viper_strike', hit = travel(c, k, 'projectile_speed')
      return [{ ...ticks(c.v(k, 'damage'), 1, c.v(k, 'duration'), hit), refresh: k, refreshDelay: hit }]
    } },
    unavailable('viper_nose_dive', 'Nosedive applies Corrosive Skin and fear after movement; the inherited debuff timing needs a dedicated adapter.', 'scepter'),
  ],
  visage: [
    { key: 'visage_soul_assumption', inputs: [input('soul_assumption_charges', 'Soul Assumption charges per cast', 0, 6)], packets: c => [magic(c.v('visage_soul_assumption', 'soul_base_damage') + Math.min(c.param('soul_assumption_charges', 0), c.v('visage_soul_assumption', 'stack_limit')) * c.v('visage_soul_assumption', 'soul_charge_damage'), travel(c, 'visage_soul_assumption', 'bolt_speed'))], notes: ['Charges are supplied per cast; nearby damage does not generate them automatically.'] },
    unavailable('visage_summon_familiars', 'Familiars are separate units with attack and Stone Form timelines.'),
  ],
  void_spirit: [
    { key: 'void_spirit_aether_remnant', packets: c => [magic(c.v('void_spirit_aether_remnant', 'impact_damage'), travel(c, 'void_spirit_aether_remnant', 'projectile_speed') + c.v('void_spirit_aether_remnant', 'activation_delay'))], notes: ['Remnant faces and immediately catches the dummy after activating.'] },
    { key: 'void_spirit_dissimilate', channel: c => c.v('void_spirit_dissimilate', 'phase_duration'), packets: c => [magic(c.v('void_spirit_dissimilate', 'AbilityDamage'), c.v('void_spirit_dissimilate', 'phase_duration'))], notes: ['Exit portal hits the dummy.'] },
    { ...direct('void_spirit_resonant_pulse', 'damage', 'speed'),
      charges: c => c.scepter ? c.v('void_spirit_resonant_pulse', 'max_charges') : 0,
      chargeRestore: c => c.scepter ? c.v('void_spirit_resonant_pulse', 'charge_restore_time') : 0,
      cooldown: c => c.scepter ? 0.25 : c.v('void_spirit_resonant_pulse', 'AbilityCooldown'),
      notes: ['Scepter grants two charges with a 0.25-second guard between casts.'],
    },
    unavailable('void_spirit_astral_step', 'Astral Step performs attacks with item procs before its delayed magical pop; forced attacks need a dedicated timeline.'),
  ],
  warlock: [
    { key: 'warlock_shadow_word', packets: c => {
      const k = 'warlock_shadow_word', interval = c.v(k, 'tick_interval')
      return [{ ...ticks(c.v(k, 'damage') * interval, interval, c.v(k, 'duration'), 0), refresh: k }]
    } },
    { key: 'warlock_upheaval', channel: c => Math.min(c.param('upheaval_channel', 3), c.v('warlock_upheaval', 'AbilityChannelTime')), inputs: [input('upheaval_channel', 'Upheaval channel seconds', 3, 16, 0.1, 0.1)], packets: c => {
      const k = 'warlock_upheaval', duration = Math.min(c.param('upheaval_channel', 3), c.v(k, 'AbilityChannelTime')), interval = c.v(k, 'damage_tick_interval')
      return Array.from({ length: Math.floor(duration / interval) }, (_, i) => magic(Math.min(c.v(k, 'max_damage'), c.v(k, 'damage_per_second') * (i + 1) * interval) * interval, (i + 1) * interval))
    }, unsupported: c => c.shard ? 'Shard Upheaval summons Imps; their attacks and explosion damage are not yet simulated.' : undefined, notes: ['Damage ramp is sampled at its one-second damage intervals; target stays in the area.'] },
    unavailable('warlock_rain_of_chaos', 'Chaotic Offering damage comes from summoned Golems and their passive attacks; the landing stun deals no damage.'),
    unavailable('warlock_fatal_bonds', 'Fatal Bonds needs at least one other unit taking damage; it adds no damage to a lone idle dummy.'),
  ],
  weaver: [
    { key: 'weaver_shukuchi', packets: c => [magic(c.v('weaver_shukuchi', 'damage'), c.distance / Math.max(c.movementSpeed, c.v('weaver_shukuchi', 'min_movespeed_override')))], notes: ['Weaver passes through the dummy once per Shukuchi.'], unsupported: c => c.v('weaver_shukuchi', 'shukuchi_attack_mark_radius') > 0 ? 'Shukuchi upgrade adds a delayed attack; forced attacks need a dedicated timeline.' : undefined },
    unavailable('weaver_the_swarm', 'Beetle attacks progressively reduce armor; current local Swarm stacks are held fixed.'),
  ],
  windrunner: [
    { key: 'windrunner_powershot', channel: c => c.v('windrunner_powershot', 'AbilityChannelTime'), packets: c => [magic(c.v('windrunner_powershot', 'powershot_damage'), c.v('windrunner_powershot', 'AbilityChannelTime') + travel(c, 'windrunner_powershot', 'arrow_speed'))], notes: ['Full-charge Powershot hits the dummy first; no damage reduction from prior units.'] },
  ],
  winter_wyvern: [
    { ...direct('winter_wyvern_splinter_blast'), defaultEnabled: false, unsupported: 'Splinter Blast damages secondary targets only; the lone dummy used as its primary target receives no damage.' },
    unavailable('winter_wyvern_winters_curse', 'Winter’s Curse needs nearby enemy attackers and target damage immunity; a lone dummy cannot supply those attacks.'),
  ],
  witch_doctor: [
    { ...direct('witch_doctor_paralyzing_cask', 'base_damage', 'speed'), notes: ['One initial Cask hit; no second unit is available for bounces.'] },
    { ...dot('witch_doctor_maledict', 'AbilityDamage', 'AbilityDuration'), unsupported: 'Maledict bursts depend on accumulated health loss after application, including all intervening damage.', defaultEnabled: false },
    { key: 'witch_doctor_death_ward', channel: c => c.v('witch_doctor_death_ward', 'AbilityChannelTime'), inputs: [input('ward_distance', 'Death Ward distance to dummy', 0, 600)], packets: c => wardPackets(c, c.v('witch_doctor_death_ward', 'AbilityChannelTime'), 0.22, c.param('ward_distance', 0)), notes: ['Ward attacks immediately and every 0.22 seconds. Its pure attacks ignore caster spell amplification; Scepter bounces cannot hit the same dummy twice.'] },
    { key: 'witch_doctor_voodoo_switcheroo', requires: 'shard', channel: c => c.v('witch_doctor_voodoo_switcheroo', 'duration'), packets: c => wardPackets(c, c.v('witch_doctor_voodoo_switcheroo', 'duration'), 0.22 / (1 - c.v('witch_doctor_voodoo_switcheroo', 'attack_speed_reduction') / 100), c.distance), notes: ['The hidden hero cannot act during Switcheroo. Uses Death Ward rank with the Shard attack-speed reduction.'] },
  ],
  skeleton_king: [
    { key: 'skeleton_king_hellfire_blast', packets: c => {
      const k = 'skeleton_king_hellfire_blast', hit = travel(c, k, 'blast_speed'), start = hit + c.v(k, 'blast_stun_duration')
      return [magic(c.v(k, 'damage'), hit), { ...ticks(c.v(k, 'blast_dot_damage'), 1, c.v(k, 'blast_dot_duration'), start), refresh: k, refreshDelay: hit }]
    }, notes: ['Wraithfire damage over time begins after the initial stun.'] },
    unavailable('skeleton_king_bone_guard', 'Bone Guard requires skeleton charge count and separate summoned-unit attacks.'),
  ],
  zuus: [
    ...['zuus_arc_lightning', 'zuus_lightning_bolt', 'zuus_heavenly_jump', 'zuus_thundergods_wrath'].map(key => ({
      key, packets: (c: SpellContext) => [magic(c.targetCurrentHealth * c.v('zuus_static_field', 'damage_health_pct') / 100), magic(c.v(key, key === 'zuus_arc_lightning' ? 'arc_damage' : 'damage'))],
      notes: ['Includes one Static Field trigger per spell using the shared dummy’s held current health.'],
    })),
    { key: 'zuus_cloud', requires: 'scepter', packets: c => {
      const k = 'zuus_cloud', interval = c.v(k, 'cloud_bolt_interval')
      if (c.rank('zuus_lightning_bolt') <= 0) return []
      return [ticks(c.v('zuus_lightning_bolt', 'damage') + c.targetCurrentHealth * c.v('zuus_static_field', 'damage_health_pct') / 100, interval, c.v(k, 'cloud_duration'), 0)]
    }, notes: ['Nimbus remains alive over the dummy and strikes immediately. This snapshot sources Nimbus damage to Zeus; its strike interval still ignores cooldown reduction. Lightning Hands is already in the attack model.'] },
  ],
}
