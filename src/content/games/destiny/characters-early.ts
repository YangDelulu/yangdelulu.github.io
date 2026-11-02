import type { StoryCharacter, StoryPortrait } from '../../types'

const manifest = 'https://www.bungie.net/Platform/Destiny2/Manifest/'
const referenceCollection = 'https://www.bungie.net/7/en/News/article/51054'
const permission = 'Official Bungie artwork used for this local, noncommercial fan commentary. Bungie retains all rights; its fan-content guidance is not a blanket license: https://help.bungie.net/hc/en-us/articles/360049201911-Intellectual-Property-and-Trademarks'

function portrait(
  path: string,
  caption: string,
  fromChapter: string,
  width = 525,
  height = 150,
  sourceUrl = manifest,
  crop?: StoryPortrait['crop'],
): StoryPortrait {
  return {
    src: path.startsWith('https://') ? path : `https://www.bungie.net${path}`,
    alt: caption,
    caption,
    credit: 'Bungie',
    sourceUrl,
    permission,
    width,
    height,
    fromChapter,
    ...(crop ? { crop } : {}),
  }
}

export const earlyCharacters: StoryCharacter[] = [
  {
    id: 'ghost', name: 'Ghost', aliases: ['your Ghost', 'Your Ghost'],
    images: [
      portrait('/common/destiny2_content/screenshots/1715842350.jpg', 'Ghost’s familiar shell.', 'destiny', 1920, 1051),
      portrait('/common/destiny2_content/icons/1f03533eea5db906b9d145fbbfe8d19f.jpg', 'Ghost in the Pale Heart.', 'final-shape'),
    ],
  },
  {
    id: 'zavala', name: 'Commander Zavala', aliases: ['Commander Zavala', 'Zavala'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_zavalaThumb.jpg', 'Zavala.', 'destiny', 3840, 2160, referenceCollection, { x: 50, y: 1400, width: 710, height: 540 }),
      portrait('/common/destiny2_content/icons/0a599ca6fad56a014f14475b73a6a1d8.jpg', 'Commander Zavala, Titan Vanguard.', 'destiny'),
    ],
  },
  {
    id: 'ikora', name: 'Ikora Rey', aliases: ['Ikora Rey', 'Ikora'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_ikora_reyThumb.jpg', 'Ikora Rey, Warlock Vanguard. Character reference detail.', 'destiny', 3840, 2160, referenceCollection, { x: 100, y: 1370, width: 600, height: 575 }),
      portrait('/common/destiny2_content/icons/277f5e09f43a8ba138f0ecf90542b287.jpg', 'Ikora in her field robes.', 'witch-queen'),
    ],
  },
  {
    id: 'cayde', name: 'Cayde-6', aliases: ['Cayde-6', 'Cayde'],
    images: [
      portrait('/common/destiny2_content/icons/b1469cd9f65649c36f8175383d5e4867.jpg', 'Cayde-6, Hunter Vanguard.', 'destiny'),
      portrait('/common/destiny2_content/icons/f0956b443abad2714e87fae18114ead8.jpg', 'Cayde-6 in the Pale Heart.', 'final-shape'),
    ],
  },
  {
    id: 'eris', name: 'Eris Morn', aliases: ['Eris Morn', 'Eris'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_eris_mornThumb.jpg', 'Eris Morn.', 'dark-below', 3840, 2160, referenceCollection, { x: 40, y: 1390, width: 790, height: 575 }),
      portrait('/common/destiny2_content/icons/561ca261c8f5b08b19b691b15a29b97f.jpg', 'Eris Morn with her familiar veil and three glowing eyes.', 'dark-below'),
    ],
  },
  {
    id: 'mara', name: 'Mara Sov', aliases: ['Queen Mara Sov', 'Mara Sov', 'Mara'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_mara-sovThumb.jpg', 'Mara Sov.', 'destiny', 3840, 2160, referenceCollection, { x: 45, y: 1390, width: 800, height: 560 }),
    ],
  },
  {
    id: 'exo-stranger', name: 'The Exo Stranger', aliases: ['The Exo Stranger', 'Exo Stranger', 'the Stranger', 'Stranger', 'Elsie Bray', 'Elsie'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_strangerThumb.jpg', 'The Exo Stranger. Character reference detail.', 'destiny', 3840, 2160, referenceCollection, { x: 80, y: 1390, width: 710, height: 540 }),
    ],
  },
  {
    id: 'saladin', name: 'Lord Saladin', aliases: ['Lord Saladin', 'Saladin'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_lord-saladinThumb.jpg', 'Lord Saladin.', 'rise-of-iron', 3840, 2160, referenceCollection, { x: 100, y: 1400, width: 830, height: 540 }),
      portrait('/img/destiny_content/vendor/override_large_icons/lord_saladin.jpg', 'Lord Saladin in Iron Banner armor.', 'rise-of-iron'),
    ],
  },
  {
    id: 'ana', name: 'Ana Bray', aliases: ['Ana Bray', 'Ana'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_ana-brayThumb.jpg', 'Ana Bray.', 'warmind', 3840, 2160, referenceCollection, { x: 130, y: 1380, width: 730, height: 570 }),
      portrait('/common/destiny2_content/icons/87d8defc659df7747a7a9d7b47708297.jpg', 'Ana Bray on Mars.', 'warmind'),
    ],
  },
  {
    id: 'osiris', name: 'Osiris', aliases: ['Osiris'],
    images: [
      portrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt784bd3eb5ee8ea30/6449a49fdf452f0942b2d3dd/cosplay_sheet_osirisThumb.jpg', 'Osiris.', 'curse-of-osiris', 3840, 2160, referenceCollection, { x: 65, y: 1390, width: 805, height: 560 }),
    ],
  },
  {
    id: 'sagira', name: 'Sagira', aliases: ['Sagira'],
    images: [
      portrait('/common/destiny2_content/screenshots/573576346.jpg', 'Sagira’s distinctive shell.', 'curse-of-osiris', 1920, 1080),
    ],
  },
  {
    id: 'ada', name: 'Ada-1', aliases: ['Ada-1', 'Ada'],
    images: [
      portrait('/common/destiny2_content/icons/e6a489d1386e2928f9a5a33b775b8f03.jpg', 'Ada-1 in the Black Armory.', 'black-armory'),
      portrait('/common/destiny2_content/icons/f2af0324ed9aed5186fef3d3e6873b62.jpg', 'Ada-1 at her workshop.', 'splicer-lost'),
    ],
  },
  {
    id: 'drifter', name: 'The Drifter', aliases: ['The Drifter', 'the Drifter', 'Drifter', 'Wu Ming'],
    images: [
      portrait('/pubassets/pkgs/156/156369/cosplay_sheet_drifterThumb.jpg', 'The Drifter.', 'forsaken', 3840, 2160, referenceCollection, { x: 80, y: 1380, width: 740, height: 535 }),
      portrait('/common/destiny2_content/icons/15019dda029a1e4a7d6399eb7486854c.jpg', 'The Drifter.', 'forsaken'),
    ],
  },

  {
    id: 'crota', name: 'Crota', aliases: ['Crota'],
    images: [
      portrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt8023dab456754205/64f0c82d8c8fe96dfe98bbf8/16x9Standard_1920x1080.jpg', 'Crota. Detail from Bungie’s raid artwork.', 'dark-below', 1920, 1080, 'https://www.bungie.net/7/en/News/article/twid-8-31-2023', { x: 900, y: 30, width: 780, height: 780 }),
      portrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt8023dab456754205/64f0c82d8c8fe96dfe98bbf8/16x9Standard_1920x1080.jpg', 'Crota faces a Guardian fireteam in his throne world.', 'dark-below', 1920, 1080, 'https://www.bungie.net/7/en/News/article/twid-8-31-2023'),
    ],
  },
  {
    id: 'oryx', name: 'Oryx', aliases: ['Oryx'],
    images: [
      portrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt5733363b5909b32b/663c7602aea329218360eb4a/2022_KingsFall_Raid_Press_Kit_Oryx_Compressed_003.jpg', 'Oryx, the Taken King. Detail from Bungie’s raid screenshot.', 'taken-king', 1920, 1080, 'https://www.bungie.net/7/en/News/Article/twid-05-09-2024', { x: 400, y: 0, width: 1100, height: 800 }),
      portrait('https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt5733363b5909b32b/663c7602aea329218360eb4a/2022_KingsFall_Raid_Press_Kit_Oryx_Compressed_003.jpg', 'Oryx towers over the fireteam aboard the Dreadnaught.', 'taken-king', 1920, 1080, 'https://www.bungie.net/7/en/News/Article/twid-05-09-2024'),
    ],
  },
]
