import type { StoryBranch } from '../../../types'

function strike(
  id: string,
  title: string,
  teaser: string,
  paragraphs: string[],
  url: string,
): StoryBranch {
  return {
    id: `strike-${id}`,
    title,
    kind: 'strike',
    teaser,
    paragraphs,
    sources: [{ label: 'In-game dialogue and strike record', url }],
  }
}

// Attach each operation to its original release; later story revisions stay later.
export const strikeBranches: Record<string, StoryBranch[]> = {
  destiny: [
    strike('devils-lair', 'The Devils’ Lair', 'A machine worshipped beneath the Cosmodrome.', [
      'Zavala sends a fireteam beneath a ruined colony ship to attack the House of Devils at its center. Fallen and Hive fight over the approach; a Walker guards the courtyard. Beyond them floats Sepiks Prime, the great Servitor sustaining the Devils and commanding their devotion. The Guardians destroy it. The victory weakens a force threatening the City, but Zavala warns that the Fallen have survived worse and will find another way.',
      'The version added to Destiny 2 in 2021 revisits this operation. It is counted here once, rather than treated as another historical defeat of Sepiks.',
    ], 'https://www.ishtar-collective.net/transcripts/the-devils-lair'),
    strike('summoning-pits', 'The Summoning Pits', 'Something enormous waits below the Moon.', [
      'Ikora has sensed a growing threat inside the Hellmouth: a Hive creature being prepared for release. The fireteam descends through locked chambers while Ghost struggles with runes that keep changing their arrangement. At the bottom waits Phogoth, a vast Ogre held in chains. The restraint does not last. Killing it prevents the Hive from turning the abomination loose, but the rooms surrounding its prison suggest an enemy capable of making many more.',
    ], 'https://www.ishtar-collective.net/transcripts/the-summoning-pits'),
    strike('nexus', 'The Nexus', 'The Vex are remaking Venus from underneath.', [
      'Beneath the abandoned Ishtar Academy, a Vex machine is converting Venus into another part of their network. Ikora sends the Guardians through the ruins and down into the excavation, where the Nexus opens around its controlling Mind, Sekrion. Destroying the Mind interrupts this branch of the conversion. It does not explain how far the Vex extend, or why a living world matters to them chiefly as material to be rearranged.',
    ], 'https://www.ishtar-collective.net/transcripts/the-nexus'),
    strike('winters-run', 'Winter’s Run', 'A stolen prisoner could rebuild a Fallen house.', [
      'The House of Winter has stolen an Archon Priest from the Reef’s Prison of Elders. Cayde wants him stopped before the Fallen can restore his strength. The fireteam crosses fighting between Fallen and Vex, then finds Aksor still inside his prison capsule. Opening it starts the confrontation; killing him ends Winter’s immediate plan. The operation also reveals that the Reef’s prison is vulnerable, and that a defeated house can rebuild by recovering the right leader.',
    ], 'https://www.ishtar-collective.net/transcripts/winters-run'),
    strike('cerberus-vae-iii', 'Cerberus Vae III', 'A Cabal commander turns a land tank into a fortress.', [
      'The Cabal occupation of Mars is more than a collection of patrols. Valus Ta’aurc commands the Siege Dancers from a heavily defended land tank near the ruins of Freehold. Zavala orders a direct attack on that command structure. The Guardians break through lieutenants and armor before boarding the tank and killing Ta’aurc. The local Cabal lose an important leader, while Zavala reminds the fireteam that an empire can always send another fleet.',
    ], 'https://www.ishtar-collective.net/transcripts/cerberus-vae-iii'),
    strike('dust-palace', 'Dust Palace', 'Three Psions reach for a Golden Age intelligence.', [
      'The Cabal have retaken the Dust Palace on Mars. Their Psion Flayers are penetrating the Cortex of a Golden Age intelligence protected by Rasputin, turning a territorial fight into a struggle over information. Ghost forces his way through damaged security while the fireteam climbs toward the breach. The Guardians draw out and kill all three Flayers. Cayde is relieved, but their ability to challenge a Warmind’s defenses makes him uneasy about what else their minds can do.',
    ], 'https://www.destinypedia.com/Dust_Palace_(strike)'),
  ],
  'dark-below': [
    strike('will-of-crota', 'The Will of Crota', 'Crota’s surviving general builds an army on Earth.', [
      'Omnigul is gathering Hive beneath the Cosmodrome’s Skywatch. Eris identifies her as the organizer behind Crota’s awakening and warns that she will keep trying as long as she lives. The chase runs through Fallen territory and into a Hive stronghold, where Omnigul surrounds herself with reinforcements. The Guardians kill her, cutting down the commander who can replenish Crota’s armies. Eris welcomes the victory without mistaking it for the end of the Hive’s vengeance.',
    ], 'https://www.ishtar-collective.net/transcripts/will-of-crota'),
    strike('undying-mind', 'The Undying Mind', 'The Black Garden begins repairing what we broke.', [
      'The destruction of the Black Heart has not persuaded the Vex to abandon their Garden. They are trying to seal it away again and prepare for the Heart’s restoration. Ikora sends a fireteam through channels crowded with Vex from different eras. At their center, the Undying Mind coordinates the repair. Destroying it keeps the Garden accessible and interrupts the attempt to undo the Guardian’s victory. Understanding the place, however, remains unfinished work.',
    ], 'https://www.ishtar-collective.net/transcripts/the-undying-mind'),
  ],
  'house-of-wolves': [
    strike('shadow-thief', 'The Shadow Thief', 'Variks names a mercenary with no allegiance.', [
      'Taniks the Scarred serves whoever pays him, and the Wolves have hired him to plunder the Hive on the Moon. Variks wants the theft stopped and the mercenary’s victims avenged. The Guardians pursue Taniks through the Temple of Crota and board his waiting Ketch, fighting past a Walker before cornering him aboard his own ship. Taniks falls. Variks grants the fireteam his respect for defeating an enemy whose reputation reaches well beyond this particular contract.',
    ], 'https://www.ishtar-collective.net/transcripts/the-shadow-thief'),
  ],
  'taken-king': [
    strike('fallen-saber', 'Fallen S.A.B.E.R.', 'For once, the Warmind asks for help.', [
      'A distress call brings the Guardians to Rasputin’s bunker in the Cosmodrome. Fallen raiders have breached it with S.A.B.E.R.-2, an oversized Shank built to penetrate the Warmind’s systems. Rasputin supplies access codes, but his defenses make reaching him dangerous even for his rescuers. Destroying the intruder prevents the Fallen from seizing his technology and weapons. Zavala orders the breach sealed; cooperation with Rasputin still falls a long way short of mutual trust.',
      'Its 2021 return in Destiny 2 replays the original incident, so this account does not place a second rescue in that later year.',
    ], 'https://www.destinypedia.com/Fallen_S.A.B.E.R.'),
    strike('shield-brothers', 'Shield Brothers', 'An enemy’s revenge threatens everyone nearby.', [
      'Two Cabal commanders, Valus Mau’ual and Valus Tlu’urn, seek revenge for the loss of their commander to Oryx. Their solution is to plant explosives at the Dreadnaught’s core. Cayde warns that the resulting explosion would devastate far more than the ship. The Guardians board through the Cabal beachhead, survive a tank brought into the confined interior, and defeat both brothers. Stopping the sabotage means protecting the system from enemies who are also fighting the Taken King.',
    ], 'https://www.destinypedia.com/Shield_Brothers'),
    strike('sunless-cell', 'The Sunless Cell', 'A failed challenger waits in Oryx’s prison.', [
      'Alak-Hul once rebelled against Oryx and was condemned to darkness in the Dreadnaught. Eris fears that the Darkblade could emerge from his cell to claim the vacant throne. The fireteam breaks through the prison’s wards and descends into a chamber where almost nothing is visible except a huge axe and the warrior carrying it. Killing Alak-Hul removes another potential successor. For Eris, whose earlier fireteam suffered at his hands, the mission carries a personal weight as well.',
    ], 'https://www.ishtar-collective.net/transcripts/the-sunless-cell'),
    strike('echo-chamber', 'Echo Chamber', 'The Vex attempt to reverse an earlier defeat.', [
      'The Vex respond to the destruction of the Nexus Mind by attacking the sequence of events that killed it. On Venus, the Restorative Mind builds a bridge through time to bring Sekrion back. Ikora sends the Guardians to tear that bridge apart before the repair becomes history. They turn Arc power against its barriers and destroy the Restorative Mind. The operation preserves an earlier victory against an enemy for whom the past is another battlefield.',
    ], 'https://www.ishtar-collective.net/transcripts/echo-chamber'),
    strike('blighted-chalice', 'Blighted Chalice', 'April 2016: another claimant gathers the Taken.', [
      'Oryx is dead, but his Taken remain. In the following April update, Malok becomes the next threat to fill that absence. He retreats to the Moon’s Shrine of Oryx, where lingering power and gathering blight strengthen his position. Eris guides the Guardians through the Hellmouth to hunt him down. They kill the would-be prince before his claim can grow. The strike makes the aftermath explicit: killing a ruler does not automatically disperse the army he created.',
    ], 'https://www.destinypedia.com/Blighted_Chalice'),
  ],
  'rise-of-iron': [
    strike('wretched-eye', 'The Wretched Eye', 'The Splicers take their experiments underground.', [
      'Shiro-4 tracks the Devil Splicers into old missile silos occupied by the Hive. At first, he and Ghost fear the Fallen are building a slave army. The truth is more grotesque: their priest Kovik is cutting Hive apart and combining the pieces with SIVA. He carries a weapon made from an Ogre’s eye while the mutilated creature remains nearby. Killing Kovik stops this laboratory, revealing how readily a technology of construction can become a tool for desecration.',
    ], 'https://www.ishtar-collective.net/transcripts/the-wretched-eye'),
    strike('sepiks-perfected', 'Sepiks Perfected', 'A familiar machine returns wearing SIVA.', [
      'The Splicers rebuild Sepiks Prime as Sepiks Perfected, presenting the return of an old machine-god as evidence of SIVA’s power. Shiro sends the Guardians back beneath the colony ship, through defenses transformed by the same technology. They break the Servitor’s protections and destroy it again. This is a new incident at the old strike’s location: the earlier victory happened, and the Splicers have deliberately tried to reverse it to strengthen their own claim to leadership.',
    ], 'https://www.destinypedia.com/The_Devils%27_Lair_(strike)#Sepiks_Perfected'),
    strike('abomination-heist', 'The Abomination Heist', 'The Moon becomes a source of experimental material.', [
      'Kovik’s defeat has not ended the Splicers’ interest in Hive bodies. Shiro detects another expedition in the Hellmouth, hunting Ogres for further experiments. The Guardians return to the Summoning Pits and fight through the competing forces to destroy the Hive Abomination there, denying the raiders their prize. The return to Phogoth’s old arena has a different purpose now: preventing the Fallen from carrying the horrors being bred beneath the Moon into their own workshops.',
    ], 'https://www.destinypedia.com/The_Summoning_Pits#The_Abomination_Heist_Enemies'),
    strike('taniks-perfected', 'The Shadow Thief: Taniks Perfected', 'SIVA buys a mercenary another life.', [
      'In a later return to the Shadow Thief operation, the Devil Splicers revive Taniks with SIVA and augment his crew. The bargain gives the Splicers a dangerous ally and gives the mercenary a chance to resume his violence. Variks again directs the Guardians into his Ketch. They defeat Taniks Perfected and disrupt the alliance. Like Sepiks, Taniks has become proof that a body reconstructed by SIVA can turn an old victory into a new emergency.',
    ], 'https://www.destinypedia.com/The_Shadow_Thief'),
    strike('will-of-crota-heroic', 'The Will of Crota: Omnigul returns', 'The later Rise of Iron era brings a real resurrection.', [
      'Omnigul returns in the revised Heroic strike, years after the Guardians first killed her. Ikora reports that the Hive general has reversed her death. Cayde finds the phrasing absurd, but neither mistakes it for an empty threat. They send a fireteam back through the Cosmodrome, where Hive and Devil Splicers now fight over the same ground.',
      'The Guardians find Omnigul in the Jovian Complex and kill her again. Ikora detects no remaining Hive energy, yet offers no promise that this will last forever. Cayde wonders whether the Hive ask the same question about Guardians who keep returning from death. This operation is a new confrontation, distinct from the original mission to stop Crota’s awakening.',
    ], 'https://www.ishtar-collective.net/transcripts/will-of-crota-heroic'),
  ],
  'red-war': [
    strike('arms-dealer', 'The Arms Dealer', 'Cut off a weapons supplier to the Red Legion.', [
      'Bracus Zahn supplies weapons to the Red Legion from Firebase Hades in the European Dead Zone. Hawthorne joins the Vanguard on comms as the Guardians sabotage his systems, fight through his defenses, and chase him onto his carrier. There, the arms dealer hides behind shields until the fireteam dismantles his protections and kills him. The mission gives the City’s new alliance with ordinary human fighters a practical task: dismantling the machinery that keeps the occupation armed.',
    ], 'https://www.destinypedia.com/The_Arms_Dealer#The_Arms_Dealer_transcript'),
    strike('savathuns-song', 'Savathûn’s Song', 'A rescue beneath Titan’s Arcology turns desperate.', [
      'Several Guardians disappear while investigating the Hive beneath Titan. The rescuers find crystals full of stolen Void Light and hear Taeko-3, the last survivor of a nine-person squad. The crystals were made from her friends. They can also be turned against the ritual, but the chamber holding its enormous Shrieker has none left. Taeko sacrifices herself to provide the missing Light. The fireteam destroys the Shrieker called Savathûn’s Song; the rescue ends with nobody left to bring home.',
    ], 'https://www.destinypedia.com/Savath%C3%BBn%27s_Song_(strike)'),
    strike('exodus-crash', 'Exodus Crash', 'Protect what remains of Failsafe’s ship.', [
      'Fallen scavengers are stripping the Exodus Black, the wrecked colony ship that is still Failsafe’s home. The Guardians trace their activity across Nessus and fight into the ship’s aft section. There, Thaviks the Depraved uses concealment and electrified defenses to turn the wreck into a trap. Killing him breaks the raiding party. The operation is small beside the Red War, but for Failsafe it means preserving the last physical connection to her lost crew.',
    ], 'https://www.destinypedia.com/Exodus_Crash#Original'),
    strike('inverted-spire', 'The Inverted Spire', 'Cabal drills uncover something they should have left buried.', [
      'Seismic disturbances on Nessus lead the Guardians to a Red Legion excavation. What looks like industrial digging is an attempt to seize Protheon, a powerful Vex Mind buried below the surface. The fireteam crosses the drilling operation and descends into an arena that keeps breaking apart as Protheon changes its weapons. Destroying the Mind ends the contest over it. Failsafe concludes that a prolonged fight between Cabal and Vex could have torn Nessus apart.',
    ], 'https://www.ishtar-collective.net/transcripts/the-inverted-spire'),
    strike('pyramidion', 'The Pyramidion', 'Asher asks us to face the machine that changed him.', [
      'Asher Mir sends the Guardians into Io’s Pyramidion to destroy Brakion, the Vex Mind responsible for his mechanical arm. His instructions keep disagreeing with the structure the fireteam actually encounters: a remembered lake becomes a pit, and the way forward refuses to behave like ordinary architecture. They eventually kill Brakion inside the shifting complex. Asher gets his revenge, but the strike offers no cure for the conversion spreading through his body.',
    ], 'https://www.destinypedia.com/The_Pyramidion'),
    strike('lake-of-shadows', 'Lake of Shadows', 'Taken corruption reaches a human water supply.', [
      'Taken are contaminating the reservoir in the European Dead Zone. Devrim and the Vanguard send a fireteam through the blight, because survival outside the City depends on water as much as on victories against armies. The trail ends at Grask, a Taken commander entrenched at the dam. Killing him clears the immediate source of corruption. Even without Oryx, the Taken remain organized enough to turn an essential piece of human infrastructure into a weapon.',
    ], 'https://www.destinypedia.com/Lake_of_Shadows'),
  ],
  'curse-of-osiris': [
    strike('tree-of-probabilities', 'Tree of Probabilities', 'A simulated Cabal invasion refuses to stay contained.', [
      'During the campaign, the route through Mercury’s simulated present helps the Guardian retrieve a map of the Infinite Forest. The later strike revisits that route. Osiris reports that copies of the Red Legion are running rampant inside the simulation, led by Valus Thuun. The fireteam pursues and kills their commander to contain them. Their artificial origin does not make their guns harmless; the Forest can produce dangers even when nobody intends to let them out.',
    ], 'https://www.destinypedia.com/Tree_of_Probabilities'),
    strike('garden-world', 'A Garden World', 'Osiris recreates a problem he thinks he can control.', [
      'The campaign first visits a simulation of Mercury’s verdant past to take an algorithm from Dendron, the Root Mind. Afterward, Osiris recreates that Mind for study and loses control of it. Dendron tries to take command of the Infinite Forest. The Guardians climb its rebuilt spire and destroy it again. Sagira treats the crisis with weary familiarity: her partner’s brilliance does not always include knowing when to leave a dangerous experiment alone.',
    ], 'https://www.destinypedia.com/A_Garden_World'),
  ],
  warmind: [
    strike('strange-terrain', 'Strange Terrain', 'A tunnel beneath Mars leads to Xol’s herald.', [
      'Ana sends the Guardian beneath Hellas Basin to confront the Hive threatening Rasputin. The tunnels lead to Nokris, the exiled son of Oryx and herald of Xol. Breaking his ritual and defeating him opens the way to the Worm God, but this is a foe whose power centers on returning the dead. The later strike framing sends a fireteam to stop a renewed ritual. Nokris’s defeat is a necessary victory, with little reason to treat it as permanent.',
    ], 'https://www.destinypedia.com/Strange_Terrain'),
    strike('will-of-thousands', 'Will of the Thousands', 'The Warmind’s weapon meets a Worm God.', [
      'Xol surfaces and attacks Rasputin’s neural network. Ana warns that enough damage could cause a catastrophe across Mars. The Guardian fights through the facility and helps bring the Valkyrie weapon to bear against the immense Worm God. Xol falls under the combined assault. This strike is also the Warmind campaign’s final confrontation; it is presented here as the same turning point, rather than an additional Worm God killed after the campaign has already ended.',
    ], 'https://www.destinypedia.com/Will_of_the_Thousands'),
    strike('insight-terminus', 'The Insight Terminus', 'A Psion reaches into a Vex archive.', [
      'A Vanguard investigation on Nessus finds Kargen, a powerful Psion, already invading a Vex information depot. Failsafe guides the fireteam through territory tied to the destruction of her crew. The Guardians pursue Kargen as he forces his way into the network, then kill him before he can secure its secrets. The recovered references to OXA and names in its access logs raise questions that the strike does not answer. The Cabal’s interest extends beyond acquiring bigger guns.',
    ], 'https://www.destinypedia.com/The_Insight_Terminus'),
  ],
  forsaken: [
    strike('broodhold', 'Broodhold', 'Spider calls in help against a nest beneath his territory.', [
      'Spider directs the Guardians into the crashed Hive ship on the Tangled Shore, where an infestation threatens his interests. Below the wreck they find In Anânh, the Brood Queen associated with the Mindbender. She retreats deeper into the nest and fights alongside a shadow counterpart before the fireteam destroys both. Removing her disrupts the brood, but Spider’s involvement makes the terms of the job unmistakable: assistance in his territory comes with debts he expects to collect.',
    ], 'https://www.destinypedia.com/Broodhold'),
    strike('warden-of-nothing', 'Warden of Nothing', 'The prison’s machinery keeps running after its masters leave.', [
      'Escaped prisoners continue destabilizing the Reef. Drifter guides the Guardians back into the Prison of Elders, where its Warden Servitor has gone dangerously wrong. The journey passes moving prison trains and familiar arenas, with the machinery still staging encounters as though Variks were in control. The promised treasure becomes another trap. Destroying the Servitor ends the immediate threat and leaves a bitter image of the prison: a system continuing its routines after the order behind them has collapsed.',
    ], 'https://www.destinypedia.com/Warden_of_Nothing'),
    strike('hollowed-lair', 'The Hollowed Lair', 'The Fanatic refuses to remain among the dead.', [
      'Fikrul has returned after the campaign. The Guardians enter his stronghold to put him down again, while he names the Barons they killed and calls their revenge murder. His Scorn fill the chambers as he challenges the distinction between their resurrection and the Guardians’ own. The fireteam defeats him, but his ability to rise makes this containment rather than a lasting execution. Uldren’s death has not ended the suffering and violence his wish set in motion.',
    ], 'https://www.destinypedia.com/The_Hollowed_Lair'),
    strike('corrupted', 'The Corrupted', 'One of Mara’s lost advisors can still be saved.', [
      'After Last Wish opens a new phase of the Dreaming City’s crisis, Petra sends the Guardians after Sedia, a Techeun Taken during Oryx’s attack. Her instructions are unusually clear: defeat the corruption without killing the woman inside it. The pursuit crosses the city’s temples and the Ascendant Plane. The fireteam finally frees Sedia. Her rescue offers a small, concrete recovery amid the curse, while the larger cycle trapping the Dreaming City continues.',
    ], 'https://www.destinypedia.com/The_Corrupted'),
  ],
  shadowkeep: [
    strike('scarlet-keep', 'The Scarlet Keep', 'Crota’s daughter raises a monument to revenge.', [
      'Eris sends the Guardians up the Scarlet Keep to investigate the Hive magic protecting it from the Pyramid’s influence. Hashladûn, daughter of Crota, waits at the summit. For her, the intruders are the killers of her family; for Eris, the Keep may hold the knowledge needed to survive the Nightmares. The fireteam kills Hashladûn and obtains the clues that lead deeper into the Hive’s defenses. The ascent makes clear that the Moon remembers the Guardian’s earlier victories as losses.',
    ], 'https://www.destinypedia.com/The_Scarlet_Keep'),
    strike('festering-core', 'The Festering Core', 'A disturbance on Io reveals another enemy’s reach.', [
      'Zavala sends the Guardians to investigate unusual Vex activity beneath Io. The machines are reacting to a Taken incursion into a vast processing structure. Eris recognizes Savathûn’s influence: the Witch Queen is reaching for the information within the Vex network. The fireteam destroys the blight and defeats Baurisk, her envoy. The attack is contained, but Eris warns that Savathûn pursues plans patiently. Driving her out of one chamber does not reveal everything she learned by entering it.',
    ], 'https://www.destinypedia.com/The_Festering_Core'),
  ],
  'beyond-light': [
    strike('disgraced', 'The Disgraced', 'A new threat follows a familiar route through the Cosmodrome.', [
      'Navôta, a Hive Wizard who survived a Vanguard operation, lashes out from the Cosmodrome to restore her standing with her brood. The Guardians hunt her through the old complexes and kill her before she can consolidate her forces. For new Guardians introduced in this era, the mission also avenges Shaw Han’s fallen teammates, Cas and Maeve. Although its route recalls The Will of Crota, this is Navôta’s story, not another resurrection of Omnigul.',
    ], 'https://www.destinypedia.com/The_Disgraced'),
    strike('glassway', 'The Glassway', 'Eramis opens a gate with a terrible history.', [
      'On Europa, Eramis reactivates the Vex portal built by Clovis Bray. Variks pleads with her to recognize what unleashing the machines will cost her own people. She refuses. The Guardians reach the gate and destroy Belmon, the great Hydra pushing through with its forces. Later operations continue containing incursions from the still-dangerous portal. The campaign encounter exposes how far Eramis is willing to go: even her followers can become expendable when vengeance is the objective.',
    ], 'https://www.destinypedia.com/The_Glassway'),
  ],
  'hunt-chosen': [
    strike('proving-grounds', 'Proving Grounds', 'A ritual battle can purchase an armistice.', [
      'Zavala and Caiatl agree to resolve their standoff through the Cabal Rite of Proving. The Guardians enter her land tank on Nessus and fight their way to Ignovun, her chosen champion. Defeating him gives the Vanguard the victory required to secure an armistice without submitting to the empire. The fighting is real, but so is the agreement that follows it. Understanding an enemy’s traditions has created an opening that another indefinite war could not.',
    ], 'https://www.destinypedia.com/Proving_Grounds'),
  ],
  'witch-queen': [
    strike('lightblade', 'The Lightblade', 'An old prisoner guards a new shrine.', [
      'Fynch points the Guardians toward a relic in the Temple of the Navigator, a monument to Oryx hidden in Savathûn’s throne world. Its guardian is Alak-Hul, once the Darkblade killed in the Sunless Cell, now resurrected in the Light. The fireteam defeats him and recovers the artifact needed for the investigation, but his Ghost escapes. The encounter puts the unsettling premise of the campaign into a familiar face: a dead Hive enemy can receive the same second chance as a Guardian.',
    ], 'https://www.destinypedia.com/The_Lightblade'),
    strike('birthplace-vile', 'Birthplace of the Vile', 'The throne world contains a darker workshop.', [
      'After the campaign, Mara helps the Guardians keep Savathûn’s severed worm alive long enough to extract its secrets. Their search enters the Dark City within the throne world, where Scorn occupy facilities associated with the Pyramid’s power. The fireteam defeats Heimiks, Warden of the Harvest, and secures the means to continue the worm’s preservation. Later strike operations focus on disrupting Scorn use of the site. Savathûn’s bright fortress has not erased the hostile machinery beneath her realm.',
    ], 'https://www.destinypedia.com/Birthplace_of_the_Vile'),
  ],
  'lightfall-defiance': [
    strike('hypernet-current', 'HyperNet Current', 'A voice follows us into Neomuna’s network.', [
      'Neomuna’s defenses need restoring, and the route leads through the Vex network connected to the CloudArk. Nimbus and Caiatl guide the Guardians past Shadow Legion forces and into a digital space now infected by Taken. Nezarec’s voice intrudes on the mission, making the danger more personal than a damaged system. The fireteam destroys the Taken Hydra Parthenios and clears the immediate interference. The voice, however, confirms that something ancient is reaching into the city’s refuge.',
    ], 'https://www.destinypedia.com/HyperNet_Current'),
    strike('arms-dealer-shadow-legion', 'The Arms Dealer: the Shadow Legion', '2023: a notorious name returns to business.', [
      'Years after the first operation, another arms supplier using the name Bracus Zahn equips the Shadow Legion from Firebase Hades. Caiatl has already sent Psions to stop him; they have been captured. Working with Devrim and the Empress, the Guardians release those soldiers and push through the carrier together before defeating Zahn. The dialogue questions whether this is the original dealer or someone adopting his reputation. The useful certainty is that his new weapons operation has been stopped.',
    ], 'https://www.destinypedia.com/The_Arms_Dealer'),
    strike('lake-shadows-shadow-legion', 'Lake of Shadows: the Shadow Legion', '2023: the reservoir falls under a new occupation.', [
      'The reservoir in the European Dead Zone is threatened again, this time by Taken working alongside the Shadow Legion. Devrim directs the Guardians through defenses reinforced with Pyramid technology. They turn captured devices against the occupation and confront Gor’ath Gath at the dam. Killing the Taken commander protects the water supply once more. The changed operation shows the Witness’s war reaching familiar ground: the same civilians who survived the Red Legion now face another army using its ruins.',
    ], 'https://www.destinypedia.com/Lake_of_Shadows'),
  ],
  'final-shape': [
    strike('liminality', 'Liminality', 'A mountain pass brings the Vanguard close to breaking.', [
      'Seeking a route toward the Witness, the fireteam enters a mountain in the Pale Heart and finds a settlement apparently drawn from the Witness’s memories of its own civilization. A veiled statue urges them toward Darkness. Zavala hears a useful answer; Ikora hears a possible trap. Cayde struggles to keep their argument from overwhelming the mission. The Guardians kill Kataxiia, the Tormentor blocking the pass, but opening the road does not settle the dispute. Zavala leaves increasingly determined to follow the lead himself.',
    ], 'https://www.destinypedia.com/Liminality'),
    {
      id: 'micahs-missing-ghosts',
      title: 'Micah’s missing Ghosts',
      kind: 'side-story',
      teaser: 'Between Iconoclasm and the final assault, old routes carry new discoveries.',
      paragraphs: [
        'While the coalition prepares to face the Witness again, Micah-10 asks the Guardian to find lost and wounded Ghosts. They have been drawn toward danger by their connection to the injured Traveler. Bringing them into the Pale Heart allows that connection to help heal both the Ghosts and the being that made them.',
        'The searches revisit familiar strike locations with new questions. At the Insight Terminus, Kargen appears despite his earlier death; Micah identifies Psion cloning as the likely explanation. In the Cosmodrome, Navôta also appears to have returned, but Micah cannot determine whether this is necromancy or a deception involving Savathûn. The uncertainty remains part of the discovery.',
        'At the European reservoir, the Guardian detects distortions from the Final Shape reaching Earth. The rescue work is therefore part of the same emergency as the battle inside the Traveler. Micah’s quests let the Guardian protect individual lives while the coalition gathers for the larger fight.',
      ],
      sources: [
        { label: 'Convalescence: Budding — healing Ghosts before the final battle', url: 'https://www.destinypedia.com/Convalescence:_Budding' },
        { label: 'The Oracle — new Insight Terminus dialogue', url: 'https://www.destinypedia.com/The_Insight_Terminus#The_Oracle' },
        { label: 'The Return — new Disgraced dialogue', url: 'https://www.destinypedia.com/The_Disgraced#(The_Return)' },
        { label: 'The Shadows — new Lake of Shadows dialogue', url: 'https://www.destinypedia.com/Lake_of_Shadows#The_Shadows' },
      ],
    },
  ],
}
