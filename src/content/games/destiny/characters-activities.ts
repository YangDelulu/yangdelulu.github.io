import type { StoryCharacter, StoryPortrait } from '../../types'

function portrait(src: string, caption: string, fromChapter: string, width: number, height: number,
  sourceUrl = 'https://www.bungie.net/Platform/Destiny2/Manifest/'): StoryPortrait {
  return { src, caption, alt: caption, fromChapter, width, height, credit: 'Bungie', sourceUrl,
    permission: 'Official Bungie game/promotional image, directly linked for this noncommercial fan draft; linking does not grant reuse permission.' }
}

export const activityCharacters: StoryCharacter[] = [
  {
    id: "devrim", name: "Devrim Kay", aliases: ["Devrim Kay", "Devrim"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/fd0ba5806a7b2c679f8970609e1fec41.jpg", "Devrim Kay — official character portrait.", "red-war", 525, 150)],
  },
  {
    id: "hawthorne", name: "Suraya Hawthorne", aliases: ["Suraya Hawthorne", "Hawthorne"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/1cff60fe30d95b5abc09bc80c8b6a4b0.jpg", "Suraya Hawthorne — official character portrait.", "red-war", 525, 150)],
  },
  {
    id: "lakshmi", name: "Lakshmi-2", aliases: ["Lakshmi-2", "Lakshmi"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/70ce659ab213faa350604b2258ffa1fc.jpg", "Lakshmi-2 — official character portrait.", "splicer-lost", 525, 150)],
  },
  {
    id: "amanda", name: "Amanda Holliday", aliases: ["Amanda Holliday", "Amanda"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/ce991b9bd7e0a6b689469ffb7544af0e.jpg", "Amanda Holliday — official character portrait.", "red-war", 525, 150)],
  },
  {
    id: "shaw-han", name: "Shaw Han", aliases: ["Shaw Han"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/0413c2e999938cba617b1cd28cfe8a44.jpg", "Shaw Han — official character portrait.", "beyond-light", 525, 150)],
  },
  {
    id: "fynch", name: "Fynch", aliases: ["Fynch"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/81b5ec6138c1145c36fa8eab56f69af7.jpg", "Fynch — official character portrait.", "witch-queen", 525, 150)],
  },
  {
    id: "spider", name: "Spider", aliases: ["the Spider", "Spider"],
    images: [portrait("https://www.bungie.net/common/destiny2_content/icons/0a52c133db8448f91d323d30aee3ad40.jpg", "Spider — official character portrait.", "forsaken", 525, 150)],
  },
  {
    id: "sepiks-prime", name: "Sepiks Prime", aliases: ["Sepiks Prime"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/cosmodrome_devils_lair.jpg", "Sepiks Prime above the ruins of the Devils’ Lair.", "destiny", 1280, 720)],
  },
  {
    id: "saber-2", name: "S.A.B.E.R.-2", aliases: ["S.A.B.E.R.-2"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/cosmodrome_fallen_saber.jpg", "The massive S.A.B.E.R.-2 shank.", "taken-king", 1280, 720)],
  },
  {
    id: "navota", name: "Navôta", aliases: ["Navôta", "Navota"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/cosmodrome-strike-gantry.jpg", "Navôta, the Hive Wizard confronted in the Cosmodrome.", "beyond-light", 1280, 720)],
  },
  {
    id: "calus", name: "Emperor Calus", aliases: ["Emperor Calus", "Calus"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/raid_gluttony.jpg", "Calus’s gilded likeness aboard the Leviathan.", "red-war", 1280, 720)],
  },
  {
    id: "rhulk", name: "Rhulk", aliases: ["Rhulk", "Rhulk"],
    images: [portrait("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt63dc3bb3686f9897/664536771f117e7dfe2b1752/Rhulk.png", "Rhulk inside the sunken Pyramid.", "witch-queen", 3840, 2160, "https://www.bungie.net/7/en/News/article/twid-05-16-2024")],
  },
  {
    id: "atraks", name: "Atraks-1", aliases: ["Atraks-1", "Atraks-1"],
    images: [portrait("https://images.contentstack.io/v3/assets/blte410e3b15535c144/bltc45f378def5373e5/66329594e664765e76d4495f/Atraks.png", "Atraks-1 in the Deep Stone Crypt.", "beyond-light", 1920, 1080, "https://www.bungie.net/7/en/News/article/twid-05-02-2024")],
  },
  {
    id: "caretaker", name: "The Caretaker", aliases: ["The Caretaker", "Caretaker"],
    images: [portrait("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blte46e9f4569035b1e/66329595d63d2252aab8d18f/Caretaker.png", "The Caretaker, the Scorn experiment within Rhulk’s Pyramid.", "witch-queen", 1400, 785, "https://www.bungie.net/7/en/News/article/twid-05-02-2024")],
  },
  {
    id: "fikrul", name: "Fikrul", aliases: ["Fikrul", "the Fanatic"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/nightmare_hunt_insanity.jpg", "Fikrul’s likeness, depicted in Bungie’s Nightmare Hunt artwork.", "shadowkeep", 1280, 720)],
  },
  {
    id: "ghaul", name: "Dominus Ghaul", aliases: ["Dominus Ghaul", "Ghaul"],
    images: [portrait("https://www.bungie.net/img/destiny_content/pgcr/nightmare_hunt_rage.jpg", "Dominus Ghaul’s armored likeness, depicted in Bungie’s Nightmare Hunt artwork.", "shadowkeep", 1280, 720)],
  },
]
