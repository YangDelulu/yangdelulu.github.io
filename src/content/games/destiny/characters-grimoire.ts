import type { StoryCharacter, StoryPortrait } from '../../types'

function portrait(file: string, caption: string, fromChapter: string): StoryPortrait {
  return {
    src: `https://www.bungie.net/common/destiny_content/grimoire/hr_images/${file}`,
    alt: caption, caption, fromChapter, width: 560, height: 728,
    credit: 'Bungie', sourceUrl: 'https://www.bungie.net/en/Grimoire',
    permission: 'Official Bungie high-resolution Grimoire art, directly linked for this noncommercial fan draft; linking does not grant reuse permission.',
  }
}

export const grimoireCharacters: StoryCharacter[] = [
  {
    id: "uldren", name: "Uldren Sov", aliases: ["Prince Uldren", "Uldren Sov", "Uldren"],
    images: [portrait("105060_c66ae5777b0811fda2ac95c81076199d.jpg", "The Queen's Brother — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "rasputin", name: "Rasputin", aliases: ["Rasputin"],
    images: [portrait("107010_25097097211250951c97d4a1f97ca0a5.jpg", "Rasputin’s installation. The Warmind is an intelligence, not a humanoid figure.", "destiny")],
  },
  {
    id: "atheon", name: "Atheon", aliases: ["Atheon"],
    images: [portrait("603070_55e120551c0b9d5acbe1e7defaf7af29.jpg", "Atheon, Time's Conflux — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "phogoth", name: "Phogoth", aliases: ["Phogoth"],
    images: [portrait("601060_8130048b11fba89f6663b060321a4ce7.jpg", "Phogoth, the Untamed — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "sekrion", name: "Sekrion", aliases: ["Sekrion"],
    images: [portrait("601080_00b76a808c8e2f2c836be35fccbd571a.jpg", "Sekrion, Nexus Mind — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "aksor", name: "Aksor", aliases: ["Aksor"],
    images: [portrait("601140_e03c5de2dcae52a6657e4f3f68ac9717.jpg", "Aksor, Archon Priest — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "valus-taaurc", name: "Valus Ta’aurc", aliases: ["Valus Ta’aurc"],
    images: [portrait("601120_b68ba11be43e787f955d622a8ac66994.jpg", "Valus Ta'aurc — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "psion-flayers", name: "The Psion Flayers", aliases: ["Psion Flayers"],
    images: [portrait("601040_83be4f4475672d018cad37a6626c1f26.jpg", "The Psion Flayers — original Destiny Grimoire illustration.", "destiny")],
  },
  {
    id: "omnigul", name: "Omnigul", aliases: ["Omnigul"],
    images: [portrait("601071_caf78e01f3f76e2711f95131078b3298.jpg", "Omnigul, Will of Crota — original Destiny Grimoire illustration.", "dark-below")],
  },
  {
    id: "undying-mind", name: "The Undying Mind", aliases: ["the Undying Mind", "Undying Mind"],
    images: [portrait("603073_428ee1a8c5b4fa6ba9af12cd6a9dd8ba.jpg", "The Undying Mind — original Destiny Grimoire illustration.", "dark-below")],
  },
  {
    id: "taniks", name: "Taniks, the Scarred", aliases: ["Taniks, the Scarred", "Taniks"],
    images: [portrait("601149_2101cbafbd711422fde8278a06ba91f2.jpg", "Taniks, the Scarred — original Destiny Grimoire illustration.", "house-of-wolves")],
  },
  {
    id: "skolas", name: "Skolas", aliases: ["Skolas"],
    images: [portrait("601904_94eb22ee353b2e881a853980ce361ce4.jpg", "Skolas: Defeated — original Destiny Grimoire illustration.", "house-of-wolves")],
  },
  {
    id: "alak-hul-darkblade", name: "Alak-Hul, the Darkblade", aliases: ["Alak-Hul, the Darkblade", "Alak-Hul"],
    images: [portrait("700540_06c10d8046a73712205b23fc4f3f2e49.jpg", "Alak-Hul, the Darkblade — original Destiny Grimoire illustration.", "taken-king")],
  },
  {
    id: "malok", name: "Malok", aliases: ["Malok"],
    images: [portrait("770010_9949389675af31a65897416c61851385.jpg", "Malok, Pride of Oryx — original Destiny Grimoire illustration.", "taken-king")],
  },
  {
    id: "aksis", name: "Aksis", aliases: ["Aksis"],
    images: [portrait("800425_528680156ef66a57a8f35b5694f10a3d.jpg", "Aksis, Archon Prime — original Destiny Grimoire illustration.", "rise-of-iron")],
  },
  {
    id: "vosik", name: "Vosik", aliases: ["Vosik"],
    images: [portrait("800426_8a407e477612e5e8e38a7c7847e21bf1.jpg", "Vosik, the Archpriest — original Destiny Grimoire illustration.", "rise-of-iron")],
  },
  {
    id: "kovik", name: "Kovik", aliases: ["Kovik"],
    images: [portrait("800427_9a88147d9817f6f6f91a71bbb0a80464.jpg", "Kovik, Splicer Priest — original Destiny Grimoire illustration.", "rise-of-iron")],
  },
  {
    id: "sepiks-perfected", name: "Sepiks Perfected", aliases: ["Sepiks Perfected"],
    images: [portrait("800428_c5d8ca67425796c78730b3d421fa1ad4.jpg", "Sepiks Perfected — original Destiny Grimoire illustration.", "rise-of-iron")],
  },
  {
    id: "shiro-4", name: "Shiro-4", aliases: ["Shiro-4"],
    images: [portrait("800406_20562f98765240b20dbf924b6816459f.jpg", "Shiro-4 — original Destiny Grimoire illustration.", "rise-of-iron")],
  },
]
