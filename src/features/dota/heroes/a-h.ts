import type { HeroContext, HeroControl, HeroDamagePacket, HeroModel } from '../heroEngine'

const rank = (ability: string, label: string, passive = false): HeroControl => ({ key: ability, ability, label, type: 'rank', default: passive ? 4 : 0 })
const toggle = (key: string, label: string, initial = false, requires?: 'shard' | 'scepter'): HeroControl => ({ key, label, type: 'toggle', default: initial, requires })
const number = (key: string, label: string, initial: number, max = 100, requires?: 'shard' | 'scepter'): HeroControl => ({ key, label, type: 'number', default: initial, min: 0, max, requires })
const hit = (source: string, type: HeroDamagePacket['type'], amount: number, extra: Partial<HeroDamagePacket> = {}): HeroDamagePacket => ({ source, type, rate: 'attack', amount, spellAmplified: true, ...extra })
const innate = (c: HeroContext, key: string, field: string) => c.v(key, field, 1)
const noAttackSkills = (note: string): HeroModel => ({ controls: [], resolve: () => ({}), notes: [note] })
const targetBaseArmor = number('targetBaseArmor', 'Dummy base armor (part of total)', 10, 100)
const selfArmor = (c: HeroContext) => {
  const val = (item: HeroContext['items'][number], key: string) => item.values[key]?.[0] ?? 0
  const active = (item: HeroContext['items'][number]) => (item.state ?? c.settings.itemStates[item.key])?.active ?? true
  const armor = c.items.reduce((sum, item) => sum + val(item, 'bonus_armor') + val(item, 'armor'), 0)
  const aura = Math.max(0, ...c.items.map(item => val(item, 'armor_aura') || val(item, 'bonus_aoe_armor')))
    + Math.max(0, ...c.items.map(item => val(item, 'aura_positive_armor')))
  const buffs = Math.max(0, ...c.items.filter(item => item.key === 'armlet' && active(item)).map(item => val(item, 'unholy_bonus_armor')))
    - Math.max(0, ...c.items.filter(item => item.key === 'mask_of_madness' && active(item)).map(item => val(item, 'berserk_armor_reduction')))
  return ((c.hero as HeroContext['hero'] & { baseArmor?: number }).baseArmor ?? 0) + c.attributes[1] / 6 + armor + aura + buffs + c.n('extraArmor')
}
const titanBonusMoveSpeed = (c: HeroContext) => {
  const spiritPercent = Math.min(c.v('elder_titan_ancestral_spirit', 'move_pct_cap'), c.n('spiritHeroes') * c.v('elder_titan_ancestral_spirit', 'move_pct_heroes') + c.n('spiritCreeps') * c.v('elder_titan_ancestral_spirit', 'move_pct_creeps'))
  return Math.max(0, c.speedWithBonusPercent(spiritPercent) - (c.hero.baseMovementSpeed ?? 310)) + c.n('extraMoveSpeed')
}

export const heroModelsA: Record<string, HeroModel> = {
  abaddon: {
    controls: [rank('abaddon_frostmourne', 'Curse of Avernus', true)],
    resolve: c => ({ bonusAttackSpeed: c.v('abaddon_frostmourne', 'curse_attack_speed'), packets: [hit('Curse of Avernus', 'magical', c.v('abaddon_frostmourne', 'curse_dps'), { duration: c.v('abaddon_frostmourne', 'curse_duration') })] }),
  },
  alchemist: {
    controls: [rank('alchemist_chemical_rage', 'Chemical Rage'), rank('alchemist_acid_spray', 'Acid Spray armor debuff'), toggle('potion', 'Berserk Potion', false, 'shard'), number('giftedScepters', 'Scepters granted to allies', 0, 5), number('greedStacks', "Greevil's Greed stacks (damage talent)", 0, 100)],
    resolve: c => ({ bat: c.rank('alchemist_chemical_rage') ? c.v('alchemist_chemical_rage', 'base_attack_time') : undefined, armorDelta: -c.v('alchemist_acid_spray', 'armor_reduction'), bonusAttackSpeed: c.on('potion') ? innate(c, 'alchemist_berserk_potion', 'attack_speed') : 0, flatDamage: c.n('giftedScepters') * innate(c, 'alchemist_goblins_greed', 'scepter_bonus_damage') + c.n('greedStacks') * innate(c, 'alchemist_goblins_greed', 'damage') }),
    notes: ['Gifted Scepters count permanent damage earned from allies; Acid Spray includes only its armor debuff.'],
  },
  ancient_apparition: {
    controls: [rank('ancient_apparition_chilling_touch', 'Chilling Touch'), rank('ancient_apparition_ice_vortex', 'Ice Vortex resistance debuff')],
    resolve: c => ({ resistanceDelta: (100 - c.settings.resistance) * c.v('ancient_apparition_ice_vortex', 'spell_resist_pct') / 100, packets: [hit('Chilling Touch', 'magical', c.v('ancient_apparition_chilling_touch', 'damage'), { cooldown: c.scepter ? 0 : c.v('ancient_apparition_chilling_touch', 'AbilityCooldown') })] }),
  },
  antimage: {
    controls: [rank('antimage_mana_break', 'Mana Break', true), rank('antimage_blink', 'Blink rank'), toggle('blinkBreak', 'Blink empowered hit each cooldown', false, 'scepter')],
    resolve: c => ({ packets: [hit('Mana Break', 'physical', c.settings.replenishingMana ? Math.min(c.targetCurrentMana, c.v('antimage_mana_break', 'mana_per_hit') + c.targetMaxMana * c.v('antimage_mana_break', 'mana_per_hit_pct') / 100) * c.v('antimage_mana_break', 'percent_damage_per_burn') / 100 : 0), hit('Blink empowered Mana Break', 'physical', c.settings.replenishingMana && c.on('blinkBreak') && c.rank('antimage_blink') ? Math.min(c.targetCurrentMana, c.targetMaxMana * c.v('antimage_mana_break', 'empowered_max_burn_pct') / 100) * c.v('antimage_mana_break', 'percent_damage_per_burn') / 100 : 0, { cooldown: c.v('antimage_blink', 'AbilityCooldown') })] }),
    notes: ['Mana Break assumes a replenishing dummy with the specified maximum mana. Blink adds one empowered hit per cooldown without cast downtime.'],
  },
  arc_warden: {
    controls: [rank('arc_warden_magnetic_field', 'Magnetic Field'), number('runes', 'Runic Infusion stacks', 0, 100)],
    prepareAttributes: c => { const bonus = c.n('runes') * innate(c, 'arc_warden_runic_infusion', 'all_attribute_bonus_per_stack'); c.attributes.forEach((_, i) => { c.attributes[i] += bonus }) },
    resolve: c => ({ bonusAttackSpeed: c.v('arc_warden_magnetic_field', 'attack_speed_bonus') }),
    notes: ['Only the main hero attacks; Tempest Double is not included.'],
  },
  axe: {
    controls: [rank('axe_counter_helix', 'Counter Helix', true), toggle('alone', 'One Man Army: no allied heroes nearby', true), number('extraArmor', 'Extra armor from kills or outside buffs', 0, 500), rank('axe_berserkers_call', "Berserker's Call armor buff")],
    prepareAttributes: c => { if (c.on('alone')) c.attributes[0] += (selfArmor(c) + c.v('axe_berserkers_call', 'bonus_armor')) * innate(c, 'axe_one_man_army', 'armor_pct_as_strength') / 100 },
    resolve: c => ({ packets: c.scepter && c.rank('axe_counter_helix') ? [hit('Counter Helix from own attacks', 'pure', c.v('axe_counter_helix', 'damage') / Math.max(1, c.v('axe_counter_helix', 'trigger_attacks')))] : [] }),
    notes: ['Base, agility, and item armor are calculated automatically. Extra armor includes Culling Blade stacks and outside buffs. Enemy attacks and retaliation are excluded.'],
  },
  bane: noAttackSkills('Bane has no self attack-damage modifiers in this snapshot. Nightmare permits attacks but does not increase attack DPS.'),
  batrider: {
    controls: [rank('batrider_sticky_napalm', 'Sticky Napalm debuff'), number('napalmStacks', 'Sticky Napalm stacks', 10, 500)],
    resolve: c => {
      const stacks = Math.min(c.n('napalmStacks'), c.shard ? Infinity : c.v('batrider_sticky_napalm', 'max_stacks'))
      const napalm = stacks * c.v('batrider_sticky_napalm', 'damage')
      return { packets: [hit('Sticky Napalm on attack', 'magical', napalm), hit('Smoldering Resin', 'physical', 0, { attackDamagePct: innate(c, 'batrider_smoldering_resin', 'tick_attack_damage_pct') / Math.max(1, innate(c, 'batrider_smoldering_resin', 'tick_rate')), duration: innate(c, 'batrider_smoldering_resin', 'total_ticks') }), hit('Sticky Napalm on Resin', 'magical', napalm / Math.max(1, innate(c, 'batrider_smoldering_resin', 'tick_rate')), { duration: innate(c, 'batrider_smoldering_resin', 'total_ticks') })], warnings: ['Smoldering Resin tick accumulation and Napalm on item procs need in-game verification; this build shows an approximate attack-and-burn estimate.'] }
    },
    notes: ['Napalm stacks are held at the selected value. Resin uses a nonstacking physical burn estimate; item-proc Napalm triggers are not yet included.'],
  },
  beastmaster: {
    controls: [rank('beastmaster_wild_axes', 'Wild Axes debuff'), number('axesStacks', 'Wild Axes stacks', 2, 100), toggle('drums', 'Drums of Slom in range', false, 'scepter'), number('drumStacks', 'Drums attack stacks', 20, 20, 'scepter')],
    resolve: c => ({ bonusAttackSpeed: innate(c, 'beastmaster_inner_beast', 'bonus_attack_speed'), flatDamage: innate(c, 'beastmaster_inner_beast', 'bonus_damage'), allDamageMultiplier: 1 + c.n('axesStacks') * c.v('beastmaster_wild_axes', 'damage_amp') / 100, packets: c.on('drums') ? [{ source: 'Drums of Slom', type: 'magical', rate: 'second', spellAmplified: true, amount: innate(c, 'beastmaster_drums_of_slom', 'base_damage') / Math.max(0.1, innate(c, 'beastmaster_drums_of_slom', 'max_drum_hit_interval') - (innate(c, 'beastmaster_drums_of_slom', 'max_drum_hit_interval') - innate(c, 'beastmaster_drums_of_slom', 'min_drum_hit_interval')) * c.n('drumStacks') / Math.max(1, innate(c, 'beastmaster_drums_of_slom', 'max_stacks'))) }] : [] }),
    notes: ['Only Beastmaster attacks. Axes and Drums stacks are held at the selected values; summon attacks are excluded.'],
  },
  bex: {
    controls: [number('madness', 'Madness stacks on target', 0, 100)],
    resolve: c => {
      const stacks = Math.min(c.n('madness'), innate(c, 'bex_madness', 'max_madness'))
      const reduction = stacks * innate(c, 'bex_madness', 'magic_resist_debuff_per_stack')
      return { resistanceDelta: -(100 - c.settings.resistance) * reduction / 100 }
    },
    notes: ['Madness stacks stay fixed for the level 20 resistance talent. The estimate excludes natural stack decay, forced attacks by the victim and attacks by summoned units.'],
    coverage: {
      bex_madness: { status: 'modeled' },
      bex_cosmic_horrors: { status: 'outside-scope', reason: 'Spell impact and independent summons.' },
      bex_eldritch_grasp: { status: 'outside-scope', reason: 'Spell damage.' },
      bex_shriek: { status: 'outside-scope', reason: 'Channeled spell damage.' },
      bex_tendril: { status: 'outside-scope', reason: 'Independent summon.' },
      bex_howling_mass: { status: 'outside-scope', reason: 'Transformation is modeled in burst only.' },
      bex_engorge: { status: 'outside-scope', reason: 'Swallowed targets are invulnerable.' },
    },
  },
  bloodseeker: {
    controls: [rank('bloodseeker_bloodrage', 'Bloodrage')],
    resolve: c => ({ bonusAttackSpeed: c.v('bloodseeker_bloodrage', 'attack_speed'), spellAmp: c.v('bloodseeker_bloodrage', 'spell_amp'), packets: [hit('Bloodrage Shard', 'pure', c.targetMaxHealth * c.v('bloodseeker_bloodrage', 'max_health_dmg_pct') / 100)] }),
  },
  bounty_hunter: {
    controls: [rank('bounty_hunter_jinada', 'Jinada', true), rank('bounty_hunter_track', 'Tracked target')],
    resolve: c => ({ allDamageMultiplier: 1 + c.v('bounty_hunter_track', 'target_damage_amp') / 100, packets: [hit('Jinada', 'physical', c.v('bounty_hunter_jinada', 'bonus_damage'), { cooldown: c.v('bounty_hunter_jinada', 'AbilityCooldown'), crittable: true, spellAmplified: false })] }),
  },
  brewmaster: {
    controls: [rank('brewmaster_drunken_brawler', 'Drunken Brawler', true), toggle('fire', 'Fire stance', true), toggle('brewed', 'Brewed Up')],
    resolve: c => {
      if (!c.on('fire') || !c.rank('brewmaster_drunken_brawler')) return {}
      const multiplier = c.on('brewed') ? 1 + c.v('brewmaster_drunken_brawler', 'brewed_up_bonus') / 100 : 1
      return { bonusAttackSpeed: c.v('brewmaster_drunken_brawler', 'attack_speed') * multiplier, crits: [{ chance: c.v('brewmaster_drunken_brawler', 'crit_chance') * multiplier / 100, multiplier: c.v('brewmaster_drunken_brawler', 'crit_multiplier') / 100 }] }
    },
    notes: ['Fire stance models Brewmaster himself; Primal Split units are excluded.'],
  },
  bristleback: {
    controls: [rank('bristleback_warpath', 'Warpath', true), number('warpathStacks', 'Warpath stacks', 8, 100), rank('bristleback_viscous_nasal_goo', 'Viscous Nasal Goo'), number('gooStacks', 'Goo stacks', 6, 100)],
    resolve: c => ({ flatDamage: Math.min(c.n('warpathStacks'), c.v('bristleback_warpath', 'max_stacks')) * c.v('bristleback_warpath', 'damage_per_stack'), bonusAttackSpeed: Math.min(c.n('warpathStacks'), c.v('bristleback_warpath', 'max_stacks')) * c.v('bristleback_warpath', 'aspd_per_stack'), armorDelta: c.rank('bristleback_viscous_nasal_goo') && c.n('gooStacks') ? -c.v('bristleback_viscous_nasal_goo', 'base_armor') - Math.min(c.n('gooStacks'), c.v('bristleback_viscous_nasal_goo', 'stack_limit')) * c.v('bristleback_viscous_nasal_goo', 'armor_per_stack') : 0 }),
    notes: ['Prickly does not amplify attacks against the target Bristleback faces. Quill damage is excluded.'],
  },
  broodmother: {
    controls: [rank('broodmother_insatiable_hunger', 'Insatiable Hunger'), number('hungerSeconds', 'Seconds into Hunger', 0, 30, 'shard'), rank('broodmother_incapacitating_bite', 'Incapacitating Bite', true)],
    resolve: c => ({ baseDamagePct: c.v('broodmother_insatiable_hunger', 'bonus_damage') + Math.floor(Math.min(c.n('hungerSeconds'), c.v('broodmother_insatiable_hunger', 'duration')) / Math.max(1, c.v('broodmother_insatiable_hunger', 'shard_damage_tick_interval'))) * c.v('broodmother_insatiable_hunger', 'shard_damage_per_tick'), bat: c.rank('broodmother_insatiable_hunger') ? c.hero.bat - c.v('broodmother_insatiable_hunger', 'bat_bonus') : undefined, flatDamage: c.v('broodmother_incapacitating_bite', 'attack_damage') }),
  },
  centaur: {
    controls: [rank('centaur_double_edge', 'Double Edge'), number('edgeStacks', 'Double Edge strength stacks', 0, 5, 'shard')],
    prepareAttributes: c => { c.attributes[0] *= 1 + Math.min(c.n('edgeStacks'), c.v('centaur_double_edge', 'shard_max_stacks')) * c.v('centaur_double_edge', 'shard_str_pct') / 100 },
    resolve: () => ({}), notes: ['Only the strength buff from Double Edge is included; its spell damage and Retaliate are excluded.'],
  },
  chaos_knight: {
    controls: [rank('chaos_knight_chaos_strike', 'Chaos Strike', true), rank('chaos_knight_reality_rift', 'Reality Rift')],
    resolve: c => ({ armorDelta: -c.v('chaos_knight_reality_rift', 'armor_reduction'), crits: c.rank('chaos_knight_chaos_strike') ? [{ chance: c.v('chaos_knight_chaos_strike', 'chance') / 100, minMultiplier: c.v('chaos_knight_chaos_strike', 'crit_min') / 100, multiplier: c.v('chaos_knight_chaos_strike', 'crit_max') / 100 }] : [] }),
    notes: ['Chaos Strike averages its full critical range, including competition with item crits. Phantasm illusions are excluded.'],
  },
  chen: { controls: [rank('chen_penitence', 'Penitence')], resolve: c => ({ bonusAttackSpeed: c.v('chen_penitence', 'bonus_attack_speed') }), notes: ['Controlled units and their auras are excluded.'] },
  clinkz: {
    controls: [rank('clinkz_strafe', 'Strafe'), rank('clinkz_searing_arrows', 'Searing Arrows'), number('shred', 'Infernal Shred armor piercing %', 20, 100)],
    resolve: c => ({ bonusAttackSpeed: c.v('clinkz_strafe', 'attack_speed_bonus'), flatDamage: c.v('clinkz_searing_arrows', 'damage_bonus'), armorIgnoreChance: 1, armorIgnored: Math.max(0, c.settings.armor + Math.min(0, ...c.items.map(i => i.values.corruption_armor?.[0] ?? 0)) + Math.min(0, ...c.items.map(i => i.values.aura_negative_armor?.[0] ?? 0))) * Math.min(c.n('shred'), innate(c, 'clinkz_infernal_shred', 'max_armor_piercing_pct')) / 100 }),
    notes: ['Only Clinkz attacks; skeletons and Burning Barrage are excluded. Shred is held at the selected armor-piercing percentage.'],
  },
  rattletrap: {
    controls: [number('extraArmor', 'Extra armor from outside buffs', 0, 500), number('chainmails', 'Consumed Chainmails', 0, 100), toggle('overclock', 'Overclocking near Power Cogs', false, 'scepter')],
    resolve: c => ({ allDamageMultiplier: 1 + (selfArmor(c) + c.n('chainmails') * innate(c, 'rattletrap_armor_power', 'armor_per_chainmail')) * (1 + (c.on('overclock') ? innate(c, 'rattletrap_overclocking', 'bonus_armor_pct') : 0) / 100) * innate(c, 'rattletrap_armor_power', 'damage_per_armor') / 100 }),
    notes: ['Base, agility, and inventory armor update automatically; add only outside armor buffs.'],
  },
  crystal_maiden: noAttackSkills('Skills affect spells, defenses, or mana. Select her Intelligence talent to include its attack damage.'),
  dark_seer: {
    controls: [toggle('normalPunch', 'Normal Punch', false, 'scepter'), number('distanceMoved', 'Distance moved in the last 3 seconds', 1100, 5000, 'scepter')],
    resolve: c => ({ bonusAttackSpeed: c.attributes[2] * innate(c, 'dark_seer_aggrandize', 'int_to_atkspd'), packets: c.on('normalPunch') ? [hit('Normal Punch', 'magical', innate(c, 'dark_seer_normal_punch', 'max_damage') * Math.min(1, c.n('distanceMoved') / Math.max(1, innate(c, 'dark_seer_normal_punch', 'max_distance'))), { cooldown: innate(c, 'dark_seer_normal_punch', 'AbilityCooldown') })] : [] }),
    notes: ['Normal Punch damage uses the supplied movement distance; its replica is excluded.'],
  },
  dark_willow: {
    controls: [rank('dark_willow_shadow_realm', 'Shadow Realm'), number('realmSeconds', 'Shadow Realm charge seconds', 3, 10)],
    resolve: c => ({ packets: [hit('Shadow Realm', 'magical', c.v('dark_willow_shadow_realm', 'damage') * Math.min(1, c.n('realmSeconds') / Math.max(0.1, c.v('dark_willow_shadow_realm', 'max_damage_duration'))), { cooldown: c.scepter ? 0 : c.v('dark_willow_shadow_realm', 'AbilityCooldown') })] }),
    notes: ['With Scepter, the selected charge applies to each attack while Shadow Realm is active. Without Scepter, its single empowered attack is averaged over cooldown.'],
  },
  dawnbreaker: {
    controls: [rank('dawnbreaker_luminosity', 'Luminosity', true), number('dayStrength', 'Break of Dawn strength % (0 at night)', 100, 100)],
    resolve: c => ({ baseDamagePct: innate(c, 'dawnbreaker_break_of_dawn', 'max_dmg_pct') * c.n('dayStrength') / 100, crits: c.rank('dawnbreaker_luminosity') ? [{ chance: 1 / (Math.max(1, c.v('dawnbreaker_luminosity', 'attack_count')) + 1), multiplier: c.v('dawnbreaker_luminosity', 'bonus_damage') / 100 }] : [] }),
    notes: ['Luminosity averages its attack cycle; Starbreaker casts are excluded.'],
  },
  dazzle: { controls: [number('weaveStacks', 'Weave debuff stacks', 0, 100)], resolve: c => ({ armorDelta: -c.n('weaveStacks') * innate(c, 'dazzle_innate_weave', 'armor_change') }), notes: ['Weave stacks are maintained by spells; spell damage and Shadow Wave instant attacks are excluded.'] },
  death_prophet: {
    controls: [rank('death_prophet_exorcism', 'Exorcism rank (Scepter attack ghosts)', true), toggle('attackGhost', 'Scepter ghost on attack', true, 'scepter')],
    resolve: c => ({ packets: c.on('attackGhost') ? [hit('Scepter attack ghost', 'physical', c.v('death_prophet_exorcism', 'average_damage') * (1 + c.v('death_prophet_exorcism', 'scepter_spirit_bonus_damage') / 100))] : [] }),
    notes: ['Only the ghost generated by each attack is counted, not Exorcism spirits or ghosts from spell casts.'],
  },
  disruptor: noAttackSkills('Disruptor has no self attack modifiers in this snapshot; spells and retaliation are excluded.'),
  doom_bringer: {
    controls: [rank('doom_bringer_infernal_blade', 'Infernal Blade'), number('targetLevel', 'Dummy level', 18, 30), number('devourDamage', 'Devoured ability: bonus damage', 0, 500), number('devourAttackSpeed', 'Devoured ability: attack speed', 0, 500), number('devourBaseDamage', 'Devoured ability: base damage %', 0, 200), number('devourCritChance', 'Devoured ability: crit chance %', 0, 100), number('devourCritDamage', 'Devoured ability: crit damage %', 200, 500)],
    resolve: c => ({ flatDamage: c.n('devourDamage'), bonusAttackSpeed: c.n('devourAttackSpeed'), baseDamagePct: c.n('devourBaseDamage'), crits: [{ chance: c.n('devourCritChance') / 100, multiplier: c.n('devourCritDamage') / 100 }], damageEcho: { type: 'magical', pct: innate(c, 'doom_bringer_lvl_pain', 'bonus_damage_pct_base') * (1 + (c.level === 30 || c.n('targetLevel') % Math.max(1, innate(c, 'doom_bringer_lvl_pain', 'level_multiplier')) === 0 ? innate(c, 'doom_bringer_lvl_pain', 'bonus_at_level_pct') / 100 : 0)) }, packets: [hit('Infernal Blade', 'magical', c.v('doom_bringer_infernal_blade', 'burn_damage') + c.targetMaxHealth * c.v('doom_bringer_infernal_blade', 'burn_damage_pct') / 100, { cooldown: c.v('doom_bringer_infernal_blade', 'AbilityCooldown'), duration: c.v('doom_bringer_infernal_blade', 'burn_duration') })] }),
    notes: ['Devour buffs are explicit inputs for the currently stolen creep ability. Infernal Blade averages burn uptime; Lvl ? Pain averages the delayed damage echo.'],
  },
  dragon_knight: {
    controls: [rank('dragon_knight_wyrms_wrath', "Wyrm's Wrath", true), rank('dragon_knight_elder_dragon_form', 'Elder Dragon Form')],
    resolve: c => ({ ranged: c.rank('dragon_knight_elder_dragon_form') > 0, packets: [hit("Wyrm's Wrath", 'magical', c.v('dragon_knight_wyrms_wrath', 'magic_damage')), hit('Corrosive Breath', 'magical', c.rank('dragon_knight_elder_dragon_form') ? c.v('dragon_knight_elder_dragon_form', 'corrosive_damage_per_second', c.rank('dragon_knight_elder_dragon_form') + (c.scepter ? 1 : 0)) : 0, { duration: c.v('dragon_knight_elder_dragon_form', 'corrosive_duration') })] }),
  },
  drow_ranger: {
    controls: [rank('drow_ranger_frost_arrows', 'Frost Arrows'), rank('drow_ranger_marksmanship', 'Marksmanship', true), toggle('marksmanship', 'No enemy hero within disable range', true), targetBaseArmor, number('hypothermia', 'Hypothermia stacks', 9, 9, 'scepter'), toggle('glacier', 'Glacier: target below Drow', false, 'shard')],
    prepareAttributes: c => { c.attributes[1] *= 1 + innate(c, 'drow_ranger_trueshot', 'trueshot_agi_bonus') / 100 },
    resolve: c => {
      const chance = c.on('marksmanship') ? c.v('drow_ranger_marksmanship', 'chance') / 100 : 0
      const ignored = Math.min(Math.max(0, c.settings.armor), c.n('targetBaseArmor'))
      return { flatDamage: c.v('drow_ranger_frost_arrows', 'damage') + Math.min(c.n('hypothermia'), c.v('drow_ranger_frost_arrows', 'shard_max_stacks')) * c.v('drow_ranger_frost_arrows', 'shard_bonus_damage_per_stack'), attackDamageFactor: 1 + (c.on('glacier') ? innate(c, 'drow_ranger_glacier', 'damage_bonus') : 0) / 100, armorIgnoreChance: chance, armorIgnored: ignored, packets: [hit('Marksmanship', 'physical', chance * c.v('drow_ranger_marksmanship', 'bonus_damage'), { armorIgnored: ignored, spellAmplified: false, attackDamageModifiers: true })] }
    },
    notes: ['Base armor is the part of the dummy armor ignored by Marksmanship; bonus armor remains. Hypothermia stacks are held constant.'],
  },
  earth_spirit: {
    controls: [number('stoneCharges', 'Unused Stone Remnant charges', 7, 20), toggle('stoneUsed', 'Stone Remnant recently used')],
    resolve: c => ({ baseDamagePct: Math.min(c.n('stoneCharges'), innate(c, 'earth_spirit_stone_caller', 'AbilityCharges')) * innate(c, 'earth_spirit_stone_caller', 'attack_damage_per_stone') + (c.on('stoneUsed') ? innate(c, 'earth_spirit_stone_caller', 'attack_damage_per_stone_used') : 0) }),
  },
  earthshaker: {
    controls: [rank('earthshaker_enchant_totem', 'Enchant Totem'), toggle('totemBurst', 'Empowered attack preview')],
    resolve: c => ({ baseDamagePct: c.on('totemBurst') ? c.v('earthshaker_enchant_totem', 'totem_damage_percentage') : 0, packets: c.on('totemBurst') ? [] : [hit('Enchant Totem', 'physical', 0, { baseDamagePct: c.v('earthshaker_enchant_totem', 'totem_damage_percentage'), cooldown: c.v('earthshaker_enchant_totem', 'AbilityCooldown'), crittable: true, spellAmplified: false })] }),
    notes: ['Enchant Totem normally averages one empowered attack per cooldown. Preview holds the empowered hit for comparing burst damage; cast time and Aftershock are excluded.'],
  },
  elder_titan: {
    controls: [rank('elder_titan_ancestral_spirit', 'Astral Spirit'), number('spiritHeroes', 'Heroes touched by spirit', 1, 5), number('spiritCreeps', 'Creeps touched by spirit', 0, 100), rank('elder_titan_natural_order', 'Natural Order'), targetBaseArmor, number('targetBaseMR', 'Dummy base magic resistance %', 25, 100), number('extraMoveSpeed', 'Extra movement speed from outside buffs', 0, 1000)],
    resolve: c => ({ flatDamage: c.n('spiritHeroes') * c.v('elder_titan_ancestral_spirit', 'damage_heroes') + c.n('spiritCreeps') * c.v('elder_titan_ancestral_spirit', 'damage_creeps'), bonusAttackSpeed: titanBonusMoveSpeed(c) * innate(c, 'elder_titan_momentum', 'attack_speed_from_movespeed') / 100, armorDelta: -Math.min(Math.max(0, c.settings.armor), c.n('targetBaseArmor')) * c.v('elder_titan_natural_order', 'armor_reduction_pct') / 100, resistanceDelta: -(100 - c.settings.resistance) / Math.max(1, 100 - c.n('targetBaseMR')) * c.n('targetBaseMR') * c.v('elder_titan_natural_order', 'magic_resistance_pct') / 100 }),
    notes: ['Natural Order assumes both Titan and his spirit are in aura range. Base defenses are explicit components of the dummy total.'],
  },
  ember_spirit: noAttackSkills('Sleight of Fist and independent spell burns are outside continuous right-click DPS. Damage talents still apply.'),
  enchantress: {
    controls: [rank('enchantress_impetus', 'Impetus'), number('distance', 'Distance to target at impact', 575, 1750)],
    resolve: c => ({ flatDamage: innate(c, 'enchantress_enchant', 'bonus_damage'), bonusAttackSpeed: innate(c, 'enchantress_enchant', 'bonus_attackspeed'), packets: [hit('Impetus', 'pure', Math.min(c.n('distance'), c.v('enchantress_impetus', 'distance_cap')) * c.v('enchantress_impetus', 'distance_damage_pct') / 100, { cooldown: c.v('enchantress_impetus', 'AbilityCooldown') })] }),
  },
  enigma: noAttackSkills('Eidolons and spell damage are excluded; Enigma has no self attack modifiers in this snapshot.'),
  faceless_void: {
    controls: [rank('faceless_void_time_lock', 'Time Lock', true), rank('faceless_void_time_dilation', 'Time Dilation'), number('dilationStacks', 'Current Time Dilation buff stacks', 0, 50, 'shard'), rank('faceless_void_chronosphere', 'Chronosphere')],
    resolve: c => { const chance = c.v('faceless_void_time_lock', 'chance_pct') / 100; return { attackRateMultiplier: 1 / Math.max(0.01, 1 - chance), irregularAttackTiming: chance > 0, bonusAttackSpeed: c.n('dilationStacks') * c.v('faceless_void_time_dilation', 'self_attackspeed_tooltip') + c.v('faceless_void_chronosphere', 'bonus_attack_speed'), packets: [hit('Time Lock', 'magical', chance * c.v('faceless_void_time_lock', 'bonus_damage'))] } },
    notes: ['Time Lock includes recursive bonus attacks and their item procs. Time Dilation stacks are the currently remaining buff, after decay.'],
  },
  grimstroke: noAttackSkills('Spells and Dark Portrait illusions are excluded; Grimstroke has no self attack modifiers in this snapshot.'),
  gyrocopter: {
    controls: [toggle('sideGunner', 'Side Gunner on this target', true, 'scepter'), rank('gyrocopter_flak_cannon', 'Flak Cannon')],
    resolve: c => ({ flatDamage: c.v('gyrocopter_flak_cannon', 'bonus_damage'), bonusAttacksPerSecond: c.on('sideGunner') ? 1 / Math.max(0.1, innate(c, 'gyrocopter_side_gunner_spawn_ability', 'sidegunner_fire_rate')) : 0 }),
    notes: ['The dummy is the only Side Gunner target. Flak splash attacks hit other targets and are excluded.'],
  },
  hoodwink: {
    controls: [toggle('boomerang', "Hunter's Boomerang debuff", false, 'shard')],
    resolve: c => ({ spellDamageMultiplier: 1 + (c.on('boomerang') ? innate(c, 'hoodwink_hunters_boomerang', 'spell_amp') : 0) / 100 }),
    notes: ['Acorn Shot casts, spell damage, and Decoy are excluded; Boomerang only amplifies spell-based attack procs.'],
  },
  huskar: {
    controls: [rank('huskar_burning_spear', 'Burning Spears'), rank('huskar_berserkers_blood', "Berserker's Blood", true), number('healthPercent', 'Huskar current health %', 50, 100)],
    resolve: c => ({ bonusAttackSpeed: c.v('huskar_berserkers_blood', 'maximum_attack_speed') * Math.min(1, (100 - c.n('healthPercent')) / Math.max(1, 100 - c.v('huskar_berserkers_blood', 'hp_threshold_max'))), packets: [hit('Burning Spears', 'magical', c.v('huskar_burning_spear', 'burn_damage') * c.v('huskar_burning_spear', 'duration'))] }),
    notes: ['Burning Spears uses the full-duration steady-state stack damage; health costs do not change the selected health percentage.'],
  },
}

export const aToH = heroModelsA

// Every snapshot ability is reviewed separately; spell rotations and other units are outside this calculator.
heroModelsA.abaddon.coverage = {
  abaddon_death_coil: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  abaddon_aphotic_shield: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  abaddon_frostmourne: { status: 'modeled' },
  abaddon_withering_mist: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  abaddon_borrowed_time: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.alchemist.coverage = {
  alchemist_acid_spray: { status: 'modeled' },
  alchemist_unstable_concoction: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  alchemist_corrosive_weaponry: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  alchemist_berserk_potion: { status: 'modeled' },
  alchemist_goblins_greed: { status: 'modeled' },
  alchemist_chemical_rage: { status: 'modeled' },
}
heroModelsA.ancient_apparition.coverage = {
  ancient_apparition_cold_feet: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ancient_apparition_ice_vortex: { status: 'modeled' },
  ancient_apparition_chilling_touch: { status: 'modeled' },
  ancient_apparition_bone_chill: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ancient_apparition_ice_blast: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.antimage.coverage = {
  antimage_mana_break: { status: 'modeled' },
  antimage_blink: { status: 'modeled' },
  antimage_counterspell: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  antimage_persectur: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  antimage_mana_void: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.arc_warden.coverage = {
  arc_warden_flux: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  arc_warden_magnetic_field: { status: 'modeled' },
  arc_warden_spark_wraith: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  arc_warden_runic_infusion: { status: 'modeled' },
  arc_warden_tempest_double: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.axe.coverage = {
  axe_berserkers_call: { status: 'modeled' },
  axe_battle_hunger: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  axe_counter_helix: { status: 'modeled' },
  axe_culling_blade: { status: 'modeled', reason: "Permanent armor from executions is entered as extra armor; execution damage is excluded." },
  axe_one_man_army: { status: 'modeled' },
}
heroModelsA.bane.coverage = {
  bane_enfeeble: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bane_brain_sap: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bane_nightmare: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bane_fiends_grip: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bane_ichor_of_nyctasha: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.batrider.coverage = {
  batrider_sticky_napalm: { status: 'conditional-unverified', reason: "Attack and Resin triggers included; additional item-proc triggers need verification." },
  batrider_flamebreak: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  batrider_firefly: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  batrider_smoldering_resin: { status: 'conditional-unverified', reason: "Physical burn estimated; attack accumulation requires an in-game timing check." },
  batrider_flaming_lasso: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.beastmaster.coverage = {
  beastmaster_wild_axes: { status: 'modeled' },
  beastmaster_summon_razorback: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  beastmaster_summon_raptor: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  beastmaster_inner_beast: { status: 'modeled' },
  beastmaster_drums_of_slom: { status: 'modeled' },
  beastmaster_primal_roar: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.bloodseeker.coverage = {
  bloodseeker_bloodrage: { status: 'modeled' },
  bloodseeker_blood_bath: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bloodseeker_thirst: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bloodseeker_sanguivore: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bloodseeker_rupture: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.bounty_hunter.coverage = {
  bounty_hunter_shuriken_toss: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bounty_hunter_jinada: { status: 'modeled' },
  bounty_hunter_wind_walk: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bounty_hunter_wind_walk_ally: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bounty_hunter_big_game_hunter: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bounty_hunter_track: { status: 'modeled' },
}
heroModelsA.brewmaster.coverage = {
  brewmaster_thunder_clap: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  brewmaster_cinder_brew: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  brewmaster_drunken_brawler: { status: 'modeled' },
  brewmaster_liquid_courage: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  brewmaster_primal_split: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.bristleback.coverage = {
  bristleback_viscous_nasal_goo: { status: 'modeled' },
  bristleback_quill_spray: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bristleback_bristleback: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bristleback_hairball: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  bristleback_warpath: { status: 'modeled' },
  bristleback_prickly: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.broodmother.coverage = {
  broodmother_insatiable_hunger: { status: 'modeled' },
  broodmother_spin_web: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  broodmother_incapacitating_bite: { status: 'modeled' },
  broodmother_sticky_snare: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  broodmother_spiders_milk: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  broodmother_spawn_spiderlings: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.centaur.coverage = {
  centaur_hoof_stomp: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  centaur_double_edge: { status: 'modeled' },
  centaur_return: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  centaur_work_horse: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  centaur_stampede: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  centaur_horsepower: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.chaos_knight.coverage = {
  chaos_knight_chaos_bolt: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  chaos_knight_reality_rift: { status: 'modeled' },
  chaos_knight_chaos_strike: { status: 'modeled' },
  chaos_knight_fundamental_forging: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  chaos_knight_phantasm: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.chen.coverage = {
  chen_penitence: { status: 'modeled' },
  chen_holy_persuasion: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  chen_divine_favor: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  chen_zealot: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  chen_hand_of_god: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.clinkz.coverage = {
  clinkz_strafe: { status: 'modeled' },
  clinkz_searing_arrows: { status: 'modeled' },
  clinkz_death_pact: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  clinkz_burning_barrage: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  clinkz_burning_army: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  clinkz_wind_walk: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  clinkz_infernal_shred: { status: 'modeled' },
}
heroModelsA.rattletrap.coverage = {
  rattletrap_battery_assault: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  rattletrap_power_cogs: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  rattletrap_rocket_flare: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  rattletrap_overclocking: { status: 'modeled' },
  rattletrap_jetpack: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  rattletrap_hookshot: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  rattletrap_armor_power: { status: 'modeled' },
}
heroModelsA.crystal_maiden.coverage = {
  crystal_maiden_crystal_nova: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  crystal_maiden_frostbite: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  crystal_maiden_brilliance_aura: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  crystal_maiden_crystal_clone: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  crystal_maiden_glacial_guard: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  crystal_maiden_freezing_field: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.dark_seer.coverage = {
  dark_seer_vacuum: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_seer_ion_shell: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_seer_surge: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_seer_normal_punch: { status: 'modeled' },
  dark_seer_aggrandize: { status: 'modeled' },
  dark_seer_wall_of_replica: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.dark_willow.coverage = {
  dark_willow_bramble_maze: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_willow_shadow_realm: { status: 'modeled' },
  dark_willow_cursed_crown: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_willow_bedlam: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_willow_pixie_dust: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dark_willow_terrorize: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.dawnbreaker.coverage = {
  dawnbreaker_fire_wreath: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dawnbreaker_celestial_hammer: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dawnbreaker_luminosity: { status: 'modeled' },
  dawnbreaker_break_of_dawn: { status: 'modeled' },
  dawnbreaker_solar_guardian: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.dazzle.coverage = {
  dazzle_poison_touch: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dazzle_shallow_grave: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dazzle_shadow_wave: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dazzle_innate_weave: { status: 'modeled' },
  dazzle_nothl_projection: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.death_prophet.coverage = {
  death_prophet_carrion_swarm: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  death_prophet_silence: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  death_prophet_spirit_siphon: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  death_prophet_witchcraft: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  death_prophet_exorcism: { status: 'modeled' },
}
heroModelsA.disruptor.coverage = {
  disruptor_thunder_strike: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  disruptor_glimpse: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  disruptor_kinetic_field: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  disruptor_kinetic_fence: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  disruptor_electromagnetic_repulsion: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  disruptor_static_storm: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.doom_bringer.coverage = {
  doom_bringer_devour: { status: 'modeled', reason: "User supplies the stolen creep damage, speed, base-damage aura, and crit buffs." },
  doom_bringer_scorched_earth: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  doom_bringer_infernal_blade: { status: 'modeled' },
  doom_bringer_doom: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  doom_bringer_lvl_pain: { status: 'modeled' },
}
heroModelsA.dragon_knight.coverage = {
  dragon_knight_breathe_fire: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dragon_knight_dragon_tail: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dragon_knight_wyrms_wrath: { status: 'modeled' },
  dragon_knight_fireball: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dragon_knight_dragon_blood: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  dragon_knight_elder_dragon_form: { status: 'modeled' },
}
heroModelsA.drow_ranger.coverage = {
  drow_ranger_frost_arrows: { status: 'modeled' },
  drow_ranger_wave_of_silence: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  drow_ranger_multishot: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  drow_ranger_glacier: { status: 'modeled' },
  drow_ranger_trueshot: { status: 'modeled' },
  drow_ranger_marksmanship: { status: 'modeled' },
}
heroModelsA.earth_spirit.coverage = {
  earth_spirit_boulder_smash: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earth_spirit_rolling_boulder: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earth_spirit_geomagnetic_grip: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earth_spirit_stone_caller: { status: 'modeled' },
  earth_spirit_petrify: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earth_spirit_magnetize: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.earthshaker.coverage = {
  earthshaker_fissure: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earthshaker_enchant_totem: { status: 'modeled' },
  earthshaker_aftershock: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earthshaker_echo_slam: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  earthshaker_slugger: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.elder_titan.coverage = {
  elder_titan_echo_stomp: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  elder_titan_ancestral_spirit: { status: 'modeled' },
  elder_titan_natural_order: { status: 'modeled' },
  elder_titan_momentum: { status: 'modeled' },
  elder_titan_earth_splitter: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.ember_spirit.coverage = {
  ember_spirit_searing_chains: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ember_spirit_sleight_of_fist: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ember_spirit_flame_guard: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ember_spirit_activate_fire_remnant: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ember_spirit_immolation: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  ember_spirit_fire_remnant: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.enchantress.coverage = {
  enchantress_impetus: { status: 'modeled' },
  enchantress_enchant: { status: 'modeled' },
  enchantress_natures_attendants: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enchantress_bunny_hop: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enchantress_little_friends: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enchantress_untouchable: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enchantress_rabblerouser: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.enigma.coverage = {
  enigma_malefice: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enigma_demonic_conversion: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enigma_midnight_pulse: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enigma_event_horizon: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  enigma_black_hole: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.faceless_void.coverage = {
  faceless_void_time_walk: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  faceless_void_time_dilation: { status: 'modeled' },
  faceless_void_time_lock: { status: 'modeled' },
  faceless_void_time_walk_reverse: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  faceless_void_distortion_field: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  faceless_void_chronosphere: { status: 'modeled' },
}
heroModelsA.grimstroke.coverage = {
  grimstroke_dark_artistry: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  grimstroke_ink_creature: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  grimstroke_spirit_walk: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  grimstroke_dark_portrait: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  grimstroke_soul_chain: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  grimstroke_ink_trail: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.gyrocopter.coverage = {
  gyrocopter_rocket_barrage: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  gyrocopter_homing_missile: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  gyrocopter_flak_cannon: { status: 'modeled' },
  gyrocopter_afterburner: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  gyrocopter_side_gunner_spawn_ability: { status: 'modeled' },
  gyrocopter_call_down: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.hoodwink.coverage = {
  hoodwink_acorn_shot: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  hoodwink_bushwhack: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  hoodwink_scurry: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  hoodwink_decoy: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  hoodwink_hunters_boomerang: { status: 'modeled' },
  hoodwink_sharpshooter: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  hoodwink_mistwoods_wayfarer: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
heroModelsA.huskar.coverage = {
  huskar_inner_fire: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  huskar_burning_spear: { status: 'modeled' },
  huskar_berserkers_blood: { status: 'modeled' },
  huskar_blood_magic: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
  huskar_life_break: { status: 'outside-scope', reason: "Spell damage, movement, defense, or another unit; no continuous self-attack modifier." },
}
