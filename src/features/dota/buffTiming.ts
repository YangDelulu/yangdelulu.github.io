import { calculate, itemBuffName, itemState, value } from './model'
import type { Hero, Item, Result, Settings } from './model'
import { createHeroContext, heroControls, rankLimit } from './heroEngine'
import type { HeroContext } from './heroEngine'
import { heroModels } from './heroes'

export interface BuffTiming {
  key: string
  name: string
  kind: 'timed' | 'toggle' | 'instant' | 'unknown'
  duration?: number
  cooldown?: number
  uptime?: number
  attacks?: number
  note?: string
}
export interface TimingContext { hero: Hero; items: Item[]; settings: Settings; stats?: Result }
interface HeroBuffSource {
  ability: string
  control: string
  name?: string
  duration?: string
  cooldown?: string
  attacks?: string
  rank?: number | ((ctx: HeroContext) => number)
  requires?: 'scepter' | 'shard'
  enabled?: (ctx: HeroContext) => boolean
  permanent?: (ctx: HeroContext) => boolean
  note?: string
}

// Map effects to their actual lifetime fields; a generic "duration" search can
// accidentally pick an enemy slow, projectile lifetime, or summoned unit.
const buff = (ability: string, control = `${ability}_active`, duration = 'duration', extra: Partial<HeroBuffSource> = {}): HeroBuffSource => ({ ability, control, duration, ...extra })
const stacks = (ability: string, control: string, duration: string, extra: Partial<HeroBuffSource> = {}): HeroBuffSource => buff(ability, control, duration, {
  note: 'Fresh stacks assumed. Existing stacks may expire sooner; refreshing them can extend this window.', ...extra,
})
export const heroBuffSources: Record<string, HeroBuffSource[]> = {
  alchemist: [buff('alchemist_chemical_rage', 'alchemist_chemical_rage'), buff('alchemist_acid_spray', 'alchemist_acid_spray'), buff('alchemist_berserk_potion', 'potion', 'duration', { requires: 'shard', rank: 1 }), stacks('alchemist_goblins_greed', 'greedStacks', 'duration', { rank: 1 })],
  ancient_apparition: [buff('ancient_apparition_ice_vortex', 'ancient_apparition_ice_vortex', 'vortex_duration')],
  arc_warden: [buff('arc_warden_magnetic_field', 'arc_warden_magnetic_field')],
  axe: [buff('axe_berserkers_call', 'axe_berserkers_call')],
  batrider: [stacks('batrider_sticky_napalm', 'napalmStacks', 'duration')],
  beastmaster: [stacks('beastmaster_wild_axes', 'axesStacks', 'duration')],
  bloodseeker: [buff('bloodseeker_bloodrage', 'bloodseeker_bloodrage')],
  bounty_hunter: [buff('bounty_hunter_track', 'bounty_hunter_track')],
  brewmaster: [buff('brewmaster_drunken_brawler', 'brewed', 'brewed_up_duration', { note: 'Attacks can extend Brewed Up.' })],
  bristleback: [stacks('bristleback_warpath', 'warpathStacks', 'stack_duration'), stacks('bristleback_viscous_nasal_goo', 'gooStacks', 'goo_duration')],
  broodmother: [buff('broodmother_insatiable_hunger', 'broodmother_insatiable_hunger')],
  centaur: [stacks('centaur_double_edge', 'edgeStacks', 'shard_str_duration', { requires: 'shard' })],
  chaos_knight: [buff('chaos_knight_reality_rift', 'chaos_knight_reality_rift')],
  chen: [buff('chen_penitence', 'chen_penitence')],
  clinkz: [buff('clinkz_strafe', 'clinkz_strafe')],
  rattletrap: [buff('rattletrap_overclocking', 'overclock', 'buff_duration', { requires: 'scepter', rank: 1 })],
  dark_willow: [buff('dark_willow_shadow_realm', 'dark_willow_shadow_realm', 'duration', { requires: 'scepter', note: 'Full fresh Shadow Realm duration; time spent charging reduces the remaining window.' })],
  dazzle: [stacks('dazzle_innate_weave', 'weaveStacks', 'duration', { rank: 1 })],
  dragon_knight: [buff('dragon_knight_elder_dragon_form', 'dragon_knight_elder_dragon_form')],
  drow_ranger: [buff('drow_ranger_glacier', 'glacier', 'shard_duration', { requires: 'shard', rank: 1 })],
  earth_spirit: [buff('earth_spirit_stone_caller', 'stoneUsed', 'buff_duration', { rank: 1 })],
  earthshaker: [buff('earthshaker_enchant_totem', 'totemBurst', 'AbilityDuration', { note: 'Empowers one attack; the preview is not sustained for the full buff duration.' })],
  elder_titan: [buff('elder_titan_ancestral_spirit', 'elder_titan_ancestral_spirit', 'buff_duration')],
  faceless_void: [buff('faceless_void_chronosphere', 'faceless_void_chronosphere', 'duration', { enabled: c => c.v('faceless_void_chronosphere', 'bonus_attack_speed') > 0 }), { ability: 'faceless_void_time_dilation', control: 'dilationStacks', requires: 'shard', note: 'Remaining Time Dilation stacks decay; their exact remaining lifetime is unknown.' }],
  gyrocopter: [buff('gyrocopter_flak_cannon', 'gyrocopter_flak_cannon', 'AbilityDuration', { attacks: 'max_attacks', enabled: c => c.v('gyrocopter_flak_cannon', 'bonus_damage') > 0 })],
  hoodwink: [buff('hoodwink_hunters_boomerang', 'boomerang', 'mark_duration', { requires: 'shard', rank: 1 })],
  invoker: [buff('invoker_alacrity', 'invoker_alacrity_on', 'duration', { rank: 1 }), buff('invoker_cold_snap', 'invoker_cold_snap_on', 'duration', { rank: c => c.rank('invoker_quas') + Number(c.scepter && c.n('invoker_scepter_orb') === 0) })],
  wisp: [buff('wisp_overcharge', 'wisp_overcharge_on')],
  juggernaut: [buff('juggernaut_omni_slash', 'juggernaut_omnislash_on'), buff('juggernaut_swift_slash', 'juggernaut_swift_slash_on', 'duration', { requires: 'scepter', rank: 1 })],
  keeper_of_the_light: [buff('keeper_of_the_light_radiant_bind', 'keeper_radiant_bind_on', 'duration', { rank: c => c.rank('keeper_of_the_light_spirit_form') })],
  kez: [buff('kez_falcon_rush', 'kez_falcon_rush_on', 'duration', { rank: c => c.rank('kez_falcon_rush') })],
  largo: [buff('largo_croak_of_genius', 'largo_croak_on', 'duration', { note: 'Casts shorten Croak of Genius; this is its fresh duration.' })],
  legion_commander: [buff('legion_commander_overwhelming_odds', 'legion_odds_on')],
  life_stealer: [buff('life_stealer_open_wounds', 'lifestealer_wounds_on'), buff('life_stealer_infest', 'lifestealer_infest_on', 'infest_duration_enemy', { requires: 'scepter' })],
  lina: [buff('lina_fiery_soul', 'fieryStacks', 'fiery_soul_stack_duration', { rank: c => c.settings.fierySoul, enabled: c => c.settings.fierySoul > 0 && c.settings.fieryStacks > 0, note: 'Fresh stacks assumed; further spell hits refresh Fiery Soul.' }), buff('lina_flame_cloak', 'linaFlameCloak', 'flame_cloak_duration', { requires: 'scepter', rank: 1, enabled: c => c.settings.linaFlameCloak }), buff('lina_laguna_blade', 'linaSupercharge', 'supercharge_duration', { name: 'Laguna supercharge', requires: 'shard', rank: c => Math.min(rankLimit(c.hero, 'lina_laguna_blade', c.level), c.n('lina_laguna_blade', rankLimit(c.hero, 'lina_laguna_blade', c.level))), enabled: c => c.level >= 6 && c.settings.linaSupercharge })],
  lion: [buff('lion_finger_of_death', 'lion_fist_on', 'punch_duration'), buff('lion_to_hell_and_back', 'lion_respawn_on', 'duration', { rank: 1 })],
  lone_druid: [buff('lone_druid_true_form', 'lone_druid_bear_form'), buff('lone_druid_entangle', 'lone_druid_entangle_on', 'lone_druid_buff_duration')],
  lycan: [buff('lycan_howl', 'lycan_howl_on', 'howl_duration'), buff('lycan_shapeshift', 'lycan_shapeshift_on')],
  magnataur: [buff('magnataur_empower', 'magnataur_empower', 'empower_duration', { permanent: c => c.v('magnataur_empower', 'always_on') > 0 })],
  marci: [buff('marci_unleash', 'marci_unleash_on')],
  mars: [stacks('mars_arena_of_blood', 'mars_arena_kills', 'arena_kill_buff_duration', { requires: 'scepter' })],
  medusa: [buff('medusa_stone_gaze', 'medusa_petrified', 'stone_duration')],
  meepo: [buff('meepo_megameepo', 'meepo_fused', 'duration', { requires: 'scepter', rank: 1 })],
  mirana: [buff('mirana_leap', 'mirana_leap_on', 'leap_bonus_duration'), buff('mirana_invis', 'mirana_moonlight_on')],
  monkey_king: [buff('monkey_king_jingu_mastery', 'monkey_jingu_on', 'max_duration', { attacks: 'charges' })],
  muerta: [buff('muerta_pierce_the_veil', 'muerta_veil_on')],
  night_stalker: [buff('night_stalker_darkness', 'night_stalker_darkness_on')],
  ogre_magi: [buff('ogre_magi_bloodlust', 'ogre_bloodlust_on')],
  naga_siren: [buff('naga_siren_rip_tide', 'naga_riptide_debuff', 'duration', { note: 'Further Rip Tide procs refresh the armor debuff.' })],
  pangolier: [buff('pangolier_lucky_shot', 'pangolier_lucky_debuff', 'duration', { note: 'Further Lucky Shot procs refresh the armor debuff.' })],
  phantom_assassin: [buff('phantom_assassin_phantom_strike', 'pa_strike_on')],
  primal_beast: [buff('primal_beast_uproar', undefined, 'roar_duration')],
  puck: [buff('puck_dream_coil', undefined, 'coil_duration', { requires: 'scepter' })],
  pugna: [buff('pugna_life_drain', 'life_drain_amp', 'spell_amp_drain_duration', { requires: 'scepter', rank: 1 })],
  queenofpain: [buff('queenofpain_shadow_strike', undefined, 'duration', { enabled: c => c.on('queenofpain_shadow_strike_active') && c.v('queenofpain_shadow_strike', 'attack_speed') > 0 })],
  razor: [buff('razor_static_link', undefined, 'drain_duration', { note: 'Fresh stolen-damage duration; prior drain time is not a new full-duration buff.' })],
  riki: [buff('riki_tricks_of_the_trade', undefined, 'AbilityChannelTime'), buff('riki_smoke_screen', undefined, 'AbilityDuration', { requires: 'shard' })],
  ringmaster: [buff('ringmaster_strongman_tonic', 'tonic', 'effect_strength_max_duration', { rank: 1, note: 'Full-strength plateau only; Tonic strength decays afterward.' })],
  rubick: [stacks('rubick_curiosity', 'curiosity_stacks', 'curiosity_duration', { rank: 1 })],
  shadow_demon: [buff('shadow_demon_disseminate')],
  nevermore: [buff('nevermore_frenzy'), buff('nevermore_requiem', undefined, 'requiem_slow_duration_max')],
  silencer: [stacks('silencer_glaives_of_wisdom', 'glaive_stacks', 'int_steal_duration')],
  skywrath_mage: [buff('skywrath_mage_ancient_seal', undefined, 'seal_duration')],
  slardar: [buff('slardar_amplify_damage')],
  slark: [stacks('slark_essence_shift', 'essence_stacks', 'duration', { rank: 1 }), buff('slark_shadow_dance', undefined, 'duration', { enabled: c => c.on('slark_shadow_dance_active') && c.v('slark_shadow_dance', 'attack_speed') > 0 })],
  snapfire: [buff('snapfire_lil_shredder', undefined, 'AbilityDuration', { attacks: 'buffed_attacks' })],
  sniper: [buff('sniper_take_aim')],
  spirit_breaker: [buff('spirit_breaker_bulldoze'), stacks('spirit_breaker_bull_rush', 'bull_rush_stacks', 'hero_duration', { rank: 1 })],
  storm_spirit: [buff('storm_spirit_overload', 'overload_shard', 'shard_activation_duration', { requires: 'shard', attacks: 'shard_activation_charges', cooldown: 'shard_cooldown' })],
  sven: [buff('sven_gods_strength', undefined, 'AbilityDuration')],
  techies: [buff('techies_land_mines', undefined, 'burn_duration')],
  templar_assassin: [buff('templar_assassin_refraction', undefined, 'duration', { attacks: 'instances' }), stacks('templar_assassin_meld', 'meld_stacks', 'debuff_duration')],
  terrorblade: [buff('terrorblade_metamorphosis'), buff('terrorblade_demon_zeal', 'demon_zeal', 'duration', { requires: 'shard', rank: 1, enabled: c => c.on('demon_zeal') && !(c.rank('terrorblade_metamorphosis') && c.on('terrorblade_metamorphosis_active')) })],
  tidehunter: [buff('tidehunter_gush', undefined, 'AbilityDuration')],
  shredder: [buff('shredder_whirling_death')],
  tiny: [buff('tiny_tree_grab', undefined, undefined, { duration: undefined, attacks: 'attack_count' })],
  treant: [buff('treant_overgrowth', 'bloom', 'bloom_duration', { requires: 'scepter' })],
  troll_warlord: [buff('troll_warlord_battle_trance', undefined, 'trance_duration')],
  tusk: [buff('tusk_tag_team', undefined, 'debuff_duration')],
  abyssal_underlord: [stacks('abyssal_underlord_atrophy_aura', 'creep_stacks', 'bonus_damage_duration'), stacks('abyssal_underlord_atrophy_aura', 'hero_stacks', 'bonus_damage_duration')],
  undying: [buff('undying_flesh_golem'), stacks('undying_decay', 'decay_stacks', 'AbilityDuration')],
  ursa: [buff('ursa_overpower', undefined, 'AbilityDuration', { attacks: 'max_attacks' })],
  vengefulspirit: [buff('vengefulspirit_wave_of_terror', undefined, 'AbilityDuration')],
  venomancer: [buff('venomancer_noxious_plague', undefined, 'debuff_duration', { requires: 'scepter' })],
  visage: [buff('visage_grave_chill', undefined, 'chill_duration'), buff('visage_silent_as_the_grave', 'silent_grave', 'bonus_duration', { rank: 1, requires: 'scepter' })],
  weaver: [stacks('weaver_the_swarm', 'swarm_stacks', 'duration'), stacks('weaver_threads_of_fate', 'threads', 'established_thread_duration', { rank: 1, note: 'Thread movement and refreshes can extend this window.' })],
  warlock: [{ ability: 'warlock_upheaval', control: 'upheaval_seconds', note: 'Lingering attack-speed duration needs verification.' }],
  windrunner: [buff('windrunner_focusfire', 'focusFire', 'AbilityDuration', { rank: c => c.settings.focusFire, enabled: c => c.settings.focusFire > 0 })],
  winter_wyvern: [buff('winter_wyvern_arctic_burn', undefined, 'duration', { permanent: c => c.scepter, note: 'Scepter makes Arctic Burn a toggle.' }), buff('winter_wyvern_cold_embrace', 'embrace_damage', 'damage_buff_duration', { requires: 'shard' })],
  skeleton_king: [buff('skeleton_king_vampiric_spirit', 'wraith', 'duration', { rank: 1 })],
}

// These controls select continuous circumstances, maintained toggles, or procs
// already averaged by the attack model. New unclassified toggles fail visibly.
const untimedControls = new Set([
  'blinkBreak', 'alone', 'drums', 'fire', 'normalPunch', 'attackGhost', 'marksmanship', 'sideGunner',
  'jakiro_fire_on', 'jakiro_ice_on', 'kez_sai', 'kunkka_tidebringer_on', 'medusa_split_on', 'muerta_gunslinger_on',
  'muerta_target_ethereal', 'night_stalker_night', 'nyx_vendetta_on', 'omniknight_hammer_on', 'od_orb_on',
  'behind', 'glaives', 'silenced', 'river', 'isolated', 'leech_seed', 'melee', 'walrus_punch', 'killer',
  'poison_attack', 'lightning_hands',
])

const itemDurationFields: Record<string, string> = { mask_of_madness: 'berserk_duration', swift_blink: 'duration', ancient_janggo: 'duration', boots_of_bearing: 'duration', solar_crest: 'duration' }
const finitePositive = (n: number | undefined): number | undefined => n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined
function context(input: TimingContext) {
  const stats = input.stats ?? calculate(input.hero, input.items, input.settings)
  return { stats, ctx: createHeroContext(input.hero, input.items, input.settings, stats.attributes) }
}
function cooldownFactor(items: Item[]) { return 1 - Math.max(0, ...items.map(i => value(i, 'bonus_cooldown'))) / 100 }
function withUptime(timing: BuffTiming): BuffTiming {
  if (timing.duration && timing.cooldown) timing.uptime = Math.min(100, timing.duration / timing.cooldown * 100)
  return timing
}

export function itemBuffTiming(item: Item, input?: TimingContext): BuffTiming | undefined {
  const name = itemBuffName(item)
  if (!name) return undefined
  if (['armlet', 'berserkers_sabatons', 'radiance'].includes(item.key)) return { key: item.key, name, kind: 'toggle', note: 'Maintained toggle; resource costs are not simulated.' }
  let factor = input ? cooldownFactor(input.items) : 1
  if (input) {
    const { ctx } = context(input)
    factor *= 1 - Math.max(0, Math.min(1, heroModels[input.hero.key]?.resolve(ctx).itemCooldownReduction ?? 0))
  }
  const cooldown = finitePositive(value(item, 'AbilityCooldown') * factor)
  if (/^dagon(?:_\d)?$/.test(item.key)) return { key: item.key, name, kind: 'instant', cooldown }
  const field = itemDurationFields[item.key]
  const duration = field ? finitePositive(value(item, field)) : undefined
  return withUptime({ key: item.key, name, kind: duration ? 'timed' : 'unknown', duration, cooldown,
    note: item.key === 'ancient_janggo' ? 'Cooldown-only uptime while Endurance charges remain.' : undefined })
}

function resolveHeroTiming(source: HeroBuffSource, ctx: HeroContext, stats: Result): BuffTiming {
  const ability = ctx.hero.abilities.find(a => a.key === source.ability)
  const name = source.name ?? heroControls(ctx.hero).find(c => c.key === source.control)?.label ?? ability?.name ?? source.control
  if (source.permanent?.(ctx)) return { key: source.control, name, kind: 'toggle', note: source.note }
  const rank = typeof source.rank === 'function' ? source.rank(ctx) : source.rank ?? ctx.rank(source.ability)
  const read = (field?: string) => field && ability && (field in ability.values || field in (ability.rawValues ?? {})) ? finitePositive(ctx.v(source.ability, field, rank)) : undefined
  const duration = read(source.duration)
  const attacks = read(source.attacks)
  if ((source.duration && !duration) || (source.attacks && !attacks)) return {
    key: source.control, name, kind: 'unknown', note: 'A required duration or attack-charge field is unavailable; timing needs review.',
  }
  const attackDuration = attacks && stats.attacksPerSecond > 0 ? attacks / stats.attacksPerSecond : undefined
  const effectiveDuration = duration && attackDuration ? Math.min(duration, attackDuration) : duration ?? attackDuration
  // Charge-based spells use restore time, not their short inter-cast lockout.
  const cooldownField = source.cooldown ?? (read('AbilityCharges') ? 'AbilityChargeRestoreTime' : 'AbilityCooldown')
  const cooldown = read(cooldownField)
  return withUptime({ key: source.control, name, kind: effectiveDuration ? 'timed' : 'unknown', duration: effectiveDuration,
    cooldown: cooldown ? cooldown * cooldownFactor(ctx.items) : undefined, attacks,
    note: [source.note, attacks ? `${attacks} attacks; estimated at the current attack rate.` : undefined].filter(Boolean).join(' ') || undefined })
}

export function heroBuffTiming(hero: Hero, controlKey: string, items: Item[], settings: Settings, stats?: Result, previewUpgrade?: 'scepter' | 'shard'): BuffTiming | undefined {
  const source = heroBuffSources[hero.key]?.find(s => s.control === controlKey)
  if (!source) {
    const control = heroControls(hero).find(c => c.key === controlKey)
    return control && !untimedControls.has(controlKey) ? { key: controlKey, name: control.label, kind: 'unknown' } : undefined
  }
  const effective = previewUpgrade ? { ...settings, ...(previewUpgrade === 'scepter' ? { scepterBlessing: true } : { shard: true }) } : settings
  const resolved = context({ hero, items, settings: effective, stats: previewUpgrade ? undefined : stats })
  if (source.requires && !resolved.ctx[source.requires]) return undefined
  return resolveHeroTiming(source, resolved.ctx, resolved.stats)
}

export function computeRightClickWindow(hero: Hero, items: Item[], settings: Settings, stats?: Result) {
  const input = { hero, items, settings, stats }
  const resolved = context(input)
  const active: BuffTiming[] = []
  for (const item of items) {
    const timing = itemBuffTiming(item, { ...input, stats: resolved.stats })
    if (itemState(item, settings).active && timing && timing.kind !== 'instant') active.push(timing)
  }
  for (const source of heroBuffSources[hero.key] ?? []) {
    if (source.requires && !resolved.ctx[source.requires]) continue
    const control = heroControls(hero).find(c => c.key === source.control)
    const enabled = source.enabled?.(resolved.ctx) ?? (control?.type === 'toggle' ? resolved.ctx.on(source.control)
      : control?.type === 'rank' ? resolved.ctx.rank(source.ability) > 0 : resolved.ctx.n(source.control) > 0)
    const rank = typeof source.rank === 'function' ? source.rank(resolved.ctx) : source.rank ?? resolved.ctx.rank(source.ability)
    if (enabled && rank > 0) active.push(resolveHeroTiming(source, resolved.ctx, resolved.stats))
  }
  for (const control of heroControls(hero)) {
    if (control.type !== 'toggle' || control.key.startsWith('special_bonus_') || untimedControls.has(control.key)
      || heroBuffSources[hero.key]?.some(source => source.control === control.key) || !resolved.ctx.on(control.key)) continue
    active.push({ key: control.key, name: control.label, kind: 'unknown', note: 'This selected effect has no verified duration mapping yet.' })
  }
  const finite = active.filter(t => t.kind === 'timed' && t.duration !== undefined)
  const duration = finite.length ? Math.min(...finite.map(t => t.duration!)) : undefined
  const limiting = duration === undefined ? [] : finite.filter(t => Math.abs(t.duration! - duration) < 0.001)
  return { duration, limiting, active, unknown: active.filter(t => t.kind === 'unknown') }
}

const seconds = (n: number) => `${Number(n.toFixed(1))}s`
export function timingLabel(timing?: BuffTiming): string {
  if (!timing) return ''
  if (timing.kind === 'toggle') return 'Toggle'
  if (timing.kind === 'instant') return `Instant${timing.cooldown ? ` | ${seconds(timing.cooldown)} CD` : ' | CD unknown'}`
  if (timing.kind === 'unknown') return 'Duration unknown'
  return `${seconds(timing.duration!)} | ${timing.uptime === undefined ? 'Uptime unknown' : `${Math.round(timing.uptime)}% uptime`}`
}
