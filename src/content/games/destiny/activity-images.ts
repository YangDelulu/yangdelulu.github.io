import type { StoryImage } from '../../types'

const permission = 'Official Bungie game or promotional artwork, directly linked for this noncommercial fan draft; attribution and linking do not grant a blanket reuse license.'
const manifest = 'https://www.bungie.net/Platform/Destiny2/Manifest/'

function official(src: string, caption: string, sourceUrl: string, width: number, height: number): StoryImage {
  return { src, alt: caption, caption, sourceUrl, width, height, credit: 'Bungie', permission }
}

function activity(file: string, caption: string): StoryImage {
  return official(`https://www.bungie.net/img/destiny_content/pgcr/${file}`, caption, manifest, 1280, 720)
}

function grimoire(file: string, caption: string): StoryImage {
  return official(`https://www.bungie.net/common/destiny_content/grimoire/hr_images/${file}`, caption, 'https://www.bungie.net/en/Grimoire', 560, 728)
}

// Explicit mappings keep original campaigns separate from later reprised activities.
export const activityImages: Record<string, StoryImage[]> = {
  "vault-of-glass": [
    activity("vault_of_glass.jpg", "Vault of Glass — official activity artwork."),
    grimoire("603070_55e120551c0b9d5acbe1e7defaf7af29.jpg", "Atheon, Time's Conflux — original Grimoire illustration."),
  ],
  "strike-devils-lair": [
    activity("cosmodrome_devils_lair.jpg", "The Devils’ Lair — official activity artwork."),
    grimoire("601100_0e2d3e1511abac0e7384d913ce599c66.jpg", "Sepiks Prime — original Grimoire illustration."),
  ],
  "crotas-end": [
    activity("raid_crotas_end.jpg", "Crota’s End — official activity artwork."),
    grimoire("601076_e5335bacba9439569f45bbc1687823b0.jpg", "Crota, Son of Oryx — original Grimoire illustration."),
  ],
  "kings-fall": [
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt5733363b5909b32b/663c7602aea329218360eb4a/2022_KingsFall_Raid_Press_Kit_Oryx_Compressed_003.jpg", "Oryx confronts the fireteam in his throne world. Artwork from the reprised raid.", "https://www.bungie.net/7/en/News/Article/twid-05-09-2024", 1920, 1080),
    activity("raid_kings_fall.jpg", "King’s Fall — official activity artwork."),
  ],
  "strike-fallen-saber": [
    activity("cosmodrome_fallen_saber.jpg", "Fallen S.A.B.E.R. — official activity artwork."),
    grimoire("700410_79fd14eca71e2600f8bfcf3826ff2495.jpg", "S.A.B.E.R.-2 — original Grimoire illustration."),
  ],
  "leviathan": [
    activity("raids_leviathan_eater_of_worlds.jpg", "The Leviathan — exterior activity artwork."),
  ],
  "strike-arms-dealer": [
    activity("strike_the_arms_dealer.jpg", "The Arms Dealer — official activity artwork."),
  ],
  "strike-savathuns-song": [
    activity("strike_savanthuns_song.jpg", "Savathûn’s Song — official activity artwork."),
  ],
  "strike-exodus-crash": [
    activity("strike_exodus_crash.jpg", "Exodus Crash — official activity artwork."),
  ],
  "strike-inverted-spire": [
    activity("strike_inverted_spire.jpg", "The Inverted Spire — official activity artwork."),
  ],
  "strike-pyramidion": [
    activity("strike_the_pyramdion.jpg", "The Pyramidion — official activity artwork."),
  ],
  "strike-lake-of-shadows": [
    activity("strike_lake_of_shadows.jpg", "Lake of Shadows — official activity artwork."),
  ],
  "eater-of-worlds": [
    activity("raids_leviathan_eater_of_worlds.jpg", "The Leviathan — exterior activity artwork."),
  ],
  "strike-tree-of-probabilities": [
    activity("rituals_tree_of_probabilities.jpg", "Tree of Probabilities — official activity artwork."),
  ],
  "strike-garden-world": [
    activity("rituals_a_garden_world.jpg", "A Garden World — official activity artwork."),
  ],
  "spire-of-stars": [
    activity("raid_greed.jpg", "Leviathan, Spire of Stars — official activity artwork."),
  ],
  "strike-strange-terrain": [
    activity("strike_nokris.jpg", "Strange Terrain — official activity artwork."),
  ],
  "strike-will-of-thousands": [
    activity("strike_xol.jpg", "Will of the Thousands — official activity artwork."),
  ],
  "strike-insight-terminus": [
    activity("strike_glee.jpg", "The Insight Terminus — official activity artwork."),
  ],
  "last-wish": [
    activity("raid_beanstalk.jpg", "Last Wish — official activity artwork."),
    official("https://www.bungie.net/pubassets/pkgs/154/154940/buy_overview_1080_3.jpg", "Riven waits beneath the Dreaming City.", "https://www.bungie.net/7/en/Destiny/Buy/Forsaken", 1920, 1080),
  ],
  "shattered-throne": [
    activity("mission_labyrinth.jpg", "The Shattered Throne — official activity artwork."),
    official("https://www.bungie.net/pubassets/pkgs/154/154942/buy_overview_1080_2.jpg", "Eleusinia, the shattered throne world.", "https://www.bungie.net/7/en/Destiny/Buy/Forsaken", 1920, 1080),
  ],
  "strike-broodhold": [
    activity("strike_virgo.jpg", "Broodhold — official activity artwork."),
  ],
  "strike-warden-of-nothing": [
    activity("strike_aries.jpg", "Warden of Nothing — official activity artwork."),
  ],
  "strike-hollowed-lair": [
    activity("strike_taurus.jpg", "The Hollowed Lair — official activity artwork."),
  ],
  "strike-corrupted": [
    activity("strike_gemini.jpg", "The Corrupted — official activity artwork."),
  ],
  "scourge-of-the-past": [
    activity("raids.1305rh0093145r13t5hn10tnz.raid_sunset.jpg", "Scourge of the Past — official activity artwork."),
  ],
  "zero-hour": [
    activity("mission_zerohour.jpg", "Zero Hour — official activity artwork."),
  ],
  "crown-of-sorrow": [
    activity("raid_eclipse.jpg", "Crown of Sorrow — official activity artwork."),
  ],
  "garden-of-salvation": [
    activity("raid_garden_of_salvation.jpg", "Garden of Salvation — official activity artwork."),
    official("https://www.bungie.net/pubassets/pkgs/153/153500/buy_shadowkeep_screenshot_3.jpg", "Waterfalls and flowering cliffs in the Black Garden.", "https://www.bungie.net/7/en/Destiny/Buy/Shadowkeep", 1920, 1080),
  ],
  "pit-of-heresy": [
    activity("dungeon_pit_of_heresy.jpg", "Pit of Heresy — official activity artwork."),
  ],
  "strike-scarlet-keep": [
    activity("strike_the_scarlet_keep.jpg", "The Scarlet Keep — official activity artwork."),
  ],
  "strike-festering-core": [
    activity("strike_the_festering_core.jpg", "The Festering Core — official activity artwork."),
  ],
  "prophecy": [
    activity("dungeon_prophecy.jpg", "Prophecy — official activity artwork."),
  ],
  "deep-stone-crypt": [
    official("https://www.bungie.net/pubassets/pkgs/147/147546/rkamins_beyond_light_cover.jpg", "An industrial interior of the Deep Stone Crypt. Lighting by Ryan Kamins.", "https://www.bungie.net/7/en/News/article/49947", 1920, 1080),
    official("https://www.bungie.net/pubassets/pkgs/146/146890/_15mparker_beyondlight-_59_.jpg", "The Bray laboratories on Europa. Environment art by Madison Parker.", "https://www.bungie.net/7/en/News/article/49947", 1920, 1080),
    activity("europa-raid-deep-stone-crypt.jpg", "Deep Stone Crypt — official activity artwork."),
    official("https://www.bungie.net/pubassets/pkgs/177/177987/buy_overview_2_1080_beyondlight_1.jpg", "The frozen approach to the Deep Stone Crypt.", "https://www.bungie.net/7/en/Destiny/Buy/BeyondLight", 1920, 1080),
  ],
  "strike-disgraced": [
    activity("cosmodrome-strike-gantry.jpg", "The Disgraced — official activity artwork."),
  ],
  "strike-glassway": [
    activity("europa-strike-blackbird.jpg", "The Glassway — official activity artwork."),
    official("https://www.bungie.net/pubassets/pkgs/177/177988/buy_overview_3_1080_beyondlight_1.jpg", "The Vex emerge through the Glassway portal.", "https://www.bungie.net/7/en/Destiny/Buy/BeyondLight", 1920, 1080),
  ],
  "presage": [
    activity("exotic_quest_presage.jpg", "Presage: the abandoned Glykon — official activity artwork."),
  ],
  "strike-proving-grounds": [
    activity("nessus_proving_grounds.jpg", "Proving Grounds — official activity artwork."),
  ],
  "grasp-of-avarice": [
    official("https://www.bungie.net/pubassets/pkgs/154/154930/buy_overview_1080_1.jpg", "A Fallen stronghold concealed beneath the Cosmodrome.", "https://www.bungie.net/7/en/Destiny/Buy/Anniversary", 1920, 1080),
    activity("30th-anniversary-grasp-of-avarice.jpg", "Grasp of Avarice — official activity artwork."),
  ],
  "vow-of-the-disciple": [
    activity("raid_nemesis.jpg", "Vow of the Disciple — official activity artwork."),
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt63dc3bb3686f9897/664536771f117e7dfe2b1752/Rhulk.png", "Rhulk, the Disciple waiting inside the sunken Pyramid.", "https://www.bungie.net/7/en/News/article/twid-05-16-2024", 3840, 2160),
  ],
  "strike-lightblade": [
    activity("strike_lightblade.jpg", "The Lightblade — official activity artwork."),
  ],
  "strike-birthplace-vile": [
    activity("strike_birthplace.jpg", "Birthplace of the Vile — official activity artwork."),
  ],
  "duality": [
    activity("dungeon_duality.jpg", "Duality — official activity artwork."),
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt8df1c6db1fdeb01d/6387cfe31695dc10ab9256d5/wq_5_fig_dungeon1_thumbnail.jpg", "A gilded likeness of Calus frames the journey into his mind.", "https://www.bungie.net/7/en/Destiny/WitchQueen", 718, 424),
  ],
  "spire-of-the-watcher": [
    activity("dungeon_spire_of_the_watcher.jpg", "Spire of the Watcher — official activity artwork."),
  ],
  "root-of-nightmares": [
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt243fdacbc1b6a4a6/6410e45d325d0044fe5fb472/lightfall-raid-1920x1080.jpg", "The Traveler’s growth transforms the interior of the Witness’s Pyramid.", "https://www.bungie.net/7/en/Destiny/Lightfall", 1920, 1080),
  ],
  "strike-hypernet-current": [
    activity("lightfall_strike_plunger.jpg", "HyperNet Current — official activity artwork."),
  ],
  "strike-arms-dealer-shadow-legion": [
    activity("strike_the_arms_dealer.jpg", "The Arms Dealer — official activity artwork."),
  ],
  "strike-lake-shadows-shadow-legion": [
    activity("strike_lake_of_shadows.jpg", "Lake of Shadows — official activity artwork."),
  ],
  "ghosts-of-the-deep": [
    activity("dungeon_ghosts_of_the_deep.jpg", "Ghosts of the Deep — official activity artwork."),
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/bltdfa80da00a0b6667/646e5ac2c9c6e2ca1b29a609/lightfall-dungeon-1920x1080.jpg", "The drowned facilities and overgrown seabed beneath Titan.", "https://www.bungie.net/7/en/Destiny/Lightfall", 1920, 1080),
  ],
  "warlords-ruin": [
    activity("dungeon_ridgeline.jpg", "Warlord’s Ruin — official activity artwork."),
    official("https://images.contentstack.io/v3/assets/blte410e3b15535c144/blt12ebce29ef6f8e5a/65568b6bcefb98183a091de9/lightfall-activity-s23dungeon.jpg", "The mountain fortress above the clouds.", "https://www.bungie.net/7/en/Destiny/Lightfall", 1920, 1080),
  ],
  "strike-liminality": [
    activity("strike_pickaxe.jpg", "Liminality — official activity artwork."),
  ],
  "salvations-edge": [
    activity("raid_splinter.jpg", "Salvation’s Edge — official activity artwork."),
  ],
  "strike-summoning-pits": [
    grimoire("601050_26bbda36247d9c09d86d3cf2d482d149.jpg", "The Summoning Pits — original Grimoire illustration."),
    grimoire("601060_8130048b11fba89f6663b060321a4ce7.jpg", "Phogoth, the Untamed — original Grimoire illustration."),
  ],
  "strike-nexus": [
    grimoire("601070_fab77b69f4105d7f42a60562b4d76d37.jpg", "The Nexus — original Grimoire illustration."),
    grimoire("601080_00b76a808c8e2f2c836be35fccbd571a.jpg", "Sekrion, Nexus Mind — original Grimoire illustration."),
  ],
  "strike-winters-run": [
    grimoire("601130_b02d5e31e2ff560342bd40bd6724f6ab.jpg", "Winter's Run — original Grimoire illustration."),
    grimoire("601140_e03c5de2dcae52a6657e4f3f68ac9717.jpg", "Aksor, Archon Priest — original Grimoire illustration."),
  ],
  "strike-cerberus-vae-iii": [
    grimoire("601110_883bb261a935b603ccd3a76cea0105a4.jpg", "Cerberus Vae III — original Grimoire illustration."),
    grimoire("601120_b68ba11be43e787f955d622a8ac66994.jpg", "Valus Ta'aurc — original Grimoire illustration."),
  ],
  "strike-dust-palace": [
    grimoire("601030_cb1788f589d20f3c8c602fc4d82965ed.jpg", "Dust Palace — original Grimoire illustration."),
    grimoire("601040_83be4f4475672d018cad37a6626c1f26.jpg", "The Psion Flayers — original Grimoire illustration."),
  ],
  "strike-will-of-crota": [
    grimoire("601145_4f7b4d235f1d40d66e93a1a6685b65bc.jpg", "Will of Crota — original Grimoire illustration."),
    grimoire("601071_caf78e01f3f76e2711f95131078b3298.jpg", "Omnigul, Will of Crota — original Grimoire illustration."),
  ],
  "strike-undying-mind": [
    grimoire("601150_0285d531ef5a94ca62a239409e3d8a68.jpg", "The Undying Mind — original Grimoire illustration."),
    grimoire("603073_428ee1a8c5b4fa6ba9af12cd6a9dd8ba.jpg", "The Undying Mind — original Grimoire illustration."),
  ],
  "prison-of-elders": [
    grimoire("509060_1106a173a424b0c225fb9aa0570e9e4b.jpg", "Prison of Elders — original Grimoire illustration."),
    grimoire("601904_94eb22ee353b2e881a853980ce361ce4.jpg", "Skolas: Defeated — original Grimoire illustration."),
  ],
  "strike-shadow-thief": [
    grimoire("601160_f2b2609901154773ff742ae15eb0e3e4.jpg", "The Shadow Thief — original Grimoire illustration."),
    grimoire("601149_2101cbafbd711422fde8278a06ba91f2.jpg", "Taniks, the Scarred — original Grimoire illustration."),
  ],
  "strike-shield-brothers": [
    grimoire("701640_94cabb6c6c58598b64d7b25fad386a9d.jpg", "Shield Brothers — original Grimoire illustration."),
  ],
  "strike-sunless-cell": [
    grimoire("701630_0db27758c75e158f06b9d247c21e6520.jpg", "The Sunless Cell — original Grimoire illustration."),
    grimoire("700540_06c10d8046a73712205b23fc4f3f2e49.jpg", "Alak-Hul, the Darkblade — original Grimoire illustration."),
  ],
  "strike-echo-chamber": [
    grimoire("701650_95ec615bca8bf863a3faccb7548689ef.jpg", "Echo Chamber — original Grimoire illustration."),
  ],
  "strike-blighted-chalice": [
    grimoire("770020_6e5d927bc8161dda1b95711fc8f2a088.jpg", "Blighted Chalice — original Grimoire illustration."),
    grimoire("770010_9949389675af31a65897416c61851385.jpg", "Malok, Pride of Oryx — original Grimoire illustration."),
  ],
  "wrath-of-the-machine": [
    grimoire("800443_93a4a02f080f47e680c2b0a5fc1aba6f.jpg", "Wrath of the Machine — original Grimoire illustration."),
    grimoire("800425_528680156ef66a57a8f35b5694f10a3d.jpg", "Aksis, Archon Prime — original Grimoire illustration."),
    grimoire("800426_8a407e477612e5e8e38a7c7847e21bf1.jpg", "Vosik, the Archpriest — original Grimoire illustration."),
  ],
  "strike-wretched-eye": [
    grimoire("800440_00dddceb245fdb7ce375fbe7221a39e2.jpg", "The Wretched Eye — original Grimoire illustration."),
    grimoire("800427_9a88147d9817f6f6f91a71bbb0a80464.jpg", "Kovik, Splicer Priest — original Grimoire illustration."),
  ],
  "strike-sepiks-perfected": [
    grimoire("800441_f6cca79d790c58517b85dbcf2052e98d.jpg", "Sepiks Perfected — original Grimoire illustration."),
    grimoire("800428_c5d8ca67425796c78730b3d421fa1ad4.jpg", "Sepiks Perfected — original Grimoire illustration."),
  ],
  "strike-abomination-heist": [
    grimoire("800442_bbde54f18c56df22deeff74238a5e49e.jpg", "The Abomination Heist — original Grimoire illustration."),
  ],
  "strike-taniks-perfected": [
    grimoire("801021_44dd8c7744db84619014aed44d7bd50f.jpg", "The Shadow Thief: Revisited — original Grimoire illustration."),
  ],
  "strike-will-of-crota-heroic": [
    grimoire("801020_3f1851f359f2153ebe836c0b5c86e146.jpg", "The Will of Crota: Revisited — original Grimoire illustration."),
    grimoire("601071_caf78e01f3f76e2711f95131078b3298.jpg", "Omnigul, Will of Crota — original Grimoire illustration."),
  ],
}
