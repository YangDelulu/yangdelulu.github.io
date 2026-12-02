import { useEffect, useRef, useState } from 'react'
import PageNavigation from '../../components/PageNavigation'
import AbilityOrder from './AbilityOrder'
import AbilityDetails from './AbilityDetails'
import EggPopDialog from './EggPopDialog'
import BuildSettings from './BuildSettings'
import PurchaseTimeline from './PurchaseTimeline'
import ItemShop from './ItemShop'
import GameIcon, { CategoryIcon } from './GameIcon'
import snapshot from '../../data/deadlock.json'
import updateStatus from '../../data/game-update-status.json'
import { abilityValues, categories, categoryNames, description, eggKey, trophyIncomeNote, heroStats, newPlan, parsePlan, purchase, plannedSkills, editAbilityOrder, editablePlan, timeline, previewAtSouls } from './model'
import type { Dataset, Item, Plan, Step } from './model'
import './DeadlockPlanner.css'

const data = snapshot as unknown as Dataset
const storageKey = 'deadlock-breakpoints-v1'
const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 })
function load() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { plan: saved ? editablePlan(parsePlan(JSON.parse(saved), data), data) : editAbilityOrder(newPlan(data), []), message: '' }
  } catch {
    return { plan: editAbilityOrder(newPlan(data), []), message: 'The saved build could not be loaded with this snapshot. A new build has been started.' }
  }
}

export default function DeadlockPlanner() {
  const [loaded] = useState(load)
  const [plan, setPlan] = useState<Plan>(loaded.plan)
  const [message, setMessage] = useState(loaded.message)
  const [canSave, setCanSave] = useState(true)
  const [previewSouls, setPreviewSouls] = useState<number | null>(null)
  const [selected, setSelected] = useState<number | null>(null)
  const [mobilePane, setMobilePane] = useState('shop')
  const [detail, setDetail] = useState<Item | null>(null)
  const [heroDetail, setHeroDetail] = useState(false)
  const [abilityDetail, setAbilityDetail] = useState<number | null>(null)
  const [eggPop, setEggPop] = useState<number | null>(null)
  const detailsDialog = useRef<HTMLDialogElement>(null)
  const heroDialog = useRef<HTMLDialogElement>(null)
  const result = timeline(plan, data)
  const { hero } = result
  const preview = Math.min(previewSouls ?? result.final.souls, result.final.souls)
  const checkpoint = selected === null ? previewAtSouls(plan, data, preview, result) : selected < 0 ? result.initial : result.rows[selected] ?? result.final
  const timelineSelection = selected ?? (previewSouls === null ? null : result.rows.filter(row => row.souls <= preview).at(-1)?.index ?? -1)
  const totals = heroStats(hero, checkpoint, data)
  const allSkills = plannedSkills(hero, hero.levels.at(-1)!.souls, plan, data.rules.upgradeCosts)

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(plan)) }
    catch { setCanSave(false) }
  }, [plan])
  useEffect(() => {
    const dialog = detailsDialog.current
    if (detail && dialog && !dialog.open) dialog.showModal()
  }, [detail])

  useEffect(() => {
    if (heroDetail && heroDialog.current && !heroDialog.current.open) heroDialog.current.showModal()
  }, [heroDetail])

  function update(next: Plan) {
    const normalized = editablePlan(next, data)
    const nextTimeline = timeline(normalized, data)
    setPreviewSouls(current => current === null || current >= nextTimeline.final.souls ? null : previewAtSouls(normalized, data, current, nextTimeline).souls)
    setPlan(normalized); setSelected(null)
  }
  function selectCheckpoint(index: number) {
    const souls = index < 0 ? 0 : result.rows[index].souls
    setPreviewSouls(souls >= result.final.souls ? null : souls)
    setSelected(index)
  }
  function scrubSouls(value: number) {
    setPreviewSouls(value >= result.final.souls ? null : previewAtSouls(plan, data, value, result).souls)
    setSelected(null)
  }
  function append(step: Step) {
    if (plan.steps.length >= 100) { setMessage('This build has reached the 100-step limit.'); return }
    update({ ...plan, steps: [...plan.steps, step] }); setMessage('')
  }
  function addSkill(slot: number) {
    const order = plan.abilityOrder ?? []
    if (order.filter(s => s === slot).length >= 4 || (slot === 3 && ![0, 1, 2].every(s => order.includes(s)))) return
    update(editAbilityOrder(plan, [...order, slot]))
  }
  return <main className={`tool-page dl-page dl-mobile-${mobilePane}`}>
    <PageNavigation section="Deadlock / Breakpoints" />
    <header className="dl-header">
      <div><p className="dl-eyebrow">Deadlock</p><h1>Breakpoint planner<span className="dl-beta">Standard mode</span></h1><p>Line up your purchases with your next ability spike.</p><p className="dl-snapshot">Snapshot <time dateTime={data.source.retrievedAt}>{data.source.retrievedAt.slice(0, 10)}</time> UTC{updateStatus.deadlock && <> · {updateStatus.deadlock}</>}</p></div>
      <div className="dl-actions"><span className="dl-autosave">{canSave ? '● Saved locally' : 'Browser saving unavailable'}</span><button disabled={!plan.steps.length && !plan.abilityOrder?.length} onClick={() => update(editAbilityOrder({ ...newPlan(data), hero: plan.hero }, []))}>Reset</button></div>
    </header>
    {message && <p className="dl-notice" role="status">{message}</p>}
    {plan.revision !== data.source.revision && <p className="dl-notice" role="status">This build uses an older snapshot. Review its recalculated purchases and skills. <button onClick={() => update({ ...plan, revision: data.source.revision })}>Accept this snapshot</button></p>}

    <section className="dl-panel dl-status" aria-label="Progress at selected purchase">
      <div className="dl-status-main">
        <div className="dl-hero"><button className="dl-portrait" aria-label={`${hero.name} stats and inventory`} onClick={() => setHeroDetail(true)}><GameIcon kind="heroes" id={hero.key} name={hero.name} eager /><span>L{checkpoint.progression.level}</span></button><div><label className="dl-eyebrow" htmlFor="dl-hero-select">Choose hero</label><select id="dl-hero-select" value={plan.hero} onChange={e => update(editAbilityOrder({ ...plan, hero: e.target.value }, []))}>{data.heroes.map(h => <option key={h.key} value={h.key}>{h.name}</option>)}</select><small>{checkpoint.progression.boons} stat boons</small><button className="dl-text-button dl-hero-details-link" onClick={() => setHeroDetail(true)}>Stats & inventory ↗</button></div></div>
        <div className="dl-status-progress">
          <div className="dl-checkpoint-heading"><span>{selected === null ? previewSouls === null ? 'End of build' : `Preview · ${fmt(preview)} souls` : selected === -1 ? 'Starting state' : `After step ${selected + 1}`}</span><button className="dl-text-button" aria-label="Jump to end" onClick={() => { setSelected(null); setPreviewSouls(null) }} disabled={selected === null && previewSouls === null}>Jump to end →</button></div>
          <div className="dl-metrics" aria-live="polite">
            <div className="dl-soul-scrubber"><label htmlFor="dl-soul-preview">Souls earned</label><strong className="dl-souls" data-testid="souls-earned">{fmt(checkpoint.souls)}</strong><input id="dl-soul-preview" type="range" min="0" max={result.final.souls} step="1" value={checkpoint.souls} disabled={result.final.souls === 0} onChange={event => scrubSouls(Number(event.target.value))} onKeyDown={event => {
              const jump = result.rows.find(row => row.hatch && row.trigger.souls === checkpoint.souls && row.souls > checkpoint.souls)
              if (jump && ['ArrowRight', 'ArrowUp'].includes(event.key)) { event.preventDefault(); scrubSouls(jump.souls) }
            }} aria-label="Souls earned preview" aria-valuetext={`${fmt(checkpoint.souls)} of ${fmt(result.final.souls)} souls`} /><small>0 <span>{fmt(result.final.souls)}</span></small></div>
            <div><span>Level</span><strong>{checkpoint.progression.level}</strong></div>
            <div className={checkpoint.skills.remaining ? 'dl-unspent' : ''}><span>AP left</span><strong data-testid="unspent-ap">{checkpoint.skills.remaining}</strong><small>{checkpoint.skills.spent} / {checkpoint.progression.ap} used</small></div>
            <div><span>Wallet</span><strong>{fmt(checkpoint.wallet)}</strong></div>
          </div>
          <div className="dl-point-bar" role="img" aria-label={`Ability points: ${checkpoint.skills.spent} allocated, ${checkpoint.skills.remaining} unspent, ${32 - checkpoint.progression.ap} not yet earned`}>{Array.from({ length: 32 }, (_, i) => <span key={i} className={i < checkpoint.skills.spent ? 'dl-point-spent' : i < checkpoint.progression.ap ? 'dl-point-banked' : ''} />)}</div>
          <p className="dl-next"><span className="dl-next-level">{checkpoint.progression.next ? <><b>{fmt(checkpoint.progression.next.souls - checkpoint.souls)}</b> souls to <b>level {checkpoint.progression.next.level}</b> · {checkpoint.progression.next.ap ? `+${checkpoint.progression.next.ap} AP` : 'ability unlock'}</> : 'All soul levels reached.'}</span><span className="dl-point-key">Gold pips = unspent points</span></p>
        </div>
      </div>
      <div className="dl-levels" aria-label="Soul level milestones">{hero.levels.map(l => <span key={l.level} className={`${l.souls <= checkpoint.souls ? 'dl-level-earned' : ''} ${l.level === checkpoint.progression.level ? 'dl-level-current' : ''}`} title={`Level ${l.level}: ${fmt(l.souls)} souls · ${l.ap ? '+' + l.ap + ' AP' : 'ability unlock'}`}>{l.level}</span>)}</div>
      <div className="dl-investment" aria-label="Purchase bonuses">{categories.map(cat => {
        const value = checkpoint.investment[cat], thresholds = hero.bonuses[cat]
        return <div className={`dl-investment-row dl-${cat}`} key={cat}><CategoryIcon category={cat} /><div><div className="dl-investment-title"><span>{categoryNames[cat]}</span><strong>+{fmt(value.bonus)}{cat === 'spirit' ? '' : '%'}</strong><small>{cat === 'weapon' ? 'weapon damage' : cat === 'vitality' ? 'base health' : 'spirit power'}</small></div><progress aria-label={`${categoryNames[cat]} investment`} value={value.amount} max={thresholds.at(-1)!.souls} /><small>{fmt(value.amount)} invested {value.next ? <span>· {fmt(value.next.souls - value.amount)} to +{value.next.bonus}{cat === 'spirit' ? '' : '%'}</span> : '· Max bonus'}</small></div></div>
      })}</div>
      <div className="dl-preview-stats" aria-label="Hero stats at preview souls"><div><span>Health</span><strong data-testid="preview-health">{fmt(totals.health)}</strong></div><div><span>Spirit power</span><strong data-testid="preview-spirit">{fmt(totals.spirit)}</strong></div><div><span>Bullet / pellet</span><strong>{fmt(totals.bullet)}</strong></div><div><span>Ammo</span><strong>{totals.ammo}</strong></div></div>
    </section>

    <div className="dl-mobile-nav" role="group" aria-label="Planner view"><button aria-pressed={mobilePane === 'shop'} onClick={() => setMobilePane('shop')}>Shop</button><button aria-pressed={mobilePane === 'plan'} onClick={() => setMobilePane('plan')}>Ability & purchase plan <span>{plan.steps.length}</span></button></div>
    <div className="dl-layout">
      <div className="dl-planning">
        <AbilityOrder hero={hero} plan={plan} skills={checkpoint.skills} fullSkills={allSkills} costs={data.rules.upgradeCosts} onAdd={addSkill} onUndo={index => update(editAbilityOrder(plan, plan.abilityOrder!.slice(0, index)))} onInspect={setAbilityDetail} />
        <PurchaseTimeline data={data} plan={plan} result={result} allSkills={allSkills} selected={timelineSelection} onSelect={selectCheckpoint} onUpdate={update} onShop={() => setMobilePane('shop')} onEggPop={setEggPop} />
      </div>
      <ItemShop data={data} hero={hero} plan={plan} final={result.final} onBuy={item => append({ kind: 'buy', item: item.key, atSouls: 0 })} onDetails={setDetail} />
    </div>

    <BuildSettings plan={plan} onUpdate={update} />
    <dialog ref={heroDialog} className="dl-dialog dl-stats dl-hero-dialog" aria-label={`${hero.name} stats and inventory`} onCancel={() => setHeroDetail(false)} onClose={() => setHeroDetail(false)}><div className="dl-section-heading"><div><p className="dl-eyebrow">At {fmt(checkpoint.souls)} earned souls</p><h2>{hero.name} · Hero stats</h2></div><button autoFocus aria-label="Close hero details" onClick={() => { heroDialog.current?.close(); setHeroDetail(false) }}>×</button></div>
      <div className="dl-growth"><p>Per stat boon: +{fmt(hero.growth.MODIFIER_VALUE_BASE_HEALTH_FROM_LEVEL ?? 0)} base health · +{fmt(hero.growth.MODIFIER_VALUE_BASE_BULLET_DAMAGE_FROM_LEVEL ?? 0)} base bullet damage · +{fmt(hero.growth.MODIFIER_VALUE_TECH_POWER ?? 0)} spirit.</p>{totals.scaling.length ? <p>Hero-specific scaling: {totals.scaling.map(s => `${s.label} +${fmt(s.value)} (${s.coefficient} × spirit)`).join(' · ')}</p> : <p>No additional spirit-to-character stat scaling in this hero’s data.</p>}</div>
      <details open><summary>Owned items · {checkpoint.owned.length} / {data.rules.maxItems}</summary><div className="dl-inventory">{checkpoint.owned.map(k => {
        const item = data.items.find(i => i.key === k)!
        return <div key={k} className={`dl-${item.category}`}><button onClick={() => setDetail(item)}><GameIcon kind="items" id={item.key} name={item.name} /><span>{item.name}</span></button><button disabled={selected !== null || previewSouls !== null || plan.steps.length >= 100} onClick={() => { if (k === eggKey) { heroDialog.current?.close(); setHeroDetail(false); setEggPop(-1) } else append({ kind: 'sell', item: k, atSouls: 0 }) }}>{k === eggKey ? 'Plan egg pop' : `Sell · ${fmt(Math.floor(item.cost * data.rules.sellRefund))}`}</button></div>
      })}{!checkpoint.owned.length && <p>No items owned yet.</p>}</div></details>
      <details><summary>Purchase bonus thresholds</summary><p className="dl-footnote">Totals use the full value of currently owned items. Upgrades replace components; selling removes their investment. Each threshold is the total bonus.</p><div className="dl-bonus-tables">{categories.map(cat => <div className={`dl-${cat}`} key={cat}><h3>{categoryNames[cat]}</h3><div className="dl-thresholds">{hero.bonuses[cat].map(r => <span className={r.souls <= checkpoint.investment[cat].amount ? 'dl-earned' : ''} key={r.souls}>{fmt(r.souls)} → +{r.bonus}{cat !== 'spirit' && '%'}</span>)}</div></div>)}</div></details>
      <details><summary>Always-on item bonuses</summary><div className="dl-passives">{totals.passiveRows.map((p, i) => <p key={i}><span>{p.item} · {p.label}</span><strong>{fmt(p.value)}{p.unit}</strong></p>)}</div><p className="dl-footnote">Source-listed bonuses, before stacking rules. Only applicable stats contribute to the health, spirit, bullet and ammo totals above. Conditional passives, imbues and actives require their triggers and are not included.</p></details>
      <details><summary>Ability values and spirit scaling</summary><p className="dl-footnote">Values are individual properties, before target defenses and healing amplification. Linear scaling and additive tier bonuses are calculated. Other scaling types show their source base with a review label; these are not full damage simulations.</p><div className="dl-property-grid">{hero.abilities.map((a, slot) => <div key={a.key}><h3>{a.name} · T{checkpoint.skills.ranks[slot]}</h3>{abilityValues(a, checkpoint.skills.ranks[slot], totals.stats).filter(p => p.value !== 0 || p.base !== 0 || p.coefficient !== 0).map(p => <p key={p.key}><span>{p.label}</span><strong>{p.supported ? fmt(p.computed!) : `${p.raw} · base only`}{p.supported && p.unit}<small>{p.coefficient !== 0 && `${p.coefficient} × ${p.stat === 'ETechPower' ? 'spirit' : p.stat ?? 'stat'}`}{!p.supported && ' · scaling needs review'}</small></strong></p>)}</div>)}</div></details>
    </dialog>

    <footer className="dl-data"><p>Valve game data · {data.heroes.length} heroes · {data.items.length} items</p><p><a href={`${data.source.repository}/tree/${data.source.revision}/game/citadel/pak01_dir/scripts`} target="_blank" rel="noreferrer">Pinned game definitions ↗</a> · Artwork © Valve, via <a href="https://github.com/0xThiagoAmaral/deadlock-open-assets/tree/26717892fd7e6b78f3e75a41f3ad5eea494b456d" target="_blank" rel="noreferrer">Deadlock Open Assets ↗</a>. Builds save automatically in this browser.</p><details><summary>Calculation and update notes</summary><p>Souls earned increase through farming and configured egg pops. Egg age uses the estimated farm rate and assumes you stay alive; stored egg souls are not spendable until popped. Opening wallet and sale refunds do not grant XP. Selling never removes levels. Ability unlocks and AP use separate source tables. The ultimate is the fourth unlock. Owned item value drives category bonuses, using this hero’s exact threshold table without interpolation.</p><p>The bundled snapshot works without an API. Automatic updates use the latest validated snapshot. Formula changes require review before publication. The page does not silently change patches while you plan. Hero buffs, item procs, permanent pickups, enhanced/corrupted items and imbued abilities are outside these baseline stat estimates.</p></details></footer>
    <dialog ref={detailsDialog} className="dl-dialog" onCancel={() => setDetail(null)} onClose={() => setDetail(null)}>{detail && <><div className="dl-section-heading"><div className="dl-dialog-title"><GameIcon kind="items" id={detail.key} name={detail.name} eager /><h2>{detail.name}</h2></div><button autoFocus aria-label="Close item details" onClick={() => { detailsDialog.current?.close(); setDetail(null) }}>×</button></div><p className={`dl-${detail.category}`}>{categoryNames[detail.category]} · Tier {detail.tier} · {fmt(detail.cost)} total souls</p><p>{description(detail.description, detail)}</p>{detail.activeDescription && <p>{description(detail.activeDescription, detail)}</p>}{detail.key === 'upgrade_trophy_collector' && <p className="dl-income-note">{trophyIncomeNote(data)}</p>}{detail.key === eggKey && <p className="dl-income-note">Plan a draggable egg pop from the timeline after buying this item. Its age and payout use your estimated farm rate; popping removes its investment bonus. Random permanent buffs are excluded from stat totals.</p>}{detail.components.length > 0 && <p>Components: {detail.components.map(k => data.items.find(i => i.key === k)!.name).join(', ')}. Owned component value is deducted from the price.</p>}<h3>Always-on bonuses</h3>{Object.entries(detail.stats).map(([key, p]) => <p className="dl-detail-stat" key={key}><span>{p.label}</span><strong>{p.raw}{p.unit}</strong></p>)}<details><summary>All source properties</summary>{Object.entries(detail.properties).filter(([, p]) => p.value !== 0 && p.value !== null).map(([key, p]) => <p className="dl-detail-stat" key={key}><span>{p.label}</span><strong>{p.raw}{p.unit}</strong></p>)}</details><button onClick={() => { const quote = purchase(detail, result.final.owned, data); if (!quote.error) { append({ kind: 'buy', item: detail.key, atSouls: 0 }); detailsDialog.current?.close(); setDetail(null) } }} disabled={!!purchase(detail, result.final.owned, data).error || plan.steps.length >= 100}>Buy · {fmt(purchase(detail, result.final.owned, data).cost)}</button></>}</dialog>
    {eggPop !== null && <EggPopDialog data={data} plan={plan} index={eggPop} onApply={update} onClose={() => setEggPop(null)} />}
    {abilityDetail !== null && <AbilityDetails ability={hero.abilities[abilityDetail]} slot={abilityDetail} rank={checkpoint.skills.ranks[abilityDetail]} count={plan.skillOrder.filter(s => s === abilityDetail).length} costs={data.rules.upgradeCosts} unlocked={checkpoint.skills.unlocked[abilityDetail]} plannedUnlocked={plan.abilityOrder!.includes(abilityDetail)} canUnlock={abilityDetail !== 3 || [0, 1, 2].every(s => plan.abilityOrder!.includes(s))} targets={allSkills.events.filter(a => a.slot === abilityDetail)} stats={totals.stats} onQueue={() => addSkill(abilityDetail)} onClose={() => setAbilityDetail(null)} />}
  </main>
}
