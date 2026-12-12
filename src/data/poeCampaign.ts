// Approximate world-map positions, with underground zones unfolded beside their entrances.
// Paths describe travel for this route, including hub travel. They are not room layouts.
export type Place = [name: string, x: number, y: number, kind?: 'town']
export type Stop = {
  at: string
  target: string
  prize: string
  mapPrize?: string
  task: string
  source?: string
  kind?: 'Crafting' | 'Trial' | 'Check' | 'Spirit'
}
export type Act = {
  name: string
  hint: string
  places: Record<string, Place>
  routes: string[]
  branches: string[]
  stops: Stop[]
}

export const patch = '1.0.0'
export const acts: Act[] = [
  {
    name: 'Ogham',
    hint: 'Clear both tombs at the cemetery. Detour to Freythorn before the Farmlands. Check Finn for a life brew.',
    places: {
      start: ['Riverbank', 90, 375],
      town: ['Clearfell Encampment', 122, 245, 'town'],
      fell: ['Clearfell', 171, 102],
      wood: ['Grelwood', 319, 220],
      vale: ['Red Vale', 265, 352],
      tangle: ['Grim Tangle', 457, 325],
      cemetery: ['Cemetery of the Eternals', 535, 217],
      maus: ['Mausoleum of the Praetor', 404, 131],
      tomb: ['Tomb of the Consort', 675, 352],
      hunt: ['Hunting Grounds', 760, 133],
      mist: ['Freythorn', 501, 53],
      farm: ['Ogham Farmlands', 874, 260],
      tools: ['Ogham Village', 1040, 385],
      ramp: ['Manor Ramparts', 1090, 180],
      manor: ['Ogham Manor', 1025, 66],
    },
    routes: ['start town fell wood tangle cemetery hunt farm tools ramp manor', 'wood vale', 'cemetery maus', 'cemetery tomb'],
    branches: ['hunt mist'],
    stops: [
      { at: 'fell', target: 'Beira of the Rotten Pack', prize: '+10% cold resistance', task: 'Kill Beira of the Rotten Pack and use the Head of the Winter Wolf. Continue to the Grelwood.' },
      { at: 'hunt', target: 'The Crowbell', prize: '+2 passive points', task: 'Kill the Crowbell and use the book. Find the Freythorn exit before leaving for the Farmlands.' },
      { at: 'mist', target: 'King in the Mists', prize: '+30 Spirit', kind: 'Spirit', task: 'Clear the ritual altars and kill the King in the Mists. Use the Gembloom Skull. Check Finn in town for a possible life brew, then return to Hunting Grounds.', source: 'Freythorn' },
      { at: 'farm', target: 'Una’s Lute', prize: '+2 passive points', task: 'Search Una’s hut for her lute. Return it to Una in Clearfell Encampment and use the book.', source: 'The_Lost_Lute' },
      { at: 'tools', target: 'Renly’s Smithing Tools', prize: 'Salvaging Bench', kind: 'Crafting', task: 'Take the Smithing Tools from Renly’s workshop back to Renly. Skip if the bench is already available.', source: 'Finding_the_Forge' },
      { at: 'manor', target: 'Candlemass', prize: '+20 maximum life', task: 'Find Candlemass, the Living Rite inside the manor. Kill it and use Candlemass’ Essence before moving on.' },
    ],
  },
  {
    name: 'Vastiri',
    hint: 'Use the caravan between branches. Collect both relics before the Valley. Finish at the Dreadnought.',
    places: {
      start: ['Vastiri Outskirts', 119, 222],
      quarry: ['Mawdun Quarry', 130, 134],
      mine: ['Mawdun Mine', 109, 46],
      traitor: ['Traitor’s Passage', 299, 73],
      gates: ['Halani Gates', 501, 36],
      trial: ['Trial of the Sekhemas', 137, 309],
      hub: ['Ardura Caravan', 368, 222, 'town'],
      keth: ['Keth', 649, 112],
      lost: ['Lost City', 876, 56],
      shrines: ['Buried Shrines', 1080, 38],
      bad: ['Mastodon Badlands', 550, 312],
      pits: ['Bone Pits', 710, 393],
      passage: ['Lightless Passage', 455, 401],
      well: ['Well of Souls', 213, 402],
      valley: ['Valley of the Titans', 787, 252],
      grotto: ['Titan Grotto', 879, 323],
      letter: ['Deshar', 1066, 170],
      path: ['Path of Mourning', 1086, 255],
      sisters: ['Spires of Deshar', 1071, 337],
      end: ['Dreadnought', 444, 136],
    },
    routes: ['start hub', 'hub quarry mine', 'hub traitor gates', 'hub keth lost shrines', 'hub bad pits', 'hub valley grotto', 'hub letter path sisters', 'hub end'],
    branches: ['hub trial', 'bad passage well'],
    stops: [
      { at: 'traitor', target: 'Balbala', prize: 'Balbala’s Barya', kind: 'Trial', task: 'Break the seals at the prison and defeat Balbala. Take the Barya for the trial, then continue to the Halani Gates.', source: 'Ascent_to_Power' },
      { at: 'trial', target: 'Rattlecage · first altar', prize: '+2 ascendancy points', kind: 'Trial', task: 'Travel from the caravan to the Trial of the Sekhemas. Clear the first floor and use the altar. For minions, take Loyal Hellhound.', source: 'Ascent_to_Power' },
      { at: 'keth', target: 'Kabala + local enemies', mapPrize: '+2 passives · Kabala relic', prize: '+2 points · Kabala relic', task: 'Defeat Kabala, Constrictor Queen. Also loot the Kabala Clan Relic from local enemies before the Lost City. These are separate drops.', source: 'Keth' },
      { at: 'pits', target: 'Local enemies', prize: 'Sun Clan Relic', task: 'From Mastodon Badlands, enter the Bone Pits and kill enemies until the relic drops. Keep both relics for the Valley.', source: 'The_Bone_Pits' },
      { at: 'well', target: 'Lightless Passage exit', mapPrize: 'Reveal desecrated mods', prize: 'Reveal desecrated modifiers', kind: 'Crafting', task: 'Long side trip from Mastodon Badlands through Lightless Passage. Visit the Well of Souls and return to the caravan. Defer until needed.', source: 'The_Well_of_Souls' },
      { at: 'valley', target: 'Medallion · both relics', mapPrize: '+1 charm slot & charges', prize: '+1 charm slot · charm bonus', task: 'Place both relics in the medallion at the altar before the Titan Grotto. For automatic protection, choose 30% increased charm charges gained.', source: 'Ancient_Vows' },
      { at: 'letter', target: 'Final Letter → Shambrin', prize: '+2 passive points', task: 'Find the Final Letter on the fallen Dekhara and give it to Shambrin at the caravan. Use the book.', source: 'Traditions_Toll' },
      { at: 'sisters', target: 'Sisters of Garukhan', mapPrize: '+10% lightning res.', prize: '+10% lightning resistance', task: 'Go through Path of Mourning to the Spires. Touch the Sisters of Garukhan shrine. Resume the caravan story toward the Dreadnought.', source: 'The_Spires_of_Deshar' },
    ],
  },
  {
    name: 'Vaal jungle',
    hint: 'Jungle Ruins has three branches. Visit the Crypts, follow the Barrens to Jiquani, then return for the Waterways and Bog.',
    places: {
      start: ['Sandswept Marsh', 369, 124],
      town: ['Ziggurat Encampment', 459, 214, 'town'],
      jungle: ['Jungle Ruins', 172, 222],
      crypt: ['Venom Crypts', 118, 104],
      barrens: ['Infested Barrens', 187, 363],
      wet: ['Chimeral Wetlands', 385, 405],
      chaos: ['Temple of Chaos', 465, 306],
      machine: ['Jiquani’s Machinarium', 731, 397],
      sanctum: ['Jiquani’s Sanctum', 1000, 392],
      canals: ['Matlan Waterways', 334, 42],
      bog: ['Azak Bog', 566, 58],
      city: ['Drowned City', 687, 161],
      vault: ['Molten Vault', 812, 56],
      apex: ['Apex of Filth', 922, 129],
      kopec: ['Temple of Kopec', 800, 234],
      past: ['Utzaal', 837, 309],
      heart: ['Aggorat', 1055, 269],
      black: ['Black Chambers', 1100, 177],
    },
    routes: ['start town jungle barrens wet machine sanctum', 'jungle canals', 'town city apex', 'town kopec', 'town past heart black'],
    branches: ['jungle crypt', 'wet chaos', 'canals bog', 'city vault'],
    stops: [
      { at: 'jungle', target: 'Mighty Silverfist', prize: '+2 passive points', task: 'Kill Mighty Silverfist and use the book. Save the waypoint here for the return to the Waterways.' },
      { at: 'crypt', target: 'Corpse-snake Venom', mapPrize: '+30% ailment threshold', prize: 'Venom Draught', task: 'Take the side entrance in Jungle Ruins. Bring Corpse-snake Venom back to Servi. Pick 30% increased elemental ailment threshold. Return for Infested Barrens.', source: 'The_Slithering_Dead' },
      { at: 'chaos', target: 'Xyclucian → 4 rounds', prize: '+2 ascendancy points', kind: 'Trial', task: 'In Chimeral Wetlands, defeat Xyclucian for the Chimeral Inscribed Ultimatum. Enter the Temple, clear four rounds and use the altar. Take Loyal Pack. Return to the Wetlands.', source: 'The_Trials_of_Chaos' },
      { at: 'machine', target: 'Blackjaw', prize: '+10% fire resistance', task: 'Find Blackjaw, the Remnant and use the Flame Core. Finish the Sanctum branch before returning to Jungle Ruins.' },
      { at: 'bog', target: 'Ignagduk', prize: '+30 Spirit', kind: 'Spirit', task: 'Return to Jungle Ruins and enter the Matlan Waterways. Take the Azak Bog exit, defeat Ignagduk and consume the Gemrot Skull. Finish draining the water and return to town.', source: 'The_Matlan_Waterways' },
      { at: 'vault', target: 'Mektul · Hammer of Kamasa', prize: 'Reforging Bench', kind: 'Crafting', task: 'Branch off the Drowned City. Kill Mektul and give the Hammer of Kamasa to Oswald. Return to the city for Apex of Filth. Defer if the bench can wait.', source: 'Treasures_of_Utzaal' },
      { at: 'heart', target: 'Sacrificial Heart + dagger', prize: '+2 passive points', task: 'After Kopec, return to the Ziggurat and take the gateway to Utzaal. Loot the Sacrificial Heart in Utzaal or Aggorat. Take the dagger at the Aggorat altar and sacrifice the heart before Black Chambers.', source: 'Aggorat' },
    ],
  },
  {
    name: 'Ngamakanui',
    hint: 'Keep the Shark Fin for Kaimana. Check Character Bonuses before hunting the Blind Beast on Isle of Kin or going into Solitary.',
    places: {
      hub: ['Kingsmarch', 535, 368, 'town'],
      bay: ['Kedge Bay', 146, 242],
      end: ['Journey’s End', 132, 365],
      kin: ['Isle of Kin', 817, 58],
      warrens: ['Volcanic Warrens', 1033, 37],
      shark: ['Whakapanu Island', 1014, 135],
      caves: ['Singing Caverns', 1080, 219],
      eye: ['Eye of Hinekora', 378, 241],
      halls: ['Halls of the Dead', 256, 146],
      trial: ['Trial of the Ancestors', 124, 49],
      prison: ['Abandoned Prison', 843, 319],
      cell: ['Solitary Confinement', 1069, 348],
      healer: ['Ngakanu', 588, 125],
      final: ['Heart of the Tribe', 484, 36],
    },
    routes: ['hub bay end', 'hub kin warrens', 'hub shark caves', 'hub healer final'],
    branches: ['hub eye halls trial', 'hub prison cell'],
    stops: [
      { at: 'end', target: 'Hartlin’s ingots → Freya', prize: '+2 passive points', task: 'Sail to Kedge Bay, then Journey’s End. Take Hartlin’s ingots to Dannig. Return with the spikes, free Freya and survive the encounter. Claim Tujen’s Mist-shrouded Tome in Kingsmarch.', source: 'Dark_Mists' },
      { at: 'shark', target: 'The Great White One', prize: 'Shark Fin', task: 'Hunt the Great White One on Whakapanu Island. Keep the fin until you meet Kaimana. The fin alone gives no defence bonus.', source: 'Tribal_Medicine' },
      { at: 'eye', target: 'Navali’s Rest', mapPrize: '5% increased max mana', prize: '5% increased maximum mana', task: 'Sail to the Eye of Hinekora. Visit Navali’s Rest before entering the Halls of the Dead.', source: 'Eye_of_Hinekora' },
      { at: 'halls', target: 'Three tattoo tests', mapPrize: '+5% to each elemental res.', prize: 'Three tattoo choices', task: 'Complete Tawhoa, Tasalio and Ngamahu’s tests. Use each tattoo. For easier gearing, take +5% lightning, +5% cold and +5% fire resistance. Defeat Yama and continue to the trial.', source: 'Halls_of_the_Dead' },
      { at: 'trial', target: 'Tattoo of Hinekora', prize: '+2 passive points', task: 'Finish Trial of the Ancestors, speak to Navali and use the Tattoo of Hinekora. Count the Yama map marker and this reward once. Return to Kingsmarch.', source: 'Trial_of_the_Ancestors' },
      { at: 'prison', target: 'Goddess of Justice · check', mapPrize: '30% inc. flask recovery', prize: '30% increased flask recovery', kind: 'Check', task: 'Look for the Goddess of Justice scales in Abandoned Prison. Choose life recovery. The map pin is here, but the bonus hint names Solitary Confinement. Check the panel before going deeper.', source: 'Abandoned_Prison' },
      { at: 'healer', target: 'Kaimana · hand in fin', mapPrize: '30% increased defences', prize: 'Kaom’s Lesson', task: 'Give Kaimana the Shark Fin in Ngakanu or Kingsmarch when available. For an energy shield build, take 30% increased global armour, evasion and energy shield.', source: 'Tribal_Medicine' },
    ],
  },
  {
    name: 'Oriath',
    hint: 'Leave the Plaza for the Arena, the Tombs for the Crypt, and the Estates for the Den. The Undercroft also reaches the Den.',
    places: {
      port: ['Oriath Harbour', 1077, 53],
      hide: ['The Hideaway', 860, 65, 'town'],
      slum: ['Slums of Theopolis', 605, 36],
      wheel: ['Cisterns', 622, 120],
      plaza: ['Plaza of Patrons', 536, 206],
      arena: ['Grand Arena', 865, 189],
      pantheon: ['Eternal Pantheon', 372, 79],
      tombs: ['Hallowed Tombs', 274, 167],
      crypt: ['Blighted Crypt', 132, 68],
      garden: ['Gardens of Cecilia', 420, 263],
      estates: ['Fallen Estates', 138, 254],
      den: ['Den of Pleasure', 134, 391],
      temple: ['Estate of the High Templar', 380, 330],
      under: ['Undercroft', 515, 403],
      cradle: ['Cradle of the Nine', 713, 359],
      hall: ['Procession Hall', 861, 294],
      noble: ['Noble Terraces', 1078, 353],
      square: ['Square of the Saviour', 1084, 205],
    },
    routes: ['port hide slum wheel plaza pantheon tombs garden estates temple under cradle hall noble square'],
    branches: ['plaza arena', 'tombs crypt', 'estates den', 'under den'],
    stops: [
      { at: 'wheel', target: 'Waterwheel · roach nests', mapPrize: '5% increased max life', prize: '5% increased maximum life', task: 'Ask Elwynian about the well at the Hideaway. In the Cisterns after the Slums, clear the roach nests from the waterwheel. Return for the Mysterious Vial and drink it.', source: 'Restoring_the_Supply' },
      { at: 'arena', target: 'Thrax · Veronica', prize: '+2 passive points', task: 'Summon Cedrus in Plaza of Patrons. Enter the Grand Arena, kill Thrax and loot Veronica. Return to the Hideaway for the book. Resume at the Plaza for Eternal Pantheon.', source: 'Dear_Veronica' },
      { at: 'crypt', target: 'Heart of the Blight', prize: '+40 Spirit', kind: 'Spirit', task: 'Enter Blighted Crypt from the Hallowed Tombs. Speak to Elwynian, destroy the Heart and defeat the Blighted Revulsion. Consume the Gemcrust Skull. Return to the Tombs for Gardens of Cecilia.', source: 'The_Blighted' },
      { at: 'den', target: 'Armando', prize: '+2 passive points', task: 'Enter Den of Pleasure from Fallen Estates or the Undercroft. Kill Armando at the Theater of Flesh and use the book. Return to your story exit. Visit the Den only once.', source: 'Pleasure_and_Pain' },
    ],
  },
  {
    name: 'Cataclysm',
    hint: 'Return to the Corrupted Expanse after each of the first three dreams. Enter Oriana’s Dream once the path opens.',
    places: {
      town: ['All That Remains', 137, 235, 'town'],
      hub: ['Corrupted Expanse', 424, 254],
      asala: ['Asala’s Dream', 625, 357],
      doryani: ['Doryani’s Dream', 267, 376],
      tavakai: ['Tavakai’s Dream', 836, 245],
      oriana: ['Oriana’s Dream', 391, 115],
      domain: ['Domain of the Beast', 638, 56],
      nexus: ['Nexus of Nightmare', 886, 77],
      refuge: ['Ziggurat Refuge', 1061, 177, 'town'],
    },
    routes: ['town hub oriana domain nexus refuge', 'hub asala', 'hub doryani', 'hub tavakai'],
    branches: [],
    stops: [
      { at: 'oriana', target: 'Church of the Fractured', prize: '+2 passive points', task: 'In Oriana’s Dream, defeat Oriana at the Church of the Fractured. Pick up and use the book before taking the exit to the Domain of the Beast.', source: 'Orianas_Dream' },
      { at: 'refuge', target: 'Doryani · first map', prize: '+2 passive points', task: 'After the Beast, travel to the Ziggurat Refuge. Speak to Doryani for Legacy of the Precursors and use the Book of Specialisation as you start maps.', source: 'Legacy_of_the_Precursors' },
    ],
  },
]
