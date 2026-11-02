import snapshot from '../../../data/dota.json' with { type: 'json' }
import type { HeroContext, HeroControl, HeroDamagePacket, HeroModel } from '../heroEngine'

const rank = (key: string, label: string, max = 4): HeroControl => ({ key, label, type: 'rank', ability: key, default: max, max })
const toggle = (key: string, label: string, enabled = false, requires?: 'scepter' | 'shard'): HeroControl => ({ key, label, type: 'toggle', default: enabled, requires })
const number = (key: string, label: string, initial = 0, max = 100): HeroControl => ({ key, label, type: 'number', default: initial, min: 0, max })
const buff = (key: string, label: string, max = 4): HeroControl[] => [rank(key, `${label} level`, max), toggle(`${key}_active`, label)]
const active = (c: HeroContext, key: string) => c.rank(key) > 0 && c.on(`${key}_active`)
const hit = (source: string, amount: number, type: HeroDamagePacket['type'] = 'physical', extra: Partial<HeroDamagePacket> = {}): HeroDamagePacket => ({ source, amount, type, rate: 'attack', spellAmplified: type !== 'physical', ...extra })
const dot = (source: string, amount: number, extra: Partial<HeroDamagePacket> = {}): HeroDamagePacket => ({ source, amount, type: 'magical', rate: 'second', spellAmplified: true, ...extra })
const resistance = (c: HeroContext, amplification: number) => -(100 - c.settings.resistance) * amplification / 100

function model(hero: string, controls: HeroControl[], modeled: string[], resolve: HeroModel['resolve'], prepareAttributes?: HeroModel['prepareAttributes'], notes: string[] = []): HeroModel {
  const abilities = snapshot.heroes.find(h => h.key === hero)?.abilities ?? []
  return { controls, resolve, prepareAttributes, notes, coverage: Object.fromEntries(abilities.map(ability => [ability.key, modeled.includes(ability.key)
    ? { status: 'modeled', reason: 'Hero attack, maintained local buff, or target debuff contribution is included.' }
    : { status: 'outside-scope', reason: 'Spell-cast damage, other units, mobility, defense, or a conditional effect outside stationary hero attacks.' }])) }
}

export const pToZ: Record<string, HeroModel> = {
  phoenix: model('phoenix', [], [], () => ({})),
  primal_beast: model('primal_beast', [...buff('primal_beast_uproar', 'Uproar'), number('uproar_stacks', 'Uproar stacks', 6, 6)], ['primal_beast_uproar'], c => ({
    flatDamage: active(c, 'primal_beast_uproar') ? Math.min(c.n('uproar_stacks'), c.v('primal_beast_uproar', 'stack_limit')) * c.v('primal_beast_uproar', 'bonus_damage_per_stack') : 0,
  })),
  puck: model('puck', [rank('puck_phase_shift', 'Phase Shift level'), ...buff('puck_dream_coil', 'Dream Coil attacks', 3)], ['puck_phase_shift', 'puck_dream_coil'], c => ({
    attackRateMultiplier: 1 + (c.scepter && active(c, 'puck_dream_coil') ? c.v('puck_dream_coil', 'attack_rate_pct') / 100 : 0),
    irregularAttackTiming: c.scepter && active(c, 'puck_dream_coil') && c.v('puck_dream_coil', 'attack_rate_pct') > 0,
    packets: c.shard ? [hit('Phase Shift Shard', c.v('puck_phase_shift', 'shard_bonus_damage'), 'magical')] : [],
  }), undefined, ['Dream Coil assumes the target remains tethered; the Shard passive applies to normal attacks. Phase Shift cast attacks are outside the continuous attack window.']),
  pudge: model('pudge', [number('flesh_heap_stacks', 'Flesh Heap stacks', 0, 1000)], ['pudge_innate_graft_flesh'], () => ({}), c => { c.attributes[0] += c.n('flesh_heap_stacks') * c.v('pudge_innate_graft_flesh', 'flesh_heap_strength_buff_amount') }),
  pugna: model('pugna', [number('destroyed_towers', 'Destroyed towers', 0, 22), number('life_drain_amp', 'Life Drain spell-amp stacks', 0, 100)], ['pugna_oblivion_savant', 'pugna_life_drain'], c => ({
    spellAmp: c.n('destroyed_towers') * c.v('pugna_oblivion_savant', 'tower_scale') + (c.scepter ? Math.min(c.n('life_drain_amp'), c.v('pugna_life_drain', 'max_spell_amp_drain_pct', 1)) : 0),
  }), undefined, ['Life Drain input represents lingering stolen spell amplification after channeling; channel damage is excluded.']),
  queenofpain: model('queenofpain', [...buff('queenofpain_shadow_strike', 'Attacking Shadow Striked target')], ['queenofpain_shadow_strike'], c => ({ bonusAttackSpeed: active(c, 'queenofpain_shadow_strike') ? c.v('queenofpain_shadow_strike', 'attack_speed') : 0 })),
  razor: model('razor', [...buff('razor_static_link', 'Static Link'), number('link_seconds', 'Seconds of damage drain', 10, 10), rank('razor_eye_of_the_storm', 'Eye of the Storm level', 3), number('storm_strikes', 'Eye of the Storm armor stacks', 0, 100)], ['razor_static_link', 'razor_eye_of_the_storm'], c => ({
    flatDamage: active(c, 'razor_static_link') ? c.n('link_seconds') * c.v('razor_static_link', 'drain_rate') : 0,
    bonusAttackSpeed: active(c, 'razor_static_link') ? c.n('link_seconds') * c.v('razor_static_link', 'drain_rate') * c.v('razor_static_link', 'attack_speed_factor') : 0,
    armorDelta: -c.n('storm_strikes') * c.v('razor_eye_of_the_storm', 'armor_reduction'),
  }), undefined, ['Eye of the Storm armor debuff is included; its independently cast lightning damage is excluded.']),
  riki: model('riki', [toggle('behind', 'Attacking from behind', true), ...buff('riki_tricks_of_the_trade', 'Tricks of the Trade'), ...buff('riki_smoke_screen', 'Smoke Screen')], ['riki_innate_backstab', 'riki_tricks_of_the_trade', 'riki_smoke_screen'], c => {
    const tricks = active(c, 'riki_tricks_of_the_trade')
    return { fixedAttackDamage: tricks ? c.v('riki_tricks_of_the_trade', 'attack_damage') : undefined,
      baseDamageScale: tricks ? c.v('riki_tricks_of_the_trade', 'base_attack_damage_pct') / 100 : undefined,
      fixedAttacksPerSecond: tricks ? c.v('riki_tricks_of_the_trade', 'attack_count') / c.v('riki_tricks_of_the_trade', 'AbilityChannelTime') : undefined,
      armorDelta: active(c, 'riki_smoke_screen') ? -c.v('riki_smoke_screen', 'armor_reduction') : 0,
      packets: c.on('behind') || tricks ? [hit('Backstab', c.attributes[1] * c.v('riki_innate_backstab', 'damage_multiplier'), 'physical', { spellAmplified: true })] : [],
    }
  }, undefined, ['Tricks uses its attack window against one dummy. Extra simultaneous targets and Blink Strike cast damage are excluded.']),
  ringmaster: model('ringmaster', [toggle('tonic', 'Strongman Tonic on self')], ['ringmaster_strongman_tonic'], () => ({}), c => {
    if (c.on('tonic')) c.attributes[0] += c.v('ringmaster_strongman_tonic', 'strength_bonus_base', 1) + c.level * c.v('ringmaster_strongman_tonic', 'strength_bonus_per_level', 1)
  }),
  rubick: model('rubick', [rank('rubick_arcane_supremacy', 'Arcane Supremacy level'), number('curiosity_stacks', 'Extra Curiosity stacks', 0, 1000)], ['rubick_arcane_supremacy', 'rubick_curiosity'], c => ({
    baseDamageFlat: (c.level * c.v('rubick_curiosity', 'curiosity_per_level') + c.n('curiosity_stacks')) * c.v('rubick_curiosity', 'curiosity_attack_damage') * (c.v('rubick_curiosity', 'curiosity_factor') || 1),
    spellAmp: c.v('rubick_arcane_supremacy', 'spell_amp'),
  }), undefined, ['Stolen abilities require choosing another hero model; arbitrary Spell Steal combinations are outside this local-kit model.']),
  sand_king: model('sand_king', [], [], () => ({}), undefined, ['Caustic Finale triggers on death, so it contributes no damage against the living dummy. Stinger is a separately cast attack.']),
  shadow_demon: model('shadow_demon', [...buff('shadow_demon_disseminate', 'Disseminate on target'), number('menace_stacks', 'Menace stacks', 0, 100)], ['shadow_demon_disseminate', 'shadow_demon_menace'], c => ({
    allDamageMultiplier: (1 + c.n('menace_stacks') * c.v('shadow_demon_menace', 'stack') / 100) * (1 + (active(c, 'shadow_demon_disseminate') ? c.v('shadow_demon_disseminate', 'damage_reflection_pct') : 0) / 100),
  })),
  nevermore: model('nevermore', [number('souls', 'Necromastery souls', 20, 100), rank('nevermore_dark_lord', 'Presence level'), ...buff('nevermore_frenzy', 'Frenzy'), ...buff('nevermore_requiem', 'Requiem resistance debuff', 3)], ['nevermore_necromastery', 'nevermore_dark_lord', 'nevermore_frenzy', 'nevermore_requiem'], c => ({
    flatDamage: c.n('souls') * c.v('nevermore_necromastery', 'necromastery_damage_per_soul'),
    armorDelta: c.v('nevermore_dark_lord', 'presence_armor_reduction'),
    bonusAttackSpeed: active(c, 'nevermore_frenzy') ? c.v('nevermore_frenzy', 'bonus_attack_speed') : 0,
    resistanceDelta: active(c, 'nevermore_requiem') ? resistance(c, -c.v('nevermore_requiem', 'requiem_reduction_mres')) : 0,
  }), undefined, ['Soul count is the currently held amount, including temporary excess souls.']),
  shadow_shaman: model('shadow_shaman', [], [], () => ({})),
  silencer: model('silencer', [rank('silencer_glaives_of_wisdom', 'Glaives level'), toggle('glaives', 'Glaives of Wisdom', true), number('stolen_int', 'Permanent Intelligence stolen', 0, 1000), number('glaive_stacks', 'Temporary Glaives stacks', 0, 100), toggle('silenced', 'Target silenced')], ['silencer_glaives_of_wisdom', 'silencer_brain_drain'], c => ({
    allDamageMultiplier: c.on('silenced') ? 1 + c.v('silencer_brain_drain', 'damage_pct') / 100 : 1,
    packets: c.on('glaives') ? [hit('Glaives of Wisdom', c.attributes[2] * c.v('silencer_glaives_of_wisdom', 'intellect_damage_pct') / 100, c.talent('special_bonus_unique_silencer_glaives_pierce') ? 'pure' : 'magical')] : [],
  }), c => { c.attributes[2] += c.n('stolen_int') + c.n('glaive_stacks') * c.v('silencer_glaives_of_wisdom', 'int_steal') }),
  skywrath_mage: model('skywrath_mage', [...buff('skywrath_mage_ancient_seal', 'Ancient Seal')], ['skywrath_mage_ancient_seal'], c => ({
    resistanceDelta: active(c, 'skywrath_mage_ancient_seal') ? resistance(c, -c.v('skywrath_mage_ancient_seal', 'resist_debuff')) : 0,
  })),
  slardar: model('slardar', [rank('slardar_bash', 'Bash of the Deep level'), ...buff('slardar_amplify_damage', 'Corrosive Haze', 3), toggle('river', 'In river or puddle')], ['slardar_bash', 'slardar_amplify_damage', 'slardar_seaborn_sentinel'], c => ({
    baseDamagePct: c.on('river') ? c.v('slardar_seaborn_sentinel', 'river_damage_pct') : 0,
    armorDelta: active(c, 'slardar_amplify_damage') ? c.v('slardar_amplify_damage', 'armor_reduction') : 0,
    packets: [hit('Bash of the Deep', c.v('slardar_bash', 'bonus_damage') / (c.v('slardar_bash', 'attack_count') + 1))],
  })),
  slark: model('slark', [number('essence_stacks', 'Temporary Essence Shift stacks', 0, 100), number('permanent_agility', 'Permanent Agility stolen', 0, 1000), ...buff('slark_shadow_dance', 'Shadow Dance', 3)], ['slark_essence_shift', 'slark_shadow_dance'], c => ({
    bonusAttackSpeed: active(c, 'slark_shadow_dance') ? c.v('slark_shadow_dance', 'attack_speed') : 0,
    armorDelta: -c.n('essence_stacks') * c.v('slark_essence_shift', 'stat_loss') / 6,
  }), c => { c.attributes[1] += c.n('permanent_agility') + c.n('essence_stacks') * c.v('slark_essence_shift', 'agi_gain') }, ['Essence Shift reduces target armor from stolen Agility; target magic resistance remains at the dummy setting.']),
  snapfire: model('snapfire', [...buff('snapfire_lil_shredder', "Lil' Shredder"), number('shredder_stacks', 'Shredder armor stacks', 0, 100), number('distance', 'Distance to target', 600, 2000)], ['snapfire_lil_shredder', 'snapfire_boomstick'], c => {
    const enabled = active(c, 'snapfire_lil_shredder')
    const near = c.v('snapfire_boomstick', 'distance_threshold_min')
    const far = c.v('snapfire_boomstick', 'distance_threshold_max')
    return { fixedAttackDamage: enabled ? c.v('snapfire_lil_shredder', 'damage') : undefined,
      attackDamageScale: enabled ? c.v('snapfire_lil_shredder', 'damage_pct') / 100 : undefined,
      bat: enabled ? c.v('snapfire_lil_shredder', 'base_attack_time') : undefined,
      bonusAttackSpeed: enabled ? c.v('snapfire_lil_shredder', 'attack_speed_bonus') : 0,
      armorDelta: -c.n('shredder_stacks') * c.v('snapfire_lil_shredder', 'armor_reduction_per_attack'),
      allDamageMultiplier: 1 + c.v('snapfire_boomstick', 'damage_amp_max') * Math.max(0, Math.min(1, (far - c.n('distance')) / (far - near))) / 100,
    }
  }, undefined, ["Lil' Shredder is its limited attack window; cooldown downtime is excluded."]),
  sniper: model('sniper', [rank('sniper_headshot', 'Headshot level'), ...buff('sniper_take_aim', 'Take Aim'), number('distance', 'Distance to target', 600, 3000)], ['sniper_headshot', 'sniper_take_aim', 'sniper_keen_scope'], c => ({
    flatDamage: c.n('distance') / c.v('sniper_keen_scope', 'bonus_damage_distance') * c.v('sniper_keen_scope', 'bonus_damage_for_range'),
    bonusAttackSpeed: active(c, 'sniper_take_aim') ? c.v('sniper_take_aim', 'attack_speed') : 0,
    packets: [hit('Headshot', c.v('sniper_headshot', 'damage') * (active(c, 'sniper_take_aim') ? c.v('sniper_take_aim', 'headshot_chance') : c.v('sniper_headshot', 'proc_chance')) / 100)],
  })),
  spectre: model('spectre', [toggle('isolated', 'Target isolated', true)], ['spectre_desolate'], c => ({
    packets: c.on('isolated') ? [hit('Desolate', c.v('spectre_desolate', 'bonus_damage'), 'pure')] : [],
  })),
  spirit_breaker: model('spirit_breaker', [rank('spirit_breaker_greater_bash', 'Greater Bash level'), ...buff('spirit_breaker_bulldoze', 'Bulldoze'), number('bull_rush_stacks', 'Bull Rush hero-stun stacks', 0, 20)], ['spirit_breaker_greater_bash', 'spirit_breaker_bulldoze', 'spirit_breaker_bull_rush'], c => {
    const speed = c.speedWithBonusPercent((active(c, 'spirit_breaker_bulldoze') ? c.v('spirit_breaker_bulldoze', 'movement_speed') : 0) + c.n('bull_rush_stacks') * c.v('spirit_breaker_bull_rush', 'hero_movespeed_percent'))
    return { packets: [hit('Greater Bash', speed * c.v('spirit_breaker_greater_bash', 'damage') / 100, 'magical', { chance: c.v('spirit_breaker_greater_bash', 'chance_pct') / 100, cooldown: c.v('spirit_breaker_greater_bash', 'AbilityCooldown') })] }
  }),
  storm_spirit: model('storm_spirit', [rank('storm_spirit_overload', 'Overload level'), number('overload_uptime', 'Attacks carrying Overload %', 100), toggle('overload_shard', 'Shard Overload buff', false, 'shard')], ['storm_spirit_overload'], c => ({
    bonusAttackSpeed: c.shard && c.on('overload_shard') ? c.v('storm_spirit_overload', 'shard_attack_speed_bonus') : 0,
    packets: [hit('Overload', c.v('storm_spirit_overload', 'overload_damage') * c.n('overload_uptime') / 100, 'magical')],
  }), undefined, ['Set the share of attacks with a prepared Overload charge; spell damage and time spent casting are excluded.']),
  sven: model('sven', [...buff('sven_gods_strength', "God's Strength", 3)], ['sven_wrath_of_god', 'sven_gods_strength'], c => ({
    attributeDamageMultiplier: 1 + c.v('sven_wrath_of_god', 'bonus_damage_per_str'),
    baseDamagePct: active(c, 'sven_gods_strength') ? c.v('sven_gods_strength', 'gods_strength_damage') : 0,
  })),
  techies: model('techies', [...buff('techies_land_mines', 'Proximity Mine resistance debuff', 3)], ['techies_land_mines'], c => ({
    resistanceDelta: active(c, 'techies_land_mines') ? resistance(c, c.v('techies_land_mines', 'mres_reduction')) : 0,
  })),
  templar_assassin: model('templar_assassin', [...buff('templar_assassin_refraction', 'Refraction'), rank('templar_assassin_meld', 'Meld level'), number('meld_stacks', 'Meld armor-reduction stacks', 0, 10), number('refraction_burns', 'Refraction barriers consumed', 0, 20)], ['templar_assassin_refraction', 'templar_assassin_meld'], c => ({
    flatDamage: active(c, 'templar_assassin_refraction') ? c.v('templar_assassin_refraction', 'bonus_damage') + c.n('refraction_burns') * c.v('templar_assassin_refraction', 'bonus_damage_per_instance_burn') : 0,
    armorDelta: c.n('meld_stacks') * c.v('templar_assassin_meld', 'bonus_armor'),
  }), undefined, ['Meld armor debuff is included. Its invisibility-breaking hit is excluded from ordinary attacks.']),
  terrorblade: model('terrorblade', [...buff('terrorblade_metamorphosis', 'Metamorphosis'), toggle('demon_zeal', 'Demon Zeal', false, 'shard')], ['terrorblade_metamorphosis', 'terrorblade_demon_zeal', 'terrorblade_terror_wave'], c => ({
    ranged: active(c, 'terrorblade_metamorphosis'),
    bat: active(c, 'terrorblade_metamorphosis') ? c.v('terrorblade_metamorphosis', 'base_attack_time') : undefined,
    flatDamage: active(c, 'terrorblade_metamorphosis') ? c.v('terrorblade_metamorphosis', 'bonus_damage') : 0,
    bonusAttackSpeed: !active(c, 'terrorblade_metamorphosis') && c.shard && c.on('demon_zeal') ? c.v('terrorblade_demon_zeal', 'berserk_bonus_attack_speed', 1) : 0,
  }), undefined, ['Metamorphosis also represents the temporary form from Terror Wave; Demon Zeal cannot coexist with it. Illusions are excluded.']),
  tidehunter: model('tidehunter', [...buff('tidehunter_gush', 'Gush armor debuff'), rank('tidehunter_anchor_smash', 'Anchor Smash level')], ['tidehunter_gush', 'tidehunter_anchor_smash'], c => ({
    armorDelta: active(c, 'tidehunter_gush') ? -c.v('tidehunter_gush', 'negative_armor') : 0,
    packets: c.v('tidehunter_anchor_smash', 'smash_on_attack') > 0 ? [hit('Anchor Smash talent', c.v('tidehunter_anchor_smash', 'attack_damage') * c.v('tidehunter_anchor_smash', 'smash_on_attack') / 100)] : [],
  })),
  shredder: model('shredder', [...buff('shredder_whirling_death', 'Whirling Death on Agility hero'), number('target_agility', 'Target Agility before debuff', 60, 1000)], ['shredder_whirling_death'], c => ({ armorDelta: active(c, 'shredder_whirling_death') ? -c.n('target_agility') * c.v('shredder_whirling_death', 'stat_loss_pct') / 100 / 6 : 0 }), undefined, ['This target-debuff mode assumes an Agility-primary enemy; target magic resistance remains at the dummy setting.']),
  tinker: model('tinker', [], ['tinker_eureka'], c => ({ itemCooldownReduction: Math.min(c.v('tinker_eureka', 'max_cdr'), c.attributes[2] / c.v('tinker_eureka', 'int_per_one_cdr')) / 100 })),
  tiny: model('tiny', [rank('tiny_grow', 'Grow level', 3), ...buff('tiny_tree_grab', 'Holding a tree')], ['tiny_grow', 'tiny_tree_grab'], c => ({
    baseDamageFlat: c.v('tiny_grow', 'bonus_damage'),
    flatDamage: active(c, 'tiny_tree_grab') ? c.v('tiny_tree_grab', 'bonus_damage') : 0,
    attackSpeedMultiplier: 1 + c.v('tiny_grow', 'attack_speed_reduction') / 100,
  }), undefined, ['Tree Grab uses the current tree-attack window. Tree Volley is a separately channeled attack sequence.']),
  treant: model('treant', [rank('treant_leech_seed', 'Leech Seed level'), toggle('leech_seed', 'Leech Seed attack modifier', true), rank('treant_overgrowth', 'Overgrowth level', 3), toggle('bloom', 'Overgrowth Scepter bloom', false, 'scepter')], ['treant_leech_seed', 'treant_overgrowth'], c => ({
    packets: c.on('leech_seed') ? [hit('Leech Seed', c.v('treant_leech_seed', 'leech_damage'), 'magical', { cooldown: c.v('treant_leech_seed', 'AbilityCooldown') })] : [],
  }), c => { if (c.scepter && c.on('bloom')) c.attributes[0] *= 1 + c.v('treant_overgrowth', 'strength_bonus') / 100 }),
  troll_warlord: model('troll_warlord', [toggle('melee', 'Melee stance', true), rank('troll_warlord_fervor', 'Fervor level'), number('fervor_stacks', 'Fervor stacks', 10, 100), rank('troll_warlord_berserkers_rage', 'Berserker’s Rage level'), ...buff('troll_warlord_battle_trance', 'Battle Trance', 3)], ['troll_warlord_switch_stance', 'troll_warlord_fervor', 'troll_warlord_berserkers_rage', 'troll_warlord_battle_trance'], c => {
    const trance = active(c, 'troll_warlord_battle_trance')
    const stacks = Math.min(c.n('fervor_stacks'), trance && c.v('troll_warlord_fervor', 'stack_limit_during_battle_trance') > 0 ? c.v('troll_warlord_fervor', 'stack_limit_during_battle_trance') : c.v('troll_warlord_fervor', 'max_stacks'))
    return { ranged: !c.on('melee'), bat: c.on('melee') ? c.v('troll_warlord_switch_stance', 'base_attack_time', 1) : undefined,
      bonusAttackSpeed: stacks * c.v('troll_warlord_fervor', 'attack_speed') + (trance ? c.v('troll_warlord_battle_trance', 'attack_speed') : 0),
      attackSpeedCap: trance && c.v('troll_warlord_battle_trance', 'ignore_attack_speed_limit') ? 100000 : undefined,
      attackRateMultiplier: 1 + (c.v('troll_warlord_fervor', 'base_chance') + stacks * c.v('troll_warlord_fervor', 'extra_attack_chance_per_stack')) / 100,
      irregularAttackTiming: c.v('troll_warlord_fervor', 'base_chance') + stacks * c.v('troll_warlord_fervor', 'extra_attack_chance_per_stack') > 0,
      packets: c.on('melee') ? [] : [hit('Maim', c.v('troll_warlord_berserkers_rage', 'maim_damage') * c.v('troll_warlord_berserkers_rage', 'maim_chance') / 100)],
    }
  }),
  tusk: model('tusk', [...buff('tusk_tag_team', 'Tag Team'), rank('tusk_walrus_punch', 'Walrus Punch level', 3), toggle('walrus_punch', 'Walrus Punch on cooldown', true)], ['tusk_tag_team', 'tusk_walrus_punch'], c => ({
    crits: c.rank('tusk_walrus_punch') ? [...(c.on('walrus_punch') ? [{ chance: 1, multiplier: c.v('tusk_walrus_punch', 'crit_multiplier') / 100, cooldown: c.v('tusk_walrus_punch', 'AbilityCooldown') }] : []), ...(c.v('tusk_walrus_punch', 'proc_chance') > 0 ? [{ chance: c.v('tusk_walrus_punch', 'proc_chance') / 100, multiplier: c.v('tusk_walrus_punch', 'crit_multiplier') / 100 }] : [])] : [],
    packets: [hit('Tag Team', active(c, 'tusk_tag_team') ? c.v('tusk_tag_team', 'bonus_damage') : 0),
      hit('Walrus Punch bonus', c.on('walrus_punch') ? c.v('tusk_walrus_punch', 'bonus_damage') : 0, 'physical', { cooldown: c.v('tusk_walrus_punch', 'AbilityCooldown') }),
      hit('Walrus Punch talent', c.v('tusk_walrus_punch', 'bonus_damage'), 'physical', { chance: c.v('tusk_walrus_punch', 'proc_chance') / 100, excludeCooldown: c.on('walrus_punch') ? c.v('tusk_walrus_punch', 'AbilityCooldown') : undefined })],
  })),
  abyssal_underlord: model('abyssal_underlord', [rank('abyssal_underlord_atrophy_aura', 'Atrophy Aura level'), number('creep_stacks', 'Atrophy creep kills', 0, 100), number('hero_stacks', 'Atrophy hero kills', 0, 100)], ['abyssal_underlord_atrophy_aura'], c => ({
    flatDamage: c.n('creep_stacks') * c.v('abyssal_underlord_atrophy_aura', 'bonus_damage_from_creep') + c.n('hero_stacks') * c.v('abyssal_underlord_atrophy_aura', 'bonus_damage_from_hero'),
  })),
  undying: model('undying', [rank('undying_decay', 'Decay level'), number('decay_stacks', 'Decay stacks', 0, 100), ...buff('undying_flesh_golem', 'Flesh Golem', 3)], ['undying_decay', 'undying_flesh_golem'], c => ({
    allDamageMultiplier: active(c, 'undying_flesh_golem') ? 1 + c.v('undying_flesh_golem', 'damage_amp') / 100 : 1,
  }), c => { c.attributes[0] += c.n('decay_stacks') * c.v('undying_decay', 'str_steal'); if (active(c, 'undying_flesh_golem')) c.attributes[0] *= 1 + c.v('undying_flesh_golem', 'str_percentage') / 100 }),
  ursa: model('ursa', [...buff('ursa_overpower', 'Overpower'), rank('ursa_fury_swipes', 'Fury Swipes level'), number('fury_stacks', 'Fury Swipes stacks', 1, 1000), number('health_pct', 'Current health %', 100)], ['ursa_overpower', 'ursa_fury_swipes', 'ursa_maul'], c => ({
    flatDamage: c.maxHealth * c.n('health_pct') / 100 * c.v('ursa_maul', 'health_as_damage_pct') / 100,
    bonusAttackSpeed: active(c, 'ursa_overpower') ? c.v('ursa_overpower', 'attack_speed_bonus_pct') : 0,
    packets: [hit('Fury Swipes', c.n('fury_stacks') * c.v('ursa_fury_swipes', 'damage_per_stack'))],
  }), undefined, ['Fury Swipes stays at the selected current stack count; Overpower shows its limited boosted-attack window.']),
  vengefulspirit: model('vengefulspirit', [rank('vengefulspirit_command_aura', 'Vengeance Aura level'), ...buff('vengefulspirit_wave_of_terror', 'Wave of Terror'), toggle('killer', 'Attacking your killer'), number('target_attack_damage', 'Target attack damage before Wave', 100, 2000)], ['vengefulspirit_command_aura', 'vengefulspirit_wave_of_terror', 'vengefulspirit_retribution'], c => ({
    ranged: false,
    flatDamage: active(c, 'vengefulspirit_wave_of_terror') ? c.n('target_attack_damage') * c.v('vengefulspirit_wave_of_terror', 'attack_reduction') / 100 * c.v('vengefulspirit_wave_of_terror', 'steal_pct') / 100 : 0,
    baseDamagePct: c.v('vengefulspirit_command_aura', 'bonus_base_damage') * (1 + c.v('vengefulspirit_command_aura', 'self_multiplier') / 100),
    armorDelta: active(c, 'vengefulspirit_wave_of_terror') ? c.v('vengefulspirit_wave_of_terror', 'armor_reduction') : 0,
    attackDamageFactor: c.on('killer') ? 1 + c.v('vengefulspirit_retribution', 'bonus_damage') / 100 : 1,
  }), undefined, ['Retribution enables melee item bonuses while Venge remains visually ranged. Other-unit illusion damage is excluded.']),
  venomancer: model('venomancer', [...buff('venomancer_noxious_plague', 'Noxious Plague resistance debuff', 3)], ['venomancer_poison_sting', 'venomancer_noxious_plague'], c => ({ resistanceDelta: c.scepter && active(c, 'venomancer_noxious_plague') ? resistance(c, c.v('venomancer_noxious_plague', 'mres_reduce')) : 0, packets: [dot('Poison Sting', c.v('venomancer_poison_sting', 'damage'), { duration: c.v('venomancer_poison_sting', 'duration') })] })),
  viper: model('viper', [rank('viper_poison_attack', 'Poison Attack level'), toggle('poison_attack', 'Poison Attack', true), number('poison_stacks', 'Poison Attack stacks', 6, 8)], ['viper_poison_attack', 'viper_predator'], c => {
    const stacks = c.on('poison_attack') ? Math.min(c.n('poison_stacks'), c.v('viper_poison_attack', 'max_stacks')) : 0
    return { resistanceDelta: resistance(c, stacks * c.v('viper_poison_attack', 'magic_resistance')),
      armorDelta: -stacks * c.v('viper_poison_attack', 'shard_armor_reduction'),
      packets: [dot('Poison Attack', stacks * c.v('viper_poison_attack', 'damage')), hit('Predator', (c.targetMissingHealth / c.targetMaxHealth * 100) * c.v('viper_predator', 'damage'))],
    }
  }),
  visage: model('visage', [...buff('visage_grave_chill', 'Grave Chill'), toggle('silent_grave', 'Silent as the Grave damage buff'), rank('visage_summon_familiars', 'Summon Familiars level', 3), number('visage_corruption_stacks', 'Visage armor-corruption stacks', 0, 100)], ['visage_grave_chill', 'visage_silent_as_the_grave', 'visage_summon_familiars'], c => ({
    bonusAttackSpeed: active(c, 'visage_grave_chill') ? c.v('visage_grave_chill', 'attackspeed_bonus') : 0,
    attackDamageFactor: c.on('silent_grave') ? 1 + c.v('visage_silent_as_the_grave', 'bonus_damage') / 100 : 1,
    baseDamageFlat: c.v('visage_summon_familiars', 'visage_base_damage'),
    armorDelta: -c.n('visage_corruption_stacks') * c.v('visage_summon_familiars', 'armor_reduction_per_hit'),
  }), undefined, ['Only Visage attacks and selected armor-corruption stacks; Familiar damage is excluded.']),
  void_spirit: model('void_spirit', [], ['void_spirit_intrinsic_edge'], c => ({
    attributeDamageMultiplier: 1 + c.v('void_spirit_intrinsic_edge', 'damage_stat_bonus_pct') / 100,
    bonusAttackSpeed: c.attributes[1] * c.v('void_spirit_intrinsic_edge', 'secondary_stat_bonus_pct') / 100,
  })),
  warlock: model('warlock', [rank('warlock_upheaval', 'Upheaval level'), number('upheaval_seconds', 'Lingering Upheaval AS stacks', 0, 20)], ['warlock_upheaval'], c => ({
    bonusAttackSpeed: c.n('upheaval_seconds') * c.v('warlock_upheaval', 'aspd_per_second'),
  }), undefined, ['Upheaval attack speed represents its lingering buff after channeling; spell and summon damage are excluded.']),
  weaver: model('weaver', [rank('weaver_geminate_attack', 'Geminate Attack level'), rank('weaver_the_swarm', 'The Swarm level'), number('swarm_stacks', 'Swarm armor-reduction stacks', 0, 100), number('threads', 'Established Threads of Fate', 1, 5)], ['weaver_geminate_attack', 'weaver_the_swarm', 'weaver_threads_of_fate'], c => ({
    extraAttacks: c.rank('weaver_geminate_attack') ? { interval: c.v('weaver_geminate_attack', 'AbilityCooldown'), count: c.v('weaver_geminate_attack', 'extra_attack') } : undefined,
    flatDamage: c.n('threads') * c.v('weaver_threads_of_fate', 'damage_per_thread_hero'),
    armorDelta: -c.n('swarm_stacks') * c.v('weaver_the_swarm', 'armor_reduction'),
    packets: [hit('Geminate bonus', c.v('weaver_geminate_attack', 'bonus_damage') * c.v('weaver_geminate_attack', 'extra_attack'), 'physical', { cooldown: c.v('weaver_geminate_attack', 'AbilityCooldown'), crittable: true, useBaseAttackRate: true })],
  }), undefined, ['Swarm armor debuffs are included; beetle attack damage is excluded. Geminate extra attacks trigger item effects without recursively triggering Geminate.']),
  winter_wyvern: model('winter_wyvern', [...buff('winter_wyvern_arctic_burn', 'Arctic Burn'), number('edda_int', 'Intelligence gained from Edda', 0, 1000), rank('winter_wyvern_cold_embrace', 'Cold Embrace level'), toggle('embrace_damage', 'After Cold Embrace', false, 'shard')], ['winter_wyvern_arctic_burn', 'winter_wyvern_eldwurms_edda', 'winter_wyvern_cold_embrace'], c => ({
    baseDamagePct: c.shard && c.on('embrace_damage') ? c.v('winter_wyvern_cold_embrace', 'damage_buff_pct') : 0,
    packets: active(c, 'winter_wyvern_arctic_burn') ? [dot('Arctic Burn', c.targetCurrentHealth * c.v('winter_wyvern_arctic_burn', 'percent_damage') / 100, { duration: c.v('winter_wyvern_arctic_burn', 'damage_duration') })] : [],
  }), c => { c.attributes[2] += c.n('edda_int') }, ['Edda Intelligence is the permanent amount already gained at consumption. Arctic Burn uses the selected current dummy health; health decay and reapplication limits are not simulated.']),
  witch_doctor: model('witch_doctor', [], [], () => ({}), undefined, ['Death Ward is a separate unit; Maledict needs a spell timeline and accumulated target health loss rather than a maintained attack modifier.']),
  skeleton_king: model('skeleton_king', [rank('skeleton_king_mortal_strike', 'Mortal Strike level'), toggle('wraith', 'Vampiric Spirit wraith form')], ['skeleton_king_mortal_strike', 'skeleton_king_vampiric_spirit'], c => ({
    crits: c.rank('skeleton_king_mortal_strike') ? [{ chance: 1, multiplier: c.v('skeleton_king_mortal_strike', 'crit_mult') / 100, cooldown: c.v('skeleton_king_mortal_strike', 'AbilityCooldown') * (c.on('wraith') ? c.v('skeleton_king_mortal_strike', 'wraith_cd_mult') : 1) }] : [],
    bonusAttackSpeed: c.on('wraith') ? c.v('skeleton_king_vampiric_spirit', 'scepter_attack_speed') : 0,
    packets: c.shard && c.rank('skeleton_king_mortal_strike') ? [hit('Mortal Strike curse', 0, 'pure', { spellAmplified: false, crittable: true, attackDamagePct: c.v('skeleton_king_mortal_strike', 'curse_damage_pct'), criticalMultiplierFloor: c.v('skeleton_king_mortal_strike', 'crit_mult') / 100, cooldown: c.v('skeleton_king_mortal_strike', 'AbilityCooldown') })] : [],
  })),
  zuus: model('zuus', [rank('zuus_arc_lightning', 'Arc Lightning level'), toggle('lightning_hands', 'Lightning Hands', true, 'shard')], ['zuus_static_field', 'zuus_lightning_hands', 'zuus_arc_lightning'], c => ({
    bonusAttackSpeed: c.shard ? c.v('zuus_lightning_hands', 'attack_speed_bonus', 1) : 0,
    packets: [hit('Static Field', c.targetCurrentHealth * c.v('zuus_static_field', 'damage_health_pct') / 100 * (c.shard && c.on('lightning_hands') && c.rank('zuus_arc_lightning') > 0 ? 2 : 1), 'magical'),
      hit('Lightning Hands', c.shard && c.on('lightning_hands') ? c.v('zuus_arc_lightning', 'arc_damage') * c.v('zuus_lightning_hands', 'arc_lightning_damage_pct', 1) / 100 : 0, 'magical')],
  }), undefined, ['Current target health is held at the selected value for both Static Field triggers. Lightning Hands includes its single-target Arc Lightning; other spell casts and Nimbus are excluded.']),
}
