// Each entry follows the act's place IDs. Stops and route notes reuse their map text.
export type Step = {
  via: string
  title?: string
  detail?: string
  stop?: string
  note?: string
  optional?: boolean
}

const story = (via: string, title: string, detail: string): Step => ({ via, title, detail })
const tip = (via: string, title: string, detail: string): Step => ({ via, title, detail, optional: true })
const note = (id: string, via: string): Step => ({ note: id, via })
const reward = (stop: string, via: string, detail?: string): Step => ({ stop, via, detail })

export const walkthrough: Step[][] = [
  [
    story('start town coast', 'Reach Lioneye’s Watch', 'Equip your weapon and first gem, defeat Hillock and talk to Tarkleigh. Pick up the Coast waypoint near the Mud Flats exit.'),
    note('tidal', 'coast tidal'),
    story('coast mud passage', 'Open the Submerged Passage', 'Find all three glyphs in the rhoa nests. Use them at the wall by the waterfall. Take the waypoint inside the passage.'),
    tip('mud pool', 'A Dirty Job', 'Clearing the Fetid Pool gives refund points. Skip the full clear unless you need to respec.'),
    reward('depths', 'passage depths', 'Take the side path down, kill the Dweller and collect Tarkleigh’s Book of Skill. Return to the Submerged Passage for the Ledge.'),
    reward('prison', 'passage ledge climb prison'),
    story('prison upper gate ships', 'Defeat Brutus', 'Go through the Upper Prison to the Warden’s Chambers. Kill Brutus, collect your gem in town and continue from Prisoner’s Gate. Take the Ship Graveyard waypoint.'),
    reward('cave', 'ships cave'),
    note('anger', 'ships wrath anger'),
  ],
  [
    story('start town fields cross', 'Open both sides of the forest', 'Reach the Forest Encampment. Take the eastern exit for the Old Fields and the Crossroads waypoint. You can clear the east and west in either order. Choose a bandit reward before attacking anyone.'),
    tip('fields den', 'The Great White Beast', 'The Den is a flask detour. You can go straight to the Crossroads if your flasks are fine.'),
    reward('crypt', 'cross fell crypt'),
    reward('hand', 'crypt hand'),
    reward('sins', 'cross sins1 sins'),
    story('cross kraityn | town river west', 'Find Kraityn and Alira', 'Kraityn is across the Broken Bridge. Return to town and take the west exit to the Riverways. Take the waypoint, then find Alira in the Western Forest. Spare your chosen ally and collect each defeated rival’s amulet.'),
    reward('seal', 'west seal'),
    story('west weaver | river oak', 'Get the spike and find Oak', 'Find the Weaver opposite Alira’s camp. Take Maligaro’s Spike, return to the Riverways waypoint and enter the Wetlands. Find Oak and take the waypoint by the roots.'),
    reward('oak', 'oak'),
    story('oak ruins north', 'Break the Ancient Seal', 'Use Maligaro’s Spike and the Baleful Gem at the Wetlands roots. Break the seal inside the Vaal Ruins, then continue to the Northern Forest.'),
    reward('thicket', 'north thicket'),
    note('pyramid', 'north caverns pyramid'),
  ],
  [
    reward('crem', 'city town slums crem'),
    reward('sewers', 'slums sewers'),
    reward('cats', 'sewers market cats'),
    story('market front docks', 'Collect Dialla’s supplies', 'Take the Battlefront waypoint and the Ribbon Spool from the Blackguard Chest. Enter the Docks for Thaumetic Sulphite. Return to the Battlefront.'),
    story('front solar1 solar | sewers barracks', 'Clear the sewer blockage', 'Give both items to Lady Dialla on Solaris Temple Level 2. Use her Infernal Talc on the blockage near the Sewers waypoint. Enter the Ebony Barracks and take its waypoint.'),
    tip('barracks', 'General Gravicius', 'Defeat the general if you need the gem rewards from Sever the Right Hand. His fight does not block the temple.'),
    reward('luna', 'barracks luna1 luna', 'Defeat Piety on Level 2. Pick up the Tower Key, get Grigor’s skill book in town and return to the Barracks waypoint.'),
    reward('gardens', 'barracks gardens'),
    note('library', 'gardens library archives'),
    reward('lab', 'gardens lab'),
    note('tower', 'gardens sceptre tower'),
  ],
  [
    story('start town lake', 'Open the mines', 'Follow the Aqueduct to Highgate. Kill Voll in the Dried Lake, pick up Deshret’s Banner and use it on the sealed mine entrance in town.'),
    reward('mines', 'town mines1 mines', 'Free Deshret’s Spirit on the second floor. Continue to the Crystal Veins waypoint before returning to Tasuni for your book.'),
    story('mines veins', 'Choose either dream first', 'Both entrances are near Dialla. Return to the Crystal Veins waypoint between branches. You need both eyes before entering the Beast.'),
    note('kaom', 'veins kaomDream kaom'),
    note('arena', 'veins daresso arena'),
    note('harvest', 'veins belly1 belly harvest'),
    story('town ascent', 'Leave Highgate', 'Return to Highgate after Malachai. Climb the Ascent and activate the resonator at the summit to reach the Slave Pens.'),
  ],
  [
    reward('blocks', 'start town blocks'),
    note('innocence', 'blocks square courts innocence'),
    story('innocence burnt ruined', 'Find the Ruined Square waypoint', 'After Innocence, the city changes. Leave through the Torched Courts. Both the Reliquary and the Ossuary branch off the Ruined Square. Take either branch first.'),
    reward('relics', 'ruined relics'),
    note('kitava', 'ruined bone | ruined kitava'),
  ],
  [
    reward('faustus', 'town faustus'),
    reward('strand', 'town strand'),
    story('town coast mud', 'Prepare for the second half', 'Check your resistances after Kitava. Follow the Coast to the Mud Flats and kill the Dishonoured Queen for the Eye of Conquest.'),
    tip('coast tidal', 'Tidal Island revisited', 'The manuscript here is a side trip for gear. The route to the fortress goes through the Mud Flats.'),
    reward('fort', 'mud fort'),
    reward('prison', 'fort ridge prison'),
    reward('fire', 'prison tower gate fire'),
    reward('wet', 'gate forest river wet'),
    story('river south cavern beacon', 'Light the Beacon', 'Take the Black Flag from the chest in the Cavern of Anger. Stand near each fuel cart to escort it, activate the ignition switch and burn the flag at the Beacon.'),
    reward('reef', 'beacon reef', 'Sail with Weylam to the reef. Kill the Brine King, talk to Sin and equip a major power. Sail with Weylam to the Bridge Encampment.'),
  ],
  [
    reward('crypt', 'town bridge cross ruins crypt'),
    reward('trial', 'cross sins sanctum | sins trial'),
    reward('ashen', 'trial den ashen'),
    reward('thicket', 'ashen north thicket'),
    reward('lab', 'north lab'),
    reward('cause', 'north cause'),
    reward('temple', 'cause city temple1 temple'),
  ],
  [
    story('start town toxic cess', 'Open both exits', 'Enter Sarn, follow the Toxic Conduits and turn the valve in Doedre’s arena. Kill her and take the waypoint. The two orb routes can be done in either order.'),
    reward('quay', 'cess quay'),
    reward('grain', 'quay grain'),
    note('solar', 'grain fields solar1 solar'),
    note('hidden', 'grain hidden bath | hidden sun'),
    reward('bath', 'cess prom bath', 'From the Cesspool take the Grand Promenade exit. In the Bath House, take the waypoint and finish the furnace trial. Return here after the High Gardens.'),
    reward('high', 'bath high'),
    note('luna', 'bath moon luna1 luna'),
    reward('twins', 'moon twins | solar1 sun twins', 'Choose either approach to the bridge. Place the Sun and Moon Orbs at the Statue of the Sisters. Defeat both sisters, talk to Sin and enter the Blood Aqueduct.'),
  ],
  [
    story('start town descent desert', 'Cross the Vastiri Desert', 'Reach Highgate and leave through the Descent. Take the desert waypoint, recover the Storm Blade from the chest and find the blocked path to the Oasis.'),
    reward('oasis', 'desert oasis'),
    story('desert hills lake', 'Collect the Basilisk Acid', 'Take the Foothills waypoint before going to the Boiling Lake. Defeat the Basilisk and pick up its acid. Return to the Foothills.'),
    reward('tunnel', 'hills tunnel', 'Finish the blade trial, touch its plaque and continue to the Quarry waypoint. You can visit the shrine and the Refinery in either order.'),
    reward('winds', 'tunnel quarry winds'),
    note('core', 'quarry refinery | quarry belly core'),
  ],
  [
    story('town roof square', 'Rescue Bannon', 'Save Bannon at the Cathedral Rooftop and speak to him. Cross the roof to the Ravaged Square and take the waypoint.'),
    reward('blocks', 'square blocks', 'Kill Vilenta in the Control Blocks arena. Get Lani’s skill book at the docks and return to the square.'),
    tip('square relics', 'Map to Tsoatha', 'The Reliquary here is a gear detour. The three artefacts for a skill point belong to Act 5.'),
    reward('bone', 'square bone'),
    reward('lab', 'bone lab'),
    note('staff', 'square courts staff'),
    reward('kitava', 'square canal kitava'),
    story('town', 'Before your first map', 'Use /passives to check your quest points. Check your resistances, choose your Pantheon powers and speak to Lilly for the Epilogue. Follow Kirac’s introduction to the Atlas.'),
  ],
]
