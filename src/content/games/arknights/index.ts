import type { StoryCollection } from '../../types'
import { mainChapters } from './main'
import { earlyEvents } from './events-early'
import { lateEvents } from './events-late'
import { arknightsCharacters } from './characters'
import { arknightsImages, eventImages } from './images'
import { arknightsQuotes } from './quotes'
import { arknightsLore } from './lore'

const eventPortraits: Record<string, string[]> = {
  'code-of-brawl': ['texas', 'exusiai'],
  'maria-nearl': ['nearl'],
  'dossoles': ['chen', 'lin'],
  'il-siracusano': ['texas'],
  'vultures': ['jessica'],
  'joy-reunion': ['blaze'],
  'ato': ['hoshiguma'],
  'rosmontis-files': ['rosmontis'],
}

const arknights: StoryCollection = {
  id: 'arknights',
  title: 'A tomorrow worth saving',
  subtitle: 'Arknights',
  description: 'You wake without a past. Amiya takes your hand, and a world that has forgotten how to be kind asks you to help it change.',
  coverage: 'Global Main Theme through Episode 16, with connected events through People, A People and selected regional stories',
  updated: '2 October 2026',
  period: '2020—2026 · Global',
  cover: '/images/stories/arknights/terra.svg',
  startLabel: 'Wake up in Chernobog',
  sagaLabel: 'Rhodes Island’s journey',
  spoilerThrough: 'Episode 16 and People, A People (September 2026 global)',
  orderNote: 'Follow the English/global reveal order. Events that carry the central story forward stay on the main path; selected regional stories open between chapters and return you to your place. These are reading breaks, not a claim that every event happened between those missions.',
  endingNote: 'This telling reaches the global story available on 25 September 2026: Episode 16 and People, A People. Kal’tsit’s fate and Terra’s changing Originium remain unresolved. Later releases will continue from here.',
  coverCredit: 'Original geometric landship artwork created for this site; not official game art.',
  characters: arknightsCharacters,
  chapters: mainChapters.map((chapter) => ({
    ...chapter,
    images: arknightsImages[chapter.id] ?? [],
    quotes: arknightsQuotes[chapter.id] ?? [],
    branches: [
      ...chapter.branches,
      ...(earlyEvents[chapter.id] ?? []),
      ...(lateEvents[chapter.id] ?? []),
      ...(arknightsLore[chapter.id] ?? []),
    ].map((branch) => ({
      ...branch,
      images: [
        ...(eventImages[branch.id] ?? []),
        ...(eventPortraits[branch.id] ?? []).flatMap((id) => {
          const character = arknightsCharacters.find((character) => character.id === id)
          return character ? character.images.slice(0, 1) : []
        }),
      ],
    })),
  })),
}

export default arknights
