import { useEffect, useRef } from 'react'
import { itemBuffName, itemLimitation, itemNote, itemState, value } from './model'
import type { Hero, Item, Settings } from './model'
import { itemAbilities, itemStats } from './itemPresentation'
import type { BurstPurchase } from './burst'
import { upgradeBuffs } from './upgradeBuffs'

export function ItemDetails({ item, hero, settings, burst, onClose }: { item: Item; hero: Hero; settings: Settings; burst?: BurstPurchase; onClose: () => void }) {
  const card = useRef<HTMLDivElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const stats = itemStats(item, hero)
  const abilities = itemAbilities(item)
  const state = itemState(item, settings)
  const buffName = itemBuffName(item)
  const lightningCooldown = ['maelstrom', 'mjollnir'].includes(item.key) ? value(item, 'chain_cooldown') : 0
  const echoCooldown = item.key === 'echo_sabre' ? value(item, 'AbilityCooldown') : item.key === 'harpoon' ? value(item, 'passive_cooldown') : 0
  const bashCooldown = ['basher', 'abyssal_blade'].includes(item.key) ? value(item, 'bash_cooldown') : 0

  useEffect(() => {
    const element = card.current
    if (!element) return
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    element.showPopover()
    closeButton.current?.focus({ preventScroll: true })
    return () => { element.hidePopover() }
  }, [])

  function close() {
    if (opener.current?.isConnected) opener.current.focus({ preventScroll: true })
    onClose()
  }

  return <div ref={card} popover="auto" role="dialog" aria-label="Item details" className="dota-item-detail"
    onToggle={event => { if (event.newState === 'closed') onClose() }}
    onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close() } }}>
    <div className="dota-section-title"><h3>{item.name}</h3><button ref={closeButton} type="button" aria-label="Close item details" onClick={close}>×</button></div>
    <p className="dota-gold">{item.cost.toLocaleString()} gold</p>
    <section aria-label="Item stats"><h4>Item stats</h4>{stats.length ? <dl>{stats.map(stat => <div key={stat.key}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}</dl> : <p>No passive stat bonuses.</p>}</section>
    {item.key === 'desolator' && <p className="dota-item-selection">Selected Soul Stealer bonus: +{state.desolatorDamage} damage</p>}
    {upgradeBuffs(hero, item.key, settings).map(buff => <p className="dota-item-selection" key={buff.key}>{buff.label}: {buff.locked ? 'not unlocked at this level' : buff.active ? 'on' : 'off'}. Applies only with the upgrade; shared with hero controls. {buff.note}</p>)}
    {buffName && <p className="dota-item-selection">{buffName}: {state.active ? 'on' : 'off'} in this comparison. {item.key.startsWith('dagon') ? 'When enabled, fires at the start of the burst and again when its cooldown allows. Does not add sustained right-click DPS.' : 'When enabled, DPS assumes the buff stays active; cooldown downtime is excluded.'}</p>}
    {burst && <section className="dota-item-ability" aria-label="Burst purchase comparison"><h4>Burst with this purchase</h4>{burst.burstDelta === null ? <p>{burst.burst.warnings.join(' ') || 'Fix the current burst scenario to resume comparisons.'}</p> : <dl><div><dt>Total burst damage</dt><dd>{burst.burst.total.toFixed(1)}</dd></div><div><dt>Extra burst damage</dt><dd>{burst.burstDelta.toFixed(1)}</dd></div><div><dt>Extra burst / 1,000 gold</dt><dd>{Number.isFinite(burst.burstEfficiency) ? burst.burstEfficiency!.toFixed(1) : 'Free'}</dd></div></dl>}</section>}
    {abilities.map(ability => <section className="dota-item-ability" key={`${ability.title}:${ability.text}`}><h4>{ability.title}</h4><p>{ability.text}</p></section>)}
    {lightningCooldown > 0 && <section className="dota-item-ability" aria-label="Chain Lightning timing">
      <h4>Chain Lightning timing</h4>
      <dl><div><dt>Internal proc cooldown</dt><dd>{lightningCooldown}s</dd></div><div><dt>Proc chance on eligible attacks</dt><dd>{value(item, 'chain_chance')}%</dd></div></dl>
      <p>Only successful lightning procs start this cooldown. Cooldown reduction does not shorten it, and it does not block Pierce from MKB, Javelin, or Bloodthorn.</p>
      <p>Above {(1 / lightningCooldown).toLocaleString(undefined, { maximumFractionDigits: 2 })} attacks per second, some attacks fall inside the cooldown and cannot trigger lightning. Sustained DPS accounts for this with evenly spaced attacks; clustered attacks and affected burst timing remain unverified.</p>
    </section>}
    {echoCooldown > 0 && <section className="dota-item-ability" aria-label="Echo Strike timing">
      <h4>Echo Strike timing</h4>
      <dl><div><dt>Base passive cooldown</dt><dd>{echoCooldown}s</dd></div></dl>
      <p>Grants temporary attack speed for the next regular melee attack. The second attack is not an instant bonus hit. Only the triggering attack applies the slow.</p>
      <p>{item.key === 'harpoon' ? 'This internal cooldown is separate from Draw Forth. Cooldown reduction and cooldown resets do not affect Echo Strike.' : 'Echo Strike uses the item cooldown and is affected by cooldown reduction.'}</p>
      {hero.key === 'marci' && <p>During Unleash, faster attacks still belong to the flurry. The final-strike and recovery interaction needs timing validation; the calculator includes passive stats but leaves Echo Strike unmodeled.</p>}
    </section>}
    {bashCooldown > 0 && <section className="dota-item-ability" aria-label="Bash timing">
      <h4>Bash timing</h4>
      <dl><div><dt>Base passive cooldown</dt><dd>{bashCooldown}s</dd></div><div><dt>Proc chance on eligible attacks</dt><dd>{value(item, hero.ranged ? 'bash_chance_ranged' : 'bash_chance_melee')}%</dd></div></dl>
      <p>{item.key === 'abyssal_blade' ? 'Bash uses an internal cooldown unaffected by cooldown reduction. Casting Overwhelm also starts the Bash cooldown.' : 'Bash uses the item cooldown and is affected by cooldown reduction.'} Attacks during the cooldown cannot trigger another Bash. Bash damage and timing remain unmodeled.</p>
    </section>}
    {(value(item, 'AbilityCooldown') > 0 || value(item, 'AbilityManaCost') > 0) && <dl aria-label="Ability costs">
      {value(item, 'AbilityCooldown') > 0 && <div><dt>Cooldown</dt><dd>{value(item, 'AbilityCooldown')}s</dd></div>}
      {value(item, 'AbilityManaCost') > 0 && <div><dt>Mana cost</dt><dd>{value(item, 'AbilityManaCost')}</dd></div>}
    </dl>}
    <section className="dota-item-ability"><h4>Calculator coverage</h4><p>{itemLimitation(item, hero, settings) ?? itemNote(item)}</p></section>
    <a href={`https://www.dota2.com/datafeed/itemdata?language=english&item_id=${item.id}`} target="_blank" rel="noreferrer">Valve item data ↗</a>
  </div>
}
