import { useState } from 'react'
import GameIcon, { CategoryIcon } from './GameIcon'
import { categories, categoryNames, investment, purchase, plannedSkills } from './model'
import type { Category, Dataset, Hero, Item, Plan, timeline } from './model'

type Checkpoint = ReturnType<typeof timeline>['final']
const fmt = (n: number) => n.toLocaleString()

export default function ItemShop({ data, hero, plan, final, onBuy, onDetails }: {
  data: Dataset; hero: Hero; plan: Plan; final: Checkpoint
  onBuy: (item: Item) => void; onDetails: (item: Item) => void
}) {
  const [category, setCategory] = useState<Category | 'all'>('weapon')
  const [search, setSearch] = useState('')
  const [tier, setTier] = useState('all')
  const visible = data.items.filter(i => (category === 'all' || category === i.category)
    && (tier === 'all' || i.tier === Number(tier)) && i.name.toLowerCase().includes(search.toLowerCase()))

  return <section className="dl-panel dl-shop" aria-labelledby="dl-shop-title">
    <div className="dl-section-heading"><div><p className="dl-eyebrow">Choose your next purchase</p><h2 id="dl-shop-title">Curiosity shop</h2></div><span className="dl-shop-count">{visible.length} items</span></div>
    <div className="dl-category-tabs" role="group" aria-label="Item category">
      {categories.map(cat => <button key={cat} className={`dl-${cat}`} aria-pressed={category === cat} onClick={() => setCategory(cat)}><CategoryIcon category={cat} />{categoryNames[cat]}</button>)}
      <button aria-pressed={category === 'all'} onClick={() => setCategory('all')}>All</button>
    </div>
    <div className="dl-shop-tools"><label className="dl-search"><span className="dl-sr-only">Search all items</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></svg><input type="search" placeholder="Search all items…" value={search} onChange={e => { setSearch(e.target.value); setCategory('all') }} /></label>
      <select aria-label="Item tier" value={tier} onChange={e => setTier(e.target.value)}><option value="all">All tiers</option>{[1, 2, 3, 4].map(t => <option key={t} value={t}>Tier {t}</option>)}</select></div>
    <p className="dl-shop-hint">Click an item to add it. <strong>Level & AP</strong> preview your next purchase.</p>
    <div className="dl-shop-list">{[1, 2, 3, 4].map(t => {
      const items = visible.filter(i => i.tier === t)
      if (!items.length) return null
      return <section className="dl-shop-tier" key={t} aria-label={`Tier ${t} items`}><h3><b>{fmt(items[0].cost)} <span>souls</span></b><span>Tier {t}</span></h3>
        <div className="dl-shop-grid">{items.map(item => {
          const quote = purchase(item, final.owned, data)
          const souls = final.souls + Math.max(0, quote.cost - final.wallet)
          const preview = plannedSkills(hero, souls, plan, data.rules.upgradeCosts)
          const level = hero.levels.filter(l => l.souls <= souls).at(-1)!.level
          const bonuses = investment(hero, [...final.owned.filter(k => !quote.consumed.includes(k)), item.key], data)
          const newTiers = preview.events.slice(final.skills.events.length)
          const bonus = bonuses[item.category].bonus > final.investment[item.category].bonus
          const spike = newTiers.map(a => `${hero.abilities[a.slot].name} ${a.kind === 'unlock' ? 'unlock' : `T${a.tier}`}`).join(', ')
          const disabled = !!quote.error || plan.steps.length >= 100
          return <article className={`dl-item-card dl-${item.category} ${disabled ? 'dl-item-owned' : ''}`} key={item.key}>
            <button className="dl-buy" disabled={disabled} onClick={() => onBuy(item)} aria-label={`Buy ${item.name}`} title={quote.error ?? `${fmt(quote.cost)} souls${quote.consumed.length ? ' after components' : ''} · ${fmt(souls)} earned · Level ${level} · ${preview.remaining} AP unspent${spike ? `\nUnlocks ${spike}` : ''}${bonus ? '\nIncreases category purchase bonus' : ''}`}>
              <span className="dl-item-art"><GameIcon kind="items" id={item.key} name={item.name} />{quote.consumed.length > 0 && <span className="dl-item-upgrade">↑ Upgrade</span>}</span>
              <strong>{item.name}</strong><span className="dl-item-price">{quote.error ? final.owned.includes(item.key) ? '✓ Owned' : 'Unavailable' : fmt(quote.cost)}</span>
              <span className={`dl-item-preview ${newTiers.length ? 'dl-item-spike' : ''}`}>{quote.error ? 'See details' : <>L{level} <span>·</span> {preview.remaining} AP {newTiers.length ? '◆' : bonus ? '↑' : ''}</>}</span>
            </button>
            <button className="dl-item-info" aria-label={`Details for ${item.name}`} onClick={() => onDetails(item)}>i</button>
          </article>
        })}</div>
      </section>
    })}{!visible.length && <p className="dl-empty">No matching items.</p>}</div>
    <div className="dl-shop-key"><span>◆ Ability milestone reached</span><span>↑ Purchase bonus reached</span><span>Purchases add to the end of your build.</span></div>
  </section>
}
