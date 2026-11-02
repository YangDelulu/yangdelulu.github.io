import { aHSpells } from './a-h'
import { iPSpells } from './i-p'
import { qZSpells } from './q-z'
import type { HeroSpells } from './types'
export const heroSpells: HeroSpells = { ...aHSpells, ...iPSpells, ...qZSpells }
