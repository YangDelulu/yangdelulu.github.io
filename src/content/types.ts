export interface StorySource {
  label: string
  url: string
}

export interface StoryImage {
  src: string
  // Optional publisher-hosted display size; src retains the full original.
  displaySrc?: string
  alt: string
  caption: string
  credit: string
  sourceUrl?: string
  permission: string
  width: number
  height: number
}

export interface StoryQuote {
  text: string
  speaker: string
  context: string
  source: StorySource
}

export interface StoryPortrait extends StoryImage {
  fromChapter: string
  // Exclusive end of an appearance’s era; older chapters never inherit later images.
  untilChapter?: string
  crop?: { x: number; y: number; width: number; height: number }
}

export interface StoryCharacter {
  id: string
  name: string
  aliases: string[]
  excludedPhrases?: string[]
  images: StoryPortrait[]
}

export interface StoryBranch {
  id: string
  title: string
  kind: 'raid' | 'dungeon' | 'strike' | 'side-story' | 'lore' | 'season'
  teaser: string
  paragraphs: string[]
  sources: StorySource[]
  images?: StoryImage[]
  collection?: string
  acquisition?: string
  relatedActivity?: string
  originalText?: StorySource
}

export interface StoryChapter {
  id: string
  title: string
  kicker: string
  release: string
  game: string
  paragraphs: string[]
  references?: StoryReference[]
  branches: StoryBranch[]
  sources: StorySource[]
  images?: StoryImage[]
  quotes?: StoryQuote[]
}

export interface StoryReference {
  text: string
  branchId: string
}

export interface StoryCollection {
  id: string
  title: string
  subtitle: string
  description: string
  coverage: string
  updated: string
  period: string
  cover: string
  startLabel: string
  sagaLabel: string
  spoilerThrough: string
  orderNote: string
  endingNote: string
  coverCredit: string
  characters?: StoryCharacter[]
  chapters: StoryChapter[]
}
