import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import PageNavigation from '../../components/PageNavigation'
import snapshot from '../../data/dota.json'
import updateStatus from '../../data/game-update-status.json'
import { abilityValue, basicRankLimit, calculate, defaults, equipItem, itemBuffName, itemState, itemLimitation, rankPurchases, talentBonus, ultimateRankLimit, value } from './model'
import type { Item, ItemState, Purchase, Settings } from './model'
import { defaultUpgradeSettings } from './upgradeBuffs'
import { UpgradeControls } from './UpgradeControls'
import { ItemControls, ItemIcon } from './ItemControls'
import { ItemDetails } from './ItemDetails'
import { HeroControls } from './HeroControls'
import { TalentTree } from './TalentTree'
import { normalizeTalentChoices } from './talentSelection'
import { heroAttributePointLimit, heroAutomaticAttributePoints, heroSpentAttributePoints } from './attributeSkills'
import { recommendedTarget, targetHealth, targetMana } from './target'
import type { TargetDefenses } from './target'
import { burstDefaults, calculateBurst, compareBurstPurchases, linaRanks } from './burst'
import type { BurstSettings } from './burst'
import { BurstControls } from './BurstControls'
import { HeroBurstControls } from './HeroBurstControls'
import { resolveSpellBuild } from './spellBuild'
import { archivedPatch, availableHeroes, rebaseInventory, resolveHeroData, type CalculationData } from './calculationData'
import { computeRightClickWindow } from './buffTiming'
import { combatRules } from './combatRules'
import './DotaCalculator.css'

const siteData = snapshot as unknown as CalculationData
const patchChoices = [...new Set([siteData.patch, ...Object.values(siteData.compatibility?.versions ?? {}).map(data => data.patch)])]
const upgrades = [
  { key: 'scepterBlessing', item: 'ultimate_scepter_2', label: 'Blessing', name: 'Aghanim’s Blessing consumed' },
  { key: 'shard', item: 'aghanims_shard', label: 'Aghs Shard', name: 'Aghanim’s Shard consumed' },
  { key: 'consumedMoon', item: 'moon_shard', label: 'Moon Shard', name: 'Moon Shard consumed' },
] as const
const imageRoot = 'https://cdn.cloudflare.steamstatic.com/apps/dota2/images/dota_react/'
const number = (n: number, digits = 1) => n.toLocaleString(undefined, { maximumFractionDigits: digits })
const signed = (n: number) => `${n > 0 ? '+' : ''}${number(n)}`

function GameImage({ kind, name }: { kind: 'heroes' | 'items' | 'abilities'; name: string }) {
  return <img src={`${imageRoot}${kind}/${name}.png`} alt="" loading="lazy" onError={event => { event.currentTarget.style.visibility = 'hidden' }} />
}

function Toggle({ label, checked, disabled = false, onChange }: { label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  return <label className="dota-toggle"><input type="checkbox" checked={checked && !disabled} disabled={disabled} onChange={event => onChange(event.target.checked)} /><span>{label}</span></label>
}

function NumberField({ label, value, min, max, step = 1, onChange }: { label: string; value: number; min: number; max: number; step?: number; onChange: (n: number) => void }) {
  return <label className="dota-field"><span>{label}</span><input type="number" min={min} max={max} step={step} value={value} onChange={event => {
    const next = event.target.valueAsNumber
    if (Number.isFinite(next)) onChange(Math.max(min, Math.min(max, step === 1 ? Math.floor(next) : next)))
  }} /></label>
}

export default function DotaCalculator() {
  const [params, setParams] = useSearchParams()
  const source = archivedPatch(siteData, params.get('patch') ?? '') ?? siteData
  return <Calculator key={source.patch} source={source} onPatchChange={patch => {
    const next = new URLSearchParams(params)
    if (patch === siteData.patch) next.delete('patch')
    else next.set('patch', patch)
    setParams(next)
  }} />
}

function Calculator({ source, onPatchChange }: { source: CalculationData; onPatchChange: (patch: string) => void }) {
  const heroes = useMemo(() => availableHeroes(source), [source])
  const heroData = useMemo(() => new Map(heroes.map(hero => [hero.key, resolveHeroData(source, hero.key)!])), [heroes, source])
  const [burstSettings, setBurstSettings] = useState<BurstSettings>(burstDefaults)
  const [heroKey, setHeroKey] = useState('lina')
  const [settings, setSettings] = useState<Settings>(() => defaultUpgradeSettings(heroes.find(h => h.key === 'lina')!, defaults))
  const [storedInventory, setInventory] = useState<Item[]>([])
  const [targetOverride, setTargetOverride] = useState<TargetDefenses | null>(null)
  const [healthOverride, setHealthOverride] = useState<number | null>(null)
  const [manaOverride, setManaOverride] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [tab, setTab] = useState<'ranked' | 'shop'>('ranked')
  const [sort, setSort] = useState('efficiency')
  const [message, setMessage] = useState('')
  const [inspected, setInspected] = useState<Item | null>(null)
  const data = heroData.get(heroKey) ?? heroData.get(heroes[0].key)!
  const hero = data.hero
  const items = data.items
  const equipment = items.filter(item => item.key !== 'ultimate_scepter_2')
  const inventory = useMemo(() => rebaseInventory(storedInventory, items), [storedInventory, items])
  const invested = inventory.reduce((sum, i) => sum + i.cost, 0)
  const upgradeGold = (settings.shard ? (items.find(i => i.key === 'aghanims_shard')?.cost ?? 0) : 0)
    + (settings.scepterBlessing ? (items.find(i => i.key === 'ultimate_scepter_2')?.cost ?? 0) : 0)
    + (settings.consumedMoon ? (items.find(i => i.key === 'moon_shard')?.cost ?? 0) : 0)
  const recommended = recommendedTarget(settings.level, invested + upgradeGold)
  const { armor, resistance } = targetOverride ?? recommended
  const health = healthOverride ?? recommended.health
  const mana = manaOverride ?? recommended.mana
  const calculationSettings = useMemo(() => ({ ...(hero.key === 'lina' ? settings : resolveSpellBuild(hero, settings, burstSettings, inventory).settings), armor, resistance, targetHealth: health, targetMana: mana, calculationContext: data.context }), [hero, settings, burstSettings, inventory, armor, resistance, health, mana, data.context])
  const dummyHealth = targetHealth(calculationSettings)
  const dummyMana = targetMana(calculationSettings)
  const result = useMemo(() => calculate(hero, inventory, calculationSettings), [hero, inventory, calculationSettings])
  const timingSettings = useMemo(() => hero.key === 'lina' ? { ...calculationSettings, heroState: { ...calculationSettings.heroState, lina_laguna_blade: linaRanks(hero, calculationSettings, burstSettings).ranks.lina_laguna_blade } } : calculationSettings, [hero, calculationSettings, burstSettings])
  const rightClickWindow = useMemo(() => computeRightClickWindow(hero, inventory, timingSettings, result), [hero, inventory, timingSettings, result])
  const timingContext = { hero, items: inventory, settings: timingSettings, stats: result }
  // Every proposed purchase faces the same current dummy, even in automatic mode.
  const purchases = useMemo(() => rankPurchases(hero, inventory, calculationSettings, items), [hero, inventory, calculationSettings, items])
  const burst = useMemo(() => calculateBurst(hero, inventory, calculationSettings, burstSettings), [hero, inventory, calculationSettings, burstSettings])
  const burstPurchases = useMemo(() => compareBurstPurchases(hero, inventory, calculationSettings, burstSettings, purchases), [hero, inventory, calculationSettings, burstSettings, purchases])
  const burstByItem = new Map(burstPurchases?.map(p => [p.item.key, p]))
  const set = <K extends keyof Settings>(key: K, val: Settings[K]) => setSettings(previous => ({ ...previous, [key]: val }))
  const searchText = search.trim().toLowerCase()
  const matching = (item: Item) => `${item.name} ${item.key.replaceAll('_', ' ')}`.toLowerCase().includes(searchText)
  const ranked = purchases.filter(p => matching(p.item)).sort((a, b) => {
    if (burst && sort.startsWith('burst')) {
      const field = sort === 'burst' ? 'burstDelta' : 'burstEfficiency'
      const left = burstByItem.get(a.item.key)?.[field] ?? -Infinity
      const right = burstByItem.get(b.item.key)?.[field] ?? -Infinity
      return right - left || a.item.name.localeCompare(b.item.name)
    }
    return sort === 'damage' ? b.delta - a.delta : sort === 'cost' ? a.cost - b.cost : b.efficiency - a.efficiency
  })
  const basicLimit = basicRankLimit(settings.level)
  const ultLimit = ultimateRankLimit(settings.level)
  const currentFieryRank = Math.min(settings.fierySoul, basicLimit)
  const currentFocusRank = Math.min(settings.focusFire, ultLimit)
  const focusFirePotency = combatRules(data.patch).focusFireItemPotency ?? 1
  const attributePoints = heroSpentAttributePoints(hero, settings.level, settings.attributePoints)
  const autoPoints = heroAutomaticAttributePoints(hero, settings.level)
  function updateItem(item: Item, next: ItemState, slot?: number) {
    if (slot === undefined) setSettings(previous => ({ ...previous, itemStates: { ...previous.itemStates, [item.key]: next } }))
    else setInventory(previous => previous.map((owned, index) => index === slot ? { ...owned, state: next } : owned))
  }

  function inspectItem(item: Item, slot?: number) {
    if (item.key === 'power_treads') {
      const state = itemState(item, settings)
      updateItem(item, { ...state, treads: (state.treads + 1) % 3 }, slot)
    } else setInspected(item)
  }

  function buy(purchase: Purchase) {
    setInventory(purchase.inventory)
    if (purchase.upgrade === 'shard') set('shard', true)
    setMessage(`${purchase.item.name} purchased for ${number(purchase.cost, 0)} additional gold${purchase.consumed.length ? `, using ${purchase.consumed.map(i => i.name).join(', ')}` : ''}.`)
  }

  function changeHero(key: string) {
    const nextData = heroData.get(key)!
    const nextInventory = rebaseInventory(inventory, nextData.items)
    setInventory(nextInventory)
    setInspected(null)
    setHeroKey(key)
    setBurstSettings(burstDefaults)
    setSort('efficiency')
    setSettings(previous => defaultUpgradeSettings(nextData.hero, { ...defaults, level: previous.level, armor: previous.armor, resistance: previous.resistance, targetHealthPercent: previous.targetHealthPercent, targetManaPercent: previous.targetManaPercent, replenishingMana: previous.replenishingMana, shard: previous.shard, scepterBlessing: previous.scepterBlessing, consumedMoon: previous.consumedMoon, itemStates: previous.itemStates }))
    setMessage(`Hero changed. Hero buffs and talent selections reset.${inventory.length !== nextInventory.length ? ' Items unavailable in this calculation patch were removed.' : ''}`)
  }

  return <main className="tool-page dota-page">
    <PageNavigation section="Dota 2 / Item lab" />
    <header className="dota-heading"><div><span className="dota-eyebrow">Dota 2 · Demo your next purchase</span><h1>More damage. Better gold.</h1><p>Build your hero, enable buffs, and compare the next item against a single target.</p></div><div className="dota-patch"><strong>Patch {source.patch}</strong>{source.fetchedAt && <span>Snapshot {source.fetchedAt.slice(0, 10)} UTC</span>}{source === siteData && updateStatus.dota && <span>{updateStatus.dota}</span>}{patchChoices.length > 1 && <label>Patch version <select value={source.patch} onChange={event => onPatchChange(event.target.value)}>{patchChoices.map(patch => <option key={patch}>{patch}</option>)}</select></label>}</div></header>

    <div className="dota-layout">
      <div className="dota-build">
        <section className="dota-panel dota-hero-panel" aria-label="Hero build">
          <div className="dota-portrait"><GameImage kind="heroes" name={hero.key} /><span className={`dota-attribute dota-attribute--${hero.primary}`}>{['Strength', 'Agility', 'Intelligence', 'Universal'][hero.primary]}</span></div>
          <div className="dota-hero-controls"><label className="dota-field"><span>Your hero</span><select value={hero.key} onChange={event => changeHero(event.target.value)}>{heroes.map(h => <option key={h.id} value={h.key}>{h.name}{heroData.get(h.key)?.outdated ? ` — outdated (${heroData.get(h.key)?.supportedPatch ?? 'unreviewed'})` : ''}</option>)}</select></label><NumberField label="Level" value={settings.level} min={1} max={30} onChange={level => {
            const next = normalizeTalentChoices(hero, { ...settings, level }, burstSettings)
            setSettings(next.settings); setBurstSettings(next.burst)
          }} /></div>
          <div className={`dota-data-status${data.outdated ? ' dota-data-status--outdated' : ''}`} role="status" data-testid="dota-hero-status">
            {data.outdated ? <><strong>{data.legacy ? `Outdated · legacy calculation from ${data.patch}` : 'Outdated · current patch needs review'}</strong><span>Latest patch {data.latestPatch}. {data.legacy ? 'Hero and item values use the saved compatible patch.' : 'No compatible saved calculation is available; this is a partial estimate.'}</span></> : <span>Updated for patch {data.patch}</span>}
          </div>
          <div className="dota-attributes">{['STR', 'AGI', 'INT'].map((label, index) => <div key={label} className={`dota-stat dota-stat--${index}`}><span>{label}</span><strong>{number(result.attributes[index])}</strong><small>+{hero.gains[index]} / level</small></div>)}</div>
          <dl className="dota-combat-stats"><div><dt>Attack damage</dt><dd>{number(result.attackDamage)}</dd></div><div><dt>Attack speed</dt><dd>{number(result.attackSpeed)}{result.uncappedAttackSpeed > result.attackSpeed && <small> capped</small>}</dd></div><div><dt>Attacks / second</dt><dd>{number(result.attacksPerSecond, 2)}</dd></div><div><dt>Base attack time</dt><dd>{number(result.effectiveBat, 2)}s</dd></div></dl>
          <TalentTree hero={hero} settings={settings} burst={burstSettings} inventory={inventory} onChange={next => { setSettings(next.settings); setBurstSettings(next.burst) }} />
          <div className="dota-attribute-points">
            <div className="dota-section-title"><span>Attribute bonus</span><span>+{attributePoints * 2} to each stat</span></div>
            <div className="dota-orbs" role="group" aria-label="Attribute skill points">{Array.from({ length: 7 }, (_, i) => {
              const point = i + 1
              const automatic = point <= autoPoints
              return <button key={point} type="button" className="dota-attribute-orb" aria-pressed={point <= attributePoints}
                aria-label={`Attribute point ${point}${automatic ? ' (automatic)' : ''}`}
                disabled={automatic || point > heroAttributePointLimit(hero, settings.level)}
                title={automatic ? 'Automatically allocated at this level' : `Allocate ${point} points: +${point * 2} to each attribute`}
                onClick={() => set('attributePoints', point === attributePoints ? point - 1 : point)}><span aria-hidden="true" /></button>
            })}</div>
            <p>{attributePoints} / 7 points · each orb adds +2 STR, AGI &amp; INT</p>
            <small>Fills automatically as you level. Click to allocate earlier.</small>
          </div>
        </section>

        <section className="dota-panel" aria-label="Inventory"><div className="dota-section-title"><h2>Inventory</h2><span className="dota-gold">{number(invested, 0)} gold equipped</span></div><div className="dota-inventory">{Array.from({ length: 6 }, (_, slot) => {
          const item = inventory[slot]
          if (!item) return <button key={slot} type="button" className="dota-slot" aria-label={`Empty inventory slot ${slot + 1}`} onClick={() => {
            setTab('ranked'); document.getElementById('dota-shop-search')?.focus()
          }}><b aria-hidden="true">+</b><span>Slot {slot + 1}</span></button>
          const state = itemState(item, settings)
          return <div key={slot} className="dota-slot-shell" role="group" aria-label={`Inventory slot ${slot + 1}`}>
            <button type="button" className={`dota-slot dota-slot--filled${itemBuffName(item) && state.active ? ' dota-slot--active' : ''}`}
              aria-label={item.key === 'power_treads' ? 'Cycle equipped Power Treads attribute' : `Inspect ${item.name}`}
              onClick={() => inspectItem(item, slot)}><ItemIcon item={item} state={state} /><span>{item.name}</span></button>
            <button type="button" className="dota-slot-remove" aria-label={`Remove ${item.name} from slot ${slot + 1}`} onClick={() => {
              setInventory(previous => previous.filter((_, n) => n !== slot)); setMessage(`${item.name} removed.`)
            }}>×</button>
            <div className="dota-slot-controls"><ItemControls timingContext={timingContext} item={item} state={state} compact onChange={next => updateItem(item, next, slot)} /><UpgradeControls items={inventory} stats={result} hero={hero} itemKey={item.key} settings={timingSettings} compact onChange={setSettings} /></div>
          </div>
        })}</div><div className="dota-inventory-footer"><span>× removes. Click Treads to switch.</span><button type="button" disabled={!inventory.length} onClick={() => { setInventory([]); setMessage('Inventory cleared.') }}>Clear inventory</button></div>
          <div className="dota-upgrades" role="group" aria-label="Consumed upgrades">{upgrades.map(upgrade => <div className="dota-upgrade" key={upgrade.key}><button
            className="dota-upgrade-ownership" type="button" aria-label={upgrade.name} aria-pressed={settings[upgrade.key]}
            title={`${upgrade.name}${upgrade.key === 'consumedMoon' ? ` (+${value(items.find(i => i.key === 'moon_shard')!, 'consumed_bonus')} attack speed)` : ''}: ${settings[upgrade.key] ? 'on' : 'off'}`}
            onClick={() => set(upgrade.key, !settings[upgrade.key])}>
            <GameImage kind="items" name={upgrade.item} /><span>{upgrade.label}</span><b aria-hidden="true">{settings[upgrade.key] ? '✓' : '+'}</b>
          </button><UpgradeControls items={inventory} stats={result} hero={hero} itemKey={upgrade.item} settings={timingSettings} compact onChange={setSettings} /></div>)}</div>
        </section>

        <section className="dota-panel" aria-label="External buffs"><div className="dota-section-title"><h2>External buffs</h2></div><p className="dota-muted">WIP</p></section>
      </div>

      <div className="dota-analysis">
        <div className="dota-summary">
        <section className="dota-panel dota-result" aria-label="Damage result">
          <span className="dota-eyebrow">{result.warnings.length ? 'Partial damage estimate' : 'Single-target damage'}</span>
          <div className="dota-dps"><strong data-testid="dota-dps">{number(result.dps)}</strong><span>right-click DPS</span></div>
          <p>{number(result.physical)} physical <span>+</span> {number(result.magical)} magical{result.pure > 0 && <> <span>+</span> {number(result.pure)} pure</>}</p>
          {result.hydraBurn > 0 && <p className="dota-burn-note">Includes {number(result.hydraBurn)} Miasma burn DPS · maximum HP scaling</p>}
          {result.radianceBurn > 0 && <p className="dota-burn-note">Includes {number(result.radianceBurn)} Radiance burn DPS · target in range</p>}
          <div className="dota-dps-window" data-testid="dota-dps-window" title={rightClickWindow.limiting.map(buff => buff.note).filter(Boolean).join(" ")}><span>Right-click window · {rightClickWindow.duration === undefined ? rightClickWindow.unknown.length ? 'timing unverified' : 'continuous' : `${number(rightClickWindow.duration, 2)}s`}</span>
            {rightClickWindow.limiting.length > 0 && <small>Limited by {rightClickWindow.limiting.map(buff => buff.name).join(' + ')}</small>}
            {rightClickWindow.unknown.length > 0 && <small>Unverified timing: {rightClickWindow.unknown.map(buff => buff.name).join(', ')}</small>}
          </div>
          <small>Selected buffs active · cooldown downtime excluded</small>
          {burst && <div className="dota-burst-result"><span>Burst · {burst.window}s</span><strong data-testid="dota-burst">{burst.warnings.length ? '—' : number(burst.total)}</strong><small>damage before the cutoff</small></div>}
        </section>
        <section className="dota-panel dota-target" aria-label="Target dummy">
          <div className="dota-section-title"><h2>Target dummy</h2><button type="button" className="dota-recommend-button" onClick={() => { setTargetOverride(null); setHealthOverride(null); setManaOverride(null) }}>Use recommended values</button></div>
          <div className="dota-target-fields">
            <NumberField label="Maximum HP" value={health} min={1} max={100000} onChange={setHealthOverride} />
            <NumberField label="Current HP (%)" value={settings.targetHealthPercent} min={0} max={100} onChange={n => set('targetHealthPercent', n)} />
            <NumberField label="Maximum MP" value={mana} min={0} max={100000} onChange={setManaOverride} />
            <NumberField label="Current MP (%)" value={settings.replenishingMana ? settings.targetManaPercent : 0} min={0} max={100} onChange={n => setSettings(previous => ({ ...previous, targetManaPercent: n, replenishingMana: true }))} />
            <NumberField label="Armor" value={armor} min={-30} max={100} step={0.5} onChange={n => setTargetOverride({ armor: n, resistance })} />
            <NumberField label="Magic resistance (%)" value={resistance} min={-50} max={100} onChange={n => setTargetOverride({ armor, resistance: n })} />
            <Toggle label="Replenishing mana (enables Mana Break)" checked={settings.replenishingMana} onChange={v => set('replenishingMana', v)} />
          </div>
          <p className="dota-target-mode" role="status">{targetOverride ? 'Manual defenses · held until reset' : `Automatic defenses · ${recommended.stage.toLowerCase()} heuristic`} · {healthOverride === null ? 'Automatic HP' : 'Manual HP'} · {manaOverride === null ? 'Automatic MP' : 'Manual MP'}</p>
          <details className="dota-target-guidance"><summary>Dummy guidance · {number(result.effectiveArmor)} armor after reductions</summary><p className="dota-muted">Suggested: {number(recommended.health, 0)} HP / {number(recommended.mana, 0)} MP / {recommended.armor} armor / {recommended.resistance}% magic resistance, based on level {settings.level} and {number(invested + upgradeGold, 0)} gold in items and upgrades. The higher stage implied by your level or your equipped gold sets all four values. Gold does not measure an enemy’s defensive purchases; these estimates are not calibrated opponent averages. Supports, agility carries, and resistance builds can differ sharply at the same level and gold.</p>
          <p className="dota-muted">Editing either defense holds both fixed. Comparisons use the same dummy for every candidate. Hero-type target, no evasion or retaliation; your armor reductions apply afterward. HP and MP overrides are independent of defenses. Equipping a purchase may advance automatic estimates.</p><p className="dota-muted">Held current resources: {number(dummyHealth.current, 0)} HP / {number(dummyMana.current, 0)} MP. Health and mana stay at these values for every hit and spell; damage and mana burn do not deplete them. Turn replenishing mana off for an empty mana pool. Maximum, current and missing resource effects share these settings.</p></details>
        </section>

        </div>
        <section className="dota-panel dota-skills" aria-label="Skills">
          {hero.key === 'lina' ? <BurstControls hero={hero} settings={settings} burst={burstSettings} result={burst} onChange={setBurstSettings} /> : <HeroBurstControls hero={hero} settings={settings} inventory={inventory} burst={burstSettings} result={burst} onChange={setBurstSettings} />}
          <div className={`dota-local-skills${hero.key === 'lina' ? ' dota-local-skills--lina' : ''}`}>

          {hero.key === 'lina' && <><div className="dota-ability-title"><GameImage kind="abilities" name="lina_fiery_soul" /><div><strong>Fiery Soul</strong><span>Attack speed per stack</span></div></div><div className="dota-two-fields"><label className="dota-field"><span>Fiery Soul level</span><select value={currentFieryRank} onChange={e => set('fierySoul', Number(e.target.value))}><option value={0}>Not learned / off</option>{Array.from({ length: basicLimit }, (_, i) => <option key={i + 1} value={i + 1}>Level {i + 1} · +{abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_attack_speed_bonus', i + 1)} AS / stack</option>)}</select></label><NumberField label="Fiery Soul stacks" value={settings.fieryStacks} min={0} max={abilityValue(hero, 'lina_fiery_soul', 'fiery_soul_max_stacks')} onChange={n => set('fieryStacks', n)} /></div><Toggle label="Flame Cloak active (requires Scepter)" checked={settings.linaFlameCloak} disabled={!settings.scepterBlessing && !inventory.some(item => item.key === 'ultimate_scepter')} onChange={v => set('linaFlameCloak', v)} /><Toggle label="Laguna supercharge active (requires Shard, level 6)" checked={settings.linaSupercharge} disabled={settings.level < 6 || !settings.shard} onChange={v => set('linaSupercharge', v)} /><p className="dota-muted">Upgrade selections apply when purchased and are shared with the shop toggles. These are your starting buffs for burst and held buffs for right-click DPS. Spell hits can add stacks during the burst.</p></>}
          {hero.key === 'windrunner' && <><div className="dota-ability-title"><GameImage kind="abilities" name="windrunner_focusfire" /><div><strong>Focus Fire</strong><span>Against the selected dummy</span></div></div><label className="dota-field"><span>Focus Fire level</span><select value={currentFocusRank} onChange={e => set('focusFire', Number(e.target.value))}><option value={0}>{ultLimit ? 'Off' : 'Unlocks at level 6'}</option>{Array.from({ length: ultLimit }, (_, i) => <option key={i + 1} value={i + 1}>Level {i + 1} · +{abilityValue(hero, 'windrunner_focusfire', 'bonus_attack_speed', i + 1)} attack speed</option>)}</select></label><p className="dota-muted">Focus Fire reduces attack damage by {-(abilityValue(hero, 'windrunner_focusfire', 'focusfire_damage_reduction') + (settings.focusTalent && settings.level >= 20 ? talentBonus(hero, 'windrunner_focusfire', 'focusfire_damage_reduction', 'special_bonus_unique_windranger_8') : 0))}%.{focusFirePotency !== 1 && <> Its attacks use {number(focusFirePotency * 100)}% Item Potency.</>} Windrun and Tailwind do not increase stationary attack DPS.</p></>}
          {!['lina', 'windrunner'].includes(hero.key) && <HeroControls hero={hero} settings={calculationSettings} inventory={inventory} onChange={state => set('heroState', state)} />}
          </div>
        </section>
        {result.warnings.length > 0 && <div className="dota-warning" role="status"><strong>Some selected effects need validation. Rankings are paused.</strong>{result.warnings.map(w => <p key={w}>{w}</p>)}</div>}
        <section className="dota-panel dota-shop" aria-label="Item shop"><div className="dota-section-title"><h2>Your next purchase</h2><span>{inventory.length} / 6 slots</span></div><p className="dota-muted">Efficiency = extra DPS per 1,000 additional gold while enabled item buffs are active. Cooldown downtime is excluded. Upgrades consume owned components. Click a row to buy; ⓘ opens details.</p><div className="dota-shop-tools"><label className="dota-search"><span className="sr-only">Search items</span><input id="dota-shop-search" type="search" placeholder="Search the shop…" value={search} onChange={e => setSearch(e.target.value)} /></label><label className="dota-sort"><span className="sr-only">Sort items</span><select value={sort} onChange={e => setSort(e.target.value)}><option value="efficiency">DPS / gold</option><option value="damage">DPS increase</option><option value="cost">Additional cost</option>{burst && <><option value="burst">Burst increase</option><option value="burstEfficiency">Burst / gold</option></>}</select></label></div><div className="dota-tabs" role="group" aria-label="Shop view"><button type="button" aria-pressed={tab === 'ranked'} onClick={() => setTab('ranked')}>Compare purchases</button><button type="button" aria-pressed={tab === 'shop'} onClick={() => setTab('shop')}>All items</button></div>
          <p className="dota-live" role="status" aria-live="polite">{message || 'Choose items to see how your build changes.'}</p>

          {tab === 'ranked' ? <><div className="dota-table-wrap"><table className={`dota-ranking${burst ? ' dota-ranking--burst' : ''}`}><caption className="sr-only">Item purchases ranked by additional damage per gold</caption><thead><tr><th scope="col">Item / upgrade</th><th scope="col">Gold</th><th scope="col">Δ DPS</th><th scope="col">DPS / 1k</th>{burst && <th scope="col">+Burst ({burst.window}s)</th>}<th scope="col"><span className="sr-only">Item details</span></th></tr></thead><tbody>{ranked.map(p => <tr key={p.item.id} className="dota-purchase-row" onClick={event => {
            // Controls handle their own actions; the remaining row area purchases.
            if (event.target instanceof Element && !event.target.closest('button, input, label, select, a')) buy(p)
          }}><th scope="row"><div className="dota-row-item"><button className="dota-item-name" type="button" aria-label={`Buy ${p.item.name}`} onClick={() => buy(p)}><ItemIcon item={p.item} state={itemState(p.item, settings)} /><span>{p.item.name}{p.consumed.length > 0 && <small>Uses {p.consumed.map(i => i.name).join(', ')}</small>}</span></button><ItemControls timingContext={timingContext} item={p.item} state={itemState(p.item, settings)} onChange={next => updateItem(p.item, next)} /><UpgradeControls items={inventory} stats={result} hero={hero} itemKey={p.item.key} settings={timingSettings} onChange={setSettings} /></div></th><td className="dota-gold">{p.cost === 0 ? 'Free' : number(p.cost, 0)}</td><td className={p.delta > 0 ? 'dota-positive' : ''}>{signed(p.delta)}</td><td>{Number.isFinite(p.efficiency) ? signed(p.efficiency) : 'Free'}</td>{burst && <td className="dota-burst-cell" title={burstByItem.get(p.item.key)?.burst.warnings.join(' ') || 'Extra damage within the burst window; inspect for total and efficiency.'}>{burstByItem.get(p.item.key)?.burstDelta == null ? '—' : signed(burstByItem.get(p.item.key)!.burstDelta!)}</td>}<td><button type="button" className="dota-details-button" aria-label={`Details for ${p.item.name}`} aria-haspopup="dialog" title={`Details for ${p.item.name}`} onClick={() => setInspected(p.item)}>ⓘ</button></td></tr>)}</tbody></table></div>{ranked.length === 0 && <p className="dota-empty">{result.warnings.length ? 'Disable the flagged effect or remove the flagged item to resume comparisons.' : 'No matching purchases fit this build. Try another search or free an inventory slot.'}</p>}<p className="dota-muted dota-ranking-note">Items with unverified attack effects are available under All items but excluded from rankings. On-hit proc cooldowns still apply where modeled. {burst && 'Burst uses the same dummy and combo for every purchase. A dash means a burst effect needs validation; inspect the item for details.'}</p></> : <div className="dota-shop-grid">{equipment.filter(matching).map(item => <div key={item.id} className={`dota-shop-item${itemLimitation(item, { ...hero, ranged: result.ranged }, calculationSettings) ? ' dota-shop-item--partial' : ''}`}><button type="button" className="dota-shop-inspect" onClick={() => inspectItem(item)}><ItemIcon item={item} state={itemState(item, settings)} /><strong>{item.name}</strong><span className="dota-gold">{number(item.cost, 0)}</span>{itemLimitation(item, { ...hero, ranged: result.ranged }, calculationSettings) && <small>Effect not modeled</small>}</button><div className="dota-shop-controls"><ItemControls timingContext={timingContext} item={item} state={itemState(item, settings)} onChange={next => updateItem(item, next)} /><UpgradeControls items={inventory} stats={result} hero={hero} itemKey={item.key} settings={timingSettings} onChange={setSettings} /></div><button type="button" className="dota-add" disabled={item.key === 'aghanims_shard' ? settings.shard : inventory.length >= 6} aria-label={`${item.key === 'aghanims_shard' ? 'Consume' : 'Equip'} ${item.name}`} onClick={() => { if (item.key === 'aghanims_shard') { set('shard', true); setMessage(`${item.name} consumed.`) } else { setInventory(previous => previous.length < 6 ? [...previous, equipItem(item, settings)] : previous); setMessage(`${item.name} equipped.`) } }}>{item.key === 'aghanims_shard' ? settings.shard ? 'Consumed' : 'Consume' : 'Equip'}</button></div>)}</div>}
        </section>
        <details className="dota-panel dota-method"><summary>How the numbers work</summary><p>Expected damage per attack × attacks per second, plus modeled on-hit damage and enabled Radiance burn. Strength, agility, and intelligence come from the hero’s level and items. Universal heroes gain 0.45 damage per attribute. Agility also increases attack speed. Hero abilities can change the usual 700 cap or base attack time.</p><p>Critical strikes use the highest successful roll. Physical damage uses the target’s armor after item reductions; magical effects use its magic resistance and applicable amplification. Damage is averaged over sustained attacks, not a prediction of a short sequence of random procs.</p><p>Enabled item buffs are held active: DPS and gold efficiency are not averaged over their cooldown downtime. On-hit effects still respect their modeled proc cooldowns, such as Witch Blade’s poison. The right-click figure is a stationary attack comparison. It excludes movement, cast time, finite mana depletion, incoming attacks, illusions, other units, neutral items, and spell bursts. The separate burst column includes modeled casting and channel time, cooldown-based recasts, charges, spell impacts, damage-over-time ticks, and attacks inside the selected window. Spell-specific conditions and unsupported effects are listed in Skills. Poison from attacks and Radiance burn are included. Burn assumes the dummy stays within its radius. Attribute orbs fill from the hero’s available skill ranks, with separate talent points, including linked abilities and Invoker’s bonus orb points. Talents, early attribute allocations, and buff states are chosen independently for the selected attack scenario.</p><p>Hero controls include attack passives, self-buffs, target debuffs, talents, and applicable Scepter/Shard upgrades. Read Attack assumptions for each hero’s conditions. Values come from Valve’s {data.patch} snapshot; some proc interactions remain unverified against the game client. Selected effects with unresolved interactions pause efficiency rankings.</p><p><a href="https://www.dota2.com/patches" target="_blank" rel="noreferrer">Valve patch notes ↗</a> · <a href={`https://github.com/dotabuff/d2vpkr/tree/${snapshot.supplementCommit}`} target="_blank" rel="noreferrer">Supplemental game definitions ↗</a></p><p className="dota-muted">Dota 2, its artwork, and game data belong to Valve. This is an unofficial calculator.</p></details>
      </div>
    </div>
    {inspected && <ItemDetails key={inspected.key} item={inspected} hero={{ ...hero, ranged: result.ranged }} settings={calculationSettings} burst={inspected ? burstByItem.get(inspected.key) : undefined} onClose={() => setInspected(previous => previous?.key === inspected.key ? null : previous)} />}
  </main>
}
