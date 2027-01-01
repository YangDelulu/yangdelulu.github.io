export type Category = 'weapon' | 'vitality' | 'spirit'
export type Scale = { _class?: string; m_eSpecificStatScaleType?: string; m_flStatScale?: number; [key: string]: unknown }
export type Property = { value: number | null; raw: string; label: string; unit: string; modifier: string; scale: Scale }
export type Upgrade = { property: string; label: string; value: number | null; raw: string; type: string; stat: string }
export type Ability = { key: string; name: string; properties: Record<string, Property>; upgrades: Upgrade[][] }
export type Level = { level: number; souls: number; ap: number; unlocks: number; boon: number }
export type Hero = {
  key: string; id: number; name: string; base: Record<string, number>; growth: Record<string, number>
  scaling: Record<string, { eScalingStat: string; flScale: number }>; levels: Level[]
  bonuses: Record<Category, { souls: number; bonus: number }[]>; abilities: Ability[]
  weapon: Record<string, number>
}
export type Item = {
  key: string; name: string; category: Category; tier: number; cost: number; components: string[]
  stats: Record<string, Property>; properties: Record<string, Property>; description: string; activeDescription: string
}
export type Dataset = {
  schema: number; source: { repository: string; revision: string; retrievedAt: string }
  rules: { upgradeCosts: number[]; startingWallet: number; maxItems: number; sellRefund: number; ultimateUnlockIndex: number }
  heroes: Hero[]; items: Item[]
}
export type EggPop = { kind: 'egg'; atSouls: number; minHoldSeconds: number; includeBaseXp: boolean }
export type Step = { kind: 'buy' | 'sell'; item: string; atSouls: number } | { kind: 'wait'; atSouls: number } | EggPop
export type Plan = { version: 1; revision: string; hero: string; openingWallet: number; farmSoulsPerMinute?: number; unlockOrder: number[]; skillOrder: number[]; abilityOrder?: number[]; steps: Step[] }
export type AbilityEvent = { slot: number; tier: number; souls: number; level: number; kind: 'unlock' | 'upgrade' }
export type Skills = { ranks: number[]; unlocked: boolean[]; remaining: number; unlockRemaining: number; spent: number; pending: number | null; achieved: { slot: number; tier: number; souls: number; level: number }[]; events: AbilityEvent[] }
export const categories: Category[] = ['weapon', 'vitality', 'spirit']
export const categoryNames = { weapon: 'Weapon', vitality: 'Vitality', spirit: 'Spirit' }
export const eggKey = 'upgrade_goose_egg'
export const defaultFarmRate = 1000
export const farmRate = (plan: Plan) => plan.farmSoulsPerMinute ?? defaultFarmRate
export const emptyEggPop = (): EggPop => ({ kind: 'egg', atSouls: 0, minHoldSeconds: 0, includeBaseXp: false })
export const defaultEggPayout = 1200

export function eggEconomy(data: Dataset) {
  const props = data.items.find(i => i.key === eggKey)?.properties
  const base = props?.StartingGold?.value, perMinute = props?.BonusGoldPerMinute?.value
  const tick = props?.ThinkRate?.value, perBuff = props?.BonusBuffsPerGold?.value
  if (base == null || perMinute == null || tick == null || perBuff == null
    || ![base, perMinute, tick, perBuff].every(Number.isFinite) || base < 0 || perMinute <= 0 || tick <= 0 || perBuff <= 0) return null
  return { base, perMinute, tick, perBuff }
}

export function newEggPop(data: Dataset): EggPop {
  const economy = eggEconomy(data)
  if (!economy) return emptyEggPop()
  const tickIncome = economy.tick * economy.perMinute / 60
  const ticks = Math.ceil(Math.max(0, defaultEggPayout - economy.base) / tickIncome)
  return { ...emptyEggPop(), minHoldSeconds: Math.ceil(ticks * economy.tick) }
}

export function trophyIncomeNote(data: Dataset) {
  const perStack = data.items.find(i => i.key === 'upgrade_trophy_collector')?.properties.StackingGoldPerMinute?.value
  return `Trophy Collector income also advances levels${perStack ? ` (${perStack} souls/min per stack)` : ''}. No kills or stacks are assumed; include its income in your estimated farm rate.`
}
export const statNames: Record<string, string> = {
  ETechPower: 'Spirit power', EBulletDamage: 'Bullet damage', EClipSize: 'Ammo', EMaxMoveSpeed: 'Move speed',
  EHeavyMeleeDamage: 'Heavy melee', ELightMeleeDamage: 'Light melee', EBaseHealthRegen: 'Health regen',
  EFireRate: 'Fire rate', ERoundsPerSecond: 'Rounds per second', ESprintSpeed: 'Sprint speed',
  ETechArmorDamageReduction: 'Spirit resist', EBulletArmorDamageReduction: 'Bullet resist',
}

export function newPlan(data: Dataset): Plan {
  return { version: 1, revision: data.source.revision, hero: data.heroes.find(h => h.key === 'hero_inferno')!.key,
    openingWallet: data.rules.startingWallet, unlockOrder: [0, 1, 2, 3], skillOrder: [], steps: [] }
}

export function parsePlan(raw: unknown, data: Dataset): Plan {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid saved build.')
  const p = raw as Plan
  const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1_000_000 && Number.isInteger(n)
  if (p.version !== 1 || typeof p.revision !== 'string' || !data.heroes.some(h => h.key === p.hero) || !finite(p.openingWallet)
    || !Array.isArray(p.unlockOrder) || p.unlockOrder.length !== 4 || new Set(p.unlockOrder).size !== 4
    || p.unlockOrder[3] !== 3 || !p.unlockOrder.every(n => Number.isInteger(n) && n >= 0 && n <= 3)
    || !Array.isArray(p.skillOrder) || p.skillOrder.length > 12 || !p.skillOrder.every(n => Number.isInteger(n) && n >= 0 && n <= 3)
    || [0, 1, 2, 3].some(n => p.skillOrder.filter(x => x === n).length > 3)
    || (p.farmSoulsPerMinute !== undefined && (!finite(p.farmSoulsPerMinute) || p.farmSoulsPerMinute < 1 || p.farmSoulsPerMinute > 10000))
    || !Array.isArray(p.steps) || p.steps.length > 100 || p.steps.some(s => !s || !finite(s.atSouls)
      || !['wait', 'buy', 'sell', 'egg'].includes(s.kind)
      || (s.kind === 'egg' ? !finite(s.minHoldSeconds) || s.minHoldSeconds > 7200 || typeof s.includeBaseXp !== 'boolean'
        : s.kind !== 'wait' && !data.items.some(i => i.key === s.item)))) {
    throw new Error('This build contains invalid settings or hero/items missing from this snapshot.')
  }
  if (p.abilityOrder !== undefined) {
    if (!Array.isArray(p.abilityOrder) || p.abilityOrder.length > 16
      || !p.abilityOrder.every(s => Number.isInteger(s) && s >= 0 && s < 4)
      || [0, 1, 2, 3].some(s => p.abilityOrder!.filter(x => x === s).length > 4)
      || (p.abilityOrder.includes(3) && [0, 1, 2].some(s => !p.abilityOrder!.slice(0, p.abilityOrder!.indexOf(3)).includes(s)))) {
      throw new Error('Invalid ability order. Unlock the other three abilities before the ultimate.')
    }
  }
  return { version: 1, revision: p.revision, hero: p.hero, openingWallet: p.openingWallet,
    ...(p.farmSoulsPerMinute !== undefined ? { farmSoulsPerMinute: p.farmSoulsPerMinute } : {}),
    unlockOrder: [...p.unlockOrder], skillOrder: [...p.skillOrder], ...(p.abilityOrder !== undefined ? { abilityOrder: [...p.abilityOrder] } : {}), steps: p.steps.map(s => s.kind === 'wait'
      ? { kind: 'wait', atSouls: s.atSouls } : s.kind === 'egg' ? { ...emptyEggPop(), atSouls: s.atSouls, minHoldSeconds: s.minHoldSeconds, includeBaseXp: s.includeBaseXp }
        : s.kind === 'sell' && s.item === eggKey ? { ...emptyEggPop(), atSouls: s.atSouls } : { kind: s.kind, item: s.item, atSouls: s.atSouls }) }
}

export function progression(hero: Hero, souls: number) {
  const earned = hero.levels.filter(l => l.souls <= souls)
  return { level: earned.at(-1)!.level, ap: earned.reduce((n, l) => n + l.ap, 0),
    boons: earned.reduce((n, l) => n + l.boon, 0), unlocks: earned.reduce((n, l) => n + l.unlocks, 0),
    next: hero.levels.find(l => l.souls > souls) }
}

export function skillState(hero: Hero, souls: number, order: number[], unlockOrder: number[], costs: number[]): Skills {
  const ranks = [0, 0, 0, 0]
  const achieved: Skills['achieved'] = []
  let ap = 0, spent = 0, cursor = 0, unlocks = 0
  for (const level of hero.levels) {
    if (level.souls > souls) break
    ap += level.ap; unlocks += level.unlocks
    while (cursor < order.length) {
      const slot = order[cursor], cost = costs[ranks[slot]]
      if (!unlockOrder.slice(0, unlocks).includes(slot) || cost === undefined || ap - spent < cost) break
      spent += cost; ranks[slot]++; cursor++
      achieved.push({ slot, tier: ranks[slot], souls: level.souls, level: level.level })
    }
  }
  const events: AbilityEvent[] = achieved.map(a => ({ ...a, kind: 'upgrade' }))
  let unlocked = 0
  for (const l of hero.levels.filter(l => l.souls <= souls)) {
    for (let n = 0; n < l.unlocks; n++) events.push({ slot: unlockOrder[unlocked++], tier: 0, souls: l.souls, level: l.level, kind: 'unlock' })
  }
  events.sort((a, b) => a.souls - b.souls || Number(a.kind === 'upgrade') - Number(b.kind === 'upgrade'))
  return { ranks, unlocked: [0, 1, 2, 3].map(s => unlockOrder.slice(0, unlocks).includes(s)),
    remaining: ap - spent, unlockRemaining: 0, spent, pending: order[cursor] ?? null, achieved, events }
}

function abilityPriorities(order: number[]) {
  const unlockOrder: number[] = [], skillOrder: number[] = []
  for (const slot of order) {
    if (unlockOrder.includes(slot)) skillOrder.push(slot)
    else unlockOrder.push(slot)
  }
  return { unlockOrder, skillOrder }
}

// Unlock points and AP are independent; a future unlock must not hold up an upgrade.
export function abilityState(hero: Hero, souls: number, order: number[], costs: number[]): Skills {
  const ranks = [0, 0, 0, 0], unlocked = [false, false, false, false]
  const events: AbilityEvent[] = []
  const { unlockOrder, skillOrder } = abilityPriorities(order)
  let ap = 0, unlocks = 0, spent = 0, usedUnlocks = 0, cursor = 0
  for (const l of hero.levels) {
    if (l.souls > souls) break
    ap += l.ap; unlocks += l.unlocks
    while (usedUnlocks < unlockOrder.length && usedUnlocks < unlocks) {
      const slot = unlockOrder[usedUnlocks]
      if (slot === 3 && usedUnlocks < 3) break
      unlocked[slot] = true; usedUnlocks++
      events.push({ slot, tier: 0, souls: l.souls, level: l.level, kind: 'unlock' })
    }
    while (cursor < skillOrder.length) {
      const slot = skillOrder[cursor], cost = costs[ranks[slot]]
      if (!unlocked[slot] || cost === undefined || ap - spent < cost) break
      spent += cost; ranks[slot]++; cursor++
      events.push({ slot, tier: ranks[slot], souls: l.souls, level: l.level, kind: 'upgrade' })
    }
  }
  return { ranks, unlocked, remaining: ap - spent, unlockRemaining: unlocks - usedUnlocks, spent,
    pending: skillOrder[cursor] ?? unlockOrder[usedUnlocks] ?? null, achieved: events.filter(e => e.kind === 'upgrade'), events }
}

export function plannedSkills(hero: Hero, souls: number, plan: Plan, costs: number[]): Skills {
  return plan.abilityOrder !== undefined ? abilityState(hero, souls, plan.abilityOrder, costs)
    : skillState(hero, souls, plan.skillOrder, plan.unlockOrder, costs)
}

export function editAbilityOrder(plan: Plan, order: number[]): Plan {
  const { skillOrder, unlockOrder } = abilityPriorities(order)
  return { ...plan, abilityOrder: [...order], skillOrder, unlockOrder: [...unlockOrder, ...[0, 1, 2, 3].filter(s => !unlockOrder.includes(s))] }
}

export function editablePlan(plan: Plan, data: Dataset): Plan {
  const hero = data.heroes.find(h => h.key === plan.hero)!
  const order = plan.abilityOrder ?? skillState(hero, hero.levels.at(-1)!.souls, plan.skillOrder, plan.unlockOrder, data.rules.upgradeCosts).events.map(e => e.slot)
  const scheduled = abilityState(hero, hero.levels.at(-1)!.souls, order, data.rules.upgradeCosts)
  return editAbilityOrder(plan, scheduled.events.map(e => e.slot))
}

// Reordering a purchase clears its old delay; milestone drops set a new soul floor.
export function moveTimelineStep(plan: Plan, from: number, target: number, atSouls?: number): Plan {
  if (!Number.isInteger(from) || from < 0 || from >= plan.steps.length || !Number.isInteger(target) || target < 0 || target > plan.steps.length
    || (atSouls !== undefined && (!Number.isInteger(atSouls) || atSouls < 0 || atSouls > 1_000_000))) return plan
  if (target - Number(from < target) === from && atSouls === undefined) return plan
  const steps = [...plan.steps]
  const [step] = steps.splice(from, 1)
  steps.splice(target - Number(from < target), 0, { ...step, atSouls: atSouls ?? (step.kind === 'wait' ? step.atSouls : 0) })
  return { ...plan, steps }
}

function componentTree(item: Item, lookup: Map<string, Item>): Set<string> {
  return new Set(item.components.flatMap(k => [k, ...componentTree(lookup.get(k)!, lookup)]))
}

export function purchase(item: Item, owned: string[], data: Dataset) {
  const lookup = new Map(data.items.map(i => [i.key, i]))
  const components = componentTree(item, lookup)
  if (owned.includes(item.key)) return { cost: 0, consumed: [], error: 'Already owned' }
  if (owned.some(k => componentTree(lookup.get(k)!, lookup).has(item.key))) return { cost: 0, consumed: [], error: 'An upgrade is already owned' }
  const consumed = owned.filter(k => components.has(k))
  if (owned.length - consumed.length >= data.rules.maxItems) return { cost: 0, consumed, error: 'Inventory is full (12 items)' }
  return { cost: Math.max(0, item.cost - consumed.reduce((n, k) => n + lookup.get(k)!.cost, 0)), consumed, error: null }
}

export function investment(hero: Hero, owned: string[], data: Dataset) {
  return Object.fromEntries(categories.map(cat => {
    const amount = owned.reduce((n, k) => n + (data.items.find(i => i.key === k)!.category === cat ? data.items.find(i => i.key === k)!.cost : 0), 0)
    const rows = hero.bonuses[cat]
    return [cat, { amount, bonus: rows.filter(r => r.souls <= amount).at(-1)?.bonus ?? 0, next: rows.find(r => r.souls > amount) }]
  })) as Record<Category, { amount: number; bonus: number; next?: { souls: number; bonus: number } }>
}

export function timeline(plan: Plan, data: Dataset) {
  const hero = data.heroes.find(h => h.key === plan.hero)!
  let souls = 0, wallet = plan.openingWallet, spent = 0, owned: string[] = []
  let elapsedSeconds = 0, eggBoughtAt: number | null = null
  const economy = eggEconomy(data)
  function farm(amount: number) {
    souls += amount; wallet += amount; elapsedSeconds += amount / farmRate(plan) * 60
  }
  function state() {
    return { souls, wallet, spent, elapsedSeconds, eggBoughtAt, owned: [...owned], progression: progression(hero, souls),
      skills: plannedSkills(hero, souls, plan, data.rules.upgradeCosts), investment: investment(hero, owned, data) }
  }
  const initial = state()
  const rows = plan.steps.map((step, index) => {
    const before = state()
    let error: string | null = null, cost = 0, consumed: string[] = []
    const isEgg = step.kind === 'egg' || (step.kind === 'sell' && step.item === eggKey)
    const item = step.kind === 'wait' ? null : data.items.find(i => i.key === (step.kind === 'egg' ? eggKey : step.item)) ?? null
    let hatch: { heldSeconds: number; farmedSouls: number; accrued: number; payout: number; xp: number; buffs: number } | null = null
    let trigger = before
    if (step.kind === 'buy') {
      const quote = purchase(item!, owned, data)
      error = quote.error; cost = quote.cost; consumed = quote.consumed
    } else if (isEgg && (!owned.includes(eggKey) || eggBoughtAt === null)) error = 'No Golden Goose Egg is held here'
    else if (isEgg && !economy) error = 'Egg income is unavailable for this snapshot'
    else if (step.kind === 'sell' && !owned.includes(step.item)) error = 'Cannot sell an item that is not owned'
    if (!error) {
      const target = Math.max(souls, step.atSouls, souls + (step.kind === 'buy' ? Math.max(0, cost - wallet) : 0))
      farm(target - souls)
      if (isEgg) {
        const minimum = step.kind === 'egg' ? step.minHoldSeconds : 0
        const wait = Math.max(0, eggBoughtAt! + minimum - elapsedSeconds)
        // Holding time must pass in the same projected economy as purchases.
        farm(Math.ceil(wait / 60 * farmRate(plan) - 1e-8))
      }
      trigger = state()
      if (step.kind === 'buy') {
        wallet -= cost; spent += cost; owned = [...owned.filter(k => !consumed.includes(k)), step.item]
        if (step.item === eggKey) eggBoughtAt = elapsedSeconds
      }
      if (isEgg) {
        const heldSeconds = elapsedSeconds - eggBoughtAt!
        const accrued = Math.floor((heldSeconds + 1e-8) / economy!.tick) * economy!.tick * economy!.perMinute / 60
        const xp = accrued + (step.kind === 'egg' && step.includeBaseXp ? economy!.base : 0)
        hatch = { heldSeconds, farmedSouls: Math.round(heldSeconds / 60 * farmRate(plan)), accrued, payout: economy!.base + accrued, xp, buffs: Math.floor(accrued / economy!.perBuff) }
        wallet += hatch.payout; souls += xp
        owned = owned.filter(k => k !== eggKey); eggBoughtAt = null
      } else if (step.kind === 'sell') { wallet += Math.floor(item!.cost * data.rules.sellRefund); owned = owned.filter(k => k !== step.item) }
    }
    const after = state()
    const achieved = after.skills.achieved.slice(before.skills.achieved.length)
    const bonuses = categories.filter(cat => after.investment[cat].bonus > before.investment[cat].bonus)
    const events = after.skills.events.slice(before.skills.events.length)
    return { index, step, item, before, trigger, hatch, ...after, cost, consumed, error, achieved, bonuses, events,
      newLevels: hero.levels.filter(l => l.souls > before.souls && l.souls <= souls) }
  })
  return { hero, initial, rows, final: rows.at(-1) ?? initial }
}
export type Checkpoint = ReturnType<typeof timeline>['initial']

export function previewAtSouls(plan: Plan, data: Dataset, requested: number, result = timeline(plan, data)): Checkpoint {
  const requestedSouls = Math.max(0, Math.min(Number.isFinite(requested) ? Math.floor(requested) : 0, result.final.souls))
  // An egg pays out atomically; there is no partially hatched inventory/wallet.
  const jump = result.rows.find(row => row.hatch && row.trigger.souls <= requestedSouls && requestedSouls < row.souls)
  const souls = jump?.trigger.souls ?? requestedSouls
  const base = result.rows.filter(row => row.souls <= souls).at(-1) ?? result.initial
  return { souls, wallet: base.wallet + souls - base.souls, spent: base.spent, owned: [...base.owned],
    elapsedSeconds: base.elapsedSeconds + (souls - base.souls) / farmRate(plan) * 60, eggBoughtAt: base.eggBoughtAt,
    progression: progression(result.hero, souls), skills: plannedSkills(result.hero, souls, plan, data.rules.upgradeCosts), investment: base.investment }
}

export function heroStats(hero: Hero, checkpoint: Checkpoint, data: Dataset) {
  const { boons } = checkpoint.progression
  const modifiers: Record<string, number[]> = {}
  const passiveRows: { key: string; item: string; label: string; value: number; unit: string }[] = []
  for (const key of checkpoint.owned) {
    const item = data.items.find(i => i.key === key)!
    for (const [property, p] of Object.entries(item.stats)) {
      if (p.value === null) continue
      ;(modifiers[p.modifier] ??= []).push(p.value)
      passiveRows.push({ key: key + '/' + property, item: item.name, label: p.label, value: p.value, unit: p.unit })
    }
  }
  const sum = (key: string) => (modifiers['MODIFIER_VALUE_' + key] ?? []).reduce((a, b) => a + b, 0)
  const growth = (key: string) => (hero.growth['MODIFIER_VALUE_' + key] ?? 0) * boons
  const inv = checkpoint.investment
  const spirit = ((hero.base.ETechPower ?? 0) + growth('TECH_POWER') + inv.spirit.bonus + sum('TECH_POWER')) * (1 + sum('TECH_POWER_PERCENT') / 100)
  const scaling = Object.entries(hero.scaling).map(([stat, rule]) => ({ stat, label: statNames[stat] ?? stat,
    value: rule.eScalingStat === 'ETechPower' ? spirit * rule.flScale : 0, coefficient: rule.flScale, supported: rule.eScalingStat === 'ETechPower' }))
  const scaled = (stat: string) => scaling.find(s => s.stat === stat)?.value ?? 0
  const baseHealth = hero.base.EMaxHealth + growth('BASE_HEALTH_FROM_LEVEL')
  const health = (baseHealth * (1 + (inv.vitality.bonus + sum('BASE_HEALTH_PERCENT')) / 100) + sum('HEALTH_MAX')) * (1 + sum('HEALTH_MAX_PERCENT') / 100)
  const weaponBonus = inv.weapon.bonus + sum('WEAPON_DAMAGE_INCREASE')
  const bullet = ((hero.weapon.m_flBulletDamage ?? 0) + growth('BASE_BULLET_DAMAGE_FROM_LEVEL') + scaled('EBulletDamage')) * (1 + weaponBonus / 100)
  const ammo = Math.floor(((hero.weapon.m_iClipSize ?? 0) + scaled('EClipSize')) * (1 + sum('AMMO_CLIP_SIZE_PERCENT') / 100))
  const stats: Record<string, number> = {
    ETechPower: spirit, ELevelUpBoons: boons, EMaxHealth: health, EBulletDamage: bullet,
    EBaseWeaponDamageIncrease: weaponBonus, EClipSize: ammo,
    EMaxMoveSpeed: (hero.base.EMaxMoveSpeed ?? 0) + sum('MOVEMENT_SPEED_MAX') + scaled('EMaxMoveSpeed'),
    EBaseHealthRegen: (hero.base.EBaseHealthRegen ?? 0) + sum('HEALTH_REGEN_PER_SECOND') + scaled('EBaseHealthRegen'),
    ESprintSpeed: (hero.base.ESprintSpeed ?? 0) + sum('SPRINT_SPEED_BONUS') + scaled('ESprintSpeed'),
  }
  return { stats, baseHealth, spirit, health, bullet, ammo, weaponBonus, scaling, passiveRows }
}

const defaultScaleStats: Record<string, string> = {
  scale_function_tech_damage: 'ETechPower',
  scale_function_healing_spirit_scale: 'ETechPower',
}

const linearScaleFields = new Set([
  '_class', '_my_subclass_name', 'm_eSpecificStatScaleType', 'm_flStatScale', 'm_bFunctionDisabled',
  'm_flStreetBrawlStatScale', 'm_eHudDisplayLocation', 'm_sLocalizationName', 'm_strHintText',
])

export function abilityValues(ability: Ability, tier: number, stats: Record<string, number>) {
  const upgrades = ability.upgrades.slice(0, tier).flat()
  return Object.entries(ability.properties).flatMap(([key, property]) => {
    if (property.value === null) return []
    const scale = property.scale
    const kind = scale._class ?? ''
    const disabled = scale.m_bFunctionDisabled === true
    const hasDefaultStat = Object.hasOwn(defaultScaleStats, kind)
    const stat = disabled ? undefined : scale.m_eSpecificStatScaleType ?? (hasDefaultStat ? defaultScaleStats[kind] : undefined)
    const statValue = stat ? stats[stat] : undefined
    const hasLinearScale = kind === 'scale_function_single_stat' || hasDefaultStat
    const linear = hasLinearScale && typeof scale.m_flStatScale === 'number' && Number.isFinite(scale.m_flStatScale)
      && Number.isFinite(statValue) && Object.keys(scale).every(field => linearScaleFields.has(field))
    let supported = disabled || (!kind && !stat && scale.m_flStatScale === undefined) || linear
    let base = property.value
    let coefficient = linear && !disabled ? scale.m_flStatScale! : 0
    for (const upgrade of upgrades.filter(entry => entry.property === key)) {
      if (upgrade.value === null) { supported = false; continue }
      if (upgrade.type === 'EAddToValue' || upgrade.type === 'EAddToBase') base += upgrade.value
      else if (upgrade.type === 'EAddToScale' && disabled) continue
      else if (upgrade.type === 'EAddToScale' && linear && upgrade.stat === stat) coefficient += upgrade.value
      else supported = false
    }
    const value = base + coefficient * (statValue ?? 0)
    supported &&= Number.isFinite(value)
    return [{ key, ...property, base, coefficient, stat, supported, computed: supported ? value : null }]
  })
}

export function description(text: string, item: Item): string {
  return text.replace(/\{s:([\w]+)\}/g, (_, key: string) => item.properties[key]?.raw ?? '…')
    .replace(/\{g:citadel_inline_attribute:'([^']+)'\}/g, (_, key: string) => item.properties[key]?.label ?? key.replace(/([a-z])([A-Z])/g, '$1 $2'))
}
