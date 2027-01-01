import { acts, patch } from '../data/poeCampaign'
import PoeCampaign from './PoeCampaign'

export default function Poe2Campaign() {
  return (
    <PoeCampaign game={2} acts={acts} patch={patch}>
      <p>Expect 100 Spirit from the three skulls (30 + 30 + 40) and 24 passive points across the campaign and Doryani’s first map hand-in. This excludes levelling and Expedition. Finish the two higher Ascension Trials separately for eight ascendancy points overall.</p>
      <p>Before leaving an act, check Passive Skills → Character Bonuses. Use the <a href="https://www.reddit.com/r/PathOfExile2/comments/1yi20mu/campaign_character_bonus_respec/">in-game bonuses panel</a> for choices and check map icons for passive books. Check Finn on the Freythorn hand-in. The extra life brew and Blind Beast potion remain unconfirmed in the launch bonus data. Check the Beast Pen on Isle of Kin and use the potion if it drops. The <a href="https://poe2db.tw/us/Trial_of_the_Ancestors">launch quest</a> points to Matiki in the Volcanic Warrens. Follow your quest marker if he moves.</p>
      <p>Patch {patch} · Checked 12 Dec 2026. The routes use area connections, quest requirements, rewards and map layouts from Steam build 27331740, cross-checked with <a href="https://poe2db.tw/us/Quest">PoE2DB</a> and <a href="https://raiddex.com/en/path-of-exile-2/quests">RaidDex</a>. The illustrations are decorative. Diagrams combine surface and underground areas. Follow the named exits and use ↩ for a return trip. The caravan moves between branches. References include the <a href="https://www.poe2-leveling.com/">campaign maps</a> and the <a href="https://mobalytics.gg/poe-2/guides/campaign-layout-act-1">Grelwood route</a>. <a href="https://pathofexile2.com/news/683">Release notes ↗</a></p>
    </PoeCampaign>
  )
}
