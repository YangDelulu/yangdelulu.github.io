import { useMemo } from 'react'
import type { ReactNode } from 'react'
import type { StoryCharacter, StoryReference } from '../../content/types'
import CharacterMention from './CharacterMention'
import { annotateStory } from './storyMentions'

const noReferences: StoryReference[] = []
const noCharacters: StoryCharacter[] = []

export default function StoryProse({ paragraphs, references = noReferences, characters = noCharacters, chapterIds, chapterId, onOpen }: {
  paragraphs: string[]
  references?: StoryReference[]
  characters?: StoryCharacter[]
  chapterIds: string[]
  chapterId: string
  onOpen?: (id: string) => void
}) {
  const annotated = useMemo(() => annotateStory(paragraphs, references, characters, chapterIds, chapterId), [paragraphs, references, characters, chapterIds, chapterId])
  return <div className="story-prose">{annotated.map(({ text, mentions }) => {
    const parts: ReactNode[] = []
    let cursor = 0
    for (const mention of mentions) {
      parts.push(text.slice(cursor, mention.start))
      const label = text.slice(mention.start, mention.end)
      parts.push(mention.kind === 'activity'
        ? onOpen ? <button key={mention.start} className="story-inline-detail" aria-haspopup="dialog" onClick={() => onOpen(mention.branchId)}>{label}</button> : label
        : <CharacterMention key={`${mention.start}-${mention.character.id}`} character={mention.character} images={mention.images}>{label}</CharacterMention>)
      cursor = mention.end
    }
    parts.push(text.slice(cursor))
    return <p key={text}>{parts}</p>
  })}</div>
}
