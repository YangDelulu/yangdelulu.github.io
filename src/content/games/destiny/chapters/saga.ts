import type { StoryChapter } from '../../../types'

export const sagaChapters: StoryChapter[] = [
  {
    id: 'shadowkeep',
    title: 'Something beneath the Moon',
    kicker: 'Shadowkeep · Season of the Undying',
    release: 'October–December 2019',
    game: 'Destiny 2',
    paragraphs: [
      'The Moon has acquired a scarlet fortress, and Eris Morn has found something much older underneath it: a Pyramid, buried within the rock. Its awakening brings Nightmares, physical manifestations of terror and grief. Enemies you killed stand before you again. Around Eris gather the accusing shapes of the fireteam she lost to Crota. Killing a monster once has not stopped it from haunting the survivors.',
      'Eris helps you make armor capable of crossing the Pyramid’s defenses. Along the way, you break the power of Crota’s daughter Hashladûn in the Scarlet Keep. The Hive are exploiting the disturbance, but defeating them does not answer the larger question. The Pyramid has been waiting for you, and it eventually permits you inside.',
      'Something speaks through Ghost. It revisits humanity’s losses and argues that the Light failed everyone who depended on it. After another confrontation with familiar Nightmares, you receive an artifact and a vision: the Black Garden, a fleet of Pyramids, and a figure wearing your own face. It presents itself as the salvation humanity needs. There is no final enemy to shoot here, only an invitation you have not agreed to accept.',
      'The artifact’s signal leads back to the Black Garden. In the Garden of Salvation, a raid team defeats the Vex guarding its depths and finds another connection to the Pyramid’s power. Back beneath the Keep, the Pit of Heresy leads to Zulmak, a champion Crota’s surviving daughters sustain through forbidden rituals. You kill him and interrupt their attempt to rebuild the dynasty; the lunar Hive have not simply vanished with Hashladûn. Meanwhile, Vex from the Garden spill onto the Moon. Ikora builds a means of drawing out the Undying Mind across its many possible timelines, and Guardians destroy its incarnations. The immediate invasion ends. The voice from the Pyramid remains unanswered.',
    ],
    references: [
      { text: 'the Scarlet Keep', branchId: 'strike-scarlet-keep' },
      { text: 'Garden of Salvation', branchId: 'garden-of-salvation' },
      { text: 'Pit of Heresy', branchId: 'pit-of-heresy' },
    ],
    branches: [
      {
        id: 'garden-of-salvation', title: 'Garden of Salvation', kind: 'raid',
        teaser: 'Follow the Pyramid’s signal into a garden that has not forgotten you.',
        paragraphs: [
          'A raid team follows the artifact into the Black Garden, where the Sol Divisive Vex worship the Darkness. They pursue the Consecrated Mind through landscapes of flowers, machinery, and impossible geometry, then defeat the Sanctified Mind. Beneath the Garden, the trail reaches architecture like the Pyramid’s own and a veiled statue. The investigation has joined two mysteries together, without proving that the sender can be trusted.',
          'The raid’s equipment tells a smaller, uglier story about the Kentarch 3, a Guardian fireteam that came here before. Offered new power, they turned against one another. Their experience makes the invitation dangerous on a personal scale: whatever waits beyond the Light can fracture people who arrived believing they were allies.',
        ],
        sources: [{ label: 'Garden of Salvation — raid and equipment lore', url: 'https://www.destinypedia.com/Garden_of_Salvation' }],
      },
      {
        id: 'pit-of-heresy', title: 'Pit of Heresy', kind: 'dungeon',
        teaser: 'Crota’s surviving followers are building a champion beneath the Keep.',
        paragraphs: [
          'The Scarlet Keep is only the surface of the Hive’s work. Far below it, you descend through their fortifications and sacrificial chambers to find Zulmak, a champion sustained by forbidden rituals. Crota’s surviving daughters want strength enough to preserve their broken dynasty, even if obtaining it violates the beliefs their family used to justify its rule.',
          'You kill Zulmak and interrupt the ritual. The accompanying Inquisition of the Damned lore reveals intrigue behind his creation, including Savathûn’s manipulation of the lunar Hive. This is a struggle among the Hive as well as a battle against them: their leaders preach the right of the strongest while scheming around the consequences when their own champions lose.',
        ],
        sources: [
          { label: 'Pit of Heresy — dungeon story', url: 'https://www.destinypedia.com/Pit_of_Heresy' },
          { label: 'Inquisition of the Damned — the lunar Hive’s schemes', url: 'https://www.ishtar-collective.net/categories/book-inquisition-of-the-damned' },
        ],
      },
      {
        id: 'unveiling', title: 'A story told by the Darkness', kind: 'lore',
        collection: 'Unveiling · Lore book',
        acquisition: 'Weekly visits to Eris Morn on the Moon after completing Shadowkeep’s final campaign mission, Beyond.',
        relatedActivity: 'Shadowkeep · Beyond and subsequent visits to Eris',
        originalText: { label: 'Unveiling', url: 'https://www.ishtar-collective.net/categories/book-unveiling' },
        teaser: 'The artifact offers a philosophy. Reading it is not the same as believing it.',
        paragraphs: [
          'Messages collected as Unveiling describe a gardener, a winnower, and a dispute over whether existence should preserve an endlessly repeated winning pattern or make room for new possibilities. The speaker uses this cosmic fable to argue that struggle and elimination are the honest foundations of life.',
          'These messages arrive as persuasion from an interested speaker. Their imagery is not a neutral documentary about the beginning of the universe, and you have no independent reason to accept every claim. What matters now is the offer beneath the argument: abandon confidence in the Traveler and accept the sender’s answer instead.',
        ],
        sources: [
          { label: 'Unveiling — archived in-game lore book', url: 'https://www.ishtar-collective.net/categories/book-unveiling' },
          { label: 'Unveiling — original acquisition', url: 'https://www.destinypedia.com/Lore:Unveiling' },
        ],
      },
    ],
    sources: [
      { label: 'Pit of Heresy — the surviving lunar Hive', url: 'https://www.destinypedia.com/Pit_of_Heresy' },
      { label: 'Inquisition of the Damned — Zulmak and Crota’s daughters', url: 'https://www.ishtar-collective.net/entries/xix-apocrypha' },
      { label: 'Garden of Salvation — following the artifact', url: 'https://www.destinypedia.com/Garden_of_Salvation' },
      { label: 'The Scarlet Keep — campaign investigation', url: 'https://www.destinypedia.com/The_Scarlet_Keep' },
      { label: 'Shadowkeep — campaign overview', url: 'https://www.destinypedia.com/Shadowkeep' },
      { label: 'Beyond — campaign finale transcript', url: 'https://www.ishtar-collective.net/transcripts/beyond' },
      { label: 'Season of the Undying — release story', url: 'https://www.destinypedia.com/Season_of_the_Undying' },
    ],
  },
  {
    id: 'dawn-worthy-arrivals',
    title: 'A hero returns. Worlds disappear.',
    kicker: 'Seasons of Dawn, the Worthy & Arrivals',
    release: 'December 2019–November 2020',
    game: 'Destiny 2',
    paragraphs: [
      'On Mercury, the Red Legion tries to turn defeat into victory by rewriting time with Osiris’s Sundial. You stop the Psion leaders directing the attempt, but also find a more personal use for the machine. Osiris built it hoping to rescue Saint-14, the legendary Titan lost within the Infinite Forest. You reach Saint in his past, inspire him with a vision of the City he will help protect, and later prevent the death that once ended his story. Saint returns to the present, alive.',
      'A surviving Psion answers that defeat with a final act of revenge: the disabled Almighty is sent hurtling toward the Last City. Ana Bray asks you to restore Rasputin’s defenses. Zavala reluctantly places humanity’s survival in the Warmind’s hands. As the defenses come online, Rasputin reveals an old crime: he lured Felwinter and the Iron Lords to SIVA and turned it against them. Felwinter had been his own Exo agent before a Ghost raised him into a life outside his control. Rasputin’s possessiveness killed the one he now remembers as a son. The confession makes trusting him harder, even as it shows that he can feel remorse. When the Almighty arrives, Rasputin fires. The enormous warship breaks apart above Earth, and the City survives.',
      'The celebration barely lasts. Pyramid ships arrive across the system. Rasputin attacks one and is immediately overwhelmed; Ana salvages what she can of his mind. The force that the Warmind could not defeat during the Collapse has returned, and humanity’s most spectacular new defense has failed its first real test.',
      'On Io, Eris studies messages beneath a Pyramid while Savathûn interferes, trying to keep you from hearing them. In Prophecy, you and the Drifter ask the Nine what Darkness is; their unsettling trial suggests that neither power alone guarantees a world worth living in. You eventually defeat Nokris, now working for her, and receive a direction: Europa. As evacuations conclude, Io, Titan, Mercury, and Mars disappear. The Traveler reforms its shattered shell above Earth. It is awake and whole again, but the map of the system has been torn open.',
    ],
    references: [
      { text: 'Prophecy', branchId: 'prophecy' },
    ],
    branches: [
      {
        id: 'prophecy', title: 'Prophecy', kind: 'dungeon',
        teaser: 'The Nine answer a question with a world made of symbols.',
        paragraphs: [
          'The Drifter asks the Nine what the Darkness is. Their answer sends a fireteam into an unreal landscape, accompanied by Eris and the Drifter over comms. Taken figures, a wasteland of familiar ruins, and a shifting passage through impossible space make the journey feel like a warning that must be interpreted rather than a territory to conquer.',
          'The Guardians defeat the Kell Echo and complete the Nine’s trial. Its images suggest threatened destinations and a coming confrontation with an Eliksni leader. Its dialogue also challenges the assumption that Light and Darkness carry simple moral identities. The Nine have offered a perspective, not a reliable set of instructions. You return with questions that the journey to Europa will make considerably less abstract.',
        ],
        sources: [
          { label: 'Prophecy — the Nine’s answer', url: 'https://www.ishtar-collective.net/transcripts/prophecy' },
          { label: 'Prophecy — dungeon and dialogue', url: 'https://www.destinypedia.com/Prophecy' },
        ],
      },
    ],
    sources: [
      { label: 'Season of Dawn — Saint-14 and the Sundial', url: 'https://www.destinypedia.com/Season_of_Dawn' },
      { label: 'Season of the Worthy — the Almighty crisis', url: 'https://www.destinypedia.com/Season_of_the_Worthy' },
      { label: 'The Tyrant — Rasputin’s confession about Felwinter', url: 'https://www.ishtar-collective.net/transcripts/quest-the-tyrant-the-lie' },
      { label: 'The Liar: Siddhartha Golem — Felwinter’s origin', url: 'https://www.ishtar-collective.net/entries/9-siddhartha-golem' },
      { label: 'Prophecy — questioning Light and Darkness during Arrivals', url: 'https://www.ishtar-collective.net/transcripts/prophecy' },
      { label: 'Season of Arrivals — the Black Fleet returns', url: 'https://www.destinypedia.com/Season_of_Arrivals' },
    ],
  },
  {
    id: 'beyond-light',
    title: 'Learning to hold the cold',
    kicker: 'Beyond Light',
    release: 'November 2020',
    game: 'Destiny 2',
    paragraphs: [
      'Europa offers two things: a Pyramid waiting above an icy wasteland, and a new Eliksni city built among the ruins of Clovis Bray’s research empire. Eramis, leader of House Salvation, promised her people a home beyond their old humiliations. Now she has accepted Stasis, a power of Darkness that can bind and shatter matter. Her dream of refuge has hardened into vengeance against the Traveler.',
      'Variks calls for help after breaking with her. You also find the Exo Stranger, accompanied by Eris and the Drifter. She offers to teach you Stasis, insisting that the only way to stop Eramis is to learn how to wield this dangerous power without surrendering to it.',
      'You dismantle Eramis’s leadership while Variks helps civilians flee. Eramis responds by reopening the Vex portal at the Glassway, endangering her own people. You destroy the invading Hydra, Belmon, and contain the outbreak. In your final confrontation with Eramis, she destroys the splinter you have used to access Stasis. You discover that the power does not depend on that object: it is already within reach. Eramis loses control and is encased in the very ice she embraced.',
      'The victory leaves an uncomfortable lesson for the Vanguard. You have used Darkness to protect people. The source of a power cannot, by itself, settle what its wielder will do with it. After Eramis’s defeat, the Stranger explains the darker timeline she is trying to prevent, where Guardians—including you—fell to corruption. As your training continues, she finally names herself: Elsie Bray, Ana’s sister. Then House Salvation breaches the Deep Stone Crypt. Guardians stop its Exo experiments, defeat the restored Taniks, and prevent an orbital disaster. The opened Crypt exposes the cruelty behind Clovis Bray’s legacy.',
    ],
    references: [
      { text: 'the Glassway', branchId: 'strike-glassway' },
      { text: 'Deep Stone Crypt', branchId: 'deep-stone-crypt' },
    ],
    branches: [
      {
        id: 'deep-stone-crypt', title: 'Deep Stone Crypt', kind: 'raid',
        teaser: 'An old enemy returns inside the birthplace of the Exos.',
        paragraphs: [
          'House Salvation enters the Deep Stone Crypt to exploit the technology that created the Exos. A raid team discovers Atraks in an Exo body and Taniks, restored once again. The pursuit climbs from Europa into the orbital station Morning Star, while an artificial copy of Clovis Bray warns that the intruders have triggered a catastrophic security response.',
          'The station is sent toward the surface. The Guardians survive the descent and prevent its nuclear payload from destroying Europa, then confront Taniks among the wreckage. He has fused himself to damaged machinery, turning another apparent death into another fight. This time the raid team puts him down.',
          'The Crypt is open. Its secrets connect the Exos to Vex material altered through a Darkness artifact, and expose Clovis’s willingness to sacrifice other people for his ambition. For Elsie and Ana, the family legacy is something to confront, not simply reclaim.',
        ],
        sources: [{ label: 'Deep Stone Crypt — raid story', url: 'https://www.destinypedia.com/Deep_Stone_Crypt_(raid)' }],
      },
    ],
    sources: [
      { label: 'The Glassway — Eramis opens the portal', url: 'https://www.destinypedia.com/The_Glassway' },
      { label: 'Deep Stone Crypt — the opened laboratories', url: 'https://www.destinypedia.com/Deep_Stone_Crypt_(raid)' },
      { label: 'The New Kell — campaign transcript', url: 'https://www.ishtar-collective.net/transcripts/the-new-kell' },
      { label: 'The Kell of Darkness — Eramis’s defeat', url: 'https://www.ishtar-collective.net/transcripts/the-kell-of-darkness' },
      { label: 'Born in Darkness — the Stranger reveals her identity after the campaign', url: 'https://www.destinypedia.com/Born_in_Darkness_Part_1' },
      { label: 'The Stranger’s warning — post-campaign transcript', url: 'https://www.ishtar-collective.net/transcripts/stranger-in-a-strange-land-visit-4' },
    ],
  },
  {
    id: 'hunt-chosen',
    title: 'An enemy’s face. An ally’s hand.',
    kicker: 'Seasons of the Hunt & the Chosen',
    release: 'November 2020–May 2021',
    game: 'Destiny 2',
    paragraphs: [
      'Xivu Arath, the Hive god of war, is gathering an army by corrupting other species into Wrathborn. Osiris investigates and loses Sagira, his Ghost. When you go after him, a stranger intervenes: Uldren Sov’s resurrected body, now a Guardian called Crow. He has no memories of the prince who killed Cayde. He knows only that other Guardians hate him for a reason nobody will explain.',
      'Spider has turned that vulnerability into captivity, threatening Crow’s Ghost, Glint, with an explosive device. Working beside Crow, you defeat Xivu Arath’s High Celebrant. Spider promised a reward for the victory. You choose Crow’s freedom. The man wearing Uldren’s face leaves with someone who has judged his actions instead of his appearance.',
      'Soon another former enemy asks for cooperation. Caiatl, Calus’s daughter and the Cabal empress, has lost her homeworld, Torobatl, to Xivu Arath. She wants an alliance against their common enemies, but demands humanity enter it as her subjects. Zavala refuses. Battles under Cabal ritual law give both sides a way to negotiate without surrendering the standing their people expect them to defend.',
      'Meanwhile, Presage draws you aboard the abandoned Glykon, where Calus’s attempt to contact the Darkness has consumed his crew. The missing emperor is pursuing something far more dangerous than his old games.',
      'You enter Caiatl’s land tank for the Proving Grounds and defeat her champion, securing an armistice. Psion conspirators then attempt to assassinate Zavala during the ceremony. Crow saves him, losing the mask that concealed his identity. Zavala sees Uldren’s face and offers the injured Guardian a hand. Caiatl condemns the attack. The agreement survives, and Crow finally has a place among the people he has been protecting.',
    ],
    references: [
      { text: 'Presage', branchId: 'presage' },
      { text: 'Proving Grounds', branchId: 'strike-proving-grounds' },
    ],
    branches: [
      {
        id: 'presage', title: 'Presage: the abandoned Glykon', kind: 'side-story',
        teaser: 'A distress signal leads to the remains of Calus’s experiment.',
        paragraphs: [
          'A Guardian’s distress signal draws you aboard the Glykon, a Cabal vessel tangled in invasive growth. Its crew has vanished into a disaster involving Scorn, the Crown of Sorrow, and Calus’s attempt to contact the intelligence behind the Darkness. The ship entered the anomaly left by Mars and returned altered.',
          'You fight through the Scorn and defeat the Locus of Communion, but reach the missing Guardian, Katabasis, too late. His body hangs amid the growth. The recovered records reveal a failed escape and a Ghost that turned against its own partner. Calus has treated everyone aboard as equipment for his revelation; whatever answered him has left the survivors with very little of themselves.',
        ],
        sources: [{ label: 'Presage — mission story and recordings', url: 'https://www.destinypedia.com/Presage' }],
      },
    ],
    sources: [
      { label: 'Presage — Calus’s experiment', url: 'https://www.destinypedia.com/Presage' },
      { label: 'Proving Grounds — securing the armistice', url: 'https://www.destinypedia.com/Proving_Grounds' },
      { label: 'Season of the Hunt — Crow and the Wrathborn', url: 'https://www.destinypedia.com/Season_of_the_Hunt' },
      { label: 'Caiatl meets Zavala — opening cinematic transcript', url: 'https://commons.ishtar-collective.net/t/commander-zavala-and-osiris-meet-with-empress-caiatl/3798' },
      { label: 'Chariot of Fire — armistice cinematic transcript', url: 'https://commons.ishtar-collective.net/t/season-of-the-chosen-chariot-of-fire-cutscene/4221' },
    ],
  },
  {
    id: 'splicer-lost',
    title: 'The person standing beside us',
    kicker: 'Seasons of the Splicer & the Lost',
    release: 'May 2021–February 2022',
    game: 'Destiny 2',
    paragraphs: [
      'The Last City falls beneath an artificial endless night. To break the Vex simulation, Ikora brings Mithrax and House Light inside its walls. Mithrax is a Sacred Splicer, able to reach into Vex systems; his people are refugees asking to live beneath the Traveler they still revere. Their arrival tests whether humanity can accept neighbors it has spent centuries calling enemies.',
      'Lakshmi-2, leader of the Future War Cult, stokes fear of the newcomers. Saint-14 learns that the Eliksni remember him as a monster, a revelation that changes how he sees his own legend. With Mithrax’s help, you destroy Quria, the Taken Vex mind behind the night. But Lakshmi opens a Vex portal in the Eliksni quarter during an attempted seizure of power. The invaders kill her. Saint, Mithrax, and the Vanguard defend the refugees together.',
      'Osiris disappears during the crisis. Following him to the Dreaming City finally reveals why he has behaved so strangely: Savathûn has been wearing his identity since Sagira’s death. The adviser welcomed into humanity’s councils was the Witch Queen hiding from her enemies and studying her hosts.',
      'Mara Sov returns and bargains with Savathûn: remove the worm that binds her to the Hive’s endless hunger, and she will return the real Osiris. While Guardians rescue Mara’s lost Techeuns to perform the ritual, Savathûn restores Crow’s memories of Uldren. The knowledge devastates him. At the exorcism, the worm is removed, but Savathûn escapes Mara’s intended killing blow. Osiris is returned alive and unconscious. The bargain is fulfilled; the danger is not over.',
    ],
    branches: [
      {
        id: 'grasp-of-avarice', title: 'Grasp of Avarice', kind: 'dungeon',
        teaser: 'A treasure hunt beneath the Cosmodrome becomes a cautionary tale.',
        paragraphs: [
          'The old loot cave conceals a trail of traps, immense wealth, and recordings left by Wilhelm-7. His fireteam came looking for treasure. As the recordings continue, excitement becomes suspicion, then murderous possessiveness. His companions turn on each other; Wilhelm murders the survivor and ultimately destroys his own Ghost, convinced that everyone wants what belongs to him.',
          'You follow the trail through Hive and Fallen opposition to the hoard, where Captain Avarokk has taken control. Defeating him uncovers the treasure and Wilhelm’s remains. The expedition also helps restore Gjallarhorn. It is a smaller adventure than the struggle with Savathûn, but its dead explorer supplies a familiar warning: an immortal hero can still lose himself to an ordinary desire.',
        ],
        sources: [{ label: 'Grasp of Avarice — dungeon and Wilhelm’s recordings', url: 'https://www.destinypedia.com/Grasp_of_Avarice' }],
      },
    ],
    sources: [
      { label: 'Season of the Splicer — the Endless Night', url: 'https://www.destinypedia.com/Season_of_the_Splicer' },
      { label: 'Season of the Lost — the bargain and exorcism', url: 'https://www.destinypedia.com/Season_of_the_Lost' },
      { label: 'Savathûn — archived story references', url: 'https://www.ishtar-collective.net/categories/savathun' },
    ],
  },
  {
    id: 'witch-queen',
    title: 'The Light does not belong to us',
    kicker: 'The Witch Queen',
    release: 'February 2022',
    game: 'Destiny 2',
    paragraphs: [
      'Mars returns, scarred by windows into its own past. Above it hangs Savathûn’s ship. Boarding it leads you into her throne world, where the impossible is waiting: Hive who wield the Light, with Ghosts that raise them when they die. You crush one of those Ghosts to end a fight permanently. For a moment, the familiar rules of who receives miracles and who must be destroyed no longer hold.',
      'Ikora treats the mystery as an investigation. A defecting Hive Ghost called Fynch guides you, while a Darkness ability called Deepsight allows memories to emerge from objects and places. Following his lead into the Temple of the Navigator, you defeat Alak-Hul, the Lightblade, and recover a relic for the investigation. The trail appears to explain how Savathûn stole the Light. Instead, it reveals that she died after her worm was removed, and Immaru resurrected her. Whatever her crimes, the power was given to her through a Ghost.',
      'Resurrection also erased Savathûn’s memories. The investigation has been her plan: by recovering those memories, you have restored knowledge she could not retrieve herself. She now means to draw the Traveler into her throne world and seal it away from the enemy pursuing it, abandoning the people outside to face that enemy without its protection.',
      'Ikora finds one memory Savathûn did not anticipate. Before the Hive became the Hive, her younger self, Sathona, was deceived into believing a catastrophe required her sisters to accept the worms. The Traveler was about to reach their people. The voice behind the deception wanted to claim them first. The ancient bargain that defined their civilization began with a lie.',
      'You bring that revelation into the final battle, break the spell binding the Traveler, and kill Savathûn. Immaru escapes; the Vanguard secures her body. The victory does not restore the old certainty that Light proves goodness. And the campaign’s closing scene finally gives a face to the enemy beyond these schemes: the Witness, commanding the Black Fleet, preparing to come for the Traveler itself.',
      'Afterward, Mara sends you into the Birthplace of the Vile to help preserve Savathûn’s severed worm and recover its secrets. Savathûn’s death also leaves her Pyramid prison exposed: in Vow of the Disciple, Guardians kill Rhulk, a servant of the Witness powerful enough to threaten the entire throne world.',
    ],
    references: [
      { text: 'Alak-Hul, the Lightblade', branchId: 'strike-lightblade' },
      { text: 'Birthplace of the Vile', branchId: 'strike-birthplace-vile' },
      { text: 'Vow of the Disciple', branchId: 'vow-of-the-disciple' },
    ],
    branches: [
      {
        id: 'vow-of-the-disciple', title: 'Vow of the Disciple', kind: 'raid',
        teaser: 'Savathûn was keeping another monster locked inside her throne world.',
        paragraphs: [
          'A Pyramid stands half submerged in Savathûn’s domain. With her gone, a raid team enters it and discovers Rhulk, a Disciple of the Witness. The immense Worm mother Xita is imprisoned within the ship, part of the machinery through which the Witness’s servants have sustained the Hive’s system of enslavement.',
          'Rhulk considers the intruders beneath him. The Guardians overcome his Scorn defenses, reach his inner sanctum, and kill him before he can turn the Pyramid’s terrible power on the surrounding world. The throne world survives, but the encounter expands the war’s scale: the Hive gods were never the only ancient powers serving the enemy.',
          'Rhulk’s preserved memories tell of a life bent into devotion to the Witness. He destroyed his own world and helped subjugate the Worm Gods. His pride makes the larger hierarchy visible: even a being who can terrify the Hive is someone else’s disciple.',
        ],
        sources: [
          { label: 'Vow of the Disciple — raid story', url: 'https://www.destinypedia.com/Vow_of_the_Disciple' },
          { label: 'Preservation — Rhulk’s recorded memories', url: 'https://www.ishtar-collective.net/transcripts/preservation' },
        ],
      },
    ],
    sources: [
      { label: 'The Lightblade — recovering the campaign relic', url: 'https://www.destinypedia.com/The_Lightblade' },
      { label: 'Birthplace of the Vile — preserving the worm after the campaign', url: 'https://www.destinypedia.com/Birthplace_of_the_Vile' },
      { label: 'Vow of the Disciple — Rhulk’s defeat', url: 'https://www.destinypedia.com/Vow_of_the_Disciple' },
      { label: 'The Witch Queen — campaign overview', url: 'https://www.destinypedia.com/The_Witch_Queen' },
      { label: 'Memories of Loss — resurrection cinematic', url: 'https://www.ishtar-collective.net/transcripts/memories-of-loss-resurrection-of-the-witch-queen' },
      { label: 'The Ritual — the Hive’s deception revealed', url: 'https://www.ishtar-collective.net/transcripts/the-ritual' },
      { label: 'Death of the Witch Queen — ending transcript', url: 'https://www.ishtar-collective.net/transcripts/the-ritual-death-of-the-witch-queen' },
    ],
  },
  {
    id: 'risen-haunted',
    title: 'What the living carry',
    kicker: 'Seasons of the Risen & the Haunted',
    release: 'February–August 2022',
    game: 'Destiny 2',
    paragraphs: [
      'Savathûn’s Lucent Hive continue their offensive. Working with Caiatl’s Psions, the Vanguard captures their leaders and enters their minds to discover a plan to seize the Scarlet Keep. Crow recoils from the methods being used against prisoners. Trying to stop an interrogation system, he accidentally kills the Psion operating it and almost destroys the Cabal alliance. Saladin accepts service under Caiatl in his place, taking responsibility for a younger Guardian whose compassion outpaced his judgment.',
      'Then the Leviathan returns above the Moon, overgrown and haunted. Calus is trying to join his consciousness to the lunar Pyramid and take his place beside the Witness. Eris organizes a response using the Crown of Sorrow. In Duality, she sends you into Calus’s fractured mind, where memories of Caiatl and his own fearful longing expose what becoming a Disciple will cost him. Outside his mind, the operation exposes the most intimate wounds of its participants.',
      'Crow is stalked by Uldren; Zavala by Safiyah, the mortal wife he lost after the death of their adopted son; Caiatl by Ghaul, whose approval once helped shape her ambition. Eris guides them toward memories they can live with. Crow can acknowledge Uldren without surrendering to him. Zavala can remember love without making guilt his whole identity. Caiatl can lead without remaining her old idol’s pupil.',
      'Those confrontations help sever Calus’s connections, and the allies defeat his manifestation within the Pyramid. They cannot prevent his ultimate passage into the Witness’s service. Still, they leave with something their enemy cannot offer: the ability to carry a painful past without letting it dictate every future choice.',
    ],
    references: [
      { text: 'Duality', branchId: 'duality' },
    ],
    branches: [
      {
        id: 'duality', title: 'Duality', kind: 'dungeon',
        teaser: 'Enter Calus’s mind and find the daughter he could never possess.',
        paragraphs: [
          'Eris sends a fireteam into Calus’s mind to discover what he is planning. Its grand chambers repeatedly collapse into a violent nightmare version of themselves. Memories of his court and exile reveal an emperor who treats other people as extensions of his desires, then experiences their independence as betrayal.',
          'At the heart of the descent stands a Nightmare of Caiatl. Calus’s relationship with his daughter is tangled with love, resentment, and his inability to accept that she became someone he could not control. Defeating the Nightmare lets the Guardians escape with a clearer understanding of him. His turn toward the Witness promises an ending in which he will never again have to endure a world that refuses to revolve around him.',
        ],
        sources: [
          { label: 'Duality — Calus’s memories and desire to ascend', url: 'https://www.ishtar-collective.net/transcripts/duality' },
          { label: 'Duality — dungeon dialogue and memories', url: 'https://www.destinypedia.com/Duality_(dungeon)' },
        ],
      },
    ],
    sources: [
      { label: 'Season of the Risen — alliance and Lucent Hive', url: 'https://www.destinypedia.com/Season_of_the_Risen' },
      { label: 'Duality — investigating Calus’s transformation', url: 'https://www.ishtar-collective.net/transcripts/duality' },
      { label: 'Season of the Haunted — the Leviathan returns', url: 'https://www.destinypedia.com/Season_of_the_Haunted' },
      { label: 'Catharsis — Eris’s final debrief', url: 'https://www.ishtar-collective.net/transcripts/bound-in-sorrow-sever-catharsis-debrief-with-eris' },
      { label: 'The Nightmare of Safiyah — Zavala’s family', url: 'https://www.ishtar-collective.net/transcripts/bound-in-sorrow-sever-grief-the-nightmare-of-safiyah' },
    ],
  },
  {
    id: 'plunder-seraph',
    title: 'The Warmind’s last decision',
    kicker: 'Seasons of Plunder & the Seraph',
    release: 'August 2022–February 2023',
    game: 'Destiny 2',
    paragraphs: [
      'The Witness releases Eramis from her icy prison and sends her after relics held by Eliksni pirates. You race her with help from the Drifter, Mithrax, and his daughter Eido. The objects contain pieces of Nezarec, an ancient Disciple. The pursuit exposes Mithrax’s own violent history with their power, shattering the cleaner version of her father that Eido had known.',
      'Mithrax ultimately spares Eramis. After the relics are recovered, he uses their power to prepare a remedy for Osiris. Saint-14, who has kept vigil beside his unconscious partner, is there when Osiris wakes. Osiris brings a fragment of Savathûn’s memory with him: something vital is hidden on Neptune.',
      'Ana meanwhile tries to restore Rasputin in an Exo frame. You recover his scattered data with assistance from the Clovis Bray AI, whose help conceals ambitions of his own. In Spire of the Watcher, you stop the Witness’s Vex from trapping that data and destroying a joint Bray–Ishtar research site. Its colonization records give Osiris another reason to pursue his vision of Neptune. Rasputin returns with a clearer sense of personhood and rejects his creator’s plans. But bringing his arsenal back online is a trap. Xivu Arath can use the violence of a system-wide war as the ritual that brings her army to Earth.',
      'The allies hold their fire. Eramis then seizes the Warsat network and prepares to turn it against the Traveler. You reach the orbital control station, but saving the situation requires destroying the network entirely. Rasputin chooses his own final shutdown, and Ana carries it out. The machine once distrusted for failing to understand sacrifice gives up his existence so others can choose their future.',
      'The Traveler rises from the City but stops above Earth. Rasputin’s last message confirms that a hidden city on Neptune exists, and that it contains an object called the Veil, connected to the Traveler. The warning arrives just before the Witness.',
    ],
    references: [
      { text: 'Spire of the Watcher', branchId: 'spire-of-the-watcher' },
    ],
    branches: [
      {
        id: 'spire-of-the-watcher', title: 'Spire of the Watcher', kind: 'dungeon',
        teaser: 'A Golden Age tower contains evidence of an escape humanity forgot.',
        paragraphs: [
          'On Mars, Sol Divisive Vex invade an exposed research facility shared by Clovis Bray and the Ishtar Collective. Osiris sends you to investigate before they can use its security systems to imprison Rasputin’s scattered subminds. Inside, he discovers that the attackers are also pursuing old colonization records. You break their hold on the tower, then race to stop the reactor meltdown they trigger to destroy the evidence.',
          'You climb the spire, defeat the pursuing Vex, and bring down Persys in its reactor complex. Recovered records reveal Soteria, a predictive intelligence built partly from Vex technology. Before the Collapse, she detected a threat so extensive that almost every route to safety closed. She tried to launch colony vessels anyway, defying Clovis, who imprisoned and divided her mind.',
          'A fragment escaped with a ship toward Neptune. In the season when Osiris is searching for a hidden human settlement there, the tower supplies another reason to take his supposedly impossible memory seriously.',
        ],
        sources: [
          { label: 'Spire of the Watcher — dungeon story', url: 'https://www.destinypedia.com/Spire_of_the_Watcher' },
          { label: 'Soteria — recovered history', url: 'https://www.destinypedia.com/Soteria' },
        ],
      },
    ],
    sources: [
      { label: 'Season of Plunder — the relic hunt', url: 'https://www.destinypedia.com/Season_of_Plunder' },
      { label: 'Bungie: Saint-14, Osiris, and the Little Teacup That Could', url: 'https://www.bungie.net/7/en/News/article/destiny2season18littleteacup' },
      { label: 'Spire of the Watcher — Osiris’s mission dialogue', url: 'https://www.destinypedia.com/Spire_of_the_Watcher#Transcript' },
      { label: 'Season of the Seraph — restoring Rasputin', url: 'https://www.destinypedia.com/Season_of_the_Seraph' },
      { label: 'Rasputin — the Warsat crisis and final shutdown', url: 'https://www.destinypedia.com/Rasputin' },
    ],
  },
  {
    id: 'lightfall-defiance',
    title: 'The door we failed to close',
    kicker: 'Lightfall · Season of Defiance',
    release: 'February–May 2023',
    game: 'Destiny 2',
    paragraphs: [
      'The Black Fleet reaches Earth. The Traveler strikes back with a beam of Light, but the Witness passes through the attack, effortlessly destroys Guardians in its path, and discovers the Veil’s location. Calus, now its Disciple, takes the Shadow Legion to Neptune. You and Osiris pursue him.',
      'Neomuna is real: a human city that survived the Collapse in hiding. Its citizens have moved their consciousnesses into a virtual refuge, the CloudArk, while its augmented defenders, Rohan and Nimbus, resist the invasion. The Veil lies beneath the city. Nearby, you perceive Strand, a Darkness power rooted in the connections between minds, and gradually learn to work with its flow instead of trying to dominate it.',
      'Rohan dies destroying the Radial Mast, the device Calus brought to establish a connection with the Veil. Nimbus inherits his responsibilities while Osiris drives you onward. In HyperNet Current, you clear Taken interference from the city’s network to restore its defenses, while Nezarec’s voice reaches out from within. With Caiatl’s forces helping hold the city, you reach the Veil and kill Calus. It looks like the invasion’s purpose has been stopped.',
      'Then the Witness takes control of Ghost. Through him, it establishes the very link you were trying to prevent. Above Earth, it cuts a triangular portal into the Traveler and passes through. The victory on Neptune has failed to stop the larger plan. The allies can neither follow safely nor explain exactly what has begun inside.',
      'The nightmare haunting Neomuna leads to the Witness’s damaged Pyramid. In Root of Nightmares, Guardians destroy Nezarec’s regenerated body, ending his immediate assault on the city’s sleeping minds.',
      'Back on Earth, the Shadow Legion’s prisoners still need rescuing. Mara empowers operations through the Ascendant Plane, and Amanda Holliday flies alongside the resistance. During one rescue she holds the way open for captives and dies in the resulting explosion. Crow loses someone he loved; Zavala loses another member of his found family. The coalition retaliates, but no victory brings Amanda home.',
    ],
    references: [
      { text: 'HyperNet Current', branchId: 'strike-hypernet-current' },
      { text: 'Root of Nightmares', branchId: 'root-of-nightmares' },
    ],
    branches: [
      {
        id: 'root-of-nightmares', title: 'Root of Nightmares', kind: 'raid',
        teaser: 'The Traveler’s counterattack has awakened something inside a Pyramid.',
        paragraphs: [
          'The Light that struck the Witness’s Pyramid has filled its interior with immense organic growth. It has also regenerated Nezarec from remains the Witness kept aboard. The Disciple whose fragments were hunted during Plunder now torments minds on Neptune, reaching into the CloudArk with his nightmares.',
          'A raid team boards the ship and advances through the collision of Light and Darkness. They defeat the Cabal guarding its passages, cross a chamber displaying stolen worlds, and reach Nezarec himself. His renewed body becomes the center of the final confrontation. The Guardians kill him, ending this immediate assault on Neomuna.',
          'The setting leaves a disquieting image: the Traveler’s power can grow a garden through an enemy ship, but growth alone does not distinguish an innocent life from a monster’s return.',
        ],
        sources: [{ label: 'Root of Nightmares — raid story', url: 'https://www.destinypedia.com/Root_of_Nightmares' }],
      },
    ],
    sources: [
      { label: 'HyperNet Current — restoring Neomuna’s defenses', url: 'https://www.destinypedia.com/HyperNet_Current' },
      { label: 'Root of Nightmares — ending Nezarec’s assault', url: 'https://www.destinypedia.com/Root_of_Nightmares' },
      { label: 'Lightfall — campaign story', url: 'https://www.destinypedia.com/Lightfall' },
      { label: 'Desperate Measures — campaign finale', url: 'https://www.destinypedia.com/Desperate_Measures' },
      { label: 'Season of Defiance — the Earth resistance', url: 'https://www.destinypedia.com/Season_of_Defiance' },
    ],
  },
  {
    id: 'season-deep',
    title: 'The enemy was made',
    kicker: 'Season of the Deep',
    release: 'May–August 2023',
    game: 'Destiny 2',
    paragraphs: [
      'Titan reappears, and with it comes a signal from Sloane. She survived the moon’s disappearance, but Taken corruption now marks her body. An immense creature called Ahsa has helped her endure. Their mental connection offers a way to understand the Witness, if you can recover the materials needed to strengthen it without letting Xivu Arath destroy them both. Another emergency waits beneath the Arcology: in Ghosts of the Deep, you stop Lucent Hive trying to resurrect Oryx’s submerged remains. The Taken King stays dead, while memories at his grave reveal the grief driving Xivu Arath’s fury.',
      'Ahsa’s account finally gives the Witness a history. Its people once struggled to survive, until they discovered the Traveler and entered a long age of prosperity. They called it the Gardener, but its gifts came without an explanation of what their lives were for. They wanted purpose and an end to suffering. Studying the Light also frightened them: the same power that created life could unleash destruction without regard for the civilizations in its path.',
      'Their search led to the Veil and the Darkness, a power shaped by thought. They believed it could restrain that chaos and fix reality into an eternal, perfected order: the Final Shape. They brought the Veil back to unite it with the Traveler, but the Traveler refused and fled. Unwilling to abandon their answer, they used Darkness to merge into the Witness and pursued it. What they called salvation had become a campaign to impose their chosen meaning on everyone else.',
      'You break Xivu Arath’s attempt to take Ahsa. Sloane survives the strain, supported by people who will not let her reduce herself to a weapon. Ahsa’s final guidance is unwelcome but clear: Savathûn knows how to follow the Witness. To reach the enemy inside the Traveler, the Vanguard must bring the Witch Queen back.',
    ],
    references: [
      { text: 'Ghosts of the Deep', branchId: 'ghosts-of-the-deep' },
    ],
    branches: [
      {
        id: 'ghosts-of-the-deep', title: 'Ghosts of the Deep', kind: 'dungeon',
        teaser: 'A familiar body lies beneath Titan’s ocean.',
        paragraphs: [
          'Lucent Hive activity draws you down through the submerged Arcology and a wrecked Hive vessel. Ecthar, once one of Oryx’s warriors, now fights as a Lightbearer. Defeating him opens the way to the operation’s true purpose: Oryx’s enormous corpse lies on the seabed, and a Lucent necromancer is trying to raise it.',
          'Šimmumah ur-Nokru combines Hive ritual with the presence of a Ghost in an attempt to restore the dead king. The Guardians kill her and destroy her Ghost before the attempt succeeds. Oryx remains dead. The discovery does not undo King’s Fall; it shows that the Lucent Brood is willing to violate the very rejection of resurrection that once defined his faith.',
          'Memories left by Xivu Arath around the site also reveal grief beneath her religious fury. To her, this is her brother’s grave, and the people walking through it are his killers.',
        ],
        sources: [
          { label: 'Ghosts of the Deep — Sloane’s discovery and Xivu’s memories', url: 'https://www.ishtar-collective.net/transcripts/ghosts-of-the-deep' },
          { label: 'Ghosts of the Deep — dungeon story', url: 'https://www.destinypedia.com/Ghosts_of_the_Deep' },
        ],
      },
      {
        id: 'veil-containment', title: 'The records beneath Neomuna', kind: 'lore',
        collection: 'Veil Containment · Research recordings',
        acquisition: 'After Lightfall’s Unfinished Business quest and Parting the Veil mission, return to the Veil Containment map node and interact with the archive terminal. Recordings initially unlocked weekly during Season of the Deep.',
        relatedActivity: 'Season of the Deep · Parting the Veil / Veil Containment',
        originalText: { label: 'Veil Containment recordings — transcript', url: 'https://www.destinypedia.com/Parting_the_Veil' },
        teaser: 'Research into the Veil uncovers the cost of another search for certainty.',
        paragraphs: [
          'As the investigation continues, Osiris and Nimbus recover recordings from Chioma Esi, one of Neomuna’s founders. They describe the city’s arrival around the Veil and Maya Sundaresh’s increasingly ruthless experiments with it. Maya treats minds as components in an interface, willing to sacrifice people for a result she believes justifies them.',
          'The records help explain the Veil’s relationship to consciousness and the technology supporting Neomuna. They also reveal that Lakshmi-2 carried an imprint of Maya’s mind. Chioma reports finding Maya dead in the interface’s conductor chair. Chioma closes the facility and conceals its history, hoping the city’s children can live without inheriting its founders’ guilt. Osiris hears enough of his own former arrogance in Maya to recognize the danger of valuing an answer more than the people required to obtain it.',
        ],
        sources: [
          { label: 'Research Log 11 — Chioma reports Maya’s death', url: 'https://www.ishtar-collective.net/transcripts/parting-the-veil-research-log-11' },
          { label: 'Research Log 13 — closing the facility', url: 'https://www.ishtar-collective.net/transcripts/parting-the-veil-research-log-13' },
          { label: 'Research Log 14 — Osiris’s assessment', url: 'https://www.ishtar-collective.net/transcripts/parting-the-veil-research-log-14' },
          { label: 'Bungie — accessing the Veil Containment recordings', url: 'https://www.bungie.net/7/en/News/Article/this-week-in-destiny-july-27' },
        ],
      },
    ],
    sources: [
      { label: 'Season of the Deep — Titan and Ahsa', url: 'https://www.destinypedia.com/Season_of_the_Deep' },
      { label: 'Ahsa’s account — full in-game origins narration', url: 'https://www.destinypedia.com/Ahsa#Ahsa%27s_messages' },
      { label: 'Ghosts of the Deep — preventing Oryx’s resurrection', url: 'https://www.ishtar-collective.net/transcripts/ghosts-of-the-deep' },
      { label: 'Bungie: The Witness’s Origins cinematic', url: 'https://www.youtube.com/watch?v=Z0CKckjryVI' },
    ],
  },
  {
    id: 'season-witch',
    title: 'Eris chooses an ending',
    kicker: 'Season of the Witch',
    release: 'August–November 2023',
    game: 'Destiny 2',
    paragraphs: [
      'Immaru has a condition for resurrecting Savathûn: the Vanguard must deal with Xivu Arath. Fighting the god of war on her own terms would only strengthen her. Eris instead enters a Hive ritual and becomes a god of vengeance, with your victories feeding power to her. Ikora worries that the friend who survived the Hive will disappear inside their methods.',
      'Eris remembers every reason she could surrender to revenge. She also remembers the work of living beyond it. When the accumulated tribute is ready, Immaru raises Savathûn, and Eris immediately kills her again. That death gives Eris an immense surge of power. She spends it severing Xivu Arath from her throne world, removing the sanctuary that allowed the war god to return from defeat.',
      'Xivu Arath is still alive, but newly vulnerable. Eris gives up her godhood instead of allowing vengeance to become her permanent identity. Immaru resurrects Savathûn once more; in the ensuing bargain, he remains with the Vanguard as collateral while she goes free. Savathûn claims the answer they need is already within reach.',
      'You search her puzzles and discover an uncorrupted Ahamkara egg. A pattern on Savathûn’s wings provides the missing arrangement for a wish. The route into the Traveler will require another bargain with Riven, the dragon whose last great bargain trapped the Dreaming City in its curse.',
    ],
    branches: [],
    sources: [
      { label: 'Season of the Witch — the ritual and pact', url: 'https://www.destinypedia.com/Season_of_the_Witch' },
      { label: 'A Deal’s a Deal — the scene after the final ritual', url: 'https://www.ishtar-collective.net/entries/a-deals-a-deal' },
      { label: 'Xivu Arath — banishment from her throne world', url: 'https://www.destinypedia.com/Xivu_Arath' },
    ],
  },
  {
    id: 'season-wish',
    title: 'One wish, one way through',
    kicker: 'Season of the Wish · Into the Light',
    release: 'November 2023–June 2024',
    game: 'Destiny 2',
    paragraphs: [
      'Death has never completely silenced an Ahamkara. Mara summons Riven’s spirit, and the dragon names her price for opening the way: recover her surviving eggs. You fight through her lair and follow the scattered clutch through the Ascendant Plane. These are children who might give the Ahamkara a future beyond the extinction Guardians once pursued.',
      'The search reveals Riven’s mate, Taranis. He granted wishes without deliberately ruining the people who made them, and gave his own life to scatter their eggs beyond danger. Riven’s grief does not erase what she has done, but it makes the bargain more than another contest of clever wording. For once, both sides have something real to protect.',
      'There is a restriction: Riven can send only one person through. Crow volunteers. The bond between him and Mara can give Osiris a thread to follow, allowing the Veil to become part of a route for everyone else. With the clutch recovered, Riven grants the passage and her remaining presence fades. Crow crosses ahead of the army.',
      'While the others work to follow him, Shaxx organizes Earth’s defense against renewed attacks. The Sol Divisive also recreate the Black Heart to disrupt the connection needed for passage; you return to the Garden and destroy it. Osiris can finally open the way. Beyond the portal, Crow encounters a man who should be dead: Cayde-6. Cayde initially sees his murderer, then sees the Ghost beside him. He lowers his weapon.',
    ],
    branches: [
      {
        id: 'warlords-ruin', title: 'Warlord’s Ruin', kind: 'dungeon',
        teaser: 'A mountain fortress holds a dragon’s grief and a warlord’s final wish.',
        paragraphs: [
          'Crow and Petra investigate Scorn activity at an old mountain castle overrun by Taken corruption. Following their leads inside, you uncover a bond between Naeem, a former Warlord, and the dead Ahamkara Hefnd. Naeem wanted to make amends for her earlier cruelty. Hefnd helped her grant wishes for others, with Naeem taking their costs upon herself.',
          'Eliksni from the House of Kings killed her. Her last wish demanded vengeance beyond their deaths, and Hefnd’s attachment to her became entangled with the castle’s corruption. You fight through the Scorn occupying the ruins, defeat the Taken manifestation called Hefnd’s Vengeance, and recover the scattered bones that preserve the story.',
          'Returning Hefnd’s scattered bones finally lets his spirit rest. The investigation also leaves Crow with an unresolved connection to Fikrul, whose followers have come to claim these newly risen Scorn. Alongside the hunt for Riven’s eggs, the castle reveals another Ahamkara bargain still shaping lives long after the people who made it have died.',
        ],
        sources: [
          { label: 'Warlord’s Ruin — dungeon story', url: 'https://www.destinypedia.com/Warlord%27s_Ruin' },
          { label: 'In the Shadow of the Mountain — Crow, Petra, and Hefnd’s rest', url: 'https://www.destinypedia.com/In_the_Shadow_of_the_Mountain' },
          { label: 'Hunt for Riven’s Clutch — Naeem and Hefnd’s history', url: 'https://www.destinypedia.com/Hunt_for_Riven%27s_Clutch' },
        ],
      },
    ],
    sources: [
      { label: 'Season of the Wish — Riven’s bargain', url: 'https://www.destinypedia.com/Season_of_the_Wish' },
      { label: 'Riven — Taranis, the clutch, and the last bargain', url: 'https://www.destinypedia.com/Riven_of_a_Thousand_Voices' },
      { label: 'Release timeline — Into the Light and Closer to the Heart', url: 'https://www.ishtar-collective.net/timeline' },
    ],
  },
  {
    id: 'final-shape',
    title: 'Inside the heart of the Traveler',
    kicker: 'The Final Shape · campaign',
    release: 'June 4, 2024',
    game: 'Destiny 2',
    paragraphs: [
      'You cross with the Vanguard into the Pale Heart, a place where memory becomes landscape. Familiar pieces of the Tower and the wilderness stretch into impossible arrangements. Farther ahead, the Witness’s monolith forces a harsher order onto the world. It is trying to freeze existence into its Final Shape: every life fixed in a position it chooses, with no freedom to change.',
      'Here, Light and Darkness can flow together. You learn to wield them in harmony through Prismatic, while gathering friends scattered by the crossing. Cayde is truly present, made of Light, though Sundance has not returned with him. Crow later admits that he wished for a chance to apologize for killing Cayde, unknowingly speaking to Riven in disguise. That wish brought them this impossible reunion.',
      'Cayde accepts the person Crow has become. The reunion with Ikora and Zavala is harder: joy cannot erase the years his death changed them. The Witness exploits those wounds, especially Zavala’s grief for his family and his exhaustion with the Traveler’s silence. During Liminality, you clear a mountain passage while a veiled statue offers a lead through Darkness. Zavala wants to follow it; Ikora distrusts it. He later goes alone to seek answers. His Ghost, Targe, refuses to abandon him and is destroyed confronting the Witness.',
      'Zavala survives, now without the Light. He brings back evidence of a weakness: the Witness contains minds that reject what their collective has become. Those dissenters cannot free themselves, but they can guide you toward a manifestation of the ritual that created it.',
      'In the campaign’s final confrontation, you enter its inner consciousness and use the Traveler’s Light to destroy manifestations of those imprisoned minds at their own request, tearing pieces from the whole. The Witness can be hurt. It cannot yet be finished. The team barely escapes its retaliation, and Ghost emerges badly damaged. The discovery has bought a chance for a larger assault, not an ending.',
    ],
    references: [
      { text: 'Liminality', branchId: 'strike-liminality' },
    ],
    branches: [],
    sources: [
      { label: 'Liminality — the disputed path through Darkness', url: 'https://www.destinypedia.com/Liminality' },
      { label: 'Transmigration — entering the Pale Heart', url: 'https://www.destinypedia.com/Transmigration' },
      { label: 'The Final Shape quest — Cayde and the campaign conversations', url: 'https://www.destinypedia.com/The_Final_Shape_(quest)' },
      { label: 'Ascent — Crow explains his wish to Cayde', url: 'https://www.destinypedia.com/Ascent' },
      { label: 'Unforeseen Consequences — Crow’s conversation with Riven', url: 'https://www.ishtar-collective.net/entries/unforeseen-consequences' },
      { label: 'Dissent — Zavala, Targe, and the dissenters', url: 'https://www.destinypedia.com/Dissent' },
      { label: 'Iconoclasm — the campaign’s first confrontation', url: 'https://www.destinypedia.com/Iconoclasm' },
    ],
  },
  {
    id: 'excision',
    title: 'A future that can still change',
    kicker: 'Salvation’s Edge · Excision',
    release: 'June 7–8, 2024',
    game: 'Destiny 2',
    paragraphs: [
      'The campaign’s escape leaves the Witness preparing another attempt to complete the Final Shape. A raid team enters its monolith while the coalition gathers strength. In Salvation’s Edge, the Guardians break through its defenses and wound it again, disrupting its control and driving it into the open. Six Guardians have created the opening; ending the war will take everyone who can reach it.',
      'Excision brings that army together. Guardians, Cabal, Eliksni, Awoken, and their allies fight across the Pale Heart toward the exposed Witness. You again reach the dissenting minds inside it and help sever them from the collective. The being that made itself out of a civilization loses the voices it forced to speak as one.',
      'At the final moment, the Guardians channel the Traveler’s Light through their Ghosts into the Witness. It comes apart. The future it intended to lock in place is free to move again. But your Ghost, already broken by the campaign’s fighting, spends the last of himself in the attack.',
      'Holding his broken shell, you find yourself in a place of Light and beg the Traveler to bring him back. Cayde answers. His returned existence is made of the same Light that can restore Ghost, and he chooses to give it up. Ghost wakes in your hands. Cayde is gone again, this time after making the choice himself.',
      'Crow becomes Hunter Vanguard. The City celebrates alongside its new allies, though hostile armies and unfinished stories remain. The Witness’s defeat has preserved everyone’s freedom to choose what comes next. For now, you and Ghost sit together on the H.E.L.M., alive, watching an aurora spill from the Traveler’s portal.',
    ],
    references: [
      { text: 'Salvation’s Edge', branchId: 'salvations-edge' },
    ],
    branches: [
      {
        id: 'salvations-edge', title: 'Salvation’s Edge', kind: 'raid',
        teaser: 'The assault between the campaign’s escape and the final coalition battle.',
        paragraphs: [
          'The raid follows the confrontation with the Witness in Iconoclasm and opens the way for the coalition’s final assault. Its monolith is both a fortress and an expression of its conviction that every life should have a single assigned purpose. Guardians cross chambers of preserved shapes and fight Dread and Taken servants, including the Herald of Finality.',
          'Deeper inside, the Witness tries to turn the team’s own identities into a prison. They escape its imposed arrangements by restoring one another and reach the summit together. There they attack the Witness directly and break its grip on the ritual. It flees the monolith, wounded but alive, opening the way for the full coalition’s pursuit.',
        ],
        sources: [{ label: 'Salvation’s Edge — raid story and outcome', url: 'https://www.destinypedia.com/Salvation%27s_Edge' }],
      },
    ],
    sources: [
      { label: 'Salvation’s Edge — the raid’s outcome', url: 'https://www.destinypedia.com/Salvation%27s_Edge' },
      { label: 'Excision — final mission and ending', url: 'https://www.destinypedia.com/Excision' },
      { label: 'The Final Shape quest — aftermath and Cayde’s farewell', url: 'https://www.destinypedia.com/The_Final_Shape_(quest)' },
    ],
  },
]
