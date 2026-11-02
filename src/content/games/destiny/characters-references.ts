import type { StoryCharacter, StoryPortrait } from '../../types'

const sourceUrl = 'https://www.bungie.net/7/en/News/article/51054'
const permission = 'Official Bungie artist reference image, directly linked for this noncommercial fan draft. Bungie’s fan-content guidelines are not a blanket reuse license; linking does not grant permission.'
const assetRoot = 'https://images.contentstack.io/v3/assets/blte410e3b15535c144/'

function referencePortrait(
  file: string,
  fromChapter: string,
  alt: string,
  caption: string,
  crop: NonNullable<StoryPortrait['crop']>,
): StoryPortrait {
  return {
    src: `${assetRoot}${file}`,
    alt, caption, fromChapter, crop,
    credit: 'Bungie', sourceUrl, permission,
    width: 3840, height: 2160,
  }
}

export const referenceCharacters: StoryCharacter[] = [
  {
    id: 'witness', name: 'The Witness', aliases: ['the Witness', 'The Witness', 'Witness'],
    images: [referencePortrait(
      'blt8402d05aa033c54a/6627cb68a02ad79e8cee9009/cosplay_sheet_the-witness.jpg',
      'witch-queen',
      'The Witness’s pale face, large black eyes, and sharply raised black collar.',
      'The Witness. Detail from Bungie’s character reference sheet.',
      { x: 2160, y: 920, width: 720, height: 480 },
    )],
  },
  {
    id: 'rohan', name: 'Rohan', aliases: ['Rohan'],
    images: [
      referencePortrait(
        'blt35c291b6cb4ff892/6449a4a1d57e320df0d81653/cosplay_sheet_rohanThumb.jpg',
        'lightfall-defiance',
        'Rohan with a gray beard, silver head armor, and a dark green collar.',
        'Rohan, the veteran Cloud Strider. Character reference detail.',
        { x: 145, y: 1435, width: 710, height: 510 },
      ),
      referencePortrait(
        'blt35c291b6cb4ff892/6449a4a1d57e320df0d81653/cosplay_sheet_rohanThumb.jpg',
        'lightfall-defiance',
        'Rohan’s face and metallic shoulder armor from the opposite angle.',
        'Rohan’s armor and profile. Character reference detail.',
        { x: 900, y: 1435, width: 710, height: 510 },
      ),
    ],
  },
  {
    id: 'nezarec', name: 'Nezarec', aliases: ['Nezarec'],
    images: [referencePortrait(
      'blt9306be6aee4de5b5/6449a49fde40d20defb3d3f5/cosplay_sheet_nezarecThumb.jpg',
      'lightfall-defiance',
      'Nezarec’s dark helmet, cluster of colored eyes, and red upper body.',
      'Nezarec as he appears in Root of Nightmares. Character reference detail.',
      { x: 45, y: 1550, width: 615, height: 440 },
    )],
  },
]
