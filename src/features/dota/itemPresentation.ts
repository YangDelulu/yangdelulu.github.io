import { value } from './model'
import type { Hero, Item } from './model'

type Stat = [label: string, unit?: string]
const passiveStats: Record<string, Stat> = {
  bonus_damage: ['Attack damage'], bonus_damage_base: ['Attack damage (base)'],
  bonus_attack_speed: ['Attack speed'], bonus_speed: ['Attack speed'],
  bonus_all_stats: ['All attributes'], bonus_stats: ['All attributes'],
  bonus_strength: ['Strength'], bonus_str: ['Strength'], strength: ['Strength'],
  bonus_agility: ['Agility'], agility: ['Agility'], bonus_intellect: ['Intelligence'],
  bonus_armor: ['Armor'], armor: ['Armor'], bonus_health: ['Health'], bonus_hp: ['Health'],
  bonus_mana: ['Mana'], bonus_health_regen: ['Health regeneration', '/s'],
  bonus_regen: ['Health regeneration', '/s'], bonus_mana_regen: ['Mana regeneration', '/s'],
  mana_regen: ['Mana regeneration', '/s'], bonus_movement_speed: ['Movement speed'],
  movement_speed: ['Movement speed'], bonus_evasion: ['Evasion', '%'], evasion: ['Evasion', '%'],
  bonus_magical_armor: ['Magic resistance', '%'], magic_resistance: ['Magic resistance', '%'],
  bonus_spell_resist: ['Magic resistance', '%'], spell_amp: ['Spell amplification', '%'],
  spell_lifesteal: ['Spell lifesteal', '%'], lifesteal_percent: ['Lifesteal', '%'],
  status_resistance: ['Status resistance', '%'], slow_resistance: ['Slow resistance', '%'],
  hp_regen_amp: ['Health regen amplification', '%'], mana_regen_multiplier: ['Mana regen amplification', '%'],
  bonus_cooldown: ['Cooldown reduction', '%'], manacost_reduction: ['Mana cost reduction', '%'],
  cast_range_bonus: ['Cast range'], bonus_aoe: ['Area of effect'], bonus_night_vision: ['Night vision'],
}
const format = (number: number) => number.toLocaleString(undefined, { maximumFractionDigits: 2 })

export function itemStats(item: Item, hero: Hero) {
  const fields = { ...passiveStats }
  // Some similarly named fields belong to abilities, not equipped stats.
  if (item.key === 'hurricane_pike') delete fields.bonus_attack_speed
  if (item.key === 'butterfly') fields.bonus_attack_speed_pct = ['Base + agility attack speed', '%']
  if (item.key === 'power_treads') {
    fields.bonus_stat = ['Selected attribute']
    fields[hero.ranged ? 'bonus_movement_speed_ranged' : 'bonus_movement_speed_melee'] = ['Movement speed']
  }
  if (item.key === 'phase_boots') fields[hero.ranged ? 'bonus_damage_range' : 'bonus_damage_melee'] = ['Attack damage']
  if (['arcane_boots', 'guardian_greaves'].includes(item.key)) fields.bonus_movement = ['Movement speed']
  if (['headdress', 'pipe'].includes(item.key)) fields.health_regen = ['Health regeneration', '/s']
  if (item.key === 'heart') fields.hp_regen = ['Max health regeneration', '%/s']
  if (item.key === 'enchanted_mango') fields.hp_regen = ['Health regeneration', '/s']
  if (['hydras_breath', 'specialists_array'].includes(item.key)) fields.damage = ['Attack damage']
  return Object.entries(fields).flatMap(([key, [label, unit = '']]) => {
    const amount = value(item, key)
    return amount ? [{ key, label, value: `${amount > 0 ? '+' : ''}${format(amount)}${unit}` }] : []
  })
}

function plainText(text: string) {
  return text.replace(/<br\s*\/?\s*>/gi, '\n').replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\n\s*\n+/g, '\n').trim()
}

export function itemAbilities(item: Item) {
  // Render source descriptions as text, never as injected HTML.
  const description = item.description.replace(/%([a-zA-Z0-9_]+)%/g, (_, key: string) =>
    item.values[key]?.length ? format(value(item, key)) : '—').replace(/%%/g, '%')
  const sections = description.split(/<h1>(.*?)<\/h1>/gi)
  const result: { title: string; text: string }[] = []
  if (plainText(sections[0])) result.push({ title: 'Effect', text: plainText(sections[0]) })
  for (let i = 1; i < sections.length; i += 2) result.push({ title: plainText(sections[i]), text: plainText(sections[i + 1] ?? '') })
  return result
}
