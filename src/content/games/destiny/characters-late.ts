import type { StoryCharacter, StoryPortrait } from '../../types'

const permission = 'Official Bungie game or promotional image, directly linked for this noncommercial fan draft. Bungie’s fan-content guidelines are not a blanket reuse license; linking does not grant permission.'
const vendorSource = 'https://www.bungie.net/common/destiny2_content/json/en/DestinyVendorDefinition-a8ba855a-93c7-4014-8f2e-d92357fdfb42.json'

function vendorPortrait(file: string, fromChapter: string, alt: string, caption: string): StoryPortrait {
  return {
    src: `https://www.bungie.net/common/destiny2_content/icons/${file}`,
    alt, caption, fromChapter,
    credit: 'Bungie', sourceUrl: vendorSource, permission,
    width: 525, height: 150,
  }
}

function referencePortrait(src: string, fromChapter: string, caption: string, crop: NonNullable<StoryPortrait['crop']>): StoryPortrait {
  return {
    src, fromChapter, alt: caption, caption, crop,
    credit: 'Bungie', sourceUrl: 'https://www.bungie.net/7/en/News/article/51054', permission,
    width: 3840, height: 2160,
  }
}

export const lateCharacters: StoryCharacter[] = [
  {
    id: 'crow', name: 'Crow', aliases: ['Crow', 'the Crow'],
    images: [referencePortrait('https://www.bungie.net/pubassets/pkgs/156/156369/cosplay_sheet_crowThumb.jpg', 'hunt-chosen', 'Crow. Detail from Bungie’s character reference sheet.', { x: 125, y: 1430, width: 570, height: 515 })],
  },
  {
    id: 'caiatl', name: 'Empress Caiatl', aliases: ['Empress Caiatl', 'Caiatl'],
    images: [{
      src: 'https://help.bungie.net/hc/article_attachments/29835190236692',
      alt: 'Empress Caiatl’s tusked helmet and blue-and-gold armor in the Season of the Chosen banner.',
      caption: 'Caiatl, Empress of the Cabal.',
      fromChapter: 'hunt-chosen', width: 1100, height: 250,
      credit: 'Bungie', sourceUrl: 'https://help.bungie.net/hc/en-us/articles/360055477412-Destiny-2-Season-of-the-Chosen', permission,
    }],
  },
  {
    id: 'saint-14', name: 'Saint-14', aliases: ['Saint-14', 'Saint'],
    images: [referencePortrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt4021c1ba223ea54b/6449a4a17ae5822b2414c70d/cosplay_sheet_saint-14Thumb.jpg', 'dawn-worthy-arrivals', 'Saint-14. His crested helmet and heavy Titan armor.', { x: 85, y: 1400, width: 835, height: 580 })],
  },
  {
    id: 'variks', name: 'Variks', aliases: ['Variks the Loyal', 'Variks'],
    images: [vendorPortrait('0076818e0c236b4b6c2bdc67e1a7b654.jpg', 'house-of-wolves', 'Variks in a blue horned helmet, breathing mask, and thick fur collar.', 'Variks the Loyal.')],
  },
  {
    id: 'petra', name: 'Petra Venj', aliases: ['Petra Venj', 'Petra'],
    images: [vendorPortrait('7e218ae467b8ff2a01d27017e96e7e19.jpg', 'house-of-wolves', 'Petra Venj, an Awoken woman with red hair and a dark patch over one eye.', 'Petra Venj, the Queen’s Wrath.')],
  },
  {
    id: 'savathun', name: 'Savathûn', aliases: ['Savathûn', 'Savathun'],
    excludedPhrases: ['Savathûn’s Song', 'Savathun’s Song'],
    images: [{
      src: 'https://cdnb.artstation.com/p/assets/images/images/046/978/725/4k/eric-pfeiffer-savathun-baptism-watermarked.jpg?1646436900',
      alt: 'An early design of Savathûn with a broad pale crown and three glowing eyes, emerging from dark water.',
      caption: 'Savathûn’s original form, explored in early development concept art.',
      fromChapter: 'taken-king', untilChapter: 'witch-queen', width: 3346, height: 1882,
      credit: 'Eric Scott Pfeiffer / Bungie', sourceUrl: 'https://www.ericscottpfeiffer.com/projects/6bR4Pr', permission,
    }, {
      src: 'https://live.staticflickr.com/65535/51676096149_547099bfec_h.jpg',
      alt: 'Savathûn enclosed in a suspended purple crystal inside an Awoken chamber.',
      caption: 'Savathûn’s crystal prison during Season of the Lost.',
      fromChapter: 'splicer-lost', untilChapter: 'witch-queen', width: 1600, height: 900,
      credit: 'Bungie', sourceUrl: 'https://blog.playstation.com/2021/11/16/savathun-revealed-planting-the-seeds-of-the-witch-queens-deception/', permission,
    }, {
      src: 'https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt10172685d0baa391/610c28d8f0c97e39497db48f/wq_1_savathun_bg_desktop.jpg',
      alt: 'Savathûn in her towering, spiked crown, with a Hive Ghost floating above her shoulder.',
      caption: 'Savathûn as she appears in The Witch Queen.',
      fromChapter: 'witch-queen', width: 1920, height: 1430,
      credit: 'Bungie', sourceUrl: 'https://www.bungie.net/7/en/Destiny/WitchQueen/media', permission,
    }],
  },
  {
    id: 'nimbus', name: 'Nimbus', aliases: ['Nimbus'],
    images: [
      referencePortrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blte0adc8f5d5ab031f/6449a49fd5d03c0794f153d4/cosplay_sheet_nimbusThumb.jpg', 'lightfall-defiance', 'Nimbus, Cloud Strider of Neomuna. Character reference detail.', { x: 100, y: 1400, width: 700, height: 575 }),
      {
        src: 'https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt2c7d3171ea1646b1/63d29fd1c718e411f9b3601d/lfl-neomuna-img3-1920x1080.jpg',
        alt: 'Nimbus balancing on a flying silver board above Neomuna’s illuminated buildings.',
        caption: 'Nimbus takes flight over Neomuna.',
        fromChapter: 'lightfall-defiance', width: 1920, height: 1080,
        credit: 'Bungie', sourceUrl: 'https://www.bungie.net/7/en/Destiny/Lightfall', permission,
      },
    ],
  },
  {
    id: 'riven', name: 'Riven', aliases: ['Riven of a Thousand Voices', 'Riven'],
    images: [{
      src: 'https://www.bungie.net/7/ca/destiny/products/forsaken/v2/desktop/raids_lastwish_bg.jpg',
      alt: 'Riven’s enormous, ridged head and curved tendrils emerge from deep blue darkness.',
      caption: 'Riven, the Ahamkara at the heart of Last Wish.',
      fromChapter: 'forsaken', width: 1920, height: 1205,
      credit: 'Bungie', sourceUrl: 'https://www.bungie.net/7/en/Destiny/Forsaken', permission,
    }],
  },
  {
    id: 'shaxx', name: 'Lord Shaxx', aliases: ['Lord Shaxx', 'Shaxx'],
    images: [referencePortrait('https://www.bungie.net/pubassets/pkgs/156/156369/cosplay_sheet_lord-shaxxThumb.jpg', 'destiny', 'Lord Shaxx, with one horn broken off. Character reference detail.', { x: 1280, y: 1450, width: 690, height: 490 })],
  },
  {
    id: 'sloane', name: 'Sloane', aliases: ['Deputy Commander Sloane', 'Sloane'],
    images: [vendorPortrait('bcd1e5d3593bede2d1edf06a583e8a47.jpg', 'red-war', 'Sloane with short dark hair and blue Titan armor on her shoulder.', 'Sloane, as she appears on Titan during the Red War.')],
  },
  {
    id: 'asher', name: 'Asher Mir', aliases: ['Asher Mir', 'Asher'],
    images: [vendorPortrait('3346e8f68dc96968699625081169fe0c.jpg', 'red-war', 'Asher Mir, a pale Awoken researcher with white hair and glowing eyes.', 'Asher Mir, the researcher on Io.')],
  },
  {
    id: 'failsafe', name: 'Failsafe', aliases: ['Failsafe'],
    images: [vendorPortrait('2e233b3de01ae021854344968c7b27fa.jpg', 'red-war', 'Failsafe’s circular computer core surrounded by the orange light of the Exodus Black.', 'Failsafe, the Exodus Black’s surviving artificial intelligence.')],
  },
]
