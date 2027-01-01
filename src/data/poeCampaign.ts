// Approximate world-map positions, with underground zones unfolded beside their entrances.
// Paths describe travel for this route, including hub travel. They are not room layouts.
export type Place = [name: string, x: number, y: number, kind?: 'town']
export type Stop = {
  at: string
  via: string
  target: string
  prize: string
  mapPrize?: string
  task: string
  source?: string
  msq?: string
  ascendancy?: { opens: string, after: string, reason: string }
  kind?: 'Crafting' | 'Trial' | 'Check' | 'Spirit'
}
export type Decision = {
  id: string
  at: string
  position: [number, number]
  completion: string
  title: string
  prompt: string
  summary: string
  locations: Record<string, { name: string, via: string }>
  options: { key: string, action: string, reward: string, recipient: string, destination: string, handIn: string }[]
}
export type Act = {
  gates: Record<string, string>
  name: string
  hint: string
  places: Record<string, Place>
  routes: string[]
  branches: string[]
  routeNotes?: Stop[]
  decision?: Decision
  stops: Stop[]
}

export const patch = '1.0.0'
export const acts: Act[] = [
  {
    name: 'Ogham',
    hint: 'Grim Tangle blocked? Red Vale → Renly in town → Tree of Souls in Grelwood → summon Una at the roots.',
    gates: {
      wood: 'Find the Tree of Souls and summon Una. Follow the river to the Red Vale. Orange mushrooms point towards the Grim Tangle. You can take its waypoint early.',
      vale: 'Enter from the Grelwood. Activate three Obelisks of Rust, defeat the Rust King and take all three runes to Renly in Clearfell Encampment. Return to the Tree of Souls with the spikes.',
      tangle: 'You can enter early for the waypoint. Take three Red Vale runes to Renly in town. Use his spikes at the Tree of Souls in the Grelwood. Follow Una’s dialogue, then summon her inside the Grim Tangle at the roots.',
      cemetery: 'Clear the Mausoleum and the Tomb. Take both key pieces to the Memorial Gate, defeat Lachlann and bring his ring to Una. Return to the cemetery for Hunting Grounds.',
      ramp: 'Defeat the Executioner in Ogham Village before entering the Manor Ramparts.',
    },
    places: {
      start: ['Riverbank', 90, 375],
      town: ['Clearfell Encampment', 122, 245, 'town'],
      fell: ['Clearfell', 171, 102],
      wood: ['Grelwood', 319, 220],
      vale: ['Red Vale', 265, 352],
      tangle: ['Grim Tangle', 457, 325],
      cemetery: ['Cemetery of the Eternals', 535, 217],
      maus: ['Mausoleum of the Praetor', 675, 352],
      tomb: ['Tomb of the Consort', 404, 131],
      hunt: ['Hunting Grounds', 760, 133],
      mist: ['Freythorn', 501, 53],
      farm: ['Ogham Farmlands', 874, 260],
      tools: ['Ogham Village', 1040, 385],
      ramp: ['Manor Ramparts', 1090, 180],
      manor: ['Ogham Manor', 1025, 66], count: ['Count Geonor', 780, 39],
    },
    routes: ['start town fell wood tangle cemetery hunt farm tools ramp manor count', 'wood vale', 'cemetery maus', 'cemetery tomb'],
    branches: ['hunt mist'],
    stops: [
      { at: 'fell', via: 'start town fell', target: 'Beira of the Rotten Pack', prize: '+10% cold resistance', task: 'Kill Beira of the Rotten Pack and use the Head of the Winter Wolf. Continue to the Grelwood.' },
      { at: 'hunt', via: 'fell wood vale | wood tangle cemetery hunt', target: 'The Crowbell', prize: '+2 passive points', task: 'If roots block the Grim Tangle, use Renly’s spikes at the Tree of Souls and summon Una at the roots. Clear both tombs and defeat Lachlann. Kill the Crowbell in Hunting Grounds and use the book.' },
      { at: 'mist', via: 'hunt mist', target: 'King in the Mists', prize: '+30 Spirit', kind: 'Spirit', task: 'Clear the ritual altars and kill the King in the Mists. Use the Gembloom Skull. Speak to Finn in town, then return to Hunting Grounds.', source: 'Freythorn' },
      { at: 'farm', via: 'hunt farm', target: 'Una’s Lute', prize: '+2 passive points', task: 'Search Una’s hut for her lute. Return it to Una in Clearfell Encampment and use the book.', source: 'The_Lost_Lute' },
      { at: 'tools', via: 'farm tools', target: 'Renly’s Smithing Tools', prize: 'Salvaging Bench', kind: 'Crafting', task: 'Take the Smithing Tools from Renly’s workshop back to Renly. Skip if the bench is already available.', source: 'Finding_the_Forge' },
      { at: 'manor', via: 'tools ramp manor count', target: 'Candlemass', prize: '+20 maximum life', task: 'Find Candlemass, the Living Rite inside the manor. Kill it and use Candlemass’ Essence before moving on.' },
    ],
  },
  {
    name: 'Vastiri',
    hint: 'Start with Mawdun Quarry and Mine. Return to the caravan between branches. Take both relics to the Valley before Deshar.',
    gates: {
      quarry: 'Visit the closed Halani Gates and speak to Asala. Pick Mawdun Quarry on the caravan’s Desert Map. Travel through the quarry to Mawdun Mine.',
      mine: 'Defeat Rudja and speak to the defector. Return to the caravan and follow Risu’s dialogue at the locked Halani Gates to reveal Traitor’s Passage.',
      gates: 'Go through Traitor’s Passage and help Asala open the gates. Reach the sandstorm and speak to Zarka to start the three Horn branches.',
      grotto: 'Activate the Ancient Seals in the Valley. Kill Zalmarath for the Flame Ruby. The two clan relics at the medallion are a separate reward.',
      end: 'Use the Horn at the storm, clear Deshar and cross the Path of Mourning to the Spires. Defeat Tor Gul, then speak to Asala and select Dreadnought on the caravan map.',
    },
    places: {
      start: ['Vastiri Outskirts', 117, 194],
      quarry: ['Mawdun Quarry', 108, 246],
      mine: ['Mawdun Mine', 92, 333],
      traitor: ['Traitor’s Passage', 751, 254],
      gates: ['Halani Gates', 797, 334],
      trial: ['Trial of the Sekhemas', 689, 65],
      hub: ['Ardura Caravan', 483, 177, 'town'],
      keth: ['Keth', 300, 282],
      lost: ['Lost City', 217, 357],
      shrines: ['Buried Shrines', 115, 414],
      bad: ['Mastodon Badlands', 300, 122],
      pits: ['Bone Pits', 376, 49],
      passage: ['Lightless Passage', 107, 127],
      well: ['Well of Souls', 128, 45],
      valley: ['Valley of the Titans', 523, 313],
      grotto: ['Titan Grotto', 453, 410],
      letter: ['Deshar', 1068, 179],
      path: ['Path of Mourning', 1019, 317],
      sisters: ['Spires of Deshar', 1072, 398],
      end: ['Dreadnought', 1000, 95],
    },
    routes: ['start hub', 'hub quarry mine', 'hub traitor gates', 'hub keth lost shrines', 'hub bad pits', 'hub valley grotto', 'hub letter path sisters', 'hub end'],
    branches: ['hub trial', 'bad passage well'],
    stops: [
      { at: 'traitor', via: 'start hub quarry mine | hub traitor', target: 'Balbala', prize: 'Balbala’s Barya', kind: 'Trial', task: 'At the closed gates, talk to Asala. Clear Mawdun Quarry and Mine, then speak to Risu to reveal the passage. Break the prison seals and defeat Balbala. Take the Barya to Zarka to unlock the Trial of the Sekhemas. You can run it now or help Asala at the Halani Gates and clear Keth first.', source: 'Ascent_to_Power' },
      { at: 'keth', via: 'traitor gates | hub keth', target: 'Kabala + local enemies', mapPrize: '+2 passives · Kabala relic', prize: '+2 points · Kabala relic', task: 'Defeat Kabala, Constrictor Queen. Also loot the Kabala Clan Relic from local enemies before the Lost City. These are separate drops.', source: 'Keth' },
      { at: 'trial', via: 'hub trial', target: 'Rattlecage · first altar', prize: '+2 ascendancy points', kind: 'Trial', ascendancy: {
        opens: 'Balbala → Zarka', after: 'Keth', reason: 'Kabala gives you two passive points. Go earlier if your build needs its first ascendancy.',
      }, task: 'Bring Balbala’s Barya to Zarka and use the caravan’s Desert Map. Defeat Rattlecage and use the altar. For a hound Infernalist, take Loyal Hellhound.', source: 'Ascent_to_Power' },
      { at: 'pits', via: 'hub bad pits', target: 'Ekbab and Iktab', prize: 'Tusks · Sun Clan Relic', msq: 'Collect the Mastodon Tusks', task: 'From Mastodon Badlands, enter the Bone Pits and kill enemies until the relic drops. Keep both relics for the Valley.', source: 'The_Bone_Pits' },
      { at: 'well', via: 'bad passage well', target: 'Lightless Passage exit', mapPrize: 'Reveal desecrated mods', prize: 'Reveal desecrated modifiers', kind: 'Crafting', task: 'Long side trip from Mastodon Badlands through Lightless Passage. Visit the Well of Souls and return to the caravan. Defer until needed.', source: 'The_Well_of_Souls' },
      { at: 'valley', via: 'hub valley', target: 'Medallion · both relics', mapPrize: '+1 charm slot & charges', prize: '+1 charm slot · charm bonus', task: 'Place both relics in the medallion at the altar before the Titan Grotto. For automatic protection, choose 30% increased charm charges gained.', source: 'Ancient_Vows' },
      { at: 'letter', via: 'valley grotto | hub letter', target: 'Final Letter → Shambrin', prize: '+2 passive points', task: 'Give Zarka the Essence of Water, Mastodon Tusks and Flame Ruby. Use the Horn at the storm. In Deshar, take the Final Letter from the fallen Dekhara to Shambrin and use the book.', source: 'Traditions_Toll' },
      { at: 'sisters', via: 'letter path sisters', target: 'Sisters of Garukhan', msq: 'Defeat Tor Gul', mapPrize: '+10% lightning res.', prize: '+10% lightning resistance', task: 'Go through Path of Mourning to the Spires. Touch the Sisters of Garukhan shrine. Resume the caravan story toward the Dreadnought.', source: 'The_Spires_of_Deshar' },
    ],
  },
  {
    name: 'Vaal jungle',
    hint: 'From Jungle Ruins, take the Crypts, then the Barrens. Return with the Large Soul Core from Jiquani’s Sanctum for the Waterways → Bog.',
    gates: {
      sanctum: 'Open the Machinarium door with a Small Soul Core. Activate both generators in the Sanctum with Medium Soul Cores, kill Zicoatl and take the Large Soul Core.',
      canals: 'After Jiquani’s Sanctum, put the Large Soul Core in the Stone Altar in Jungle Ruins. Enter the Waterways and detour to Azak Bog before finishing the drainage controls.',
      city: 'Finish draining the Matlan Waterways. Return to Ziggurat Encampment and use the southwestern stairs to the Drowned City.',
      kopec: 'Kill the Queen of Filth at the Apex of Filth, pick up the Temple Door Idol and return to town. Speak to Alva and unlock Kopec.',
      past: 'Finish Kopec, return to town and use the gateway to the past. Defeat Viper Napuatzi in Utzaal before entering Aggorat.',
    },
    places: {
      start: ['Sandswept Marsh', 282, 398],
      town: ['Ziggurat Encampment', 607, 339, 'town'],
      jungle: ['Jungle Ruins', 435, 214],
      crypt: ['Venom Crypts', 355, 310],
      barrens: ['Infested Barrens', 420, 123],
      wet: ['Chimeral Wetlands', 192, 182],
      chaos: ['Temple of Chaos', 202, 65],
      machine: ['Jiquani’s Machinarium', 127, 282],
      sanctum: ['Jiquani’s Sanctum', 112, 370],
      canals: ['Matlan Waterways', 651, 155],
      bog: ['Azak Bog', 605, 60],
      city: ['Drowned City', 754, 409],
      vault: ['Molten Vault', 893, 334],
      apex: ['Apex of Filth', 1090, 411],
      kopec: ['Temple of Kopec', 574, 418],
      past: ['Utzaal', 947, 206],
      heart: ['Aggorat', 1050, 85],
      black: ['Black Chambers', 813, 52],
    },
    routes: ['start town jungle barrens wet machine sanctum', 'jungle canals', 'town city apex', 'town kopec', 'town past heart black'],
    branches: ['jungle crypt', 'wet chaos', 'canals bog', 'city vault'],
    stops: [
      { at: 'jungle', via: 'start town jungle', target: 'Mighty Silverfist', prize: '+2 passive points', task: 'Kill Mighty Silverfist and use the book. Save the waypoint here for the return to the Waterways.' },
      { at: 'crypt', via: 'jungle crypt', target: 'Corpse-snake Venom', mapPrize: '+30% ailment threshold', prize: 'Venom Draught', task: 'Take the side entrance in Jungle Ruins. Bring Corpse-snake Venom back to Servi. Choose one draught. For ailment protection, pick 30% increased elemental ailment threshold. Return for Infested Barrens.', source: 'The_Slithering_Dead' },
      { at: 'wet', via: 'jungle barrens wet', msq: 'Defeat Xyclucian', target: 'Xyclucian, the Chimera', prize: 'Chimeral Inscribed Ultimatum', mapPrize: 'Ascendancy key', kind: 'Trial', task: 'Defeat Xyclucian to reach Jiquani’s Machinarium. Pick up the Chimeral Inscribed Ultimatum for the Trial of Chaos. Run it now or save the Wetlands waypoint and come back after Azak Bog for more Spirit.', source: 'Chimeral_Wetlands' },
      { at: 'machine', via: 'wet machine', target: 'Blackjaw', prize: '+10% fire resistance', task: 'Find Blackjaw, the Remnant and use the Flame Core. Finish the Sanctum branch before returning to Jungle Ruins.' },
      { at: 'bog', via: 'machine sanctum | jungle canals bog', target: 'Ignagduk', prize: '+30 Spirit', kind: 'Spirit', task: 'Return to Jungle Ruins and enter the Matlan Waterways. Take the Azak Bog exit, defeat Ignagduk and consume the Gemrot Skull. Finish draining the water and return to town.', source: 'The_Matlan_Waterways' },
      { at: 'chaos', via: 'wet chaos', target: 'Four rounds · altar', prize: '+2 ascendancy points', kind: 'Trial', ascendancy: {
        opens: 'Xyclucian’s key', after: 'Azak Bog', reason: 'The extra 30 Spirit can support more minions. Go earlier if your build needs the ascendancy points.',
      }, task: 'From Chimeral Wetlands, enter the Temple with the Chimeral Inscribed Ultimatum. Clear four rounds and use the altar. For a hound Infernalist, take Loyal Pack.', source: 'The_Trials_of_Chaos' },
      { at: 'vault', via: 'town city vault', target: 'Mektul · Hammer of Kamasa', prize: 'Reforging Bench', kind: 'Crafting', task: 'Branch off the Drowned City. Kill Mektul and give the Hammer of Kamasa to Oswald. Return to the city for Apex of Filth. Defer if the bench can wait.', source: 'Treasures_of_Utzaal' },
      { at: 'heart', via: 'city apex | town kopec | town past heart', target: 'Sacrificial Heart + dagger', prize: '+2 passive points', task: 'Take the Queen of Filth’s idol to Kopec. Return to town and take the gateway to Utzaal. Find the Sacrificial Heart in Utzaal or Aggorat, then use the altar dagger before Black Chambers.', source: 'Aggorat' },
    ],
  },
  {
    name: 'Ngamakanui',
    hint: 'Free Matiki before the Eye. Check Volcanic Warrens first. Reforge at the Excavation before returning to Ngakanu.',
    gates: {
      kin: 'On the way to Volcanic Warrens, check the Beast Pen for the Blind Beast. Use the Sulphite Potion if it drops. Its lightning bonus is unconfirmed in the launch bonus panel.',
      warrens: 'Reach the Volcanic Warrens through Isle of Kin. Defeat Krutog and check for Matiki’s cage. Free him and speak to him to unlock the Eye. Follow your quest marker if the cage moves.',
      arastas: 'Gather the three pieces for The Search. Check Singing Caverns, Solitary Confinement, Shrike Island and Volcanic Warrens as directed. Return to the Hooded One and Makoru in Kingsmarch.',
      excavation: 'Revisit Arastas after collecting three pieces. Follow the Preacher, defeat Torvian and enter the Excavation. Defeat Benedictus and witness the reforging.',
      final: 'The first visit to Ngakanu can be a dead end. Finish the Excavation, return to Kingsmarch and speak to Rhodri. Sail back to Ngakanu to enter the Heart of the Tribe.',
    },
    places: {
      hub: ['Kingsmarch', 504, 367, 'town'],
      bay: ['Kedge Bay', 138, 226],
      end: ['Journey’s End', 123, 339],
      kin: ['Isle of Kin', 892, 33],
      warrens: ['Volcanic Warrens', 1090, 39],
      shark: ['Whakapanu Island', 1070, 130],
      caves: ['Singing Caverns', 1070, 205],
      shore: ['Shoreline Hideout', 1070, 275],
      eye: ['Eye of Hinekora', 351, 161],
      halls: ['Halls of the Dead', 362, 57],
      trial: ['Trial of the Ancestors', 122, 66],
      prison: ['Abandoned Prison', 854, 376],
      cell: ['Solitary Confinement', 1090, 384],
      healer: ['Ngakanu', 587, 130],
      final: ['Heart of the Tribe', 594, 38],
      shrike: ['Shrike Island', 660, 428],
      arastas: ['Arastas', 308, 351],
      excavation: ['The Excavation', 301, 416],
    },
    routes: ['hub bay end', 'hub kin warrens', 'hub shark caves', 'hub healer final', 'hub shrike', 'hub arastas excavation', 'hub prison cell'],
    branches: ['hub eye halls trial', 'hub shore'],
    stops: [
      { at: 'end', via: 'hub bay end', target: 'Hartlin’s ingots → Freya', prize: '+2 passive points', task: 'Sail to Kedge Bay, then Journey’s End. Take Hartlin’s ingots to Dannig. Return with the spikes, free Freya and survive the encounter. Claim Tujen’s Mist-shrouded Tome in Kingsmarch.', source: 'Dark_Mists' },
      { at: 'shark', via: 'hub shark', target: 'The Great White One', prize: 'Shark Fin', task: 'In Kingsmarch, talk to Ange and ask around about the Singing Caverns before sailing to Whakapanu Island. Hunt the Great White One and keep the fin for Kaimana. Continue to the Singing Caverns for Ange’s quest.', source: 'Tribal_Medicine' },
      { at: 'shore', via: 'shark caves | hub shore', target: 'Ange · Hostile Takeover', prize: 'Hideout merchant', task: 'If your shop is open, mark this done. Speak to Ange in Kingsmarch. If she sends you straight to your hideout, meet her there. Otherwise, after defeating Diamora in the Singing Caverns, return to Ange and travel with her to the Shoreline. Clear it, speak to Ange and select your hideout. Speak to her again there to manage your shop.', source: 'Hostile_Takeover' },
      { at: 'eye', via: 'hub kin warrens | hub eye', target: 'Matiki → Navali’s Rest', mapPrize: '5% increased max mana', prize: '5% increased maximum mana', task: 'Free Matiki and talk to him before sailing to the Eye. Check the cage after Krutog in the Volcanic Warrens first, then follow the quest marker if it differs. Visit Navali’s Rest before the Halls.', source: 'Eye_of_Hinekora' },
      { at: 'halls', via: 'eye halls', target: 'Three tattoo tests', mapPrize: '+5% to each elemental res.', prize: 'Three tattoo choices', task: 'Complete Tawhoa, Tasalio and Ngamahu’s tests. Use each tattoo. For easier gearing, take +5% lightning, +5% cold and +5% fire resistance. Defeat Yama and continue to the trial.', source: 'Halls_of_the_Dead' },
      { at: 'trial', via: 'halls trial', target: 'Tattoo of Hinekora', prize: '+2 passive points', task: 'Finish Trial of the Ancestors, speak to Navali and use the Tattoo of Hinekora. Count the Yama map marker and this reward once. Return to Kingsmarch.', source: 'Trial_of_the_Ancestors' },
      { at: 'prison', via: 'hub prison', target: 'Goddess of Justice · chapel', mapPrize: '30% inc. flask recovery', prize: '30% increased flask recovery', kind: 'Check', task: 'In Abandoned Prison, look for the Chapel Key and Forael. Use the Goddess of Justice scales for life flask recovery. Check Character Bonuses before searching Solitary Confinement.', source: 'Abandoned_Prison' },
      { at: 'healer', via: 'hub healer', target: 'Kaimana · hand in fin', mapPrize: '30% increased defences', prize: 'Kaom’s Lesson', task: 'Give Kaimana the Shark Fin here or in Kingsmarch. Take 30% increased armour, evasion and energy shield. To finish the act, collect three pieces and go through Arastas and the Excavation before returning to Ngakanu.', source: 'Tribal_Medicine' },
    ],
  },
  {
    name: 'Oriath',
    hint: 'Detour from the Plaza for the Arena, the Tombs for the Crypt and the Estates or Undercroft for the Den.',
    gates: {
      plaza: 'Defeat the Vermin Lord in the Cisterns. Summon Cedrus at the Plaza for the Grand Arena detour. Return here for the Eternal Pantheon.',
      tombs: 'Follow Cedrus and the Hooded One at the Temple of Innocence in the Eternal Pantheon. Advance the dialogue, then head to the Tombs and detour for the Blighted Crypt.',
      temple: 'Reach the gate in Fallen Estates. Summon Cedrus and Elwynian to advance into the Estate. Defeat the estate boss to open the Undercroft.',
      square: 'After the Cradle and Procession Hall bosses, defeat Magnus on the Noble Terraces. Use the Sea Gate lever to reach the Square.',
    },
    places: {
      port: ['Oriath Harbour', 130, 49],
      hide: ['The Hideaway', 329, 54, 'town'],
      slum: ['Slums of Theopolis', 560, 39],
      wheel: ['Cisterns', 556, 120],
      plaza: ['Plaza of Patrons', 559, 205],
      arena: ['Grand Arena', 265, 176],
      pantheon: ['Eternal Pantheon', 797, 189],
      tombs: ['Hallowed Tombs', 984, 194],
      crypt: ['Blighted Crypt', 684, 281],
      garden: ['Gardens of Cecilia', 1034, 255],
      estates: ['Fallen Estates', 1078, 315],
      den: ['Den of Pleasure', 1069, 402],
      temple: ['Estate of the High Templar', 810, 353],
      under: ['Undercroft', 776, 417],
      cradle: ['Cradle of the Nine', 560, 407],
      hall: ['Procession Hall', 348, 387],
      noble: ['Noble Terraces', 310, 281],
      square: ['Square of the Saviour', 108, 303],
    },
    routes: ['port hide slum wheel plaza pantheon tombs garden estates temple under cradle hall noble square'],
    branches: ['plaza arena', 'tombs crypt', 'estates den', 'under den'],
    stops: [
      { at: 'wheel', via: 'port hide slum wheel', target: 'Waterwheel · roach nests', mapPrize: '5% increased max life', prize: '5% increased maximum life', task: 'Ask Elwynian about the well at the Hideaway. In the Cisterns after the Slums, clear the roach nests from the waterwheel. Return for the Mysterious Vial and drink it.', source: 'Restoring_the_Supply' },
      { at: 'arena', via: 'wheel plaza arena', target: 'Thrax · Veronica', prize: '+2 passive points', task: 'Summon Cedrus in Plaza of Patrons. Enter the Grand Arena, kill Thrax and loot Veronica. Return to the Hideaway for the book. Resume at the Plaza for Eternal Pantheon.', source: 'Dear_Veronica' },
      { at: 'crypt', via: 'plaza pantheon tombs crypt', target: 'Heart of the Blight', prize: '+40 Spirit', kind: 'Spirit', task: 'Enter Blighted Crypt from the Hallowed Tombs. Speak to Elwynian, destroy the Heart and defeat the Blighted Revulsion. Consume the Gemcrust Skull. Return to the Tombs for Gardens of Cecilia.', source: 'The_Blighted' },
      { at: 'den', via: 'tombs garden estates den', target: 'Armando', prize: '+2 passive points', task: 'Enter Den of Pleasure from Fallen Estates or the Undercroft. Kill Armando at the Theater of Flesh and use the book. Return to your story exit. Visit the Den only once.', source: 'Pleasure_and_Pain' },
    ],
  },
  {
    name: 'Cataclysm',
    hint: 'Open all three cocoons and speak to the survivors. Return to the Hooded One in the Expanse to open Oriana’s Dream.',
    gates: {
      hub: 'Rescue Asala, Doryani and Tavakai in any order. In each dream, beat the boss, open the cocoon and talk to the survivor. Return to the Hooded One in the Expanse to clear the growth.',
      domain: 'Defeat Oriana at the Church of the Fractured. Pick up and use the book before continuing to the Domain of the Beast.',
      nexus: 'After the Beast, speak to Doryani. Use the world map to travel to the Ziggurat Refuge, then talk to him again for the Book of Specialisation.',
    },
    places: {
      town: ['All That Remains', 126, 248, 'town'],
      hub: ['Corrupted Expanse', 424, 262],
      asala: ['Asala’s Dream', 604, 302],
      doryani: ['Doryani’s Dream', 235, 392],
      tavakai: ['Tavakai’s Dream', 786, 177],
      oriana: ['Oriana’s Dream', 424, 152],
      domain: ['Domain of the Beast', 594, 52],
      nexus: ['Nexus of Nightmare', 828, 49],
      refuge: ['Ziggurat Refuge', 1061, 115, 'town'],
    },
    routes: ['town hub oriana domain nexus refuge', 'hub asala', 'hub doryani', 'hub tavakai'],
    branches: [],
    stops: [
      { at: 'oriana', via: 'town hub asala | hub doryani | hub tavakai | hub oriana', msq: 'Defeat Oriana', target: 'Church of the Fractured', prize: '+2 passive points', task: 'Rescue all three dreamers and return to the Hooded One in the Corrupted Expanse. Defeat Oriana at the Church of the Fractured. Pick up and use the Book of Specialisation before entering the Domain of the Beast.', source: 'The_Edge_of_Oblivion' },
      { at: 'refuge', via: 'oriana domain nexus refuge', msq: 'Speak to Doryani', target: 'Doryani · after the Beast', prize: '+2 passive points', task: 'After defeating the Beast, speak to Doryani and travel to the Ziggurat Refuge. Speak to him again to start maps. Claim and use the last Book of Specialisation.', source: 'Legacy_of_the_Precursors' },
    ],
  },
]
