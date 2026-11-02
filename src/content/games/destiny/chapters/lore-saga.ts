import type { StoryBranch } from '../../../types'

export const sagaLoreBranches: Record<string, StoryBranch[]> = {
  shadowkeep: [
    {
      id: 'lore-revelation',
      title: 'Revelation: the experiment that would not end',
      kind: 'lore',
      collection: 'Revelation',
      acquisition: 'Originally earned through the Moon’s weekly Lost Sector circuit, including the K1 Revelation vault opened with Eris’s Firewall Data Fragment.',
      relatedActivity: 'The Moon’s K1 Lost Sectors',
      teaser: 'Before the Collapse, a scientific discovery became a reason to ignore every warning.',
      paragraphs: [
        'The abandoned K1 facilities contain the records of a Golden Age expedition studying an object buried inside the Moon. Its signal reaches beyond the Solar System. For the researchers, that possibility is irresistible: they have found something that could overturn humanity’s understanding of the universe. For their doctors, the discovery is already producing a different kind of evidence. People cannot sleep. They see things. Their thoughts become frighteningly difficult to trust.',
        'Commander Kuang Xuan keeps the project moving as secrecy and deteriorating judgment undermine the safeguards around it. The records preserve arguments, medical warnings, and efforts to understand what the object is doing. They let you watch curiosity become dependence. The Moon’s haunting did not begin with your arrival or with Eris opening the Pyramid; people were listening here long before they understood the cost.',
      ],
      originalText: { label: 'Full original Revelation entries', url: 'https://www.ishtar-collective.net/categories/book-revelation' },
      sources: [
        { label: 'Revelation — archived game text', url: 'https://www.destinypedia.com/Lore:Revelation' },
        { label: 'Contemporary collection notes — Shadowkeep unlock methods', url: 'https://www.bungie.net/en-us/Forums/Post/253421410?page=0&path=1&sort=0' },
      ],
    },
    {
      id: 'lore-inquisition-of-the-damned',
      title: 'Inquisition of the Damned: a throne without a king',
      kind: 'lore',
      collection: 'Inquisition of the Damned',
      acquisition: 'Originally unlocked by collecting Necrotic Cyphers hidden around the Moon and inside the Pit of Heresy dungeon.',
      relatedActivity: 'Pit of Heresy',
      teaser: 'The Hive who inherited defeat begin questioning the rules that condemned them.',
      paragraphs: [
        'With Oryx and Crota dead, the lunar Hive hold bloody contests to produce another ruler. Zulmak seems ready to win, but three siblings have their own plan. Malkanth transfers the injured warrior Akrazul into the body of their sister Azavath, a Deathsinger who offers herself for his revenge. They intend to discredit a hierarchy that has left them broken while its surviving nobles hide above the fighting.',
        'Akrazul kills Malkanth and Zulmak, then turns on the spectators. Savathûn has preserved Azavath’s essence; she returns her in Malkanth’s body to stop her brother. Crota’s daughters exploit the slaughter to remove rivals, and Savathûn gives them Zulmak’s surviving essence to rebuild as their champion. By the time you reach the Pit, its champion exists because a stronger power rescued and repurposed a loser. Crota’s heirs preserve their power by breaking the rules they demand everyone else obey.',
      ],
      originalText: { label: 'Full original Inquisition of the Damned entries', url: 'https://www.ishtar-collective.net/categories/book-inquisition-of-the-damned' },
      sources: [
        { label: 'Inquisition of the Damned — archived game text', url: 'https://www.destinypedia.com/Lore:Inquisition_of_the_Damned' },
        { label: 'IX.X.II: Apocrypha — Azavath’s surviving essence', url: 'https://www.ishtar-collective.net/entries/ixxii-apocrypha' },
        { label: 'XI.X: Apocrypha — Zulmak’s restoration', url: 'https://www.ishtar-collective.net/entries/xix-apocrypha' },
        { label: 'Necrotic Cyphers — original collectible locations', url: 'https://www.gosunoob.com/destiny-2/necrotic-cypher-locations-inquisition-of-the-damned-lore-triumph/' },
      ],
    },
  ],
  'beyond-light': [
    {
      id: 'lore-legacys-lament',
      title: 'Legacy’s Lament: the man who became Banshee',
      kind: 'lore',
      collection: 'Legacy’s Lament',
      acquisition: 'Originally unlocked by finding dead Exos on Europa; completing the Lost Lament Exotic quest awarded the final entry.',
      relatedActivity: 'The Lament quest / Europa',
      teaser: 'Europa’s dead remember a Clovis Bray who chose to become someone else.',
      paragraphs: [
        'Recovered Exo memories follow the Vex invasion that consumed the Eventide colony. The people Clovis Bray turned into machines become the soldiers trying to save what remains. Elsie fights beside an Exo made from her grandfather’s mind: Clovis-1. Without the old man’s full store of memories, he has room to make different choices. Instead of sacrificing other people to preserve his legacy, he repeatedly sacrifices himself to protect them.',
        'By the end of the fighting he is Clovis-43, worn down by death and reconstruction. He and Elsie deactivate the enormous Clovis artificial intelligence. Then he asks for one more reset, keeping the nickname his fellow fighters gave him: Banshee. The forgetful gunsmith you know in the Tower carries the aftermath of that decision. His lost history contains a refusal to become the man who created him.',
      ],
      originalText: { label: 'Full original Legacy’s Lament entries', url: 'https://www.ishtar-collective.net/categories/book-legacys-lament' },
      sources: [
        { label: 'Legacy’s Lament — story and original unlocks', url: 'https://www.destinypedia.com/Lore:Legacy%27s_Lament' },
        { label: 'Recovered Memory; Clovis-43 — the final reset', url: 'https://www.ishtar-collective.net/entries/recovered-memory-clovis-43' },
      ],
    },
  ],
  'hunt-chosen': [
    {
      id: 'lore-captains-log',
      title: 'Captain’s Log: the last partnership aboard the Glykon',
      kind: 'lore',
      collection: 'Captain’s Log',
      acquisition: 'Originally awarded through repeated Presage completions, with weekly page limits. The mission’s scannable clues and smuggling caches were separate discoveries.',
      relatedActivity: 'Presage',
      teaser: 'The wreck has a crew, a history, and a Guardian whose Ghost stops wanting to save him.',
      paragraphs: [
        'Katabasis serves Calus because survival has become easier than believing in the City. His log follows the Glykon into experiments using the Crown of Sorrow and captive Scorn to reach the power behind the vanished worlds. Calus wants an answer. The crew must live with what answers him: a ship becoming impossible to navigate, Scorn escaping containment, and the steady collapse of ordinary reality.',
        'The final betrayal comes from Gilgamesh, Katabasis’s Ghost. Exhausted and corrupted by the whispers, he decides their bond is another prison. He threatens to keep resurrecting Katabasis for the Scorn to torture unless the Guardian destroys him. Katabasis finally shoots his Ghost. You find the end of that journey in Presage, but the recovered voices reveal how much fear and abandonment preceded the corpse. Their immortality did not make either partner immune to despair.',
      ],
      originalText: { label: 'Full original Captain’s Log entries', url: 'https://www.ishtar-collective.net/categories/book-captains-log' },
      sources: [
        { label: 'Captain’s Log — archived game book', url: 'https://www.ishtar-collective.net/categories/book-captains-log' },
        { label: 'Debtor’s Knife — Gilgamesh’s final demand', url: 'https://www.ishtar-collective.net/entries/entry-12-debtors-knife' },
        { label: 'Presage — original weekly pages and cache progression', url: 'https://www.gamespot.com/articles/destiny-2-dead-mans-tale-catalyst-guide-how-to-unlock-it-and-find-all-12-caches/1100-6488041/' },
      ],
    },
  ],
  'splicer-lost': [
    {
      id: 'lore-achilles-weaves-a-cocoon',
      title: 'Achilles Weaves a Cocoon: learning to make something',
      kind: 'lore',
      collection: 'Achilles Weaves a Cocoon',
      acquisition: 'Originally unlocked through Season of the Splicer Triumphs, including achievements tied to Override and the defeat of the Endless Night’s source.',
      relatedActivity: 'Season of the Splicer / Eliksni Quarter',
      teaser: 'An Eliksni refugee wants a new life. The people he hurt still remember the old one.',
      paragraphs: [
        'Namrask arrives on Europa carrying a loom and barely enough strength to use it. His enormous body belongs to a former warrior, but he refuses to fight for Eramis. Instead he makes cloth, teaches younger Eliksni, and tries to keep a small community alive as another promised refuge falls apart. Mithrax eventually offers them a place in House Light.',
        'The past Namrask conceals is terrible. Once known as Akileuks, he helped turn his people’s flight from their ruined home into war against humanity. Lakshmi recognizes him from the destruction of London when he begins selling fabric in the City. His wish to change cannot erase what she remembers. The book follows the fragile work of becoming useful without pretending that usefulness settles a debt this large. House Light’s arrival brings people carrying guilt as well as people carrying hope.',
      ],
      originalText: { label: 'Full original Achilles Weaves a Cocoon entries', url: 'https://www.ishtar-collective.net/categories/book-achilles-weaves-a-cocoon' },
      sources: [
        { label: 'Achilles Weaves a Cocoon — archived game text', url: 'https://www.destinypedia.com/Lore:Achilles_Weaves_a_Cocoon' },
        { label: 'Seasonal activity Triumphs — original lore rewards', url: 'https://www.light.gg/db/legend/3215903653/legacy-triumphs/3032254529/season-of-the-splicer/584254786/splicer-mastery/2826444925/activities/' },
      ],
    },
  ],
  'witch-queen': [
    {
      id: 'lore-shattered-suns',
      title: 'Shattered Suns: the making of a Disciple',
      kind: 'lore',
      collection: 'Shattered Suns',
      acquisition: 'Originally unlocked through audio logs in Preservation and the symbol-wall puzzle inside the Sunken Pyramid, also reached in Vow of the Disciple.',
      relatedActivity: 'Vow of the Disciple / Preservation',
      teaser: 'Rhulk revisits the world he destroyed while the Witness teaches him how to feel about it.',
      paragraphs: [
        'The creature waiting inside Savathûn’s Pyramid once belonged to a family. Shattered Suns follows Rhulk’s memories of Lubrae, a world divided between its ruling Regime and the people living beyond its protection. His capacity for violence makes him valuable to authority and dangerous to everyone close to him. Family loyalty, resentment, and his hunger for recognition become inseparable.',
        'These memories unfold under the Witness’s questioning. Rhulk is forced through the destruction of his family and the catastrophe he unleashed upon his homeworld, until the only survivor can call the result a release. That framing matters: you are hearing a perpetrator’s recollections shaped by the being recruiting him. The book gives the raid’s apparently invincible monster a history, while showing how the Witness turns shame and rage into loyalty to a larger atrocity.',
      ],
      originalText: { label: 'Full original Shattered Suns entries', url: 'https://www.ishtar-collective.net/categories/book-shattered-suns' },
      sources: [
        { label: 'Shattered Suns — archived game text', url: 'https://www.destinypedia.com/Lore:Shattered_Suns' },
        { label: 'Liberated — Rhulk and the Witness', url: 'https://www.ishtar-collective.net/entries/liberated' },
        { label: 'Preservation — original audio-log and puzzle unlocks', url: 'https://www.gamesradar.com/destiny-2-preservation-puzzle-mission/' },
      ],
    },
  ],
  'lightfall-defiance': [
    {
      id: 'lore-inspiral',
      title: 'Inspiral: more than one meaning of Darkness',
      kind: 'lore',
      collection: 'Inspiral',
      acquisition: 'Originally unlocked through lore collectibles and chest rewards in Root of Nightmares, including its secret chests and bonus Deepsight chest.',
      relatedActivity: 'Root of Nightmares',
      teaser: 'Voices from different civilizations disagree about the power you have learned to wield.',
      paragraphs: [
        'Fragments gathered around the Witness’s damaged Pyramid offer several ways of understanding Darkness. One remembers the Ecumene, a civilization whose connection to the Deep supported a shared existence before the Hive came to destroy it. The association between Darkness and conquest begins to look less like a universal law and more like a story told by particular conquerors.',
        'Another fragment belongs to a dead Disciple troubled that the Witness’s servants imagine different Final Shapes. Rather than reject the contradiction, the speaker decides obedience must be enough. Elsewhere, philosophical voices return to gardens, knives, and the arguments of Unveiling. These are competing accounts, confessions, and persuasion, not a single reliable explanation of creation. Coming after Nezarec’s defeat, the collection makes the Witness’s coalition stranger: its followers can share a master without sharing an understanding of the future they are building.',
      ],
      originalText: { label: 'Full original Inspiral entries', url: 'https://www.ishtar-collective.net/categories/book-inspiral' },
      sources: [
        { label: 'Inspiral — archived game text and unlock context', url: 'https://www.destinypedia.com/Lore:Inspiral' },
        { label: 'The Cave — a Disciple’s doubts', url: 'https://www.ishtar-collective.net/entries/the-cave' },
      ],
    },
  ],
  excision: [
    {
      id: 'lore-the-rubicon',
      title: 'The Rubicon: the people inside the Witness',
      kind: 'lore',
      collection: 'The Rubicon',
      acquisition: 'Originally unlocked through calcified-apple collectibles and the raid-mod puzzle in Salvation’s Edge during The Final Shape’s release period.',
      relatedActivity: 'Salvation’s Edge',
      teaser: 'Beneath a voice insisting on perfection, individual memories refuse to disappear.',
      paragraphs: [
        'The Witness calls itself united, but the memories preserved here belong to people who once wanted different things. One remembers tending a remarkable tree and regrets leaving that imperfect living creation behind. Becoming part of a supposedly perfect being was meant to make such attachments unnecessary. Instead, the failures accumulate, and the memory of the tree becomes harder to dismiss.',
        'The collection lets those submerged perspectives question the certainty that swallowed them. A vision promising to end suffering has produced suffering on an unimaginable scale; declaring every result perfect cannot resolve the contradiction. The Witness answers doubt by cutting it away and insisting that dissent has no place within it. Read alongside the raid and the campaign’s dissenters, these fragments make your enemy’s fractured unity personal. Inside the vast intention you defeated were lives that could have become something else.',
      ],
      originalText: { label: 'Full original The Rubicon entries', url: 'https://www.ishtar-collective.net/categories/book-the-rubicon' },
      sources: [
        { label: 'The Rubicon — archived game text and raid unlocks', url: 'https://www.destinypedia.com/Lore:The_Rubicon' },
        { label: 'Eunoe — the Witness’s response to dissent', url: 'https://www.ishtar-collective.net/entries/eunoe' },
      ],
    },
  ],
}
