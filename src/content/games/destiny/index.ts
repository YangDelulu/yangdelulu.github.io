import type { StoryCollection } from '../../types'
import { earlyChapters } from './chapters/early'
import { sagaChapters } from './chapters/saga'
import { strikeBranches } from './chapters/strikes'
import { destinyQuotes } from './quotes'
import { earlyLoreBranches } from './chapters/lore-early'
import { sagaLoreBranches } from './chapters/lore-saga'
import { destinyImages } from './images'
import { earlyCharacters } from './characters-early'
import { lateCharacters } from './characters-late'
import { referenceCharacters } from './characters-references'
import { grimoireCharacters } from './characters-grimoire'
import { activityImages } from './activity-images'
import { contextImages } from './context-images'
import { activityCharacters } from './characters-activities'

const destiny: StoryCollection = {
  id: 'destiny',
  title: 'A light in the dark',
  subtitle: 'Destiny & Destiny 2',
  description: 'A Ghost finds someone worth bringing back. A decade later, the universe is still deciding what that means.',
  coverage: 'From your first resurrection to The Final Shape',
  updated: 'October 2, 2026',
  period: '2014—2024',
  cover: '/images/stories/destiny/orbit.svg',
  startLabel: 'Begin with a Ghost',
  sagaLabel: 'The Light and Darkness saga',
  spoilerThrough: 'The Final Shape',
  orderNote: 'We start where the games started, learning the truth as players did—not with an explanation of the universe’s oldest secrets.',
  endingNote: 'This telling ends with the conclusion of the Light and Darkness saga. The later Episodes and expansions belong to another telling.',
  coverCredit: 'Celestial artwork created for this site.',
  characters: [...earlyCharacters, ...lateCharacters, ...referenceCharacters, ...grimoireCharacters, ...activityCharacters],
  chapters: [...earlyChapters, ...sagaChapters].map((chapter) => ({
    ...chapter,
    quotes: destinyQuotes[chapter.id] ?? [],
    images: destinyImages[chapter.id] ?? [],
    branches: [
      ...chapter.branches,
      ...(strikeBranches[chapter.id] ?? []),
      ...(earlyLoreBranches[chapter.id] ?? []),
      ...(sagaLoreBranches[chapter.id] ?? []),
    ].map((branch) => ({ ...branch, images: activityImages[branch.id] ?? contextImages[branch.id] ?? branch.images })),
  })),
}

export default destiny
