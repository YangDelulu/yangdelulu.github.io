import type { StoryBranch } from '../../types'

export const arknightsLore: Record<string, StoryBranch[]> = {
  'episode-04': [{
    id: 'skadi-files', title: 'Skadi · The distance she keeps', kind: 'lore',
    teaser: 'Rhodes Island’s files see the person behind a frightening reputation.',
    collection: 'Skadi’s original operator archive',
    acquisition: 'Recruit Skadi and raise her Trust to read her clinical analysis and archive files; promotion to Elite 2 unlocks her promotion record. These are the original Guard operator’s files.',
    originalText: { label: 'Read Skadi’s operator files', url: 'https://arknights.wiki.gg/wiki/Skadi/File' },
    paragraphs: [
      `Skadi's colleagues see an almost impossible fighter who refuses company and leaves teammates struggling to keep up. Her medical results are equally strange: her exposure to Originium is far below anything the staff expects. The file records the questions without supplying the sea's later answers.`,
      `Her isolation is not contempt. Skadi fears that people close to her will die, and keeping her distance is an attempt to protect them. The occasional song heard from the deck suggests a grief that battlefield reports cannot explain. These records complicate the intimidating bounty hunter encountered in Grani's story without resolving her origins ahead of time.`,
    ],
    sources: [{ label: 'Skadi · Clinical analysis and archive files', url: 'https://arknights.wiki.gg/wiki/Skadi/File' }],
  }],
  'episode-08': [{
    id: 'rosmontis-files', title: 'Rosmontis · A place to remember', kind: 'lore',
    teaser: 'An operator’s terminal holds more than mission notes.',
    collection: 'Rosmontis’s operator archive',
    acquisition: 'Recruit Rosmontis, released globally with Episode 08, and raise her Trust. Archive File 2 unlocks at 100% Trust. This account focuses on that file rather than later revelations in Lone Trail.',
    originalText: { label: 'Read Rosmontis’s operator files', url: 'https://arknights.wiki.gg/wiki/Rosmontis/File' },
    paragraphs: [
      `Rosmontis's records describe a child frightened by laboratories, struggling with overwhelming emotions and memories she cannot reliably retrieve. The people treating her change the rooms and equipment around her rather than asking her to endure the same reminders indefinitely.`,
      `An engineer proposes a terminal where Rosmontis can record conversations and revisit what she felt. Amiya brings her shoes, and friendship becomes part of rehabilitation. The archive places ordinary acts of care alongside the frightening reports of her Arts: Rhodes Island is responsible for giving her a life, not merely finding a use for her strength.`,
    ],
    sources: [{ label: 'Rosmontis · Archive File 2', url: 'https://arknights.wiki.gg/wiki/Rosmontis/File' }],
  }],
  'episode-10': [{
    id: 'ifrit-files', title: 'Ifrit · More than a weapon', kind: 'lore',
    teaser: 'The Rhine Lab story begins in the gaps and arguments of a medical file.',
    collection: 'Ifrit’s operator archive',
    acquisition: 'Recruit Ifrit and raise her Trust. The clinical analysis and four archive files unlock progressively, with Archive File 4 at 200% Trust. Available since global launch; placed here alongside Dorothy’s Vision before Lone Trail.',
    originalText: { label: 'Read Ifrit’s operator files', url: 'https://arknights.wiki.gg/wiki/Ifrit/File' },
    paragraphs: [
      `Ifrit arrives from Rhine Lab with severe Oripathy and little documented history. Silence continues to care for her. The file describes dangerous impulsiveness, but its medical observations also make clear that this is a child whose treatment and upbringing have failed her.`,
      `A technical record calls attention to the infection risk of her flame emitter. Another entry preserves an argument in which Ifrit wants Saria to see what she can do, while Silence orders her back to her room. Their broken relationships appear here before the full account of Rhine Lab's experiments. The archive asks the reader to notice the person buried beneath the institution's language.`,
    ],
    sources: [{ label: 'Ifrit · Profile and archive files', url: 'https://arknights.wiki.gg/wiki/Ifrit/File' }],
  }, {
    id: 'specter-files', title: 'Specter · Remembering Ægir', kind: 'lore',
    teaser: 'A recovered voice describes a civilization beneath the waves.',
    collection: 'Specter the Unchained’s operator archive',
    acquisition: 'Recruit Specter the Unchained, introduced with Stultifera Navis, and raise her Trust. Archive File 2 unlocks at 100% Trust. Read after the event account beside this chapter.',
    originalText: { label: 'Read Specter the Unchained’s files', url: 'https://arknights.wiki.gg/wiki/Specter_the_Unchained/File' },
    paragraphs: [
      `Specter can finally tell her colleagues about the country the Abyssal Hunters left behind. She describes illuminated cities under the sea, technological abundance, and lives organized around each person's abilities. To many Rhodes Island operators, Ægir sounds like a future their own countries have never managed to build.`,
      `The same record points to what those listeners prefer to overlook: the Seaborn threaten that civilization, and their followers have already inflicted terrible damage. Specter's memories make the Hunters' lost home tangible without turning its beauty into proof that its institutions are invulnerable.`,
    ],
    sources: [{ label: 'Specter the Unchained · Archive File 2', url: 'https://arknights.wiki.gg/wiki/Specter_the_Unchained/File' }],
  }],
}
