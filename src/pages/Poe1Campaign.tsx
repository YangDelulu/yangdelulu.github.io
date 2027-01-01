import { acts, patch } from '../data/poe1Campaign'
import PoeCampaign from './PoeCampaign'

export default function Poe1Campaign() {
  return (
    <PoeCampaign game={1} acts={acts} patch={patch}>
      <p><strong>What counts?</strong> Numbered stops cover passive points, Pantheon powers, Ascendancy and lasting unlocks. If a trial or vendor is already available, mark it done. Unnumbered flags guide you through the story. You can skip the Act 1 trip to Tidal Island for a Quicksilver Flask and the Act 3 Library quest for Siosa’s gem shop.</p>
      <p><strong>Choose one bandit reward.</strong> Plan your choice in Act 2 before the Broken Bridge. The map updates all three encounters. Mark the quest done only after you receive the Apex. Your selection here only changes the guide.</p>
      <p><strong>Check your books.</strong> Type <code>/passives</code> in chat after Act 10. Look for 24 quest points if you killed all three bandits, or 23 if you helped one. Use each book in your inventory. The Way Forward counts in Act 1 even though you finish it in Act 2.</p>
      <p><strong>Check the plaza.</strong> The first six trials unlock Normal, the next three count towards Cruel and the final three towards Merciless. Each Labyrinth grants two points at its altar. For the last two, finish Merciless, reach level 68 and take an Offering to the Goddess to the Eternal Labyrinth.</p>
      <p><strong>Check resistances.</strong> After Kitava in Acts 5 and 10, you lose 30% to all resistances each time. Aim for 75% fire, cold and lightning resistance in the defence panel before maps.</p>
      <p>Patch {patch} · Standard campaign. Arrows show a suggested route. Follow zone names as layouts vary. A ↩ means return to a previous waypoint or junction. Check the <a href="https://poedb.tw/us/Quest">quest log</a>, <a href="https://poedb.tw/us/The_Lords_Labyrinth">trial locations</a>, <a href="https://guides.craftman.dev/poe1/3.30/leveling/">levelling routes</a> and <a href="https://www.pathofexile.com/forum/view-forum/patch-notes">patch notes</a>.</p>
    </PoeCampaign>
  )
}
