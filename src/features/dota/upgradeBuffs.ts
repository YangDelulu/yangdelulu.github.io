import { heroControls } from './heroEngine'
import type { Hero, Settings } from './model'

export function upgradeBuffs(hero: Hero, itemKey: string, settings: Settings) {
  const requires = itemKey === 'aghanims_shard' ? 'shard'
    : ['ultimate_scepter', 'ultimate_scepter_2'].includes(itemKey) ? 'scepter' : undefined
  if (!requires) return []
  if (hero.key === 'lina') {
    const key = requires === 'scepter' ? 'linaFlameCloak' : 'linaSupercharge'
    return [{ key, label: requires === 'scepter' ? 'Flame Cloak' : 'Laguna supercharge',
      active: settings[key], locked: requires === 'shard' && settings.level < 6,
      note: requires === 'shard' ? 'Starting/held supercharge; casting Laguna during burst can also grant it.' : 'Flame Cloak held active.',
      update: (active: boolean): Settings => ({ ...settings, [key]: active }) }]
  }
  return heroControls(hero).filter(control => control.type === 'toggle' && control.requires === requires).map(control => ({
    key: control.key, label: control.label, active: Boolean(settings.heroState?.[control.key] ?? control.default ?? false),
    locked: settings.level < Math.max(control.min ?? 1, control.unlockLevels?.[0] ?? 1), note: control.note ?? '',
    update: (active: boolean): Settings => ({ ...settings, heroState: { ...settings.heroState, [control.key]: active } }),
  }))
}

export function defaultUpgradeSettings(hero: Hero, settings: Settings): Settings {
  let next = settings
  for (const itemKey of ['ultimate_scepter', 'aghanims_shard']) {
    for (const { key } of upgradeBuffs(hero, itemKey, next)) next = upgradeBuffs(hero, itemKey, next).find(buff => buff.key === key)!.update(true)
  }
  return next
}
