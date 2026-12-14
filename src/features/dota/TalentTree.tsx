import { useMemo } from 'react'
import { calculate } from './model'
import type { Hero, Item, Settings } from './model'
import type { BurstSettings } from './burst'
import { talentLevel } from './heroEngine'
import { talentLabel } from './heroPresentation'
import { heroSpells } from './spells'
import { secondTalentLevel, selectTalent, setTalent, talentSelected } from './talentSelection'

export function TalentTree({ hero, settings, burst, inventory, onChange }: {
  hero: Hero; settings: Settings; burst: BurstSettings; inventory: Item[]
  onChange: (next: { settings: Settings; burst: BurstSettings }) => void
}) {
  const relevant = useMemo(() => new Set(hero.talents.filter(talent => {
    if (hero.key === 'lina') return talent.key !== 'special_bonus_unique_lina_4'
    if (heroSpells[hero.key]?.some(spec => spec.packets && hero.abilities.find(a => a.key === spec.key) && Object.values(hero.abilities.find(a => a.key === spec.key)!.bonuses).some(bonuses => bonuses?.some(b => b.name === talent.key)))) return true
    if (talent.key === 'special_bonus_unique_bex_madness_magic_resist_debuff_per_stack') return (Number(settings.heroState?.madness) || 0) > 0
    if (hero.key === 'windrunner') return talent.key === 'special_bonus_unique_windranger_8'
    const probe = { ...settings, level: Math.max(settings.level, talentLevel(hero, talent.key)) }
    const off = calculate(hero, inventory, setTalent(hero, probe, burst, talent.key, false).settings)
    const on = calculate(hero, inventory, setTalent(hero, probe, burst, talent.key, true).settings)
    return Math.abs(on.dps - off.dps) > 1e-9 || on.warnings.join() !== off.warnings.join()
  }).map(talent => talent.key)), [hero, settings, burst, inventory])

  return <section className="dota-talent-tree" aria-label="Talent tree">
    <div className="dota-section-title"><h2>Talents</h2><span>Choose a side</span></div>
    <div className="dota-talent-branches">{[25, 20, 15, 10].map(tier => {
      // Valve lists each tier right first, then left.
      const pair = hero.talents.filter(talent => talentLevel(hero, talent.key) === tier).slice().reverse()
      return <div className="dota-talent-tier" role="group" aria-label={`Level ${tier} talents`} key={tier}>
        {pair.map((talent, side) => {
          const selected = talentSelected(hero, settings, burst, talent.key) && settings.level >= tier
          const locked = settings.level < tier
          const label = talentLabel(hero, talent.key)
          const note = !relevant.has(talent.key) ? 'No modeled damage change in this setup.' : 'Affects modeled attacks or burst when its skill is active.'
          return <button type="button" key={talent.key} className={`dota-talent${side === 0 ? ' dota-talent--left' : ' dota-talent--right'}${!relevant.has(talent.key) ? ' dota-talent--muted' : ''}`}
            disabled={locked} aria-pressed={selected} aria-label={`Level ${tier}: ${label}`}
            title={`${label}. ${locked ? `Unlocks at level ${tier}. ` : ''}${note} Both sides available at level ${secondTalentLevel(tier)}.`}
            onClick={() => onChange(selectTalent(hero, settings, burst, talent.key, !selected))}>
            <span>{label}</span>{selected && <b aria-hidden="true">✓</b>}
          </button>
        })}
        <span className={`dota-talent-level${settings.level >= tier ? ' dota-talent-level--unlocked' : ''}`} aria-hidden="true">{tier}</span>
      </div>
    })}</div>
    <p>Dimmed talents have no modeled damage effect in this setup. Both sides unlock at levels 27–30.</p>
  </section>
}
