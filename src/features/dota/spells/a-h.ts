import type { HeroSpells, SpellContext, SpellPacket, SpellSpec } from './types'

const magical = 'magical' as const
const value = (c: SpellContext, key: string, field: string) => c.v(key, field)
const travel = (c: SpellContext, key: string, speed: string) => c.distance / Math.max(1, c.v(key, speed))
const hit = (key: string, field: string, type: SpellPacket['type'] = magical, speed?: string): SpellSpec => ({
  key, packets: c => [{ amount: value(c, key, field), type, delay: speed ? travel(c, key, speed) : 0 }],
})
const unresolved = (key: string, reason: string, requires?: SpellSpec['requires']): SpellSpec => ({ key, requires, defaultEnabled: false, unsupported: reason })
// Explicit per-spell rates below are DPS; packet amounts are damage per tick.
const ticks = (amount: number, interval: number, duration: number, type: SpellPacket['type'] = magical, delay = interval, refresh?: string): SpellPacket => ({
  amount: amount * interval, type, interval, count: Math.max(0, Math.floor(duration / interval + 1e-8)), delay, refresh,
})
const dot = (key: string, field: string, duration: string, interval: number | string, type: SpellPacket['type'] = magical, immediate = false): SpellSpec => ({
  key, packets: c => {
    const spacing = typeof interval === 'string' ? c.v(key, interval) : interval
    return [ticks(c.v(key, field), spacing, c.v(key, duration), type, immediate ? 0 : spacing, key)]
  },
})
const napalmDamage = (c: SpellContext) => Math.min(c.n('napalmStacks'), c.shard ? Infinity : c.v('batrider_sticky_napalm', 'max_stacks')) * c.v('batrider_sticky_napalm', 'damage')
const held = 'Selected local buffs and target debuffs are held at their configured values; this cast does not build their stacks.'
const summons = 'Summon attacks and independent unit spell rotations need their own timeline and are not included.'

export const aHSpells: HeroSpells = {
  abaddon: [
    hit('abaddon_death_coil', 'damage_heal', magical, 'missile_speed'),
    unresolved('abaddon_aphotic_shield', 'Shield explosion and Shard retaliation require incoming damage or expiry; the stationary dummy does not attack.'),
    { ...dot('abaddon_borrowed_time', 'immolate_damage', 'duration', 'immolate_tick'), defaultEnabled: false, castPoint: () => 0, notes: ['Only the selected immolation talent deals damage; the dummy stays in its aura.'] },
  ],
  alchemist: [
    { ...dot('alchemist_acid_spray', 'damage', 'duration', 'tick_rate', 'physical', true), notes: [held] },
    unresolved('alchemist_unstable_concoction', 'Brewing, throwing and self-explosion require a two-stage cast timeline; maximum damage is not assumed instantly.'),
  ],
  ancient_apparition: [
    { key: 'ancient_apparition_cold_feet', packets: c => [{ amount: c.v('ancient_apparition_cold_feet', 'damage_per_second') / 2, type: magical, interval: 0.5, count: 8, delay: 0, refresh: 'ancient_apparition_cold_feet' }], notes: ['The dummy stays within the Cold Feet break radius.'] },
    { ...dot('ancient_apparition_ice_vortex', 'damage_per_second', 'vortex_duration', 1), notes: [held] },
    unresolved('ancient_apparition_ice_blast', 'Tracer release, returning blast travel and Shard Cold Feet require a two-stage timeline; shatter is not raw damage.'),
  ],
  antimage: [
    { key: 'antimage_mana_void', packets: c => [{ amount: c.targetMissingMana * c.v('antimage_mana_void', 'mana_void_damage_per_mana'), type: magical }], notes: ['Missing mana is a fixed scenario input; attack mana burn does not update it.'] },
  ],
  arc_warden: [
    { ...dot('arc_warden_flux', 'damage_per_second', 'duration', 'think_interval'), notes: ['The dummy is isolated, so Flux stays active.'] },
    { key: 'arc_warden_spark_wraith', packets: c => [{ amount: c.v('arc_warden_spark_wraith', 'spark_damage_base'), type: magical, delay: c.v('arc_warden_spark_wraith', 'base_activation_delay') }], notes: ['Spark Wraith is placed directly on the stationary dummy; activation delay applies.'] },
    unresolved('arc_warden_tempest_double', summons),
  ],
  axe: [
    { ...dot('axe_battle_hunger', 'damage_per_second', 'duration', 1, 'physical'), packets: c => [ticks(c.v('axe_battle_hunger', 'damage_per_second'), 1, c.v('axe_battle_hunger', 'duration'), 'physical', 1, c.shard ? undefined : 'axe_battle_hunger')], notes: ['The dummy does not kill another unit to remove Battle Hunger.'] },
    { ...hit('axe_culling_blade', 'damage', 'pure'), notes: ['Raw damage only; execute kills, cooldown resets and permanent armor are excluded.'] },
    { key: 'axe_berserkers_call', requires: 'shard', packets: c => [ticks(c.v('axe_battle_hunger', 'damage_per_second'), 1, c.v('axe_battle_hunger', 'duration'), 'physical')], notes: ['Shard applies the learned Battle Hunger. Retaliation from enemy attacks is excluded.'] },
  ],
  bane: [
    dot('bane_enfeeble', 'enfeeble_tick_damage', 'duration', 'damage_tick_rate', 'pure', true),
    hit('bane_brain_sap', 'brain_sap_damage', 'pure'),
    { key: 'bane_fiends_grip', channel: c => c.scepter ? 0 : c.v('bane_fiends_grip', 'AbilityChannelTime'), packets: c => [{ amount: c.v('bane_fiends_grip', 'fiend_grip_damage') * c.v('bane_fiends_grip', 'fiend_grip_tick_interval'), type: 'pure', delay: 0, interval: c.v('bane_fiends_grip', 'fiend_grip_tick_interval'), count: Math.ceil(c.v('bane_fiends_grip', 'AbilityChannelTime') / c.v('bane_fiends_grip', 'fiend_grip_tick_interval')), refresh: 'bane_fiends_grip' }], notes: ['With Scepter, an uninterrupted illusion maintains Grip while Bane acts; overlapping Grips do not multiply damage.'] },
  ],
  batrider: [
    { ...hit('batrider_sticky_napalm', 'application_damage'), castPoint: () => 0, notes: [held] },
    { key: 'batrider_flamebreak', packets: c => {
      const key = 'batrider_flamebreak', delay = travel(c, key, 'speed')
      const napalm = napalmDamage(c)
      return [{ amount: c.v(key, 'damage_impact') + napalm, type: magical, delay }, { ...ticks(c.v(key, 'damage_per_second') + napalm, 1, c.v(key, 'damage_duration'), magical), delay: delay + 1, refresh: key, refreshDelay: delay }]
    }, notes: [held] },
    { key: 'batrider_firefly', castPoint: () => 0, packets: c => {
      const key = 'batrider_firefly', interval = c.v(key, 'tick_interval')
      return [{ ...ticks(c.v(key, 'damage_per_second'), interval, c.v(key, 'duration'), magical, interval, key), amount: c.v(key, 'damage_per_second') * interval + napalmDamage(c) }]
    }, notes: ['The dummy remains in Firefly. ' + held] },
    unresolved('batrider_flaming_lasso', 'Lasso disables Batrider’s attacks while allowing spells; that separate disarm timeline is not modeled.'),
  ],
  beastmaster: [
    unresolved('beastmaster_wild_axes', 'Outbound / returning axe travel and per-hit amplification stacks need a geometric timeline; the selected held Axes debuff still affects damage.'),
    hit('beastmaster_primal_roar', 'damage'),
    unresolved('beastmaster_summon_razorback', summons),
    unresolved('beastmaster_summon_raptor', summons),
  ],
  bex: [
    { key: 'bex_cosmic_horrors', packets: c => [{
      amount: c.v('bex_cosmic_horrors', 'impact_damage'), type: magical,
      delay: c.v('bex_cosmic_horrors', 'projectile_travel_time'),
    }], notes: ['Only the glob impact hits the dummy in this estimate. ' + summons] },
    { key: 'bex_eldritch_grasp', castPoint: () => 0, packets: c => {
      const get = (field: string) => c.v('bex_eldritch_grasp', field)
      const count = get('latch_tick_count'), interval = get('duration') / count
      const travelTime = Math.max(0, Math.min(c.distance, get('tentacle_range')) - get('tentacle_pull_to_range')) / get('pull_speed')
      return [
        { amount: get('damage_per_second') * interval, type: magical, delay: get('latch_first_tick_delay'), interval, count },
        { amount: get('pull_damage'), type: magical, delay: get('duration') + travelTime },
      ]
    }, notes: ['Grasp stays latched. Pull distance uses the target distance capped at the initial grab radius.'] },
    { key: 'bex_shriek', packets: c => {
      const key = 'bex_shriek', count = c.v(key, 'projectile_count')
      return [{ amount: c.v(key, 'damage'), type: magical, count,
        interval: c.v(key, 'AbilityChannelTime') / count, delay: travel(c, key, 'projectile_speed') }]
    }, notes: ['Shriek fires from channel start. All projectiles are aimed at the dummy.'] },
    unresolved('bex_tendril', summons, 'scepter'),
    { key: 'bex_howling_mass', defaultEnabled: false,
      disarm: c => c.v('bex_howling_mass', 'duration'),
      packets: c => {
        const key = 'bex_howling_mass'
        return [ticks(c.v(key, 'damage_per_second'), c.v(key, 'damage_tick_rate'), c.v(key, 'duration'))]
      }, notes: ['Assumes full contact and an intact barrier from cast completion. Normal attacks stop while transformed. Engorge and Shard summons are excluded.'] },
    { ...unresolved('bex_engorge', 'Swallowing the target interrupts other hits. Invulnerability and ejection timing are excluded.'), rankAbility: 'bex_howling_mass' },
  ],
  bloodseeker: [
    { key: 'bloodseeker_blood_bath', packets: c => [{ amount: c.v('bloodseeker_blood_bath', 'damage'), type: 'pure', delay: c.v('bloodseeker_blood_bath', 'delay') }] },
    { key: 'bloodseeker_rupture', packets: c => [{ amount: c.targetCurrentHealth * c.v('bloodseeker_rupture', 'hp_pct') / 100, type: 'pure' }], notes: ['Only initial current-health damage; the stationary dummy takes no movement damage. Current health stays at the entered value.'], cooldown: c => c.scepter ? 0 : c.v('bloodseeker_rupture', 'AbilityCooldown'), chargeRestore: c => c.v('bloodseeker_rupture', 'AbilityCooldown') },
  ],
  bounty_hunter: [
    { key: 'bounty_hunter_shuriken_toss', packets: c => {
      const delay = travel(c, 'bounty_hunter_shuriken_toss', 'speed')
      return [{ amount: c.v('bounty_hunter_shuriken_toss', 'bonus_damage'), type: magical, delay }, ...(c.scepter ? [{ amount: c.v('bounty_hunter_jinada', 'bonus_damage'), type: 'physical' as const, delay }] : [])]
    }, notes: [held, 'Scepter adds a physical Jinada spell hit, independent of the attack Jinada cooldown.'] },
  ],
  brewmaster: [
    hit('brewmaster_thunder_clap', 'damage'),
    unresolved('brewmaster_cinder_brew', 'Cinder Brew ignition depends on the next damaging event; its refreshed burn and impact need a trigger timeline.'),
    unresolved('brewmaster_primal_split', summons),
  ],
  bristleback: [
    { key: 'bristleback_quill_spray', castPoint: () => 0, inputs: [{ key: 'quillStacks', label: 'Fixed existing Quill stacks at each cast', default: 0, min: 0, max: 30 }], packets: c => [{ amount: Math.min(c.v('bristleback_quill_spray', 'max_damage'), c.v('bristleback_quill_spray', 'quill_base_damage') + c.param('quillStacks', 0) * c.v('bristleback_quill_spray', 'quill_stack_damage')), type: 'physical', delay: travel(c, 'bristleback_quill_spray', 'projectile_speed') }], notes: ['Quill stacks stay at the entered value; sequential casts do not build stacks.'] },
    unresolved('bristleback_bristleback', 'Scepter’s directional quill barrage and passive retaliation need incoming damage / stack timing.', 'scepter'),
    unresolved('bristleback_hairball', 'Hairball applies Quill and Goo stacks together; their damage/debuff sequence is not modeled.', 'shard'),
  ],
  broodmother: [
    hit('broodmother_spawn_spiderlings', 'damage', magical, 'projectile_speed'),
    unresolved('broodmother_sticky_snare', 'The stationary dummy cannot cross the snare; trap contact and charge consumption are not modeled.', 'scepter'),
  ],
  centaur: [
    { ...hit('centaur_hoof_stomp', 'stomp_damage'), castPoint: c => c.v('centaur_hoof_stomp', 'windup_time') },
    { key: 'centaur_double_edge', packets: c => [{ amount: c.v('centaur_double_edge', 'edge_damage') + c.stats.attributes[0] * c.v('centaur_double_edge', 'strength_damage') / 100, type: magical }], notes: ['Double Edge uses item-scaled Strength. Shard Strength stacks use the selected held local buff.'] },
    unresolved('centaur_stampede', 'Trample requires Centaur to run through the target; movement/collision timing is outside the stationary attack scenario.'),
  ],
  chaos_knight: [
    { key: 'chaos_knight_chaos_bolt', packets: c => [{ amount: (c.v('chaos_knight_chaos_bolt', 'damage_min') + c.v('chaos_knight_chaos_bolt', 'damage_max')) / 2, type: magical, delay: travel(c, 'chaos_knight_chaos_bolt', 'chaos_bolt_speed') }], notes: ['Expected damage averages the uniform minimum/maximum range.'], unsupported: c => c.shard ? 'Chaos Bolt’s Shard illusion attacks are not modeled.' : undefined },
    unresolved('chaos_knight_phantasm', summons),
  ],
  chen: [hit('chen_penitence', 'damage', magical, 'speed'), unresolved('chen_zealot', summons)],
  clinkz: [
    unresolved('clinkz_burning_barrage', 'Barrage fires instant attacks with item on-hit effects; ordinary spell packets would omit those interactions.', 'shard'),
    unresolved('clinkz_burning_army', summons, 'scepter'),
    unresolved('clinkz_wind_walk', 'Skeleton Walk damage comes from summoned archers; their independent attacks are not modeled.'),
  ],
  rattletrap: [
    { ...dot('rattletrap_battery_assault', 'damage', 'duration', 'interval'), castPoint: () => 0, packets: c => [{ amount: c.v('rattletrap_battery_assault', 'damage'), type: magical, delay: 0, interval: c.v('rattletrap_battery_assault', 'interval'), count: Math.ceil(c.v('rattletrap_battery_assault', 'duration') / c.v('rattletrap_battery_assault', 'interval') - 1e-8), refresh: 'rattletrap_battery_assault' }], notes: ['The dummy is the only target inside Battery Assault range.'] },
    { ...hit('rattletrap_rocket_flare', 'damage', magical, 'speed'), unsupported: c => c.on('overclock') && c.scepter ? 'Overclocking’s extra flares have separate impact positions and timings.' : undefined },
    hit('rattletrap_hookshot', 'damage', magical, 'speed'),
    unresolved('rattletrap_power_cogs', 'Cog contact/launches and repeated mana burns depend on positioning; surrounding the dummy does not imply a hit.'),
  ],
  crystal_maiden: [
    hit('crystal_maiden_crystal_nova', 'nova_damage'),
    dot('crystal_maiden_frostbite', 'damage_per_second', 'duration', 'tick_interval'),
    unresolved('crystal_maiden_freezing_field', 'Random explosion hit probability depends on distance and geometry; assuming every explosion hits would overstate single-target damage.'),
    unresolved('crystal_maiden_crystal_clone', 'The clone must be destroyed to apply Frostbite; clone destruction timing is not modeled.', 'shard'),
  ],
  dark_seer: [
    hit('dark_seer_vacuum', 'damage'),
    { key: 'dark_seer_ion_shell', packets: c => [{ ...ticks(c.v('dark_seer_ion_shell', 'damage_per_second'), c.v('dark_seer_ion_shell', 'tick_interval'), c.v('dark_seer_ion_shell', 'duration'), magical, c.v('dark_seer_ion_shell', 'tick_interval'), 'dark_seer_ion_shell'), refreshMode: 'preserve-phase', refreshDuration: c.v('dark_seer_ion_shell', 'duration') }], notes: ['Ion Shell is on Dark Seer, who stays next to the dummy; casting it on the dummy would not damage it.'] },
    { key: 'dark_seer_surge', requires: 'shard', packets: c => [ticks(c.v('dark_seer_surge', 'trail_damage'), c.v('dark_seer_surge', 'trail_damage_interval'), c.v('dark_seer_surge', 'trail_duration'), magical, c.v('dark_seer_surge', 'trail_damage_interval'), 'dark_seer_surge')], notes: ['The dummy stays on one Shard trail segment for its full lifetime; multiple segments do not stack.'] },
    unresolved('dark_seer_wall_of_replica', 'Wall crossing damage and target-derived illusion attacks require collision and a target build.'),
  ],
  dark_willow: [
    { key: 'dark_willow_bramble_maze', packets: c => [{ amount: c.v('dark_willow_bramble_maze', 'damage_per_tick'), type: magical, delay: c.v('dark_willow_bramble_maze', 'initial_creation_delay') + c.v('dark_willow_bramble_maze', 'latch_creation_delay') + 0.5, interval: 0.5, count: c.v('dark_willow_bramble_maze', 'latch_duration') / 0.5 }], notes: ['The first bramble is placed directly on the dummy; only one bramble root is counted.'] },
    { key: 'dark_willow_bedlam', castPoint: () => 0, packets: c => [{ amount: c.v('dark_willow_bedlam', 'attack_damage'), type: magical, interval: c.v('dark_willow_bedlam', 'attack_interval'), delay: c.v('dark_willow_bedlam', 'attack_interval'), count: Math.floor(c.v('dark_willow_bedlam', 'roaming_duration') / c.v('dark_willow_bedlam', 'attack_interval')), refresh: 'dark_willow_bedlam' }], notes: ['The dummy remains within Jex’s attack radius for every strike; orbit entry/exit and projectile travel are excluded.'] },
    { ...hit('dark_willow_terrorize', 'impact_damage', magical, 'destination_travel_speed'), defaultEnabled: false, notes: ['Damage is zero unless its impact-damage talent is selected.'] },
    unresolved('dark_willow_cursed_crown', 'Shard brambles spawn around the target; additional contacts require movement and cannot be assumed on a stationary dummy.', 'shard'),
  ],
  dawnbreaker: [
    unresolved('dawnbreaker_fire_wreath', 'Starbreaker performs three attacks with Luminosity and item interactions; those attacks need a dedicated attack event model.'),
    unresolved('dawnbreaker_celestial_hammer', 'Outbound/returning hammer hits and the fire trail depend on recall position and time.'),
    { key: 'dawnbreaker_solar_guardian', channel: c => c.v('dawnbreaker_solar_guardian', 'AbilityChannelTime') + c.v('dawnbreaker_solar_guardian', 'airtime_duration'), packets: c => {
      const key = 'dawnbreaker_solar_guardian', duration = c.v(key, 'AbilityChannelTime') + c.v(key, 'airtime_duration'), interval = c.v(key, 'pulse_interval')
      return [{ amount: c.v(key, 'base_damage'), type: magical, delay: 0, interval, count: Math.ceil(duration / interval) }, { amount: c.v(key, 'land_damage'), type: magical, delay: duration }]
    }, notes: ['A valid allied landing anchor is assumed beside the stationary dummy.'], unsupported: c => c.scepter ? 'Scepter’s optional extended airborne duration and landing command need a two-stage timeline.' : undefined },
  ],
  dazzle: [
    { key: 'dazzle_poison_touch', packets: c => [{ ...ticks(c.v('dazzle_poison_touch', 'damage'), 1, c.v('dazzle_poison_touch', 'duration'), 'physical'), delay: travel(c, 'dazzle_poison_touch', 'projectile_speed') + 1, refresh: 'dazzle_poison_touch', refreshDelay: travel(c, 'dazzle_poison_touch', 'projectile_speed') }], notes: ['Natural poison duration only; attack-based duration refreshes are not included.'] },
    { ...hit('dazzle_shadow_wave', 'damage', 'physical'), notes: ['One self-heal splash hits a nearby dummy; no additional allied bounce splashes.'] },
    unresolved('dazzle_nothl_projection', 'Projection creates a separate soul casting state and Shadow Wave cooldown modifier; it is not a direct damage cast.'),
  ],
  death_prophet: [
    { ...hit('death_prophet_carrion_swarm', 'damage', magical, 'speed'), unsupported: c => c.scepter ? 'Scepter ghosts generated by spell hits need their own travel/attack timeline.' : undefined },
    { ...dot('death_prophet_spirit_siphon', 'damage', 'haunt_duration', 0.25), cooldown: c => c.v('death_prophet_spirit_siphon', 'haunt_duration'), charges: c => c.v('death_prophet_spirit_siphon', 'AbilityCharges') + (c.shard ? c.v('death_prophet_spirit_siphon', 'shard_bonus_charges') : 0), notes: ['One tether on this target; the next charge is used only after its tether expires.'], unsupported: c => c.scepter ? 'Scepter spell-hit ghosts are not included in this tether timeline.' : undefined },
    unresolved('death_prophet_exorcism', 'Spirits spawn, travel to the target and return independently; multiplying their damage by an invented attack rate would be misleading.'),
  ],
  disruptor: [
    { key: 'disruptor_thunder_strike', packets: c => [{ amount: c.v('disruptor_thunder_strike', 'strike_damage') + c.v('disruptor_thunder_strike', 'strike_damage_bonus'), type: magical, delay: 0, interval: c.v('disruptor_thunder_strike', 'strike_interval'), count: c.v('disruptor_thunder_strike', 'strikes'), refresh: 'disruptor_thunder_strike' }] },
    unresolved('disruptor_glimpse', 'Glimpse damage scales with actual backtracked distance; a stationary dummy has no movement history.'),
    unresolved('disruptor_static_storm', 'Static Storm’s increasing per-pulse damage curve is not specified by the snapshot; maximum DPS is not applied from its first pulse.'),
    { ...dot('disruptor_kinetic_field', 'damage_per_second', 'duration', 'tick_rate'), defaultEnabled: false, packets: c => [{ ...ticks(c.v('disruptor_kinetic_field', 'damage_per_second'), c.v('disruptor_kinetic_field', 'tick_rate'), c.v('disruptor_kinetic_field', 'duration')), delay: c.v('disruptor_kinetic_field', 'formation_time') + c.v('disruptor_kinetic_field', 'tick_rate'), refresh: 'disruptor_kinetic_field', refreshDelay: c.v('disruptor_kinetic_field', 'formation_time') }], notes: ['Only the damage talent contributes; dummy stays on the field boundary.'] },
    { ...dot('disruptor_kinetic_fence', 'damage_per_second', 'duration', 'tick_rate'), requires: 'shard', defaultEnabled: false, unsupported: 'Fence contact and shared Kinetic Field cooldowns need a boundary-contact timeline.' },
  ],
  doom_bringer: [
    { ...dot('doom_bringer_scorched_earth', 'damage_per_second', 'duration', 1), castPoint: () => 0, notes: ['The dummy remains inside Scorched Earth. Lvl ? Pain echoes are delayed by their snapshot duration.'] },
    dot('doom_bringer_doom', 'damage', 'duration', 1, 'pure'),
  ],
  dragon_knight: [
    hit('dragon_knight_breathe_fire', 'damage', magical, 'speed'),
    { key: 'dragon_knight_dragon_tail', castPoint: () => 0, packets: c => [{ amount: c.v('dragon_knight_dragon_tail', 'damage'), type: magical, delay: c.rank('dragon_knight_elder_dragon_form') ? travel(c, 'dragon_knight_dragon_tail', 'projectile_speed') : 0 }] },
    { ...dot('dragon_knight_fireball', 'damage', 'duration', 'burn_interval'), requires: 'shard', notes: ['The target remains inside Fireball; lingering burn after leaving is irrelevant.'] },
  ],
  drow_ranger: [
    { key: 'drow_ranger_multishot', castPoint: () => 0, channel: c => c.v('drow_ranger_multishot', 'AbilityChannelTime'), packets: c => [{ amount: c.stats.attackDamage * c.v('drow_ranger_multishot', 'arrow_damage_pct') / 100, type: 'physical', delay: 0.1 + travel(c, 'drow_ranger_multishot', 'arrow_speed'), interval: (c.v('drow_ranger_multishot', 'AbilityChannelTime') - 0.1) / Math.max(1, c.v('drow_ranger_multishot', 'wave_count')), count: c.v('drow_ranger_multishot', 'wave_count'), spellAmplified: true }], notes: ['One arrow per wave hits the dummy. Multishot does not trigger normal attack item effects.'], unsupported: c => c.scepter ? 'Multishot applies Hypothermia stacks with Scepter; the evolving stack sequence is not modeled.' : undefined },
  ],
  earth_spirit: [
    { ...hit('earth_spirit_boulder_smash', 'rock_damage', magical, 'speed'), castPoint: () => 0, notes: ['A Stone Remnant is available to kick through the dummy; the dummy is not displaced.'] },
    { key: 'earth_spirit_rolling_boulder', castPoint: () => 0, channel: c => c.v('earth_spirit_rolling_boulder', 'delay') + travel(c, 'earth_spirit_rolling_boulder', 'rock_speed'), packets: c => [{ amount: c.v('earth_spirit_rolling_boulder', 'damage') + c.stats.attributes[0] * c.v('earth_spirit_rolling_boulder', 'damage_str') / 100, type: magical, delay: c.v('earth_spirit_rolling_boulder', 'delay') + travel(c, 'earth_spirit_rolling_boulder', 'rock_speed') }], notes: ['Roll consumes an available remnant and hits the dummy; subsequent casts retain the configured distance.'] },
    { ...hit('earth_spirit_geomagnetic_grip', 'rock_damage', magical, 'pull_units_per_second'), notes: ['A remnant is placed across the dummy and pulled through it.'] },
    { key: 'earth_spirit_petrify', requires: 'scepter', packets: c => [{ amount: c.v('earth_spirit_petrify', 'damage'), type: magical, delay: c.v('earth_spirit_petrify', 'duration') }], notes: ['Petrifies a nearby remnant/other unit; the dummy is beside the explosion, not invulnerable itself.'] },
    dot('earth_spirit_magnetize', 'damage_per_second', 'damage_duration', 'damage_interval'),
  ],
  earthshaker: [
    { key: 'earthshaker_fissure', supportRanks: ['earthshaker_aftershock'], packets: c => [{ amount: c.v('earthshaker_fissure', 'fissure_damage'), type: magical }, ...(c.distance <= c.v('earthshaker_aftershock', 'aftershock_range') ? [{ amount: c.v('earthshaker_aftershock', 'aftershock_damage'), type: magical }] : [])], unsupported: c => c.shard && c.distance > c.v('earthshaker_aftershock', 'aftershock_range') ? 'Aftershock propagation along an existing fissure needs a separate location/lifetime state.' : undefined },
    unresolved('earthshaker_echo_slam', 'Echo propagation and Aftershock need separately timed effects; nearby extra enemies are not assumed.'),
  ],
  elder_titan: [
    { key: 'elder_titan_echo_stomp', channel: c => c.v('elder_titan_echo_stomp', 'AbilityChannelTime'), packets: c => [{ amount: c.v('elder_titan_echo_stomp', 'stomp_damage'), type: 'physical', delay: c.v('elder_titan_echo_stomp', 'AbilityChannelTime') }, { amount: c.v('elder_titan_echo_stomp', 'stomp_damage'), type: magical, delay: c.v('elder_titan_echo_stomp', 'AbilityChannelTime') }], notes: ['Both Titan and Astral Spirit are in stomp range, as assumed by the local Natural Order buff.'] },
    { ...hit('elder_titan_ancestral_spirit', 'pass_damage', magical, 'speed'), notes: ['The outgoing spirit crosses the dummy once.'] },
    { key: 'elder_titan_earth_splitter', packets: c => (['physical', magical] as const).map(type => ({ amount: c.targetMaxHealth * c.v('elder_titan_earth_splitter', 'damage_pct') / 200, type, delay: c.v('elder_titan_earth_splitter', 'crack_time') })), notes: ['Maximum-health damage is split equally between physical and magical damage.'] },
  ],
  ember_spirit: [
    dot('ember_spirit_searing_chains', 'damage_per_second', 'duration', 'tick_interval'),
    { ...dot('ember_spirit_flame_guard', 'damage_per_second', 'duration', 'tick_interval'), castPoint: () => 0, notes: ['The dummy stays in Flame Guard; incoming magic damage does not break the shield.'] },
    unresolved('ember_spirit_sleight_of_fist', 'Sleight performs attacks with item procs and attack modifiers; those need dedicated instantaneous attack events.'),
    unresolved('ember_spirit_fire_remnant', 'Placing and activating charged remnants, movement and Shard immolation require a two-stage travel timeline.'),
  ],
  enchantress: [
    unresolved('enchantress_bunny_hop', 'Sproink fires Impetus attacks during movement; the extra attacks and item procs need separate events.', 'shard'),
    unresolved('enchantress_little_friends', 'Little Friends damage comes from nearby controlled units, which are not present in the single-hero scenario.', 'scepter'),
  ],
  enigma: [
    { key: 'enigma_malefice', packets: c => [{ amount: c.v('enigma_malefice', 'damage'), type: magical, delay: 0, interval: c.v('enigma_malefice', 'tick_rate'), count: c.v('enigma_malefice', 'stun_instances'), refresh: 'enigma_malefice' }], unsupported: c => c.shard ? 'Shard Malefice spawns Eidolons; their independent attacks are not modeled.' : undefined },
    { key: 'enigma_midnight_pulse', packets: c => [ticks(c.v('enigma_midnight_pulse', 'base_damage') + c.targetCurrentHealth * c.v('enigma_midnight_pulse', 'damage_percent') / 100, c.v('enigma_midnight_pulse', 'tick_rate'), c.v('enigma_midnight_pulse', 'duration'), magical, c.v('enigma_midnight_pulse', 'tick_rate'), 'enigma_midnight_pulse')], notes: ['Target current health is held at the entered value for every pulse; this is a replenishing-health dummy.'] },
    { key: 'enigma_black_hole', channel: c => c.v('enigma_black_hole', 'AbilityChannelTime'), packets: c => [ticks(c.v('enigma_black_hole', 'damage') + (c.scepter ? c.targetMaxHealth * c.v('enigma_black_hole', 'scepter_pct_damage') / 100 : 0), 1, c.v('enigma_black_hole', 'duration'), 'pure', 1, 'enigma_black_hole')] },
    unresolved('enigma_demonic_conversion', summons),
  ],
  faceless_void: [
    { key: 'faceless_void_time_dilation', inputs: [{ key: 'dilationCooldowns', label: 'Fixed target abilities on cooldown', default: 3, min: 0, max: 10 }], packets: c => [ticks(c.v('faceless_void_time_dilation', 'damage_per_stack') * c.param('dilationCooldowns', 3), 1, c.v('faceless_void_time_dilation', 'duration'), magical, 1, 'faceless_void_time_dilation')], notes: ['The entered number of cooling-down abilities stays constant throughout the duration.'] },
    unresolved('faceless_void_time_walk', 'Scepter applies Time Lock and its instant attacks on arrival; those attack/proc events are not modeled.', 'scepter'),
  ],
  grimstroke: [
    { ...hit('grimstroke_dark_artistry', 'damage', magical, 'projectile_speed'), notes: ['The dummy is the first unit hit; no bonus from enemies struck earlier.'] },
    { key: 'grimstroke_ink_creature', castPoint: () => 0, packets: c => {
      const key = 'grimstroke_ink_creature', delay = travel(c, key, 'speed')
      return [{ ...ticks(c.v(key, 'damage_per_second'), c.v(key, 'tick_interval'), c.v(key, 'latch_duration')), delay: delay + c.v(key, 'tick_interval'), refresh: key, refreshDelay: delay }, { amount: c.v(key, 'pop_damage'), type: magical, delay: delay + c.v(key, 'latch_duration') }]
    }, notes: ['The dummy does not attack the phantom; it pops after its complete latch duration.'] },
    { key: 'grimstroke_spirit_walk', packets: c => {
      const key = 'grimstroke_spirit_walk', factor = 1 + c.v(key, 'shard_bonus_damage_pct') / 100
      return [{ amount: c.v(key, 'damage_per_tick') * factor, type: magical, delay: 0, interval: c.v(key, 'tick_rate'), count: Math.floor(c.v(key, 'buff_duration') / c.v(key, 'tick_rate')), refresh: key }, { amount: c.v(key, 'max_damage') * factor, type: magical, delay: c.v(key, 'buff_duration') }]
    }, notes: ['Self-cast Ink Swell stays in contact with the dummy until the automatic full-charge explosion.'] },
    unresolved('grimstroke_dark_portrait', 'Portrait damage requires the enemy hero’s build and an illusion attack timeline.', 'scepter'),
  ],
  gyrocopter: [
    { key: 'gyrocopter_rocket_barrage', castPoint: () => 0, packets: c => [{ amount: c.v('gyrocopter_rocket_barrage', 'rocket_damage'), type: magical, delay: 0, interval: c.v('gyrocopter_rocket_barrage', 'rocket_interval'), count: c.v('gyrocopter_rocket_barrage', 'rockets_per_second') * c.v('gyrocopter_rocket_barrage', 'barrage_duration'), refresh: 'gyrocopter_rocket_barrage' }], notes: ['All rockets hit the only target in barrage range.'] },
    unresolved('gyrocopter_homing_missile', 'Missile acceleration, collision and Shard’s moving Rocket Barrage need a flight timeline.'),
    { key: 'gyrocopter_call_down', packets: c => [{ amount: c.v('gyrocopter_call_down', 'damage'), type: magical, delay: c.v('gyrocopter_call_down', 'missile_delay_tooltip') }], notes: ['Only one of the three separated strike circles hits this stationary dummy.'] },
  ],
  hoodwink: [
    unresolved('hoodwink_acorn_shot', 'Acorn Shot is an instant attack with item procs; bounce attacks require another target and are not assumed.'),
    unresolved('hoodwink_bushwhack', 'Bushwhack total damage is known, but pull duration and current damage tick behavior need verification before burst timing can be compared.'),
    unresolved('hoodwink_hunters_boomerang', 'Boomerang’s curved outbound/return flight and debuff timing need a projectile-path model.', 'shard'),
    { key: 'hoodwink_sharpshooter', castPoint: () => 0, channel: c => c.v('hoodwink_sharpshooter', 'max_charge_time'), packets: c => [{ amount: c.v('hoodwink_sharpshooter', 'max_damage'), type: magical, delay: c.v('hoodwink_sharpshooter', 'max_charge_time') + travel(c, 'hoodwink_sharpshooter', 'arrow_speed') }], notes: ['Sharpshooter is charged to maximum, then fired directly at the dummy.'] },
    unresolved('hoodwink_decoy', 'The Decoy’s own Sharpshooter and triggered Bushwhack require an independent unit/trigger timeline.', 'scepter'),
  ],
  huskar: [
    hit('huskar_inner_fire', 'damage'),
    { key: 'huskar_life_break', channel: c => travel(c, 'huskar_life_break', 'charge_speed'), packets: c => [{ amount: c.targetCurrentHealth * c.v('huskar_life_break', 'health_damage'), type: magical, delay: travel(c, 'huskar_life_break', 'charge_speed') }], notes: ['Uses the entered fixed target current health on each cast. Huskar’s health/attack-speed buff remains at the selected local value.'] },
  ],
}
