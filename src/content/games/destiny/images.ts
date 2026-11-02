import type { StoryImage } from '../../types'

const permission = 'Official Bungie promotional image, linked directly for this noncommercial fan draft. Bungie’s fan-content guidelines are not a blanket reuse license; direct linking does not grant permission.'

// Official page assets only; no local copies. Dimensions were checked in the browser.
export const destinyImages: Record<string, StoryImage[]> = {
  'taken-king': [{
    src: 'https://www.bungie.net/pubassets/41363/dreadnaught_ingame_sky.jpg',
    alt: 'Dark Hive pillars on the Dreadnaught beneath the sunlit ice and debris of Saturn’s rings.',
    caption: 'Saturn’s rings seen from the Dreadnaught, in Bungie’s original Taken King environment preview.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/News/article/13316',
    permission,
    width: 1920,
    height: 1080,
  }],
  forsaken: [{
    src: 'https://www.bungie.net/7/ca/destiny/products/forsaken/fspk-screenshot-raid-full1.jpg',
    alt: 'A pale bridge leads across a chasm toward the Dreaming City’s towering Awoken fortress.',
    caption: 'The Dreaming City, where the pursuit of Uldren opens into the mysteries of Last Wish.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/Destiny/Forsaken',
    permission,
    width: 1920,
    height: 1080,
  }],
  shadowkeep: [{
    src: 'https://www.bungie.net/pubassets/pkgs/153/153499/buy_shadowkeep_screenshot_1.jpg',
    alt: 'Red Hive towers and narrow stone bridges rise above the darkness of the Pit of Heresy.',
    caption: 'The Pit of Heresy carries the lunar campaign beneath the surface and into the Hive’s hidden rituals.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/Destiny/Buy/Shadowkeep',
    permission,
    width: 1920,
    height: 1080,
  }],
  'beyond-light': [{
    src: 'https://www.bungie.net/pubassets/pkgs/177/177985/buy_overview_1080_beyondlight.jpg',
    alt: 'Three armed Guardians in cold-weather armor stand on a snowy ridge on Europa.',
    caption: 'Beyond Light takes the Guardians to Europa’s frozen frontier.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/Destiny/Buy/BeyondLight',
    permission,
    width: 1920,
    height: 1080,
  }],
  'witch-queen': [{
    src: 'https://www.bungie.net/pubassets/pkgs/152/152425/wq_media_screenshots_1_1080.jpg',
    alt: 'Dense trees and hanging vegetation surround still water in Savathûn’s Throne World.',
    caption: 'The swamps of Savathûn’s Throne World conceal another side of her carefully ordered kingdom.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/Destiny/WitchQueen/media',
    permission,
    width: 1920,
    height: 1080,
  }],
  'final-shape': [{
    src: 'https://www.bungie.net/pubassets/pkgs/177/177548/buy_overview_2_1080.jpg',
    alt: 'Three Guardians stand in a green valley inside the Traveler beneath an immense, fractured sky.',
    caption: 'Inside the Pale Heart, familiar landscapes become part of a world reshaped by memory and conflict.',
    credit: 'Bungie',
    sourceUrl: 'https://www.bungie.net/7/en/Destiny/Buy/thefinalshape',
    permission,
    width: 1920,
    height: 1080,
  }],
}
