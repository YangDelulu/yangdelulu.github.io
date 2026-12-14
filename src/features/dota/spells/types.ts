import type { HeroContext } from '../heroEngine'
import type { Result } from '../model'

export interface SpellContext extends HeroContext {
  stats: Result
  distance: number
  window: number
  param: (key: string, fallback: number) => number
}
export interface SpellPacket {
  amount: number
  type: 'physical' | 'magical' | 'pure'
  /** Seconds after spell release; direct hits default to zero. */
  delay?: number
  /** Repeated packet spacing and count, for discrete DoT/channel ticks. */
  interval?: number
  count?: number
  refresh?: string
  refreshDelay?: number
  refreshDuration?: number
  refreshMode?: 'reset' | 'preserve-phase'
  spellAmplified?: boolean
  incomingAmplified?: boolean
}
export interface SpellInput { key: string; label: string; default: number; min: number; max: number; step?: number; requires?: 'scepter' | 'shard' }
export interface SpellSpec {
  key: string
  requires?: 'scepter' | 'shard'
  rankAbility?: string
  supportRanks?: string[]
  defaultEnabled?: boolean
  /** Dynamic channel occupancy after the cast point. */
  channel?: (ctx: SpellContext) => number
  /** Stops attacks after release while leaving subsequent spells available. */
  disarm?: (ctx: SpellContext) => number
  /** Overrides for source-defined charge/toggle/other special cooldowns and cast points. */
  cooldown?: (ctx: SpellContext) => number
  castPoint?: (ctx: SpellContext) => number
  charges?: (ctx: SpellContext) => number
  chargeRestore?: (ctx: SpellContext) => number
  packets?: (ctx: SpellContext) => SpellPacket[]
  inputs?: SpellInput[]
  notes?: string[]
  /** Selected unresolved mechanics withhold burst comparison rather than inventing damage. */
  unsupported?: string | ((ctx: SpellContext) => string | undefined)
}
export type HeroSpells = Record<string, SpellSpec[]>
