import type { HeroSpells, SpellContext, SpellInput, SpellPacket, SpellSpec } from './types'

const input = (key: string, label: string, value: number, max = 20000, step = 1): SpellInput => ({ key, label, default: value, min: 0, max, step })
const hit = (amount: number, delay = 0, type: SpellPacket['type'] = 'magical'): SpellPacket => ({ amount, delay, type })
const ticks = (amount: number, interval: number, count: number, delay = interval, type: SpellPacket['type'] = 'magical'): SpellPacket => ({ amount, interval, count: Math.max(0, Math.floor(count + 1e-7)), delay, type })
const direct = (key: string, field: string, delay?: (c: SpellContext) => number, type: SpellPacket['type'] = 'magical'): SpellSpec => ({ key, packets: c => [hit(c.v(key, field), delay?.(c) ?? 0, type)] })
const unresolved = (key: string, reason: string, requires?: SpellSpec['requires']): SpellSpec => ({ key, defaultEnabled: false, requires, unsupported: reason })
const travel = (key: string, field: string) => (c: SpellContext) => c.distance / Math.max(1, c.v(key, field))
const periodic = (key: string, dps: string, interval: string, duration: string): SpellSpec => ({ key, packets: c => {
  const dt = c.v(key, interval)
  return dt > 0 ? [{ ...ticks(c.v(key, dps) * dt, dt, c.v(key, duration) / dt), refresh: key }] : []
} })
const invokerOrb = (c: SpellContext, orb: 'quas' | 'wex' | 'exort') => c.rank(`invoker_${orb}`) + (c.scepter && c.n('invoker_scepter_orb', 2) === ['quas', 'wex', 'exort'].indexOf(orb) ? 1 : 0)
const invoked = (key: string, packets: NonNullable<SpellSpec['packets']>, notes: string[] = []): SpellSpec => ({ key, rankAbility: 'invoker_invoke', defaultEnabled: false, packets, notes: ['Assumes this spell is already invoked; Invoke slot changes are not scheduled.', ...notes] })

export const iPSpells: HeroSpells = {
  invoker: [
    invoked('invoker_sun_strike', c => [hit(c.v('invoker_sun_strike', 'damage', invokerOrb(c, 'exort')), c.v('invoker_sun_strike', 'delay', 1), 'pure')], ['One Sun Strike on the only target; Cataclysm is not selected.']),
    invoked('invoker_deafening_blast', c => [hit(c.v('invoker_deafening_blast', 'damage', invokerOrb(c, 'exort')), c.distance / c.v('invoker_deafening_blast', 'travel_speed', 1))]),
    { ...invoked('invoker_emp', c => [hit(Math.min(c.targetCurrentMana, c.v('invoker_emp', 'mana_burned', invokerOrb(c, 'wex'))) * c.v('invoker_emp', 'damage_per_mana_pct', 1) / 100, c.v('invoker_emp', 'delay', 1))]) },
    unresolved('invoker_tornado', 'Tornado makes the target invulnerable while airborne; overlapping spell/attack impacts need a target availability timeline.'),
    unresolved('invoker_chaos_meteor', 'Meteor contact depends on its rolling path and stacking burns; no fixed contact count is assumed.'),
    unresolved('invoker_ice_wall', 'Ice Wall requires verified placement and debuff tick timing.'),
    unresolved('invoker_forge_spirit', 'Forge Spirits are separate attacking units with their own armor reduction timeline.'),
  ],
  wisp: [unresolved('wisp_spirits', 'Spirit impacts require orbital positions, spawn timing and collision geometry; five simultaneous hits are not assumed.')],
  jakiro: [
    { key: 'jakiro_dual_breath', packets: c => [{ ...ticks(c.v('jakiro_dual_breath', 'burn_damage') * 0.5, 0.5, c.v('jakiro_dual_breath', 'AbilityDuration') / 0.5, c.distance / c.v('jakiro_dual_breath', 'speed_fire') + c.v('jakiro_dual_breath', 'fire_delay') + 0.1), refresh: 'dual-breath', refreshMode: 'preserve-phase', refreshDuration: c.v('jakiro_dual_breath', 'AbilityDuration'), refreshDelay: c.distance / c.v('jakiro_dual_breath', 'speed_fire') + c.v('jakiro_dual_breath', 'fire_delay') }], notes: ['Fire breath ticks every 0.5s; its first damage tick follows application by 0.1s.'] },
    direct('jakiro_ice_path', 'damage', c => c.v('jakiro_ice_path', 'path_delay')),
    { key: 'jakiro_macropyre', packets: c => { const dt = c.v('jakiro_macropyre', 'burn_interval'); return [ticks(c.v('jakiro_macropyre', 'damage') * dt, dt, c.v('jakiro_macropyre', 'duration') / dt + 1, 0, c.v('jakiro_macropyre', 'pure_damage_type') ? 'pure' : 'magical')] }, notes: ['Dummy remains inside Macropyre for the selected window.'] },
  ],
  juggernaut: [
    { ...periodic('juggernaut_blade_fury', 'blade_fury_damage', 'blade_fury_damage_tick', 'duration'), packets: c => { const dt = c.v('juggernaut_blade_fury', 'blade_fury_damage_tick'); const crit = 1 + c.v('juggernaut_blade_dance', 'blade_dance_crit_chance') / 100 * Math.max(0, c.v('juggernaut_blade_dance', 'blade_dance_crit_mult') / 100 - 1); return [ticks(c.v('juggernaut_blade_fury', 'blade_fury_damage') * dt * crit, dt, c.v('juggernaut_blade_fury', 'duration') / dt)] }, channel: c => c.v('juggernaut_blade_fury', 'duration'), notes: ['Ordinary attack damage is suppressed while spinning on the dummy. Item attack procs during Blade Fury are not simulated.'], unsupported: c => c.items.some(i => ['maelstrom', 'mjollnir', 'gungir', 'monkey_king_bar', 'diffusal_blade', 'disperser'].includes(i.key)) ? 'Blade Fury attack-proc-only hits are not simulated for this inventory.' : undefined },
  ],
  keeper_of_the_light: [
    { key: 'keeper_of_the_light_illuminate', channel: c => c.v('keeper_of_the_light_illuminate', 'max_channel_time'), packets: c => [hit(c.v('keeper_of_the_light_illuminate', 'total_damage'), c.v('keeper_of_the_light_illuminate', 'max_channel_time') + c.distance / c.v('keeper_of_the_light_illuminate', 'speed'))], notes: ['Fully charged Illuminate; Spirit Form autonomous channeling is not assumed.'] },
    direct('keeper_of_the_light_blinding_light', 'damage'),
    { key: 'keeper_of_the_light_will_o_wisp', requires: 'scepter', packets: c => [ticks(c.v('keeper_of_the_light_will_o_wisp', 'wisp_damage'), c.v('keeper_of_the_light_will_o_wisp', 'off_duration') + c.v('keeper_of_the_light_will_o_wisp', 'on_duration'), c.v('keeper_of_the_light_will_o_wisp', 'on_count'), c.v('keeper_of_the_light_will_o_wisp', 'off_duration_initial'))], notes: ['Dummy remains in the surviving Will-O-Wisp area.'] },
    unresolved('keeper_of_the_light_chakra_magic', 'Chakra Magic changes other spells’ remaining cooldowns; cooldown resets are not scheduled.'),
  ],
  kez: [
    { ...direct('kez_talon_toss', 'damage', travel('kez_talon_toss', 'speed'), 'physical'), defaultEnabled: false, unsupported: c => !c.on('kez_sai') ? 'Talon Toss requires Sai stance; mid-combo discipline switching and shared cooldowns are not scheduled.' : undefined },
    { key: 'kez_raptor_dance', channel: c => c.v('kez_raptor_dance', 'strike_interval') * c.v('kez_raptor_dance', 'strikes'), packets: c => [ticks(c.v('kez_raptor_dance', 'base_damage') + c.targetMaxHealth * c.v('kez_raptor_dance', 'max_health_damage_pct') / 100, c.v('kez_raptor_dance', 'strike_interval'), c.v('kez_raptor_dance', 'strikes'), 0, 'pure')], unsupported: c => c.on('kez_sai') ? 'Raptor Dance requires Katana stance; switching disciplines within the combo is not scheduled.' : undefined },
    unresolved('kez_echo_slash', 'Echo Slash replays attacks with Katana bleed and item procs; instant attacks are not yet dispatched by the spell timeline.'),
  ],
  kunkka: [
    { key: 'kunkka_torrent', packets: c => { const dt = c.v('kunkka_torrent', 'damage_tick_interval'); const n = Math.round(c.v('kunkka_torrent', 'stun_duration') / dt); return [ticks(c.v('kunkka_torrent', 'torrent_damage') / n, dt, n, c.v('kunkka_torrent', 'delay'))] } },
    { ...direct('kunkka_ghostship', 'AbilityDamage', c => c.v('kunkka_ghostship', 'tooltip_delay')), unsupported: c => c.v('kunkka_ghostship', 'fire_cannons') > 0 || c.v('kunkka_ghostship', 'fleet_count') > 0 ? 'Ghostship Fleet / cannon impacts need separate ship and projectile timing.' : undefined },
    { ...direct('kunkka_tidal_wave', 'damage', travel('kunkka_tidal_wave', 'speed')), requires: 'shard' },
  ],
  largo: [
    { ...direct('largo_catchy_lick', 'damage'), cooldown: c => c.v('largo_catchy_lick', 'AbilityCharges') > 0 ? 0 : c.v('largo_catchy_lick', 'AbilityCooldown'), chargeRestore: c => c.v('largo_catchy_lick', 'AbilityCooldown') },
    { key: 'largo_frogstomp', packets: c => [ticks(c.v('largo_frogstomp', 'damage_per_stomp'), c.v('largo_frogstomp', 'stomp_interval'), c.v('largo_frogstomp', 'total_ticks'), c.v('largo_frogstomp', 'delay'))] },
    unresolved('largo_song_fight_song', 'Songs disarm Largo and depend on rhythm inputs; held ally song buffs are outside this solo combo.'),
  ],
  legion_commander: [{ key: 'legion_commander_overwhelming_odds', packets: c => [hit(c.v('legion_commander_overwhelming_odds', 'damage') + c.v('legion_commander_overwhelming_odds', 'damage_per_hero'))], notes: ['Exactly one enemy hero and no other units. The local Overwhelming Odds toggle controls held attack speed.'] }],
  leshrac: [
    { key: 'leshrac_split_earth', packets: c => [hit(c.v('leshrac_split_earth', 'AbilityDamage'), c.v('leshrac_split_earth', 'delay')), ...Array.from({ length: c.shard ? c.v('leshrac_split_earth', 'shard_max_count') : 0 }, (_, i) => hit(c.v('leshrac_split_earth', 'AbilityDamage'), c.v('leshrac_split_earth', 'delay') + (i + 1) * c.v('leshrac_split_earth', 'shard_secondary_delay')))] },
    { key: 'leshrac_diabolic_edict', packets: c => { const count = c.v('leshrac_diabolic_edict', 'num_explosions'); return [ticks(c.v('leshrac_diabolic_edict', 'damage'), c.v('leshrac_diabolic_edict', 'AbilityDuration') / count, count, 0, 'pure')] }, notes: ['All explosions hit the only nearby target.'] },
    direct('leshrac_lightning_storm', 'damage'),
    { key: 'leshrac_pulse_nova', unsupported: c => c.v('leshrac_lightning_storm', 'pulse_nova_lightning_interval') > 0 ? 'Pulse Nova-triggered Lightning Storm needs additional proc timing.' : undefined, cooldown: () => 0, packets: c => [ticks(c.v('leshrac_pulse_nova', 'damage'), 1, Math.ceil(c.window) + 1, 0)], notes: ['Toggled on once and held active; mana is unlimited.'] },
    unresolved('leshrac_greater_lightning_storm', 'Nihilism changes damage amplification and prevents attacks during its duration; dynamic ethereal state is not scheduled.', 'scepter'),
  ],
  lich: [
    { key: 'lich_frost_nova', packets: c => [hit(c.v('lich_frost_nova', 'damage') + c.v('lich_frost_nova', 'aoe_damage'))] },
    { key: 'lich_frost_shield', cooldown: c => c.v('lich_frost_shield', 'AbilityCharges') > 0 ? 0 : c.v('lich_frost_shield', 'AbilityCooldown'), packets: c => [{ ...ticks(c.v('lich_frost_shield', 'damage'), c.v('lich_frost_shield', 'interval'), c.v('lich_frost_shield', 'duration') / c.v('lich_frost_shield', 'interval'), 0.1), refresh: 'frost-shield' }] },
    { ...direct('lich_chain_frost', 'damage', travel('lich_chain_frost', 'initial_projectile_speed')), notes: ['One hit on the isolated dummy. Bouncing off Ice Spire or other units is excluded.'] },
    unresolved('lich_ice_spire', 'Ice Spire needs a second-unit bounce timeline to add Chain Frost hits.', 'shard'),
  ],
  life_stealer: [unresolved('life_stealer_infest', 'Infest requires another host or Scepter enemy-host occupancy; entry, internal attacks and exit cannot be replaced by an immediate explosion.')],
  lion: [
    direct('lion_impale', 'damage', travel('lion_impale', 'speed')),
    { key: 'lion_finger_of_death', packets: c => [hit(c.v('lion_finger_of_death', 'damage') + c.n('lion_finger_kills') * c.v('lion_finger_of_death', 'damage_per_kill'), c.v('lion_finger_of_death', 'damage_delay'))], notes: ['Uses the existing Finger / fist kills input.'] },
  ],
  lone_druid: [unresolved('lone_druid_spirit_bear', 'Spirit Bear has its own inventory and attack timeline; only the druid is simulated.')],
  luna: [
    { ...direct('luna_lucent_beam', 'beam_damage'), unsupported: c => c.v('luna_lucent_beam', 'glaives_fired') > 0 ? 'Lucent Beam-triggered glaive attacks need instant attack and proc scheduling.' : undefined },
    { key: 'luna_eclipse', packets: c => [ticks(c.v('luna_lucent_beam', 'beam_damage'), c.v('luna_eclipse', 'beam_interval'), Math.min(c.v('luna_eclipse', 'beams'), c.v('luna_eclipse', 'hit_count')), 0)], notes: ['All allowed beams hit the isolated dummy; Scepter increases the per-target cap and beam rate.'] },
    unresolved('luna_lunar_orbit', 'Lunar Orbit contacts depend on orbit geometry and attack-replay effects; collisions are not assumed at a fixed rate.'),
  ],
  lycan: [unresolved('lycan_summon_wolves', 'Wolves are separate attacking units; hero attacks and selected Shapeshift/Howl buffs are already included.')],
  magnataur: [
    { ...direct('magnataur_shockwave', 'shock_damage', travel('magnataur_shockwave', 'shock_speed')), unsupported: c => c.v('magnataur_shockwave', 'return_damage_pct') > 0 ? 'The upgraded returning Shockwave needs its turnaround and return-impact timing.' : undefined },
    { ...direct('magnataur_horn_toss', 'damage', c => c.v('magnataur_horn_toss', 'air_duration')), requires: 'scepter' },
    direct('magnataur_reverse_polarity', 'polarity_damage'),
    unresolved('magnataur_skewer', 'Skewer damage depends on carried distance and terrain collisions, and moves both units during the combo.'),
  ],
  marci: [
    direct('marci_grapple', 'impact_damage', c => c.v('marci_grapple', 'air_duration')),
    unresolved('marci_companion_run', 'Rebound needs another unit and a movement path; no ally or launch target is assumed.'),
  ],
  mars: [
    { ...direct('mars_spear', 'damage', travel('mars_spear', 'spear_speed')), unsupported: c => c.shard ? 'Spear’s Shard trail needs contact duration after displacement; trail damage is not yet scheduled.' : undefined },
    unresolved('mars_gods_rebuke', 'God’s Rebuke is a critical instant attack with item procs; a raw spell packet would omit those attack effects.'),
    { key: 'mars_arena_of_blood', defaultEnabled: false, packets: c => [ticks(c.v('mars_arena_of_blood', 'spear_damage'), c.v('mars_arena_of_blood', 'spear_attack_interval'), c.v('mars_arena_of_blood', 'duration') / c.v('mars_arena_of_blood', 'spear_attack_interval'), c.v('mars_arena_of_blood', 'formation_time'))], notes: ['Explicit edge scenario: the dummy stays against the arena wall throughout.'] },
  ],
  medusa: [
    { ...direct('medusa_mystic_snake', 'snake_damage', travel('medusa_mystic_snake', 'initial_speed')), notes: ['First snake hit only; no other units for damage-increasing bounces.'] },
    { key: 'medusa_gorgon_grasp', packets: c => [hit(c.v('medusa_gorgon_grasp', 'damage'), c.v('medusa_gorgon_grasp', 'delay'), 'physical'), ticks(c.v('medusa_gorgon_grasp', 'damage_pers') * c.v('medusa_gorgon_grasp', 'damage_interval'), c.v('medusa_gorgon_grasp', 'damage_interval'), c.v('medusa_gorgon_grasp', 'duration') / c.v('medusa_gorgon_grasp', 'damage_interval'), c.v('medusa_gorgon_grasp', 'delay') + c.v('medusa_gorgon_grasp', 'damage_interval'), 'physical')], notes: ['Dummy is in the first volley; later patches do not overlap it.'] },
  ],
  meepo: [
    { key: 'meepo_poof', packets: c => [hit(c.v('meepo_poof', 'poof_damage') * 2)], notes: ['Main Meepo Poofs to himself with the dummy in both departure and arrival areas; clone casts excluded.'] },
    unresolved('meepo_megameepo_fling', 'Fling consumes stacked clones; repeated casts need the current MegaMeepo stack inventory.', 'scepter'),
  ],
  mirana: [
    { key: 'mirana_starfall', packets: c => [hit(c.v('mirana_starfall', 'damage'), 0.57), hit(c.v('mirana_starfall', 'damage') * c.v('mirana_starfall', 'secondary_starfall_damage_percent') / 100, 1.37)], notes: ['The isolated dummy receives the secondary star.'] },
    { key: 'mirana_arrow', packets: c => [hit(c.v('mirana_arrow', 'AbilityDamage') + c.v('mirana_arrow', 'arrow_bonus_damage') * Math.min(1, c.distance / c.v('mirana_arrow', 'arrow_max_stunrange')), c.distance / c.v('mirana_arrow', 'arrow_speed'))], unsupported: c => c.scepter ? 'Scepter Arrow triggers Starstorm along its path; those extra hit timings are not yet scheduled.' : undefined },
  ],
  monkey_king: [
    unresolved('monkey_king_boundless_strike', 'Boundless Strike is an instant critical attack with Jingu charges and item procs; raw spell damage would omit these effects.'),
    unresolved('monkey_king_wukongs_command', 'Wukong soldiers have placement-dependent attacks and their own attack-effect restrictions.'),
  ],
  morphling: [
    { ...direct('morphling_waveform', 'AbilityDamage', travel('morphling_waveform', 'speed')), channel: travel('morphling_waveform', 'speed'), unsupported: c => c.v('morphling_waveform', 'process_procs') > 0 ? 'Upgraded Waveform attacks need instant-attack item proc scheduling.' : undefined },
    { key: 'morphling_adaptive_strike_agi', packets: c => { const low = c.v('morphling_adaptive_strike_agi', 'damage_min'); const high = c.v('morphling_adaptive_strike_agi', 'damage_max'); const ratio = c.attributes[1] / Math.max(1, c.attributes[0]); const factor = low + (high - low) * Math.max(0, Math.min(1, (ratio - 2 / 3) / (1.5 - 2 / 3))); return [hit(c.v('morphling_adaptive_strike_agi', 'damage_base') + c.attributes[1] * factor, c.distance / c.v('morphling_adaptive_strike_agi', 'projectile_speed'))] } },
    unresolved('morphling_replicate', 'Morph requires a copied hero and its ranks, abilities and cooldown state.'),
  ],
  muerta: [
    { ...direct('muerta_dead_shot', 'damage', travel('muerta_dead_shot', 'speed')), cooldown: c => c.v('muerta_dead_shot', 'AbilityCharges') > 0 ? 0 : c.v('muerta_dead_shot', 'AbilityCooldown'), chargeRestore: c => c.v('muerta_dead_shot', 'AbilityCooldown') },
    { ...direct('muerta_spectral_slug', 'damage', travel('muerta_spectral_slug', 'projectile_speed')), requires: 'shard' },
    unresolved('muerta_the_calling', 'Revenant hits depend on the dummy’s location relative to the moving ring; no fixed collision count is assumed.'),
  ],
  naga_siren: [unresolved('naga_siren_mirror_image', 'Mirror Image creates separate attackers with different item interactions; main-hero Rip Tide is already included in attacks.')],
  furion: [
    direct('furion_sprout', 'sprout_damage'),
    { ...direct('furion_wrath_of_nature', 'damage'), notes: ['The dummy is the first and only target; no preceding bounces.'] },
    { key: 'furion_curse_of_the_forest', requires: 'shard', defaultEnabled: false, inputs: [input('nearby_trees', 'Nearby trees for Curse', 8, 100)], packets: c => [ticks(c.v('furion_curse_of_the_forest', 'damage_per_tree') * c.param('nearby_trees', 8), 1, c.v('furion_curse_of_the_forest', 'duration'))], notes: ['Fixed nearby tree count throughout Curse.'] },
    unresolved('furion_force_of_nature', 'Treants are separate attackers; their positions and attacks are not part of the hero timeline.'),
  ],
  necrolyte: [
    { key: 'necrolyte_heartstopper_aura', castPoint: () => 0, cooldown: () => 0, packets: c => [{ ...ticks(c.targetMaxHealth * c.v('necrolyte_heartstopper_aura', 'aura_damage') / 100 * 0.2, 0.2, Math.ceil(c.window / 0.2)), spellAmplified: false }], unsupported: c => c.scepter ? 'Heartstopper Scepter needs actual health regeneration including regeneration amplification; that stat is not yet calculated.' : undefined, notes: ['Aura is active from the start; first damage at 0.2 seconds. It does not receive spell amplification.'] },
    direct('necrolyte_death_pulse', 'AbilityDamage', travel('necrolyte_death_pulse', 'projectile_speed')),
    { key: 'necrolyte_reapers_scythe', packets: c => [hit(c.targetMissingHealth * c.v('necrolyte_reapers_scythe', 'damage_per_health'), c.v('necrolyte_reapers_scythe', 'stun_duration'))], notes: ['Missing health is fixed at the specified impact value; earlier combo damage does not increase it automatically.'] },
    unresolved('necrolyte_death_seeker', 'Death Seeker relocates Necrophos and makes the target ethereal; dynamic attack immunity and amplification are not scheduled.', 'shard'),
  ],
  night_stalker: [
    direct('night_stalker_void', 'damage'),
    { key: 'night_stalker_crippling_fear', packets: c => { const dt = c.v('night_stalker_crippling_fear', 'tick_rate'); const night = c.on('night_stalker_night') || c.on('night_stalker_darkness_on'); return [ticks(c.v('night_stalker_crippling_fear', 'dps') * dt, dt, c.v('night_stalker_crippling_fear', night ? 'duration_night' : 'duration_day') / dt)] }, notes: ['Dummy remains within Crippling Fear radius.'] },
  ],
  nyx_assassin: [
    direct('nyx_assassin_impale', 'impale_damage', travel('nyx_assassin_impale', 'speed')),
    { key: 'nyx_assassin_jolt', inputs: [input('recent_damage', 'Damage dealt in Mind Flare lookback (fixed)', 0, 50000, 100)], packets: c => [hit(c.targetMaxMana * c.v('nyx_assassin_jolt', 'max_mana_as_damage_pct') / 100 + c.param('recent_damage', 0) * c.v('nyx_assassin_jolt', 'damage_echo_pct') / 100)], notes: ['Previous damage is a fixed input, not automatically accumulated from this combo.'] },
    unresolved('nyx_assassin_spiked_carapace', 'Carapace reflects incoming damage; the passive target dummy does not attack.'),
  ],
  ogre_magi: [
    { key: 'ogre_magi_fireblast', supportRanks: ['ogre_magi_multicast'], packets: c => [hit(c.v('ogre_magi_fireblast', 'fireblast_damage'))], unsupported: c => c.rank('ogre_magi_multicast') > 0 ? 'Multicast’s strength-scaled random outcomes and delayed repeats are not yet scheduled.' : undefined },
    { key: 'ogre_magi_ignite', supportRanks: ['ogre_magi_multicast'], unsupported: c => c.rank('ogre_magi_multicast') > 0 ? 'Multicast can reapply Ignite to the isolated target, extending its duration and dealing additional impact ticks; those random outcomes are not yet scheduled.' : undefined, packets: c => [{ ...ticks(c.v('ogre_magi_ignite', 'burn_damage'), 1, c.v('ogre_magi_ignite', 'duration') + 1, c.distance / c.v('ogre_magi_ignite', 'projectile_speed')), refresh: 'ignite', refreshDelay: c.distance / c.v('ogre_magi_ignite', 'projectile_speed') }], notes: ['One primary projectile without Multicast; first burn tick occurs on impact.'] },
    { key: 'ogre_magi_unrefined_fireblast', supportRanks: ['ogre_magi_multicast'], requires: 'scepter', packets: c => [hit(c.v('ogre_magi_unrefined_fireblast', 'base_damage') + c.attributes[0] * c.v('ogre_magi_unrefined_fireblast', 'str_multiplier'))], unsupported: c => c.rank('ogre_magi_multicast') > 0 ? 'Unrefined Fireblast needs strength-scaled delayed Multicast outcomes.' : undefined },
    unresolved('ogre_magi_smash', 'Fire Shield requires incoming attacks; the passive dummy cannot trigger it.', 'shard'),
  ],
  omniknight: [{ key: 'omniknight_purification', packets: c => [hit(c.v('omniknight_purification', 'heal'), 0, 'pure')], notes: ['Purification is cast on self while the dummy is within its damage radius.'] }],
  oracle: [
    { key: 'oracle_fortunes_end', inputs: [input('fortune_channel', 'Fortune’s End channel (seconds)', 0, 2.5, 0.1)], channel: c => c.param('fortune_channel', 0), packets: c => [hit(c.v('oracle_fortunes_end', 'damage'), c.param('fortune_channel', 0) + c.distance / c.v('oracle_fortunes_end', 'bolt_speed'))] },
    { ...direct('oracle_purifying_flames', 'damage'), notes: ['Reports damage dealt, before subsequent healing; not net health removed.'] },
    { key: 'oracle_rain_of_destiny', requires: 'shard', packets: c => [ticks(c.v('oracle_rain_of_destiny', 'damage'), c.v('oracle_rain_of_destiny', 'tick_rate'), c.v('oracle_rain_of_destiny', 'duration') / c.v('oracle_rain_of_destiny', 'tick_rate') + 1, 0)] },
  ],
  obsidian_destroyer: [
    { key: 'obsidian_destroyer_sanity_eclipse', packets: c => [hit(c.v('obsidian_destroyer_sanity_eclipse', 'base_damage') + Math.max(0, c.maxMana - c.targetMaxMana) * c.v('obsidian_destroyer_sanity_eclipse', 'damage_multiplier'))] },
    unresolved('obsidian_destroyer_astral_imprisonment', 'Astral makes the dummy invulnerable during imprisonment; its banishment and mana-steal timeline need dynamic state.'),
  ],
  pangolier: [
    direct('pangolier_shield_crash', 'damage', c => c.v('pangolier_shield_crash', 'jump_duration'), 'physical'),
    unresolved('pangolier_swashbuckle', 'Swashbuckle applies instant attacks and item procs; spell-only packets would misprice proc items.'),
    unresolved('pangolier_gyroshell', 'Rolling Thunder depends on repeated collisions and terrain bounces, and prevents ordinary attacks.'),
    unresolved('pangolier_rollup', 'Roll Up damage requires incoming attacks and collision movement.', 'shard'),
  ],
  phantom_assassin: [
    { key: 'phantom_assassin_fan_of_knives', requires: 'scepter', packets: c => [hit(c.targetMaxHealth * c.v('phantom_assassin_fan_of_knives', 'pct_health_damage_initial') / 100, c.distance / c.v('phantom_assassin_fan_of_knives', 'projectile_speed'), 'physical')] },
    unresolved('phantom_assassin_stifling_dagger', 'Dagger is an instant attack with critical strike and item procs; raw attack damage alone would misprice those items.'),
  ],
  phantom_lancer: [
    { ...direct('phantom_lancer_spirit_lance', 'lance_damage', travel('phantom_lancer_spirit_lance', 'lance_speed')), notes: ['Projectile damage only. The spawned illusion and other illusion attacks are excluded.'] },
    unresolved('phantom_lancer_doppelwalk', 'Doppelganger creates separate illusion attack timelines.'),
  ],
  phoenix: [
    unresolved('phoenix_icarus_dive', 'Dive requires the target’s contact position on the flight path and prevents ordinary attacks during movement.'),
    { key: 'phoenix_fire_spirits', packets: c => [{ ...ticks(c.v('phoenix_fire_spirits', 'damage_per_second') * c.v('phoenix_fire_spirits', 'tick_interval'), c.v('phoenix_fire_spirits', 'tick_interval'), c.v('phoenix_fire_spirits', 'duration') / c.v('phoenix_fire_spirits', 'tick_interval') - 1, c.distance / c.v('phoenix_fire_spirits', 'spirit_speed') + c.v('phoenix_fire_spirits', 'tick_interval')), refresh: 'fire-spirit', refreshDelay: c.distance / c.v('phoenix_fire_spirits', 'spirit_speed') }], notes: ['One spirit launched immediately after summoning. Additional spirits refresh the burn rather than stacking and are not scheduled.'] },
    unresolved('phoenix_sun_ray', 'Sun Ray’s increasing exposure damage and simultaneous spell casting need a dedicated beam-state timeline.'),
    { ...periodic('phoenix_supernova', 'damage_per_sec', 'tick_interval', 'AbilityDuration'), channel: c => c.v('phoenix_supernova', 'AbilityDuration'), notes: ['Egg survives the full duration; ability cooldown resets after rebirth are excluded.'], defaultEnabled: false },
  ],
  primal_beast: [
    { key: 'primal_beast_pulverize', channel: c => c.v('primal_beast_pulverize', 'channel_time'), packets: c => { const dt = c.v('primal_beast_pulverize', 'interval'); return Array.from({ length: Math.floor(c.v('primal_beast_pulverize', 'channel_time') / dt) }, (_, i) => hit(c.v('primal_beast_pulverize', 'damage') + c.v('primal_beast_pulverize', 'bonus_damage_per_hit') * i, dt * (i + 1))) } },
    { key: 'primal_beast_rock_throw', requires: 'shard', packets: c => [hit(c.v('primal_beast_rock_throw', 'base_damage'), c.v('primal_beast_rock_throw', 'min_travel_time') + (c.v('primal_beast_rock_throw', 'max_travel_time') - c.v('primal_beast_rock_throw', 'min_travel_time')) * Math.max(0, Math.min(1, (c.distance - c.v('primal_beast_rock_throw', 'min_range')) / (c.v('primal_beast_rock_throw', 'AbilityCastRange') - c.v('primal_beast_rock_throw', 'min_range')))), 'physical')], notes: ['Only the first impact; fragments do not return to the same stationary dummy.'] },
    unresolved('primal_beast_onslaught', 'Onslaught requires a charge duration and movement/collision timeline.'),
    unresolved('primal_beast_trample', 'Trample prevents attacks and deals damage per movement distance, not at a fixed stationary rate.'),
  ],
  puck: [
    { ...direct('puck_illusory_orb', 'damage', travel('puck_illusory_orb', 'orb_speed')), notes: ['Straight-orb impact only; curved-orb lingering area ticks depend on the path and are excluded.'] },
    direct('puck_waning_rift', 'damage'),
    { ...direct('puck_dream_coil', 'coil_initial_damage'), notes: ['Stationary dummy does not break the coil.'], unsupported: c => c.scepter ? 'Dream Coil Scepter attacks require an instant-attack timeline and item procs.' : undefined },
  ],
  pudge: [
    direct('pudge_meat_hook', 'damage', travel('pudge_meat_hook', 'hook_speed'), 'pure'),
    { key: 'pudge_rot', cooldown: () => 0, castPoint: () => 0, packets: c => [ticks(c.v('pudge_rot', 'rot_damage') * c.v('pudge_rot', 'rot_tick'), c.v('pudge_rot', 'rot_tick'), Math.ceil(c.window / c.v('pudge_rot', 'rot_tick')))], notes: ['Rot toggled on once; dummy remains in range. Self damage is excluded.'] },
    { key: 'pudge_dismember', channel: c => c.v('pudge_dismember', 'AbilityChannelTime'), packets: c => { const count = c.v('pudge_dismember', 'ticks'); const duration = c.v('pudge_dismember', 'AbilityChannelTime'); return [ticks((c.v('pudge_dismember', 'dismember_damage') + c.attributes[0] * c.v('pudge_dismember', 'strength_damage')) * duration / count, duration / Math.max(1, count - 1), count, 0)] } },
  ],
  pugna: [
    direct('pugna_nether_blast', 'blast_damage', c => c.v('pugna_nether_blast', 'delay')),
    { ...periodic('pugna_life_drain', 'health_drain', 'tick_rate', 'AbilityChannelTime'), channel: c => c.v('pugna_life_drain', 'AbilityChannelTime'), unsupported: c => c.scepter ? 'Scepter Life Drain changes spell amplification over time; dynamic amp stealing is not scheduled.' : undefined },
    unresolved('pugna_decrepify', 'Decrepify dynamically prevents physical attacks and amplifies magical damage; that state transition is not yet scheduled.'),
    unresolved('pugna_nether_ward', 'Nether Ward reacts to enemy spell casts; the passive dummy casts no spells.'),
  ],
}
