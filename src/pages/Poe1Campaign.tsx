import { acts, patch } from '../data/poe1Campaign'
import { walkthrough } from '../data/poe1Walkthrough'
import PoeCampaign from './PoeCampaign'

export default function Poe1Campaign() {
  return (
    <PoeCampaign game={1} acts={acts} patch={patch} walkthrough={walkthrough}>
      <p><strong>What counts?</strong> The 41 permanent reward stops cover skill points, bandit bonuses, Pantheon powers, trials and Labyrinths. The three optional hideout stops are Helena, Faustus and Lilly. Turn off <strong>Hideout stops</strong> if you already have them. Your checks are kept. Flasks, early gem shopping and story directions never count.</p>
      <p><strong>Bandits in Act 2.</strong> Choose one reward before the Broken Bridge. A slain bandit drops one amulet. Give two to the bandit you help or three to Eramir. Mark <strong>Apex received</strong> after the hand-in. This completes one stop and fills the encounter checks. Uncheck the Apex to correct your plan. Changes here only affect this guide.</p>
      <p><strong>Check your books.</strong> Type <code>/passives</code> in chat after Act 10. Look for 24 quest points if you killed all three bandits, or 23 if you helped one. Use each book in your inventory. The Way Forward counts in Act 1 even though you finish it in Act 2.</p>
      <p><strong>Check the plaza.</strong> The first six trials unlock Normal, the next three count towards Cruel and the final three towards Merciless. Each Labyrinth grants two points at its altar. For the last two, finish Merciless, reach level 68 and take an Offering to the Goddess to the Eternal Labyrinth.</p>
      <p><strong>Check resistances.</strong> After Kitava in Acts 5 and 10, you lose 30% to all resistances each time. Aim for 75% fire, cold and lightning resistance in the defence panel before maps.</p>
      <p>Patch {patch} · Standard campaign. Arrows show a suggested route. Follow zone names as layouts vary. A ↩ means return to a previous waypoint or junction. Check the <a href="https://poedb.tw/us/Quest">quest log</a>, <a href="https://poedb.tw/us/The_Lords_Labyrinth">trial locations</a>, <a href="https://guides.craftman.dev/poe1/3.30/leveling/">levelling routes</a> and <a href="https://www.pathofexile.com/forum/view-forum/patch-notes">patch notes</a>.</p>
    </PoeCampaign>
  )
}
