import type { StoryChapter } from '../../../types'

export const earlyChapters: StoryChapter[] = [
  {
    id: 'destiny',
    title: 'Destiny',
    kicker: 'A second life in a ruined world',
    release: '2014-09',
    game: 'Destiny',
    paragraphs: [
      `Humanity discovered a vast white sphere called the Traveler on Mars. Its arrival made impossible things ordinary: new worlds to inhabit, longer lives, a future among the stars. Then an enemy called the Darkness arrived, and the Golden Age ended in the Collapse. What that Darkness was remains a mystery.`,
      `Centuries later, a small floating machine finds your remains among abandoned cars in Old Russia. This is your Ghost. It brings you back to life, puts a rifle in your hands, and helps you escape the Fallen scavenging the Cosmodrome. You remember nothing of the person you were. At the Last City, beneath the wounded Traveler, you learn your new role: a Guardian, able to wield its Light and return from death through your Ghost. The Vanguard directs the City's defense; Commander Zavala, Ikora Rey, and Cayde-6 will become familiar voices.`,
      `Your first journeys show how much humanity has lost. The Fallen occupy its ruins. The Hive have hollowed out the Moon into temples and tunnels. Rasputin, an ancient military intelligence, still answers from the wreckage of human civilization. Fireteams strike back at the forces gathering around these ruins: in The Devils’ Lair they destroy Sepiks Prime, the great Servitor sustaining a Fallen house, while The Summoning Pits leads beneath the Moon to an Ogre the Hive are preparing to unleash. On Venus, a mysterious Exo woman redirects your attention to the Vex: machines that reshape worlds and treat time as something they can engineer. She says a place called the Black Garden holds the threat you must destroy.`,
      `Getting there requires a bargain with the Awoken, a people who keep their own kingdom in the Reef. Queen Mara Sov and her distrustful brother Uldren demand proof of your strength before giving you the way forward. You claim a Vex Gate Lord's eye, cross a Mars contested by Vex and the heavily armed Cabal, and enter the Garden. There, machines kneel before a dark, living heart. You destroy the bodies it animates until the Heart itself collapses. Light begins returning to the Traveler. The City celebrates a victory it can finally see, while the Stranger leaves you with a weapon and very few answers.`,
      `The victory does not end the Vex threat. A fireteam enters the Vault of Glass beneath Venus, where the machines can erase intruders from time, and destroys Atheon with help left behind by a lost expedition. What happened to that earlier team shows how much a victory can cost even when the City never sees the battle.`,
    ],
    references: [
      { text: 'The Devils’ Lair', branchId: 'strike-devils-lair' },
      { text: 'The Summoning Pits', branchId: 'strike-summoning-pits' },
      { text: 'Vault of Glass', branchId: 'vault-of-glass' },
    ],
    branches: [
      {
        id: 'vault-of-glass', title: 'Vault of Glass', kind: 'raid',
        teaser: 'Beneath Venus, the Vex fight over whether you ever existed.',
        paragraphs: [
          `The Garden is not the only place where the Vex challenge reality. A six-Guardian team enters the Vault of Glass beneath Venus, passing into a space where the machines can erase intruders from time. An earlier expedition led by Kabr disappeared here; its scattered traces make the danger more personal than another sealed door.`,
          `Kabr's surviving gift, a shield forged from his sacrifice, gives the new team a way to resist the Vault. They overcome its Templar and reach Atheon, the mind at the meeting point of its timelines. When Atheon scatters Guardians through time, the fireteam holds together and destroys it. The victory breaks this immediate Vex threat. It does not make the Vault comprehensible, or restore everyone it has taken.`,
        ],
        sources: [{ label: 'Vault of Glass story and raid reference', url: 'https://www.destinypedia.com/Vault_of_Glass_(raid)' }],
      },
    ],
    sources: [
      { label: 'The Devils’ Lair — Sepiks Prime', url: 'https://www.ishtar-collective.net/transcripts/the-devils-lair' },
      { label: 'The Summoning Pits — the Hive threat', url: 'https://www.ishtar-collective.net/transcripts/the-summoning-pits' },
      { label: 'Vault of Glass — the first raid', url: 'https://www.destinypedia.com/Vault_of_Glass_(raid)' },
      { label: 'Opening cinematic and A Guardian Rises transcript', url: 'https://www.ishtar-collective.net/transcripts/a-guardian-rises' },
      { label: 'A Stranger’s Call — the Black Garden warning', url: 'https://www.ishtar-collective.net/transcripts/a-strangers-call' },
      { label: 'Eye of a Gate Lord — the key for the Queen', url: 'https://www.ishtar-collective.net/transcripts/eye-of-a-gate-lord' },
      { label: 'The Black Garden finale transcript', url: 'https://www.ishtar-collective.net/transcripts/the-black-garden' },
    ],
  },
  {
    id: 'dark-below', title: 'The Dark Below', kicker: 'The survivor of the pit', release: '2014-12', game: 'Destiny',
    paragraphs: [
      `Eris Morn arrives at the Tower carrying a warning nobody else could have brought. She once descended beneath the Moon with five companions to kill Crota, a Hive prince whose armies had slaughtered Guardians. Only Eris returned. She lost her Ghost and emerged changed, with Hive eyes beneath her bandages. To the City she is unsettling; to you, she is the person who understands what is coming.`,
      `Crota's servants are preparing his return. Guided by Eris, you cut through his forces on Earth and stop the Hive from overrunning Rasputin's bunker. Then you follow her old route into the lunar temple where a crystal holds Crota's soul. Eris remembers each place as somewhere her friends died. The mission succeeds when you shatter the crystal and interrupt the awakening, denying Crota his return to the physical world. Eris then directs The Will of Crota, the hunt for Omnigul, whose surviving forces could renew the attempt. Killing that general cuts off the army being gathered for him.`,
      `That interruption buys time, but it does not finish him. In Crota’s End, Guardians follow him into his own realm, where his death can become permanent. This fireteam succeeds where Eris's team failed. For her, it is vengeance and a measure of relief; for the City, it removes a threat that had made the Moon a place of collective terror. The Hive now have a reason to remember the Guardian who did it.`,
    ],
    references: [
      { text: 'The Will of Crota', branchId: 'strike-will-of-crota' },
      { text: 'Crota’s End', branchId: 'crotas-end' },
    ],
    branches: [{
      id: 'crotas-end', title: 'Crota’s End', kind: 'raid',
      teaser: 'Finish the mission that Eris and her friends could not.',
      paragraphs: [
        `Six Guardians jump into the Hellmouth and enter Crota's throne world, a realm where his power can outlast the destruction of his physical body. The journey is an assault on his household as well as his fortress: a lightless abyss, a bridge defended by swordbearers, and the song of Ir Yût, whose ritual threatens to kill the intruders before they reach her master.`,
        `At the end, Crota towers over the chamber with a sword of his own. The team turns Hive blades against him, bringing down his defenses and striking while he is vulnerable. This time there is no waiting crystal and no retreat to another plane. Crota dies in the place that protected his existence. Eris has helped another fireteam survive the nightmare that consumed her first one.`,
      ],
      sources: [
        { label: 'Crota’s End story and raid reference', url: 'https://www.destinypedia.com/Crota%27s_End' },
        { label: 'Eriana’s record of the first expedition', url: 'https://www.ishtar-collective.net/cards/crotas-end' },
      ],
    }],
    sources: [
      { label: 'The Will of Crota — Omnigul’s pursuit', url: 'https://www.ishtar-collective.net/transcripts/will-of-crota' },
      { label: 'The Dark Below setting and release', url: 'https://www.destinypedia.com/The_Dark_Below' },
      { label: 'Eris guides The Wakening', url: 'https://www.ishtar-collective.net/transcripts/the-wakening' },
      { label: 'The final assault on Crota', url: 'https://www.destinypedia.com/Crota%27s_End' },
    ],
  },
  {
    id: 'house-of-wolves', title: 'House of Wolves', kicker: 'An invitation from the Reef', release: '2015-05', game: 'Destiny',
    paragraphs: [
      `The Queen who once made you prove yourself now asks for your help. The House of Wolves, Fallen who had served Mara after their defeat in an earlier war, have rebelled. Their returning leader, Skolas, claims he can unite the scattered Fallen houses beneath him. Mara opens the Reef to Guardians and sends you after him with Petra Venj, her fiercely loyal agent, and Variks, a Fallen who has stayed at her side.`,
      `Variks makes the pursuit more complicated than a hunt for another alien commander. The Fallen have loyalties, memories, and political divisions of their own. He translates Skolas's ambitions while helping you dismantle them. Across Earth and Venus, you interrupt efforts to bring other houses under Skolas's command. The Wolves also hire Taniks, a mercenary plundering the Hive on the Moon; in The Shadow Thief, Guardians pursue him aboard his ship and defeat him, disrupting another arm of the rebellion. Each setback drives Skolas toward a more dangerous source of power.`,
      `At a Vex installation on Venus, Skolas begins pulling Wolves through time to rebuild his army. You stop him before that advantage becomes overwhelming and capture him alive for Mara. She acknowledges what you have become since your first visit. Skolas later dies fighting Guardians in the Prison of Elders, closing his rebellion, while the alliance with the Reef survives it. The Solar System has become a little less divided, even if the agreement rests on favors and carefully measured trust.`,
    ],
    references: [
      { text: 'The Shadow Thief', branchId: 'strike-shadow-thief' },
      { text: 'Prison of Elders', branchId: 'prison-of-elders' },
    ],
    branches: [{
      id: 'prison-of-elders', title: 'The Prison of Elders', kind: 'side-story',
      teaser: 'What happens to Skolas after his capture?',
      paragraphs: [
        `The Reef imprisons dangerous captives in an immense arena overseen by Variks. Guardians are invited inside to fight its prisoners, earning rewards while removing threats the Queen has gathered. The arrangement is useful to the Reef and grim for everyone on the other side of its doors.`,
        `Skolas becomes its most important captive. His final stand against a Guardian team ends with his death, preventing another return to leadership. The prison remains an institution of Awoken power: a place where enemies can be contained, displayed, and killed. For now, its walls appear secure.`,
      ],
      sources: [{ label: 'House of Wolves campaign and Prison of Elders', url: 'https://www.destinypedia.com/House_of_Wolves' }],
    }],
    sources: [
      { label: 'The Shadow Thief — Taniks’s contract', url: 'https://www.ishtar-collective.net/transcripts/the-shadow-thief' },
      { label: 'House of Wolves campaign reference', url: 'https://www.destinypedia.com/House_of_Wolves' },
      { label: 'Queen’s Ransom finale transcript', url: 'https://www.ishtar-collective.net/transcripts/queens-ransom' },
    ],
  },
  {
    id: 'taken-king', title: 'The Taken King', kicker: 'A father comes to collect', release: '2015-09', game: 'Destiny',
    paragraphs: [
      `Crota had a father. Oryx arrives in the rings of Saturn aboard the Dreadnaught, a fortress that dwarfs the ships around it. Mara leads the Awoken fleet to intercept him. His weapon destroys that fleet and leaves both the Queen and Uldren missing. The opening victory belongs to the enemy, and it costs the City its strongest ally.`,
      `On Phobos, you find Cabal troops being swallowed by dark rifts. They return as Taken: altered versions of familiar enemies, stripped of their former loyalties and made instruments of Oryx's will. His revenge is spreading through every faction in the system. Zavala wants an organized defense; Cayde finds a less orderly way aboard the Dreadnaught using stolen stealth technology. You disable its main weapon and establish a foothold inside.`,
      `Reaching Oryx requires learning how his realm works. Eris helps you steal the residue of Crota's power so that the Dreadnaught's barriers will recognize you as someone who belongs. In the campaign's final confrontation, you defeat Oryx's physical form, but he withdraws rather than accepting death. The lesson learned against his son still applies: a Hive god must be confronted in the place that makes survival possible.`,
      `The struggle aboard the Dreadnaught also threatens everyone outside it. The Shield Brothers try to avenge their Taken commander by blowing up the ship, and Guardians stop a disaster that would reach far beyond its hull. Eris sends a team into The Sunless Cell to kill Alak-Hul, a former rival who might seize Oryx’s crown if left alive.`,
      `In King’s Fall, a raid team follows and kills Oryx within his throne world. His body drifts toward Saturn, but his armies and the damage they have done remain. The City has survived an invasion caused partly by its own earlier victory. Its defenders also inherit an uncomfortable question: when a ruler like Oryx dies, what happens to the power he leaves behind? In the following April’s Blighted Chalice operation, another claimant, Malok, gathers the Taken on the Moon and has to be destroyed. Ending the king’s reign leaves his subjects fighting over its remains.`,

    ],
    references: [
      { text: 'King’s Fall', branchId: 'kings-fall' },
      { text: 'Shield Brothers', branchId: 'strike-shield-brothers' },
      { text: 'The Sunless Cell', branchId: 'strike-sunless-cell' },
      { text: 'Blighted Chalice', branchId: 'strike-blighted-chalice' },
    ],
    branches: [
      {
        id: 'kings-fall', title: 'King’s Fall', kind: 'raid',
        teaser: 'The campaign defeated his body. The raid must end his reign.',
        paragraphs: [
          `The fireteam moves deeper into the Dreadnaught, cutting away the court that sustains Oryx's rule. His Warpriest tests them, Golgoroth guards the depths, and his daughters weave death into a song. Their defeat opens the way to a final confrontation with the king himself, now vast enough to loom outside the fortress.`,
          `Oryx turns stolen Light against his enemies. The Guardians reclaim and detonate that Light, undoing the weapon he expected to use to erase them. They endure his assaults across planes and finally kill him in his own throne world. He leaves no crowned Guardian successor: the fireteam returns home. That refusal to simply replace him matters in a culture that treats killing a ruler as proof of the right to rule.`,
        ],
        sources: [{ label: 'King’s Fall story and raid reference', url: 'https://www.destinypedia.com/King%27s_Fall' }],
      },
      {
        id: 'books-of-sorrow', title: 'The history Oryx leaves behind', kind: 'lore',
        collection: 'Books of Sorrow · Grimoire cards',
        acquisition: 'Collect Calcified Fragments aboard the Dreadnaught, including fragments from exploration, missions, strikes, Court of Oryx, and King’s Fall.',
        relatedActivity: 'The Taken King · Dreadnaught exploration and activities',
        originalText: { label: 'Books of Sorrow', url: 'https://www.ishtar-collective.net/categories/books-of-sorrow' },
        teaser: 'Optional reading from The Taken King’s Books of Sorrow.',
        paragraphs: [
          `The expansion's collectible Books of Sorrow offer the Hive's account of their beginning. Three desperate sisters accepted worms into their bodies in exchange for survival and power. Their descendants inherited the bargain: feed the worms through conquest, or be consumed themselves. The history gives the monsters a past without asking you to trust every word of it.`,
          `The books describe the sword logic, the conviction that surviving by destroying another being proves your greater claim to existence. Oryx's empire turns killing into tribute, passing power upward through its ranks. His sisters, Savathûn and Xivu Arath, pursue cunning and war. These names widen the threat beyond the king you have just faced. This is the Hive telling its own story; its explanation is evidence to consider, not an omniscient account of the universe.`,
        ],
        sources: [
          { label: 'Books of Sorrow: The Bargain', url: 'https://www.ishtar-collective.net/cards/ix-the-bargain' },
          { label: 'Books of Sorrow: The Sword Logic', url: 'https://www.ishtar-collective.net/cards/xvi-the-sword-logic' },
          { label: 'Calcified Fragments — original acquisition', url: 'https://www.destinypedia.com/Calcified_Fragment' },
        ],
      },
    ],
    sources: [
      { label: 'Shield Brothers — the Dreadnaught’s threatened destruction', url: 'https://www.destinypedia.com/Shield_Brothers' },
      { label: 'The Sunless Cell — a rival claimant', url: 'https://www.ishtar-collective.net/transcripts/the-sunless-cell' },
      { label: 'Blighted Chalice — the April aftermath', url: 'https://www.destinypedia.com/Blighted_Chalice' },
      { label: 'The Coming War opening transcript', url: 'https://www.ishtar-collective.net/transcripts/the-coming-war' },
      { label: 'The Taken King campaign reference', url: 'https://www.destinypedia.com/The_Taken_King' },
      { label: 'Regicide finale transcript', url: 'https://www.ishtar-collective.net/transcripts/regicide' },
      { label: 'Oryx’s final defeat', url: 'https://www.destinypedia.com/King%27s_Fall' },
    ],
  },
  {
    id: 'rise-of-iron', title: 'Rise of Iron', kicker: 'The cost of an old promise', release: '2016-09', game: 'Destiny',
    paragraphs: [
      `A Fallen attack on the old Iron Temple draws Lord Saladin back to a disaster he has spent generations guarding. The Iron Lords were early champions who helped protect humanity before the City became secure. Most died trying to claim SIVA, a Golden Age technology that could build and replicate at extraordinary speed. They hoped it would help humanity recover. Instead, it destroyed them.`,
      `Now the Devil Splicers, engineers within the Fallen House of Devils, have rediscovered SIVA. They replace flesh with machinery and spread red growths through the Cosmodrome, pursuing transformation with the fervor of a religion. Saladin recognizes the signs immediately. Working with him and the scout Shiro-4, you break through the Plaguelands toward the replication chamber the Iron Lords failed to destroy.`,
      `Inside, SIVA moves the remains of Saladin's companions like puppets. You put them down and trigger the chamber's destruction, completing the task Lady Jolder died attempting. Saladin receives her recovered helmet and, with it, a chance to remember more than her final moments. He names you an Iron Lord, his Young Wolf. The new generation has made it possible for the old one to rest, but the Splicers still hold the technology already taken from the chamber.`,
      `Their rebuilt machine-god, Sepiks Perfected, must be destroyed before its resurrection can rally the House of Devils. The Wretched Eye exposes another use for SIVA: a Splicer priest is turning mutilated Hive into weapons. These operations strip away the movement’s promises of salvation. In Wrath of the Machine, a fireteam finally kills Aksis, the transformed archon directing it, ending the leadership’s bid to remake the Fallen through SIVA.`,
    ],
    references: [
      { text: 'Sepiks Perfected', branchId: 'strike-sepiks-perfected' },
      { text: 'The Wretched Eye', branchId: 'strike-wretched-eye' },
      { text: 'Wrath of the Machine', branchId: 'wrath-of-the-machine' },
    ],
    branches: [{
      id: 'wrath-of-the-machine', title: 'Wrath of the Machine', kind: 'raid',
      teaser: 'The factory is gone. Its self-made gods are still alive.',
      paragraphs: [
        `Destroying the replication chamber prevents fresh production, but it does not erase the SIVA already in Fallen hands. A raid team pursues the Devil Splicers through their fortified territory, defeating the archpriest Vosik and disabling a colossal siege engine built to smash through the Cosmodrome wall.`,
        `At the center of the operation waits Aksis, an archon who has surrendered much of his body to machinery. To his followers, this transformation promises a new kind of divinity, free from the old dependence on their machine-gods. The Guardians turn his own technology against him and end that experiment in supremacy. The raid completes the campaign's practical work: the source has been shut down, and the leaders who might organize its surviving power are dead.`,
      ],
      sources: [{ label: 'Wrath of the Machine story and raid reference', url: 'https://www.destinypedia.com/Wrath_of_the_Machine' }],
    }],
    sources: [
      { label: 'Sepiks Perfected — SIVA’s rebuilt machine-god', url: 'https://www.destinypedia.com/The_Devils%27_Lair_(strike)#Sepiks_Perfected' },
      { label: 'The Wretched Eye — Splicer experiments', url: 'https://www.ishtar-collective.net/transcripts/the-wretched-eye' },
      { label: 'Wrath of the Machine — the final Splicer leadership', url: 'https://www.destinypedia.com/Wrath_of_the_Machine' },
      { label: 'Rise of Iron campaign reference', url: 'https://www.destinypedia.com/Rise_of_Iron' },
      { label: 'The Iron Tomb finale transcript', url: 'https://www.ishtar-collective.net/transcripts/the-iron-tomb' },
    ],
  },
  {
    id: 'red-war', title: 'Destiny 2: The Red War', kicker: 'When immortality stops working', release: '2017-09', game: 'Destiny 2',
    paragraphs: [
      `The second game begins by taking away the home the first taught you to defend. Dominus Ghaul's Red Legion storms the Last City and cages the Traveler. The connection to its Light snaps. Guardians who could stand up after death become mortal in an instant; the Tower burns, the Vanguard scatters, and Ghaul throws you from his ship. He believes the Traveler chose unworthy recipients for its power.`,
      `You survive because people without the Light know how to survive. Suraya Hawthorne brings refugees to a farm outside the City. A vision leads you to a broken shard of the Traveler in the European Dead Zone, where your abilities return. You then find Zavala on Titan, rescue Cayde from a Vex trap on Nessus, and reach Ikora on Io. Reuniting them means restoring the will to fight as much as assembling a command team.`,
      `Ghaul has brought insurance against defeat: the Almighty, a weapon that can destroy the Sun. While the resistance prepares to retake the City, you disable it. Ghaul, meanwhile, interrogates the captured Speaker, wanting the Traveler to recognize him willingly. His fixation curdles into entitlement. He eventually takes the Light by force. The Speaker does not survive his captivity.`,
      `You return to the occupied City and defeat Ghaul, but stolen Light lets him rise again as a towering apparition. Then the Traveler wakes. It breaks its cage and destroys him, restoring the Light to the Guardians. Humanity starts rebuilding around a damaged home and an awakened protector. Beyond the celebration, the final cinematic follows the Traveler's pulse out past the galaxy, where dark pyramid-shaped ships stir in response. For now, the game gives them no explanation.`,
      `Rebuilding means confronting dangers the victory did not remove. Hawthorne helps target The Arms Dealer supplying the surviving Red Legion, while a rescue on Titan ends in sacrifice when Guardians destroy the Hive ritual called Savathûn’s Song. Then Ghaul’s predecessor makes an unexpected approach: Emperor Calus invites the Guardians who defeated Ghaul aboard the Leviathan. They pass his lethal trials and fight the emperor on his throne, only to discover machinery beneath his broken exterior. This Calus is a robot. The unseen original rewards them anyway, beginning a relationship built on gifts and dangerous favors.`,
    ],
    references: [
      { text: 'The Arms Dealer', branchId: 'strike-arms-dealer' },
      { text: 'Savathûn’s Song', branchId: 'strike-savathuns-song' },
      { text: 'Leviathan', branchId: 'leviathan' },
    ],
    branches: [{
      id: 'leviathan', title: 'Leviathan', kind: 'raid',
      teaser: 'Ghaul’s predecessor would like to congratulate you in person. Apparently.',
      paragraphs: [
        `An enormous ship begins consuming the planetoid Nessus. Its owner, Calus, is the Cabal emperor Ghaul overthrew, and he greets the Guardians who defeated Ghaul with invitations and treasure. A Guardian team boards the Leviathan expecting danger and finds a palace arranged as a sequence of lethal entertainments. Calus wants to watch them prove their value.`,
        `The audience ends with a battle against the emperor himself. When his body breaks, machinery shows through: the figure on the throne is a robot. Beneath the arena wait rows of replacements. The real Calus remains elsewhere, still speaking with delighted approval. The team leaves rewarded, but the encounter has established an unequal relationship. An emperor with almost limitless resources has taken a personal interest in the Guardian, and gifts are how he begins recruiting.`,
      ],
      sources: [{ label: 'Leviathan narrative and ending', url: 'https://www.destinypedia.com/Leviathan_(raid)' }],
    }],
    sources: [
      { label: 'The Arms Dealer — the surviving Red Legion', url: 'https://www.destinypedia.com/The_Arms_Dealer#The_Arms_Dealer_transcript' },
      { label: 'Savathûn’s Song — the failed rescue', url: 'https://www.destinypedia.com/Savath%C3%BBn%27s_Song_(strike)' },
      { label: 'Leviathan — Calus’s invitation', url: 'https://www.destinypedia.com/Leviathan_(raid)' },
      { label: 'The Red War campaign reference', url: 'https://www.destinypedia.com/Red_War' },
      { label: 'Chosen finale and ending cinematics', url: 'https://www.ishtar-collective.net/transcripts/chosen' },
    ],
  },
  {
    id: 'curse-of-osiris', title: 'Curse of Osiris', kicker: 'A future that can still be refused', release: '2017-12', game: 'Destiny 2',
    paragraphs: [
      `Ikora's former teacher Osiris has spent his exile investigating the Vex. Inside Mercury’s Infinite Forest, he sees a future in which the Vex have won. When a Vex projection detects Sagira’s Light, he forces his protesting Ghost through a portal to protect her; a shot catches her as she escapes. One of Ikora’s agents finds her on Mercury, damaged and silent. With help from Osiris’s followers, you revive her using modified Vex technology on Earth. She temporarily shares your Ghost’s shell and guides you back to the immense simulation engine inside Mercury.`,
      `The Forest models possible histories and futures. Its ruling mind, Panoptes, has found a path toward a universe dominated by the Vex, with neither Light nor Darkness left to interfere. Osiris has split his attention across countless reflections of himself, searching for a way to prevent it. Sagira guides you through the simulations, but knowing the bad ending exists is easier than locating the intelligence that can make it happen. Tree of Probabilities sends you through a simulated Cabal invasion to recover a map; A Garden World takes you into Mercury’s green past to seize the algorithm needed to track Panoptes.`,
      `With Ikora's help, you force a return into the Forest after Panoptes expels you and takes Sagira. Osiris joins the final battle, opening the opportunities you need to destroy the Vex mind and recover his Ghost. He remains on Mercury to continue the work. For Ikora, the rescue also reopens a relationship strained by years of anger and separation. The Vex future has been disrupted; the possibilities inside the Forest remain.`,
    ],
    references: [
      { text: 'Tree of Probabilities', branchId: 'strike-tree-of-probabilities' },
      { text: 'A Garden World', branchId: 'strike-garden-world' },
    ],
    branches: [{
      id: 'eater-of-worlds', title: 'Leviathan, Eater of Worlds', kind: 'raid',
      teaser: 'The emperor’s world-eating ship has swallowed something dangerous.',
      paragraphs: [
        `The Leviathan's consumption of Nessus draws a Vex mind into its engine. Argos, the planet's enormous central intelligence, surrounds itself with a barrier and obstructs the machinery that digests worlds. Calus summons Guardians to remove it, treating an operation deep inside his ship as another chance to appreciate his guests' talents.`,
        `The fireteam descends through the engine, breaches Argos's defenses, and destroys it. The cleared machinery resumes its work with the Guardians still inside. Calus extracts them before they are consumed and provides their reward. It is a useful rescue, and another reminder of the arrangement: the emperor creates the invitation, benefits from the violence, and makes sure his guests remember his generosity.`,
      ],
      sources: [{ label: 'Eater of Worlds narrative reference', url: 'https://www.destinypedia.com/Eater_of_Worlds' }],
    }],
    sources: [
      { label: 'Tree of Probabilities — campaign mission and later strike', url: 'https://www.destinypedia.com/Tree_of_Probabilities' },
      { label: 'A Garden World — campaign transcript', url: 'https://www.ishtar-collective.net/transcripts/a-garden-world' },
      { label: 'The Gateway opening transcript', url: 'https://www.ishtar-collective.net/transcripts/the-gateway' },
      { label: 'A Deadly Trial — reviving Sagira', url: 'https://www.ishtar-collective.net/transcripts/a-deadly-trial' },
      { label: 'Curse of Osiris campaign reference', url: 'https://www.destinypedia.com/Curse_of_Osiris' },
      { label: 'Omega finale transcript', url: 'https://www.ishtar-collective.net/transcripts/omega' },
    ],
  },
  {
    id: 'warmind', title: 'Warmind', kicker: 'An ally who chooses his own terms', release: '2018-05', game: 'Destiny 2',
    paragraphs: [
      `A distress call brings you to the thawing ice of Mars and to Ana Bray, a Guardian investigating the family whose name she carried before her resurrection. The Bray organization built much of humanity's Golden Age technology. Ana believes its greatest military intelligence, Rasputin, can help defend humanity again. Zavala sees an unpredictable power that Guardians should never have disturbed.`,
      `The thaw has also released a Hive army. Its leaders are Nokris, an exiled son of Oryx who practices necromancy, and Xol, one of the worm gods connected to the Hive's power. Rasputin once trapped them under the ice. Now they are moving against his central facilities. In Strange Terrain, you defeat Nokris beneath the ice, but Xol survives the attempt to lure him out and attacks Rasputin directly.`,
      `Ana helps you draw on Rasputin's weapons, including an energy spear called the Valkyrie. In Will of the Thousands, you destroy Xol's physical form before he can tear the facility apart. The victory appears to vindicate Ana's faith, until Rasputin speaks for himself. He will defend humanity, he declares, but he will make his own decisions. New satellites launch under his sole control. Ana hears the promise of an ally; Zavala hears how little authority the Vanguard has over him.`,
    ],
    references: [
      { text: 'Strange Terrain', branchId: 'strike-strange-terrain' },
      { text: 'Will of the Thousands', branchId: 'strike-will-of-thousands' },
    ],
    branches: [{
      id: 'spire-of-stars', title: 'Leviathan, Spire of Stars', kind: 'raid',
      teaser: 'The remains of Ghaul’s army come for Calus.',
      paragraphs: [
        `Val Ca'uor leads surviving Red Legion forces in an assault on the Leviathan. Seizing the ship would give his defeated army a formidable new base and remove Ghaul's old rival. Calus calls his favored Guardians back to defend it, turning the strangers who once challenged his throne into the people protecting it.`,
        `The fireteam fights into the ship's upper reaches and uses its defenses against the attacking fleet. Ca'uor makes his own stand inside, but the Guardians break his protection and kill him. The Red Legion loses another attempt to recover from the war, and Calus retains his palace. His relationship with the Guardian has become a pattern of invitations, shared enemies, and payment, without ever becoming a reason to trust his intentions.`,
      ],
      sources: [{ label: 'Spire of Stars narrative reference', url: 'https://www.destinypedia.com/Spire_of_Stars' }],
    }],
    sources: [
      { label: 'Strange Terrain — Nokris’s defeat', url: 'https://www.destinypedia.com/Strange_Terrain' },
      { label: 'Ice and Shadow opening transcript', url: 'https://www.ishtar-collective.net/transcripts/ice-and-shadow' },
      { label: 'Warmind campaign reference', url: 'https://www.destinypedia.com/Warmind_(expansion)' },
      { label: 'Will of the Thousands and Rasputin’s declaration', url: 'https://www.ishtar-collective.net/transcripts/will-of-the-thousands' },
    ],
  },
  {
    id: 'forsaken', title: 'Forsaken', kicker: 'A pursuit that opens the wrong door', release: '2018-09', game: 'Destiny 2',
    paragraphs: [
      `You accompany Cayde-6 to the Prison of Elders to help Petra suppress a riot. Cayde approaches the crisis with his usual reckless confidence until the escape becomes an ambush. The Scorn, undead Fallen led by a group of Barons, destroy his Ghost. Uldren Sov, alive and allied with them, takes Cayde's own gun and shoots him. You arrive too late to save your friend.`,
      `Ikora wants action, but Zavala refuses to risk the City on a war of vengeance. You go anyway. On the Tangled Shore, Petra shares your pursuit and the Fallen crime boss Spider supplies intelligence in exchange for restoring his territory. One by one, you hunt the Barons. Their taunts keep pressing the same question: how much of this is justice, and how much is the need to make someone pay?`,
      `Uldren believes he is rescuing Mara. The sister he sees urges him to gather what she needs and open a sealed Awoken gateway. When he succeeds, the apparition reveals itself as a deception and a Taken creature swallows him. You kill the creature and pull him free. The defeated prince still insists that love for his sister justified his actions. You and Petra raise your weapons; the camera cuts away before the gunshot. The scene leaves the precise division of responsibility unstated. Uldren is dead, and Cayde is still gone. Even the pursuit of his allies resists a clean ending: in The Hollowed Lair, Guardians face the resurrected Scorn leader Fikrul again, with no assurance that killing him will last.`,
      `Beyond the gateway lies the Dreaming City, the Awoken's hidden sanctuary. Petra reaches the real Mara through its Oracle Engine: the queen has survived. Mara orders a team assembled against Riven, the wish-granting dragon behind Uldren's delusions, taken by Oryx and now entangled with Savathûn, the Hive queen of cunning. Guardians kill Riven in Last Wish, but their victory releases a curse upon the city. The queen is alive, yet her people remain trapped. The revenge story has ended inside a trap much larger than the murder that began it.`,
      `Some captives can still be saved: in The Corrupted, Petra sends Guardians to free her fellow Awoken Sedia from the Taken. But when the curse reaches its height, The Shattered Throne leads into Mara’s ruined refuge and a confrontation with Savathûn’s daughter Dûl Incaru. Killing her brings no lasting release. The invasion starts over, trapping the city in a repeating three-week struggle.`,
    ],
    references: [
      { text: 'Last Wish', branchId: 'last-wish' },
      { text: 'The Corrupted', branchId: 'strike-corrupted' },
      { text: 'The Shattered Throne', branchId: 'shattered-throne' },
      { text: 'The Hollowed Lair', branchId: 'strike-hollowed-lair' },
    ],
    branches: [
      {
        id: 'last-wish', title: 'Last Wish', kind: 'raid',
        teaser: 'The Dreaming City needs a monster killed. The monster needs that wish.',
        paragraphs: [
          `Riven is an Ahamkara: a creature that feeds on desire and grants wishes in dangerous, self-serving ways. Mara once kept her as a secret source of power. The raid team enters the city's inner sanctum to remove the Taken corruption, freeing two of the Queen's Taken advisers, Kalli and Shuro Chi, along the way.`,
          `Riven borrows familiar voices as the Guardians approach, turning their own relationships into instruments of manipulation. They defeat her enormous body and carry her heart out to be cleansed. But the desire that brought them there was itself something she could use. Her death releases the wish that curses the Dreaming City. The raid succeeds at its immediate objective and still gives the enemy what it wanted; a dead Ahamkara can remain dangerous.`,
        ],
        sources: [{ label: 'Last Wish narrative reference', url: 'https://www.destinypedia.com/Last_Wish' }],
      },
      {
        id: 'shattered-throne', title: 'The Shattered Throne', kind: 'dungeon',
        teaser: 'At the curse’s strongest point, a path opens into the Queen’s broken refuge.',
        paragraphs: [
          `Every third week, Guardians can enter Eleusinia, Mara's ruined throne world. She had created this hidden refuge with help from Riven, seeking a way to survive death without adopting the Hive's creed. Oryx's invasion left it broken and occupied. Its shattered halls make the Dreaming City's crisis feel like an assault on the Queen's most private contingency.`,
          `The expedition defeats the Taken guarding the route and reaches Dûl Incaru, a daughter of Savathûn pursuing the Awoken's secrets. Killing her drives the invasion back, but the relief is temporary: the curse resets and the same struggle begins again. The Guardians can keep saving people caught in the cycle without yet knowing how to end it. Victory becomes an obligation to return.`,
        ],
        sources: [
          { label: 'The Shattered Throne narrative reference', url: 'https://www.destinypedia.com/The_Shattered_Throne' },
          { label: 'Eleusinia’s creation and fall', url: 'https://www.destinypedia.com/Eleusinia' },
        ],
      },
    ],
    sources: [
      { label: 'The Corrupted — Sedia’s rescue', url: 'https://www.destinypedia.com/The_Corrupted' },
      { label: 'The Shattered Throne — the curse repeats', url: 'https://www.destinypedia.com/The_Shattered_Throne' },
      { label: 'The Hollowed Lair — Fikrul’s return', url: 'https://www.destinypedia.com/The_Hollowed_Lair' },
      { label: 'Last Call and Cayde’s death', url: 'https://www.ishtar-collective.net/transcripts/last-call' },
      { label: 'Forsaken campaign reference', url: 'https://www.destinypedia.com/Forsaken' },
      { label: 'Nothing Left to Say finale transcript', url: 'https://www.ishtar-collective.net/transcripts/nothing-left-to-say' },
      { label: 'Awakening — Mara answers before the raid', url: 'https://www.ishtar-collective.net/transcripts/awakening' },
      { label: 'Last Wish and the curse', url: 'https://www.destinypedia.com/Last_Wish' },
    ],
  },
  {
    id: 'black-armory', title: 'Black Armory', kicker: 'What people preserve when the world ends', release: '2018-12', game: 'Destiny 2',
    paragraphs: [
      `Spider introduces you to Ada-1, an Exo preserving a weapons foundry called the Black Armory. Her welcome is cold. The Armory was founded by people who wanted humanity to defend itself without relying entirely on the Traveler, and Ada has good reasons to distrust people who carry its Light. To earn her cooperation, you recover the lost forges that keep her organization's work alive.`,
      `The thefts lead to Siviks, Spider's estranged brother, and his Kell's Scourge syndicate. They are stealing the Armory's technology for themselves, including from a vault beneath the Last City. In Scourge of the Past, Guardians destroy the towering war machine guarding the stolen arsenal and secure the vault. Siviks survives that raid, but falls during the later hunt around the forges. Restoring the Armory also recovers parts of Ada's own history: she was once the daughter of one of its founders, saved from mortal injury by being placed in an Exo body. Her mother's papers preserve love and grief that the surviving machinery cannot explain on its own.`,
      `When you return a lost device called the Obsidian Accelerator, Ada accepts a part of her inheritance and thanks the Guardian she once wanted to turn away. Elsewhere, another scene quietly changes the meaning of Forsaken's ending. A Ghost finds Uldren's body and resurrects him. Cayde's killer opens his eyes again. Who this new life will become remains unanswered.`,
    ],
    references: [
      { text: 'Scourge of the Past', branchId: 'scourge-of-the-past' },
    ],
    branches: [{
      id: 'scourge-of-the-past', title: 'Scourge of the Past', kind: 'raid',
      teaser: 'A stolen arsenal turns a City neighborhood into a battlefield.',
      paragraphs: [
        `The Kell's Scourge has penetrated an abandoned district of the Last City to plunder a Black Armory vault. Their operation brings a threat usually fought on distant planets inside humanity's walls. A raid team races through streets and tunnels to prevent the stolen weapons from becoming the foundation of a new Fallen power.`,
        `The syndicate's strongest defense is Insurrection Prime, a Servitor installed in a towering combat machine. Guardians use the Armory's own equipment to fight through its protection and destroy it. The vault is secured, and Siviks loses a major part of his operation, though he is not the enemy defeated in this raid. His personal confrontation belongs to the later hunt around the forges.`,
      ],
      sources: [{ label: 'Scourge of the Past narrative reference', url: 'https://www.destinypedia.com/Scourge_of_the_Past' }],
    }],
    sources: [
      { label: 'Scourge of the Past — the vault assault', url: 'https://www.destinypedia.com/Scourge_of_the_Past' },
      { label: 'Season of the Forge overview', url: 'https://www.destinypedia.com/Season_of_the_Forge' },
      { label: 'Ada-1’s history and recovered identity', url: 'https://www.destinypedia.com/Ada-1' },
      { label: 'Returning the Obsidian Accelerator', url: 'https://www.ishtar-collective.net/transcripts/quest-the-obsidian-accelerator' },
      { label: 'Queen’s Court, Loop 5: Uldren’s resurrection', url: 'https://www.ishtar-collective.net/transcripts/queens-court-loop-5' },
    ],
  },
  {
    id: 'drifter', title: 'Season of the Drifter', kicker: 'The man preparing an exit', release: '2019-03', game: 'Destiny 2',
    paragraphs: [
      `Since Forsaken, a man calling himself the Drifter has offered Guardians a different kind of work. His contest, Gambit, pays them to gather motes of Darkness and fight Taken, with other Guardians competing for the prize. Now he expands the operation, and the question of what he is preparing for becomes harder to ignore.`,
      `Investigators within the City's ranks distrust his methods. An allegiance quest lets you back the Drifter or help investigate him, changing the perspective from which you hear the story. Neither route resolves into a simple choice between a hero and a traitor. The Drifter is a Lightbearer shaped by the brutal years before the City, and his instinct is to survive whatever greater powers decide to do next. Trusting a banner has never looked as useful to him as keeping an escape route.`,
      `The Nine, mysterious powers represented by an Emissary, have taken an interest in him. Their visions reveal how they gave him the strange object towed behind his ship, the Haul, and draw the Guardian into trials within their realm. His games sit inside somebody else's experiment. The season leaves the City's defenders practicing with forces they were taught to fear, while the Drifter measures the future in terms of who might live through it.`,
      `A quieter possibility appears in Zero Hour. Mithrax, a Fallen captain with reason to remember the Guardian’s mercy, helps stop raiders stealing a SIVA weapon from the ruined Tower. The cooperation is brief, but it offers a different answer to the season’s suspicion: survival might also depend on choosing an ally where the City has been taught to expect an enemy.`,
    ],
    references: [
      { text: 'Zero Hour', branchId: 'zero-hour' },
    ],
    branches: [{
      id: 'zero-hour', title: 'Zero Hour', kind: 'side-story',
      teaser: 'An unexpected Fallen ally calls you back to the old Tower.',
      paragraphs: [
        `A Fallen transponder leads to Mithrax, a captain whose earlier encounter with the Guardian on Titan allowed an act of mercy. He now brings a warning: Fallen raiders are breaking into the ruined Tower to steal a SIVA weapon from its vaults. You follow him into the place the Red War forced you to abandon.`,
        `The mission ends with the raiding force defeated and the weapon recovered as Outbreak Perfected. Mithrax leaves without turning the meeting into another fight. After years of treating the Fallen primarily as enemies or transactional partners, the encounter offers a small, concrete alternative: one of them risked himself to help protect the City's dangerous secrets.`,
      ],
      sources: [{ label: 'Fallen Transponder and Zero Hour transcript', url: 'https://www.ishtar-collective.net/transcripts/quest-fallen-transponder-and-zero-hour-outbreak-perfected' }],
    }],
    sources: [
      { label: 'Zero Hour — cooperation with Mithrax', url: 'https://www.ishtar-collective.net/transcripts/quest-fallen-transponder-and-zero-hour-outbreak-perfected' },
      { label: 'Season of the Drifter overview', url: 'https://www.destinypedia.com/Season_of_the_Drifter' },
      { label: 'The Drifter’s recordings about survival', url: 'https://commons.ishtar-collective.net/t/quest-honor-among-thieves-hidden-messages/2709' },
      { label: 'First Invitation of the Nine transcript', url: 'https://commons.ishtar-collective.net/t/invitation-of-the-nine-mystery-and-potential-visit-1/2723' },
    ],
  },
  {
    id: 'opulence', title: 'Season of Opulence', kicker: 'An emperor’s idea of a happy ending', release: '2019-06', game: 'Destiny 2',
    paragraphs: [
      `Calus opens more of the Leviathan and offers the Guardian a place among his Shadows, the chosen champions who carry out his will. In the Menagerie, he turns captive enemies and forgotten vaults into entertainment. Rewards arrive with praise, and praise carries an invitation to accept his version of the future.`,
      `The emperor believes an ending is coming that no resistance can prevent. His answer is to enjoy power and abundance until that moment, then be the last witness to the universe's death. The Chronicon, a lore book written by his scribes, imagines the Guardian serving him through that ending. Its flattering future-history is propaganda and wishful prediction, not a report of events the player has performed. Calus wants to make surrender sound like a reward you have earned.`,
      `His claim to mastery fails closer to home. An attempt to control the Hive through a stolen crown has left his chosen wearer, Gahlran, corrupted. In Crown of Sorrow, Guardians kill Gahlran and contain the disaster, earning still more approval from the emperor who caused it. By the end of the year, several powerful patrons have offered ways to face the future. The Vanguard keeps defending the City. The Drifter prepares to escape. Calus invites you to stop resisting. None has yet shown you the whole danger.`,
    ],
    references: [
      { text: 'Crown of Sorrow', branchId: 'crown-of-sorrow' },
    ],
    branches: [{
      id: 'crown-of-sorrow', title: 'Crown of Sorrow', kind: 'raid',
      teaser: 'Calus wanted a servant who could command the Hive. Someone else supplied the crown.',
      paragraphs: [
        `Calus has a specially bred Cabal, Gahlran, wear a Hive crown in the hope that it will let him command an army for the emperor. The artifact is a trap associated with Savathûn. Instead of making the Hive obedient, it compromises the wearer, and an infestation spreads through the Leviathan's lower decks.`,
        `The raid team enters the occupied vaults, survives the crown's corrupting influence, and confronts Gahlran and the deceptions surrounding him. Killing him ends the immediate crisis. Calus treats the cleanup as proof that the Guardians deserve a place in his service. The incident also exposes the limits of his confidence: he can command extraordinary wealth and manufacture a champion, yet another power has manipulated him through his desire to possess more.`,
      ],
      sources: [
        { label: 'Calus’s Crown of Sorrow invitation', url: 'https://www.ishtar-collective.net/transcripts/quest-crown-of-sorrow-the-invitation' },
        { label: 'Crown of Sorrow narrative reference', url: 'https://www.destinypedia.com/Crown_of_Sorrow_(raid)' },
      ],
    }],
    sources: [
      { label: 'Season of Opulence overview', url: 'https://www.destinypedia.com/Season_of_Opulence' },
      { label: 'The Chronicon: a scribe’s projected ending', url: 'https://www.ishtar-collective.net/entries/mcxlii' },
      { label: 'Calus’s invitation to remove Gahlran', url: 'https://www.ishtar-collective.net/transcripts/quest-crown-of-sorrow-the-invitation' },
    ],
  },
]
