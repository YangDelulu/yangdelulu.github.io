import snapshot from '../../../data/dota.json' with { type: 'json' }
import type { HeroContext, HeroControl, HeroDamagePacket, HeroModel } from '../heroEngine'

const rank = (key: string, label: string, extra: Partial<HeroControl> = {}): HeroControl => ({ key, ability: key, label, type: 'rank', default: 4, ...extra })
const toggle = (key: string, label: string, enabled = false, extra: Partial<HeroControl> = {}): HeroControl => ({ key, label, type: 'toggle', default: enabled, ...extra })
const count = (key: string, label: string, initial: number, max: number, extra: Partial<HeroControl> = {}): HeroControl => ({ key, label, type: 'number', min: 0, max, step: 1, default: initial, ...extra })
const packet = (source: string, type: HeroDamagePacket['type'], amount: number, extra: Partial<HeroDamagePacket> = {}): HeroDamagePacket => ({ source, type, amount, rate: 'attack', ...extra })
const crit = (c: HeroContext, key: string, chance: string, multiplier: string) => ({ chance: c.v(key, chance) / 100, multiplier: c.v(key, multiplier) / 100 })
const outside = (reason: string): HeroModel => ({ controls: [], resolve: () => ({}), notes: [reason] })
const orbRank = (c: HeroContext, key: string) => c.rank(key) + (c.scepter && c.n('invoker_scepter_orb') === ['invoker_quas', 'invoker_wex', 'invoker_exort'].indexOf(key) ? 1 : 0)

export const iToP: Record<string, HeroModel> = {
  invoker: {
    controls: [rank('invoker_quas', 'Quas', { max: 8, default: 0 }), rank('invoker_wex', 'Wex', { max: 8, default: 0 }), rank('invoker_exort', 'Exort', { max: 8, default: 0 }),
      count('invoker_wex_instances', 'Active Wex orbs', 0, 3), count('invoker_exort_instances', 'Active Exort orbs', 0, 3),
      { key: 'invoker_scepter_orb', label: 'Scepter orb', type: 'choice', default: 2, requires: 'scepter', options: [{ value: 0, label: 'Quas' }, { value: 1, label: 'Wex' }, { value: 2, label: 'Exort' }] },
      toggle('invoker_alacrity_on', 'Alacrity on self'), toggle('invoker_cold_snap_on', 'Cold Snap on dummy')],
    prepareAttributes: c => {
      for (const [i, key] of ['invoker_quas', 'invoker_wex', 'invoker_exort'].entries()) c.attributes[i] += orbRank(c, key) * c.v(key, ['strength_bonus', 'agility_bonus', 'intelligence_bonus'][i], 1)
    },
    resolve: c => {
      const wex = orbRank(c, 'invoker_wex'), exort = orbRank(c, 'invoker_exort'), quas = orbRank(c, 'invoker_quas')
      const wexInstances = c.n('invoker_wex_instances'), exortInstances = Math.min(c.n('invoker_exort_instances'), 3 - wexInstances)
      return {
        bonusAttackSpeed: wexInstances * c.v('invoker_wex', 'attack_speed_per_instance', wex) + (c.on('invoker_alacrity_on') ? c.v('invoker_alacrity', 'bonus_attack_speed', wex) : 0),
        flatDamage: exortInstances * c.v('invoker_exort', 'bonus_damage_per_instance', exort) + (c.on('invoker_alacrity_on') ? c.v('invoker_alacrity', 'bonus_damage', exort) : 0),
        packets: c.on('invoker_cold_snap_on') && quas ? [packet('Cold Snap', 'magical', c.v('invoker_cold_snap', 'freeze_damage', quas), { cooldown: c.v('invoker_cold_snap', 'freeze_cooldown', quas), spellAmplified: true })] : [],
      }
    },
    notes: ['Up to three active orbs; Wex takes priority if the requested total exceeds three. Alacrity and Cold Snap show their active windows; spell rotations and Forge Spirits are excluded. Choose the orb upgraded by Scepter.'],
  },
  wisp: {
    controls: [rank('wisp_overcharge', 'Overcharge'), toggle('wisp_overcharge_on', 'Overcharge active'), count('wisp_health_pct', 'Current health %', 100, 100)],
    resolve: c => ({ bonusAttackSpeed: c.on('wisp_overcharge_on') ? c.v('wisp_overcharge', 'bonus_attack_speed') : 0,
      spellAmp: c.on('wisp_overcharge_on') ? c.v('wisp_overcharge', 'bonus_spell_amp') : 0,
      allDamageMultiplier: 1 + c.v('wisp_equilibrium', 'damage_amplification', 1) * c.n('wisp_health_pct') / 10000 }),
    notes: ['Tethered ally attacks and Spirits are excluded; only Io’s own attacks are compared.'],
  },
  jakiro: {
    controls: [rank('jakiro_liquid_fire', 'Liquid Fire / Liquid Frost'), toggle('jakiro_fire_on', 'Liquid Fire autocast'), toggle('jakiro_ice_on', 'Liquid Frost autocast')],
    resolve: c => {
      const fire = c.on('jakiro_fire_on') && c.rank('jakiro_liquid_fire') > 0
      const ice = c.on('jakiro_ice_on') && c.rank('jakiro_liquid_fire') > 0 && (c.shard || !fire)
      const packets: HeroDamagePacket[] = []
      if (fire) packets.push(packet('Liquid Fire', 'magical', c.v('jakiro_liquid_fire', 'damage') + c.targetMaxHealth * c.v('jakiro_liquid_fire', 'pct_health_damage') / 100, { duration: c.hero.abilities.find(a => a.key === 'jakiro_liquid_fire')?.durations?.[0] ?? 0, cooldown: c.v('jakiro_liquid_fire', 'AbilityCooldown'), spellAmplified: true }))
      if (ice) packets.push(packet('Liquid Frost impact', 'magical', c.v('jakiro_liquid_ice', 'damage', c.rank('jakiro_liquid_fire')), { cooldown: c.v('jakiro_liquid_ice', 'AbilityCooldown', c.rank('jakiro_liquid_fire')), spellAmplified: true }))
      return { attackRateMultiplier: 2, irregularAttackTiming: true, attackDamageFactor: 1 - c.v('jakiro_double_trouble', 'attack_damage_reduction', 1) / 100, packets,
        warnings: ice ? ['Liquid Frost’s additional damage on other spells/procs is not included.'] : [] }
    },
    notes: ['Both heads attack the dummy; each has reduced attack damage and its own item procs. Fire takes priority over Frost while they share a cooldown.'],
  },
  juggernaut: {
    controls: [rank('juggernaut_blade_dance', 'Blade Dance'), rank('juggernaut_omni_slash', 'Omnislash'), count('juggernaut_bladeform_stacks', 'Bladeform stacks', 0, 10), toggle('juggernaut_omnislash_on', 'Omnislash active'), toggle('juggernaut_swift_slash_on', 'Swift Slash active', false, { requires: 'scepter' })],
    prepareAttributes: c => { c.attributes[1] += c.baseAttributes[1] * c.n('juggernaut_bladeform_stacks') * c.v('juggernaut_bladeform', 'agi_bonus_pct_per_stack', 1) / 100 },
    resolve: c => {
      const slash = c.rank('juggernaut_omni_slash') > 0 && (c.on('juggernaut_omnislash_on') || c.on('juggernaut_swift_slash_on'))
      return { crits: [crit(c, 'juggernaut_blade_dance', 'blade_dance_crit_chance', 'blade_dance_crit_mult')],
        flatDamage: slash ? c.v('juggernaut_omni_slash', 'bonus_damage') : 0, bonusAttackSpeed: slash ? c.v('juggernaut_omni_slash', 'bonus_attack_speed') : 0,
        attackRateMultiplier: slash ? c.v('juggernaut_omni_slash', 'attack_rate_multiplier') : 1 }
    },
    notes: ['Omnislash and Swift Slash show the attack rate during the active slash window, with only one enemy in range.'],
  },
  keeper_of_the_light: {
    controls: [rank('keeper_of_the_light_spirit_form', 'Spirit Form'), toggle('keeper_radiant_bind_on', 'Solar Bind on dummy')],
    resolve: c => ({ resistanceDelta: c.on('keeper_radiant_bind_on') ? -(100 - c.settings.resistance) * c.v('keeper_of_the_light_radiant_bind', 'magic_resistance', c.rank('keeper_of_the_light_spirit_form')) / 100 : 0 }),
  },
  kez: {
    controls: [toggle('kez_sai', 'Sai stance'), rank('kez_kazurai_katana', 'Katana / Shodo Sai'), rank('kez_falcon_rush', 'Falcon Rush / Echo Slash'), toggle('kez_falcon_rush_on', 'Falcon Rush active'), toggle('kez_parry_mark', 'Parry mark on next hit'), toggle('kez_katana_swap_hit', 'First Katana hit after switching')],
    resolve: c => {
      const sai = c.on('kez_sai'), rankE = c.rank('kez_kazurai_katana')
      const rush = c.on('kez_falcon_rush_on') && c.rank('kez_falcon_rush') > 0
      const packets: HeroDamagePacket[] = []
      if (!sai && rankE) packets.push(packet('Kazurai Katana bleed', 'physical', 0, { attackDamagePct: c.v('kez_kazurai_katana', 'katana_bleed_attack_damage_pct') * c.v('kez_kazurai_katana', 'katana_bleed_duration'), crittable: true, attackDamageModifiers: true, spellAmplified: false }))
      const procScale = 1 - c.v('kez_falcon_rush', 'echo_proc_chance_reduction') / 100
      if (rush) {
        packets.push(packet('Falcon Rush echo', 'physical', 0, { attackDamagePct: c.v('kez_falcon_rush', 'base_echo_damage'), crittable: true, attackDamageModifiers: true, itemCritChanceMultiplier: procScale, heroCritChanceMultiplier: procScale }))
        if (!sai && rankE) packets.push(packet('Falcon Rush Katana bleed', 'physical', 0, { attackDamagePct: c.v('kez_falcon_rush', 'base_echo_damage') * c.v('kez_kazurai_katana', 'katana_bleed_attack_damage_pct') * c.v('kez_kazurai_katana', 'katana_bleed_duration') / 100,
          crittable: true, attackDamageModifiers: true, itemCritChanceMultiplier: procScale, heroCritChanceMultiplier: procScale, spellAmplified: false }))
      }
      return { bat: c.v('kez_switch_weapons', sai ? 'sai_base_attack_time' : 'katana_base_attack_time', 1),
        baseDamageFlat: sai ? 0 : c.attributes[1] * c.v('kez_switch_weapons', 'katana_agility_bonus_base_damage', 1) / 100,
        attackDamageFactor: !sai && c.on('kez_katana_swap_hit') ? 1 + c.v('kez_switch_weapons', 'katana_swap_bonus_damage', 1) / 100 : 1,
        bonusAttackSpeed: rush ? c.v('kez_falcon_rush', 'bonus_attack_speed') : 0,
        crits: sai && rankE ? [{ chance: c.on('kez_parry_mark') ? 1 : c.v('kez_shodo_sai', 'sai_proc_vuln_chance', rankE) / 100,
          multiplier: (c.v('kez_shodo_sai', 'base_crit_pct', rankE) + (c.on('kez_parry_mark') ? c.v('kez_shodo_sai', 'parry_bonus_crit', rankE) : 0)) / 100 }] : [],
        itemProcMultiplier: rush ? 1 + procScale : 1, itemGuaranteedProcMultiplier: rush ? 2 : 1,
        packets,
      }
    },
    notes: ['Katana bleed uses its full seven-second damage per landed hit after ramp-up. Parry mark and first-hit swap bonuses preview their next attack rather than sustained uptime. Weapon skill pairs share a rank.'],
  },
  kunkka: {
    controls: [rank('kunkka_tidebringer', 'Tidebringer'), toggle('kunkka_tidebringer_on', 'Tidebringer autocast')],
    resolve: c => ({ packets: c.on('kunkka_tidebringer_on') ? [packet('Tidebringer', 'physical', c.v('kunkka_tidebringer', 'damage_bonus'), { cooldown: Math.max(c.v('kunkka_tidebringer', 'AbilityCooldown'), c.v('kunkka_tidebringer', 'AbilityChargeRestoreTime')), crittable: true, attackDamageModifiers: true })] : [] }),
    notes: ['Only bonus damage to the attacked dummy is included; cleave cannot hit its primary target. Charges use their sustainable recharge rate.'],
  },
  largo: {
    controls: [rank('largo_croak_of_genius', 'Croak of Genius'), toggle('largo_croak_on', 'Croak of Genius on self')],
    resolve: c => ({ damageEcho: c.on('largo_croak_on') ? { type: 'magical', pct: c.v('largo_croak_of_genius', 'damage_portion_pct'), spellOnly: true } : undefined }),
    notes: ['Croak echoes item spell damage over its full duration; normal attacks do not reverberate. Songs disarm Largo, so allied song damage is excluded.'],
  },
  legion_commander: {
    controls: [rank('legion_commander_overwhelming_odds', 'Overwhelming Odds'), toggle('legion_odds_on', 'Overwhelming Odds active'), count('legion_duel_damage', 'Permanent Duel damage', 0, 2000)],
    resolve: c => ({ flatDamage: c.n('legion_duel_damage'), bonusAttackSpeed: c.on('legion_odds_on') ? c.v('legion_commander_overwhelming_odds', 'bonus_attack_speed') : 0 }),
    notes: ['The dummy does not attack; Moment of Courage counterattacks do not trigger.'],
  },
  leshrac: outside('Spell damage, healing and defenses do not change Leshrac’s sustained right-click attacks. Nihilism prevents attacks while active.'),
  lich: outside('Lich’s spells and defensive effects do not modify his own right-click attacks.'),
  life_stealer: {
    controls: [rank('life_stealer_feast', 'Feast'), rank('life_stealer_open_wounds', 'Open Wounds'), toggle('lifestealer_wounds_on', 'Open Wounds on dummy'), rank('life_stealer_infest', 'Infest'), toggle('lifestealer_infest_on', 'Infesting enemy hero', false, { requires: 'scepter' })],
    resolve: c => ({ bonusAttackSpeed: c.v('life_stealer_ghoul_frenzy', 'attack_speed_bonus', 1) + (c.on('lifestealer_wounds_on') ? c.v('life_stealer_open_wounds', 'attack_speed_on_target') : 0),
      fixedAttacksPerSecond: c.on('lifestealer_infest_on') && c.rank('life_stealer_infest') > 0 ? 1 / c.v('life_stealer_infest', 'attack_rate_enemy') : undefined,
      packets: [packet('Feast', 'physical', c.targetMaxHealth * c.v('life_stealer_feast', 'hp_damage_percent') / 100, { spellAmplified: false })] }),
    notes: ['Feast uses the specified maximum health. Infest shows its fixed attack cadence during the enemy-host window; entry/exit spell damage is excluded.'],
  },
  lion: {
    controls: [rank('lion_finger_of_death', 'Finger of Death'), toggle('lion_fist_on', 'Empowered melee fist'), count('lion_finger_kills', 'Finger / fist kills', 0, 100), toggle('lion_respawn_on', 'To Hell and Back spell amp')],
    resolve: c => ({ ranged: c.on('lion_fist_on') && c.rank('lion_finger_of_death') > 0 ? false : undefined,
      flatDamage: c.on('lion_fist_on') ? c.v('lion_finger_of_death', 'punch_bonus_damage_base') + c.n('lion_finger_kills') * c.v('lion_finger_of_death', 'damage_per_kill') : 0,
      spellAmp: c.on('lion_respawn_on') ? c.v('lion_to_hell_and_back', 'spell_amp', 1) : 0 }),
  },
  lone_druid: {
    controls: [rank('lone_druid_true_form', 'True Form'), toggle('lone_druid_bear_form', 'True Form active'), rank('lone_druid_entangle', 'Entangle'), toggle('lone_druid_entangle_on', 'Entangle attack buff')],
    resolve: c => ({ flatDamage: c.on('lone_druid_bear_form') ? c.v('lone_druid_true_form', 'bonus_attack_damage') : 0,
      ranged: c.on('lone_druid_bear_form') && c.rank('lone_druid_true_form') > 0 ? false : undefined,
      packets: c.on('lone_druid_entangle_on') ? [packet('Entangling Claws', 'magical', c.v('lone_druid_entangle', 'damage'), {
        chance: 1 / Math.max(1, c.v('lone_druid_entangle', 'hits_required')), duration: c.v('lone_druid_entangle', 'entangle_duration'),
        cooldown: c.scepter ? 0 : c.v('lone_druid_entangle', 'entangle_duration'), cooldownUnaffectedByReduction: true, spellAmplified: true })] : [] }),
    notes: ['Only the hero’s inventory and attacks are counted. Entangle averages five-hit cycles and prevents new stacks during roots unless upgraded by Scepter. Spirit Bear is a separate unit.'],
  },
  luna: {
    controls: [], resolve: c => ({ flatDamage: c.v('luna_lunar_blessing', 'self_bonus_damage', 1) }),
    notes: ['Lunar Blessing includes Luna’s double self bonus. Glaive bounces cannot damage the single primary target again; Lunar Orbit and spell casts are excluded.'],
  },
  lycan: {
    controls: [rank('lycan_feral_impulse', 'Feral Impulse'), rank('lycan_howl', 'Howl'), toggle('lycan_howl_on', 'Howl on dummy'), rank('lycan_shapeshift', 'Shapeshift'), toggle('lycan_shapeshift_on', 'Shapeshift active')],
    resolve: c => ({ baseDamagePct: c.v('lycan_feral_impulse', 'bonus_damage'), armorDelta: c.on('lycan_howl_on') ? -c.v('lycan_howl', 'armor') : 0,
      crits: c.on('lycan_shapeshift_on') ? [crit(c, 'lycan_shapeshift', 'crit_chance', 'crit_multiplier')] : [] }),
    notes: ['The dummy is a hero. Apex Predator’s creep damage and summoned wolves are excluded.'],
  },
  magnataur: {
    controls: [rank('magnataur_empower', 'Empower')],
    resolve: c => ({ baseDamagePct: c.v('magnataur_empower', 'bonus_damage_pct') * (1 + c.v('magnataur_empower', 'self_multiplier') / 100) }),
    notes: ['Empower is always applied to Magnus at its increased self strength. Cleave does not hit the primary target.'],
  },
  marci: {
    controls: [rank('marci_bodyguard', 'Bodyguard'), rank('marci_unleash', 'Unleash'), toggle('marci_unleash_on', 'Unleash active')],
    resolve: c => {
      const active = c.on('marci_unleash_on') && c.rank('marci_unleash') > 0
      const n = c.v('marci_unleash', 'charges_per_flurry')
      return { baseDamagePct: c.v('marci_bodyguard', 'bonus_damage'),
        bonusAttackSpeed: active ? c.v('marci_unleash', 'flurry_bonus_attack_speed') : 0,
        attackSpeedCap: active ? Number.POSITIVE_INFINITY : undefined,
        attackCycle: active ? { attacks: n, pause: c.v('marci_unleash', 'time_between_flurries') } : undefined,
        packets: active ? [packet('Unleash pulse', 'magical', c.v('marci_unleash', 'pulse_damage') / n, { spellAmplified: true })] : [] }
    },
    notes: ['Unleash averages each flurry plus its attack lockout. Attack speed shortens the flurry, not the lockout. Spell casts during the ultimate are excluded.',
      'Echo Sabre and Harpoon accelerate the next regular attack rather than adding an instant hit. Their interaction with Unleash’s final strike and recovery still needs timing validation; those purchases remain unranked.',
      'Item proc cooldowns continue across flurries. Chain Lightning, Bash, and Witch Blade/Parasma cannot be estimated as an independent proc on every strike.'],
  },
  mars: {
    controls: [rank('mars_arena_of_blood', 'Arena of Blood'), count('mars_arena_kills', 'Arena victory buff stacks', 0, 10, { requires: 'scepter' })],
    resolve: c => ({ baseDamagePct: c.scepter ? c.n('mars_arena_kills') * c.v('mars_arena_of_blood', 'arena_kill_buff_damage_pct') : 0 }),
    notes: ['God’s Rebuke and arena/soldier attacks are separate casts or units, excluded from the hero’s sustained attacks.'],
  },
  medusa: {
    controls: [rank('medusa_split_shot', 'Split Shot'), toggle('medusa_split_on', 'Split Shot active'), rank('medusa_stone_gaze', 'Stone Gaze'), toggle('medusa_petrified', 'Dummy petrified')],
    resolve: c => ({ attackDamageFactor: (c.on('medusa_split_on') && c.rank('medusa_split_shot') > 0 ? c.v('medusa_split_shot', 'damage_modifier_tooltip') / 100 : 1)
      * (c.on('medusa_petrified') ? 1 + c.v('medusa_stone_gaze', 'bonus_physical_damage') / 100 : 1) }),
    notes: ['Split Shot’s extra arrows have no other targets. Petrification amplifies physical attack damage only, not item magic procs.'],
  },
  meepo: {
    controls: [rank('meepo_ransack', 'Ransack'), rank('meepo_divided_we_stand', 'Divided We Stand'), count('meepo_fused', 'Meepos fused into MegaMeepo', 0, 4, { requires: 'scepter' })],
    prepareAttributes: c => {
      const fused = Math.min(c.n('meepo_fused'), c.rank('meepo_divided_we_stand'))
      const extra = fused * c.v('meepo_megameepo', 'stats_pct', 1) / 100
      c.attributes.forEach((value, i) => { c.attributes[i] = value * (1 + extra) })
    },
    resolve: c => ({ packets: [packet('Ransack', 'pure', c.v('meepo_ransack', 'health_steal_heroes'), { spellAmplified: false })],
      itemBonusFactor: 1 / (1 + c.rank('meepo_divided_we_stand')), itemProcMultiplier: 1 / (1 + c.rank('meepo_divided_we_stand')), itemCritChanceMultiplier: 1 / (1 + c.rank('meepo_divided_we_stand')) }),
    notes: ['Only the main Meepo attacks. Item damage, attack speed and procs are divided among Meepos; attributes remain shared. MegaMeepo gains 40% of each fused clone’s attributes.'],
  },
  mirana: {
    controls: [rank('mirana_leap', 'Leap'), toggle('mirana_leap_on', 'Leap buff active'), rank('mirana_invis', 'Moonlight Shadow'), toggle('mirana_moonlight_on', 'Moonlight Shadow active'), toggle('mirana_quiver_burst', 'Celestial Quiver charges ready')],
    resolve: c => ({ bonusAttackSpeed: c.on('mirana_leap_on') ? c.v('mirana_leap', 'leap_speedbonus_as') : 0,
      allDamageMultiplier: c.on('mirana_moonlight_on') ? 1 + c.v('mirana_invis', 'bonus_outgoing_damage_pct') / 100 : 1,
      packets: [packet('Celestial Quiver', 'magical', c.v('mirana_celestial_quiver', 'bonus_damage', 1), { cooldown: c.on('mirana_quiver_burst') ? 0 : c.v('mirana_celestial_quiver', 'AbilityChargeRestoreTime', 1), spellAmplified: true })] }),
    notes: ['Quiver normally uses its charge restore rate. “Charges ready” shows its opening charged attacks, not indefinite uptime.'],
  },
  monkey_king: {
    controls: [rank('monkey_king_jingu_mastery', 'Jingu Mastery'), toggle('monkey_jingu_on', 'Jingu charged attacks')],
    resolve: c => ({ flatDamage: c.on('monkey_jingu_on') ? c.v('monkey_king_jingu_mastery', 'bonus_damage') : 0 }),
    notes: ['Jingu shows the charged-hit window. Soldiers and Boundless Strike casts are excluded.'],
  },
  morphling: {
    controls: [rank('morphling_morph_agi', 'Attribute Shift'), count('morphling_shift', 'Base Strength shifted to Agility (negative reverses)', 0, 300, { min: -300 })],
    prepareAttributes: c => {
      if (!c.rank('morphling_morph_agi')) return
      const shift = Math.max(1 - c.baseAttributes[1], Math.min(c.baseAttributes[0] - 1, c.n('morphling_shift')))
      c.attributes[0] -= shift; c.attributes[1] += shift
    },
    resolve: () => ({}),
    notes: ['Shift moves natural Strength/Agility, leaving at least one of each; item attributes cannot be shifted. Copying another hero with Morph is outside this hero’s build.'],
  },
  muerta: {
    controls: [rank('muerta_gunslinger', 'Gunslinger'), toggle('muerta_gunslinger_on', 'Gunslinger active', true), rank('muerta_pierce_the_veil', 'Pierce the Veil'), toggle('muerta_veil_on', 'Pierce the Veil active'), toggle('muerta_target_ethereal', 'Dummy ethereal'), count('muerta_supernatural_stacks', 'Supernatural stacks', 0, 5)],
    resolve: c => ({ baseDamagePct: c.on('muerta_veil_on') ? c.v('muerta_pierce_the_veil', 'base_damage_percent') : 0,
      attackRateMultiplier: c.on('muerta_gunslinger_on') ? 1 + c.v('muerta_gunslinger', 'double_shot_chance') / 100 : 1,
      irregularAttackTiming: c.on('muerta_gunslinger_on') && c.v('muerta_gunslinger', 'double_shot_chance') > 0,
      fixedAttacksPerSecond: c.on('muerta_target_ethereal') && c.rank('muerta_pierce_the_veil') === 0 ? 0 : undefined,
      attackDamageType: c.rank('muerta_pierce_the_veil') > 0 && (c.on('muerta_veil_on') || c.on('muerta_target_ethereal')) ? 'magical' : 'physical',
      spellAmp: c.n('muerta_supernatural_stacks') * c.v('muerta_supernatural', 'spell_amp_per_stack', 1),
      packets: c.on('muerta_gunslinger_on') ? [packet('Gunslinger bonus', c.on('muerta_veil_on') || c.on('muerta_target_ethereal') ? 'magical' : 'physical', c.v('muerta_gunslinger', 'bonus_damage') * c.v('muerta_gunslinger', 'double_shot_chance') / (100 + c.v('muerta_gunslinger', 'double_shot_chance')), { crittable: true, attackDamageModifiers: true })] : [] }),
    notes: ['With no second target, Gunslinger fires both guns at the dummy. Extra shots can trigger attack modifiers but cannot recursively trigger Gunslinger.'],
  },
  naga_siren: {
    controls: [rank('naga_siren_rip_tide', 'Rip Tide'), toggle('naga_riptide_debuff', 'Rip Tide armor debuff applied')],
    resolve: c => ({ armorDelta: c.on('naga_riptide_debuff') ? c.v('naga_siren_rip_tide', 'armor_reduction') : 0,
      packets: [packet('Rip Tide', 'magical', c.v('naga_siren_rip_tide', 'damage') / Math.max(1, c.v('naga_siren_rip_tide', 'hits')), { spellAmplified: true })] }),
    notes: ['Every-sixth-attack damage is averaged. Armor reduction is an explicit maintained-debuff assumption; illusion attacks are excluded.'],
  },
  furion: {
    controls: [count('furion_trees', 'Nearby trees', 0, 50), count('furion_treants', 'Living treants', 0, 30)],
    resolve: c => ({ baseDamagePct: (c.n('furion_trees') + c.n('furion_treants') * c.v('furion_spirit_of_the_forest', 'multiplier', 1)) * c.v('furion_spirit_of_the_forest', 'damage_per_tree_pct', 1) }),
    notes: ['Treants contribute their hero-local damage buff, but their own attacks are excluded.'],
  },
  necrolyte: outside('Necrophos’s spells, Heartstopper aura and defensive buffs are separate from right-click damage. Ghost Shroud prevents attacks.'),
  night_stalker: {
    controls: [toggle('night_stalker_night', 'Night time'), rank('night_stalker_darkness', 'Dark Ascension'), toggle('night_stalker_darkness_on', 'Dark Ascension active')],
    resolve: c => ({ flatDamage: c.on('night_stalker_darkness_on') ? c.v('night_stalker_darkness', 'bonus_damage') : 0,
      bonusAttackSpeed: c.on('night_stalker_night') || (c.on('night_stalker_darkness_on') && c.rank('night_stalker_darkness') > 0) ? c.v('night_stalker_hunter_in_the_night', 'bonus_attack_speed_night', 1) : 0 }),
  },
  nyx_assassin: {
    controls: [rank('nyx_assassin_vendetta', 'Vendetta'), toggle('nyx_vendetta_on', 'Vendetta attacks averaged over cooldown')],
    resolve: c => ({ packets: c.on('nyx_vendetta_on') ? [packet('Vendetta', 'pure', c.v('nyx_assassin_vendetta', 'bonus_damage'), { cooldown: c.v('nyx_assassin_vendetta', 'AbilityCooldown'), spellAmplified: true })] : [] }),
    notes: ['Vendetta adds one strike per cooldown, not bonus damage to every attack. Neuro Sting burns mana but does not add health damage.'],
  },
  ogre_magi: {
    controls: [rank('ogre_magi_bloodlust', 'Bloodlust'), toggle('ogre_bloodlust_on', 'Bloodlust on self'), rank('ogre_magi_fireblast', 'Fireblast (attack talent)')],
    prepareAttributes: c => { c.attributes[2] = 0 },
    resolve: c => ({ bonusAttackSpeed: c.on('ogre_bloodlust_on') ? c.v('ogre_magi_bloodlust', 'self_bonus') : 0,
      packets: c.talent('special_bonus_unique_ogre_magi_3') ? [packet('Fireblast on attack', 'magical', c.v('ogre_magi_fireblast', 'fireblast_damage') * c.v('ogre_magi_fireblast', 'fireblast_proc') / 100, { spellAmplified: true })] : [] }),
    notes: ['Dumb Luck fixes Intelligence at zero, including item stats. Self Bloodlust uses its self value once. Multicast casts are outside right-click DPS.'],
  },
  omniknight: {
    controls: [rank('omniknight_hammer_of_purity', 'Hammer of Purity'), toggle('omniknight_hammer_on', 'Hammer of Purity autocast')],
    resolve: c => ({ packets: c.on('omniknight_hammer_on') ? [packet('Hammer of Purity', 'pure', c.v('omniknight_hammer_of_purity', 'base_damage'), { baseDamagePct: c.v('omniknight_hammer_of_purity', 'bonus_damage'), cooldown: c.v('omniknight_hammer_of_purity', 'AbilityCooldown'), spellAmplified: true })] : [] }),
  },
  oracle: outside('Oracle’s live skills heal, protect or deal spell damage; none adds damage to his own sustained right-click attacks.'),
  obsidian_destroyer: {
    controls: [rank('obsidian_destroyer_arcane_orb', 'Arcane Orb'), rank('obsidian_destroyer_objurgation', 'Objurgation'), toggle('od_orb_on', 'Arcane Orb autocast'), count('od_mana_pct', 'Current mana % after orb cost', 80, 100), count('od_stolen_mana', 'Stolen maximum mana', 0, 10000, { step: 50 })],
    resolve: c => ({ packets: c.on('od_orb_on') ? [packet('Arcane Orb', 'pure', (c.maxMana + c.v('obsidian_destroyer_objurgation', 'bonus_mana') + c.n('od_stolen_mana')) * c.n('od_mana_pct') / 100 * c.v('obsidian_destroyer_arcane_orb', 'mana_pool_damage_pct') / 100, { cooldown: c.v('obsidian_destroyer_arcane_orb', 'AbilityCooldown'), spellAmplified: true })] : [] }),
    notes: ['Orb damage uses the specified current mana after its cost; mana regeneration, Essence Flux luck and depletion are not simulated.'],
  },
  pangolier: {
    controls: [rank('pangolier_lucky_shot', 'Lucky Shot'), toggle('pangolier_lucky_debuff', 'Lucky Shot armor debuff applied')],
    resolve: c => ({ armorDelta: c.on('pangolier_lucky_debuff') ? -c.v('pangolier_lucky_shot', 'armor') : 0 }),
    notes: ['Armor reduction assumes Lucky Shot has already triggered and remains active. Swashbuckle and other spell attacks are excluded.'],
  },
  phantom_assassin: {
    controls: [rank('phantom_assassin_phantom_strike', 'Phantom Strike'), toggle('pa_strike_on', 'Phantom Strike attack speed'), rank('phantom_assassin_coup_de_grace', 'Coup de Grace'), toggle('pa_deadly_focus', 'Deadly Focus next hit')],
    resolve: c => ({ bonusAttackSpeed: c.on('pa_strike_on') ? c.v('phantom_assassin_phantom_strike', 'bonus_attack_speed') : 0,
      crits: [{ chance: c.on('pa_deadly_focus') && c.rank('phantom_assassin_coup_de_grace') > 0 ? 1 : c.v('phantom_assassin_coup_de_grace', 'crit_chance') / 100, multiplier: c.v('phantom_assassin_coup_de_grace', 'crit_bonus') / 100 }] }),
    notes: ['Deadly Focus is a next-hit preview; otherwise Coup de Grace uses its long-run proc chance. Dagger casts are excluded.'],
  },
  phantom_lancer: outside('Phantom Lancer’s current skills create or protect illusions and add no local hero attack damage. Illusion DPS is outside this single-hero calculator.'),
}

// Every live skill is categorized by the caller; these declare the right-click exceptions.
const modeled: Record<string, string[]> = {
  invoker: ['quas', 'wex', 'exort', 'alacrity', 'cold_snap'], wisp: ['overcharge', 'equilibrium'],
  jakiro: ['double_trouble', 'liquid_fire', 'liquid_ice'], juggernaut: ['blade_dance', 'bladeform', 'omni_slash', 'swift_slash'],
  keeper_of_the_light: ['radiant_bind'], kez: ['switch_weapons', 'kazurai_katana', 'shodo_sai', 'falcon_rush'],
  kunkka: ['tidebringer'], largo: ['croak_of_genius'], legion_commander: ['overwhelming_odds', 'duel'], life_stealer: ['feast', 'ghoul_frenzy', 'open_wounds', 'infest'],
  lion: ['finger_of_death', 'to_hell_and_back'], lone_druid: ['true_form', 'entangle'], luna: ['lunar_blessing'],
  lycan: ['feral_impulse', 'howl', 'shapeshift'], magnataur: ['empower'], marci: ['bodyguard', 'unleash'],
  mars: ['arena_of_blood'], medusa: ['split_shot', 'stone_gaze'], meepo: ['ransack', 'divided_we_stand', 'megameepo'], mirana: ['leap', 'invis', 'celestial_quiver'],
  monkey_king: ['jingu_mastery'], morphling: ['morph_agi', 'morph_str'], muerta: ['gunslinger', 'pierce_the_veil', 'supernatural'], naga_siren: ['rip_tide'],
  furion: ['spirit_of_the_forest'], night_stalker: ['hunter_in_the_night', 'darkness'], nyx_assassin: ['vendetta'],
  ogre_magi: ['bloodlust', 'dumb_luck', 'fireblast'], omniknight: ['hammer_of_purity'], obsidian_destroyer: ['arcane_orb', 'objurgation', 'astral_imprisonment'],
  pangolier: ['lucky_shot'], phantom_assassin: ['phantom_strike', 'coup_de_grace'],
}
for (const hero of snapshot.heroes.filter(h => iToP[h.key])) {
  const included = new Set((modeled[hero.key] ?? []).map(skill => `${hero.key}_${skill}`))
  iToP[hero.key].coverage = Object.fromEntries(hero.abilities.map(ability => [ability.key, included.has(ability.key)
    ? { status: 'modeled' as const, reason: 'Hero-local attributes, attack modifiers, active buffs or attack-triggered damage.' }
    : { status: 'outside-scope' as const, reason: 'Separate spell cast, allied/summoned-unit output, mobility or defense; does not add to the modeled hero attack stream.' }]))
}
for (const [hero, ability, reason] of [
  ['jakiro', 'jakiro_liquid_ice', 'Frost additional damage from other damage instances is not fully included.'],
]) iToP[hero].coverage![ability] = { status: 'conditional-unverified', reason }
