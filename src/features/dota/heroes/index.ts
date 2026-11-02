import type { HeroModel } from '../heroEngine'
import { heroModelsA } from './a-h'
import { iToP } from './i-p'
import { pToZ } from './p-z'

// Hero adapters are deliberately explicit: similarly named ability fields can
// describe an enemy slow, a summon bonus, or the hero's own attack speed.
export const heroModels: Record<string, HeroModel> = { ...heroModelsA, ...iToP, ...pToZ }
