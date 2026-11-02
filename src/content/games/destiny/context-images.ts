import type { StoryImage } from '../../types'
import { activityImages } from './activity-images'
import { destinyImages } from './images'

function alongside(images: StoryImage[]): StoryImage[] {
  return [images[0]]
}

// Reuse the original scene caption; a related setting is not a new illustration.
export const contextImages: Record<string, StoryImage[]> = {
  'lore-dust': [{ src: 'https://www.bungie.net/img/destiny_content/pgcr/reckoning.jpg', alt: 'The strange, pale architecture of the Nine’s realm.', caption: 'The Nine’s realm, visited during the Season of the Drifter.', credit: 'Bungie', sourceUrl: 'https://www.bungie.net/Platform/Destiny2/Manifest/', permission: 'Official Bungie activity art, directly linked for this noncommercial fan draft; linking does not grant reuse permission.', width: 1280, height: 720 }],
  'books-of-sorrow': alongside(activityImages['kings-fall']),
  'lore-marasenna': alongside(activityImages['last-wish']),
  'lore-truth-to-power': alongside(activityImages['shattered-throne']),
  'lore-black-armory-papers': alongside(activityImages['scourge-of-the-past']),
  'lore-confessions': alongside(activityImages['leviathan']),
  'lore-chronicon': alongside(activityImages['leviathan']),
  'unveiling': alongside(activityImages['garden-of-salvation']),
  'lore-revelation': alongside(destinyImages.shadowkeep),
  'lore-inquisition-of-the-damned': alongside(activityImages['pit-of-heresy']),
  'lore-legacys-lament': alongside(activityImages['deep-stone-crypt']),
  'lore-captains-log': alongside(activityImages.presage),
  'lore-achilles-weaves-a-cocoon': alongside(destinyImages['beyond-light']),
  'lore-shattered-suns': alongside(activityImages['vow-of-the-disciple']),
  'lore-inspiral': alongside(activityImages['root-of-nightmares']),
  'veil-containment': alongside(activityImages['strike-hypernet-current']),
  'micahs-missing-ghosts': alongside(destinyImages['final-shape']),
  'lore-the-rubicon': alongside(activityImages['salvations-edge']),
}

contextImages['lore-ecdysis'] = alongside(contextImages['lore-dust'])
