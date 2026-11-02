import type { StoryCharacter, StoryPortrait, StoryReference } from '../../content/types'

export type StoryMention = { start: number; end: number } & (
  { kind: 'activity'; branchId: string } |
  { kind: 'character'; character: StoryCharacter; images: StoryPortrait[] }
)

const wordCharacter = /[\p{L}\p{N}_-]/u
const normalize = (text: string) => text.replace(/[’‘]/g, "'").toLowerCase()

export function annotateStory(paragraphs: string[], references: StoryReference[], characters: StoryCharacter[], chapterIds: string[], chapterId: string) {
  const chapterIndex = chapterIds.indexOf(chapterId)
  const available = characters.map((character) => ({
    character,
    images: character.images.filter((image) => {
      const first = chapterIds.indexOf(image.fromChapter)
      const until = image.untilChapter === undefined ? chapterIds.length : chapterIds.indexOf(image.untilChapter)
      return first >= 0 && first <= chapterIndex && chapterIndex < until
    }),
  })).filter(({ images }) => images.length > 0)
  const seen = new Set<string>()

  return paragraphs.map((text) => {
    const searchable = normalize(text)
    const mentions: StoryMention[] = references.flatMap((reference) => {
      const start = text.indexOf(reference.text)
      return reference.text && start >= 0 ? [{ start, end: start + reference.text.length, kind: 'activity' as const, branchId: reference.branchId }] : []
    })
    const candidates: StoryMention[] = []
    for (const { character, images } of available) {
      if (seen.has(character.id)) continue
      const excluded = (character.excludedPhrases ?? []).flatMap((phrase) => {
        const ranges: { start: number; end: number }[] = []
        const normalized = normalize(phrase)
        if (!normalized) return ranges
        let start = searchable.indexOf(normalized)
        while (start >= 0) {
          ranges.push({ start, end: start + normalized.length })
          start = searchable.indexOf(normalized, start + normalized.length)
        }
        return ranges
      })
      for (const alias of character.aliases.filter(Boolean)) {
        const normalized = normalize(alias)
        let start = searchable.indexOf(normalized)
        while (start >= 0) {
          let end = start + alias.length
          if (!wordCharacter.test(text[start - 1] ?? '') && !wordCharacter.test(text[end] ?? '') &&
            !excluded.some((range) => start < range.end && end > range.start)) {
            // Keep the possessive suffix in the same clickable, underlined word.
            if (searchable.slice(end, end + 2) === "'s" && !wordCharacter.test(text[end + 2] ?? '')) end += 2
            else if (normalized.endsWith('s') && searchable[end] === "'" && !wordCharacter.test(text[end + 1] ?? '')) end += 1
            candidates.push({ start, end, kind: 'character', character, images })
          }
          start = searchable.indexOf(normalized, start + alias.length)
        }
      }
    }
    // Prefer full names and preserve activity links when a name occurs in a title.
    candidates.sort((a, b) => a.start - b.start || b.end - a.end)
    for (const candidate of candidates) {
      if (candidate.kind !== 'character' || seen.has(candidate.character.id)) continue
      if (mentions.some((mention) => candidate.start < mention.end && candidate.end > mention.start)) continue
      mentions.push(candidate)
      seen.add(candidate.character.id)
    }
    return { text, mentions: mentions.sort((a, b) => a.start - b.start) }
  })
}
