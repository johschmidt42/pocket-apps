# Bugfight: campaign

This document describes the campaign of Bugfight: its parts and levels, the workshops, the currency, and what happens when Seven dies. It tells what is built and what is still a plan. The user decided the main points on 2026-12-01. Later sessions trust this document. If it and the code do not agree, the code is right: then correct this document.

The rest of the game (figures, weapons, enemies, scenes, bosses) is in [DESIGN.md](DESIGN.md). Its section "Terms" and its topic 8 explain the words of the game, for example spot, gas, "Kernspucker" and drum. This document does not repeat the details of DESIGN.md: it gives the name of the section. The style of the painted pictures is in [prototypes/bugfight/art/STYLE.md](../../prototypes/bugfight/art/STYLE.md).

## Status (version 101.0, 2026-12-23)

The tutorial and chapters 1 to 9 are built: 157 levels in `src/content/campaign.ts`. Chapter 10 is a plan.

| Part       | Place (scene)                  | Levels | Mini bosses                               | End boss                                | Status                                                  |
| ---------- | ------------------------------ | ------ | ----------------------------------------- | --------------------------------------- | ------------------------------------------------------- |
| Tutorial   | Garden (`garden`)              | 5      | none                                      | The big caterpillar (it is a mini boss) | Built, 31.0 to 48.0                                     |
| Chapter 1  | Ant nest (`antnest`)           | 16     | The bullet ant, the seed cracker          | The queen of the ants                   | Built, 50.0; this order since 65.0; new forms in 75.0   |
| Chapter 2  | Forest floor (`forest`)        | 17     | The giant leafcutter, the giant centipede | The stag beetle                         | Built, 65.0 (2026-12-13); the user played it 2026-12-13 |
| Chapter 3  | Picnic (`picnic`)              | 17     | The Lord of the Flies, the harvestman     | The wasp queen                          | Built, 67.0 (2026-12-14); the user played it 2026-12-14 |
| Chapter 4  | Pond (`pond`)                  | 17     | The Emperor Dragonfly, the Master Builder | The giant mosquito                      | Built, 68.0 (2026-12-14); the user played it 2026-12-14 |
| Chapter 5  | Vaulted cellar (`cellar`)      | 17     | The Deathwatch, the Cockroach King        | The Iron Woodlouse                      | Built, 69.0 (2026-12-14); the user played it 2026-12-14 |
| Chapter 6  | Greenhouse (`greenhouse`)      | 17     | The Walking Leaf, the Atlas Moth          | The praying mantis                      | Built, 91.0 (2026-12-21/22), with the gift since 100.0  |
| Chapter 7  | Sunflower field (`sunflowers`) | 17     | The Diva, the Black Biker                 | The Green Knight                        | Built, 99.0 (2026-12-22), with its fork since 100.0     |
| Chapter 8  | Cave (`cave`)                  | 17     | The Blind Watchman, the Count             | The Great Weaver                        | Built, 101.0 (2026-12-23), with its fork                |
| Chapter 9  | Garden in autumn (`autumn`)    | 17     | The Drillmaster, the Fog Crow             | The Thorn King                          | Built, 101.0 (2026-12-23), without a gift               |
| Chapter 10 | Garden at night (`night`)      | -      | -                                         | A death's-head hawkmoth (proposal)      | Plan                                                    |

The scene of chapter 10 is in the game already: the free play has it. All bosses of the built parts are also in the free play (tab "Bosses").

Not built yet:

- Chapter 10: only its place in the order and the idea for its boss (see "The order of the chapters"). The gift of chapter 9 is open too.
- The encounter (see "Terms"). The mentor brings the gifts (see "The mentor"), but the campaign has no story yet.
- The painted pictures of each chapter (see "Pictures"). Only the maps of the tutorial (72.0) and of chapter 1 (74.0) are painted.
- Upgrades that show on Seven and on the "Kernspucker". Today the barrels, the attachment and all talismans show.

## Terms

- **Part:** the tutorial or one chapter (`CampaignPart`, `PART_IDS` in `src/content/campaign.ts`).
- **Chapter:** one location with its levels and a boss at the end. German: "Kapitel".
- **Level:** one part of a chapter that the player plays in one go. German: "Level". There are five kinds (`kind` of a level): a level with waves, a lesson (only in the tutorial), a hazard level, the boss fight and the workshop.
- **Lesson:** a level with waves that teaches the controls, step by step. A hint shows the key, and the level waits until the player does it, for example "Fly to the flower". German: "Lektion".
- **Wave:** one group of enemies in a level. A level with waves has one or more waves.
- **Hazard level:** a level without waves. Seven dodges things or uses them, for example rain drops or mousetraps.
- **Mini boss:** a boss in the middle of a chapter, with 3 phases.
- **End boss:** the boss of the last level of a part. A chapter boss has 5 phases (`CHAPTER_BOSSES` in `src/content/waves.ts`).
- **Workshop:** the shop. A sister of the mechanic runs it. German: "Werkstatt". In the code it is a level of the kind "workshop".
- **Fork workshop:** the first workshop of a chapter with a fork (not of chapters 3 and 6). There, the player takes one of two ways of a part of the "Kernspucker" (see "Upgrades with a choice").
- **Gift:** a thing that the mentor gives Seven in the first workshop of a chapter without a fork (see "Two forks, then a gift"). German: "Geschenk".
- **Seven:** the ladybug that the player flies. This document calls Seven "he".
- **Form:** one look of the scene of a part, for example the "trails" of the ant nest. Each level has its own form (see "Rules of all chapters").
- **Stand:** the thing that a workshop stands on, for example a mound of earth or a stump (`SHOP_STANDS`).
- **Cockpit:** the displays at the bottom of the field: the weapons, the special weapons and the spots.
- **The bot:** a program that plays a level in a unit test. It tells if a level can be won (`src/sim/bot.ts`).
- **The dice:** a random choice of the game, for example of a special weapon.
- **Amount:** a level can make its waves smaller or larger: "0.8 times the normal number" means 80 % of the enemies of the waves (`amount` of the level).
- **The big caterpillar:** the boss of the last level of the tutorial. It is the end boss of the tutorial and drops the big heart. But it has 3 phases, as a mini boss: the tutorial has no chapter boss.
- **Encounter:** a short scene with a character between two levels, for example the mentor. It shows a painted picture and a few lines of text. The player clicks to go on. A conversation has no choices. Not built yet.

## How the plan grew

The first plan (2026-12-01 to 2026-12-04) built **the tutorial and chapter 1 completely first**: the bosses cost the most, and the user wanted to play one chapter before the others. The user agreed on 2026-12-03 to this order of the work:

1. The frame of the campaign (built in 31.0, see "The frame of the campaign").
2. The kind of level "lesson", and the two lessons of the tutorial (built in 35.0, see "The lesson").
3. The encounter. The user skipped it for now: it is not built.
4. The hazard level, with the rain (built in 42.0, see "The shower of rain").
5. Chapter 1: its waves, its hazard levels and its workshops (built from 50.0 on).

The first plan of chapter 1 had 5 levels and 2 encounters: the mentor introduces the boss, then the workshop. After the first try (2026-12-07), the user found it too short. Chapter 1 grew in steps to 16 levels (see "Chapter 1"). After the play tests of chapter 1, the user let Claude build chapter 2 on 2026-12-13 ("Work on chapter 2. Set the priorities yourself. I trust your judgement."). Chapters 3 to 5 followed on 2026-12-13 and 2026-12-14, with the same freedom. The user played each of them, and Claude built the wishes of the user after each play test.

## Structure

- The campaign starts with the **tutorial in the garden**.
- After it come **10 chapters** (see "The order of the chapters"). Each chapter is one location. **Chapter 1 is the ant nest.** The last chapter is special: the night in the garden, where the campaign started.
- One level takes 2 to 5 minutes for a player.
- A **boss** ends each chapter. Each chapter also has **two mini bosses** (the user's idea of 2026-12-10, see "Rules of all chapters").
- **A workshop comes after each mini boss and directly before the end boss.** The first level of each chapter is a workshop too (the user's decision, 2026-12-10), with a fork or with a gift (see "Two forks, then a gift").

Each built chapter has this shape (chapter 1 has one level less in its first third):

1. The first workshop, with a fork or a gift
2. Four levels: waves, waves, a hazard level, waves (chapter 1: waves, waves, a hazard level)
3. The first mini boss
4. Workshop 1
5. Three levels (in most chapters: waves, a hazard level, waves)
6. The second mini boss
7. Workshop 2
8. Three levels: waves, a hazard level, waves (the last one is the longest level of the chapter)
9. Workshop 3
10. The end boss

The first plan (2026-12-01) had 4 to 6 levels in each chapter and 1 to 2 encounters, and only one workshop just before the boss. The user's later rules made the chapters longer: see "Chapter 1".

## The order of the chapters

The user decided the order on 2026-12-02. The proposals for the bosses are ideas that we keep: the user decides later if we use them. **The campaign goes from summer to autumn** (the user, 2026-12-23): chapter 9 plays in the autumn garden, and chapter 10 is the finale in the garden at night. (Until then, the whole campaign was in summer, with 9 chapters, and the autumn garden was only in the free play.) A winter is not a chapter: in winter nearly all insects rest (ants deep in the nest, the queens of the wasps hidden, beetles and caterpillars in the soil).

The campaign goes from the earth up, and it ends at night in the garden, where it started. The table in "Status" gives the place and the boss of each chapter. Who chose each boss:

| Part       | Boss                                    | Who chose it                                          |
| ---------- | --------------------------------------- | ----------------------------------------------------- |
| Tutorial   | A large caterpillar (mini boss)         | The user, 2026-12-02                                  |
| Chapter 1  | The queen of the ants                   | The user                                              |
| Chapter 2  | A stag beetle                           | Claude, 2026-12-13                                    |
| Chapter 3  | The queen of the wasps, a giant wasp    | The user                                              |
| Chapter 4  | A giant mosquito                        | The user                                              |
| Chapter 5  | The Iron Woodlouse                      | Claude, 2026-12-14                                    |
| Chapter 6  | A praying mantis                        | Claude, 2026-12-21                                    |
| Chapter 7  | The Green Knight, a giant bush-cricket  | Claude, 2026-12-22                                    |
| Chapter 8  | The Great Weaver, a giant spider        | The user (a giant spider)                             |
| Chapter 9  | The Thorn King, a giant hedgehog        | Claude, 2026-12-23                                    |
| Chapter 10 | The final boss: a death's-head hawkmoth | The user decided a final boss; the moth is a proposal |

Each boss fits its location and brings a mechanic of its own. The built bosses are in DESIGN.md, section "10. Bosses and 11. Progression", each in its own subsection. The ideas for the bosses of chapters 6, 7, 8 and 10 (only the boss of chapter 10 is not built):

- **A praying mantis** (chapter 6, proposal): it lives in the warm greenhouse. It hides as a stem among the plants and strikes fast. It never holds Seven: the user does not want a loss of control.
- **A grasshopper** (chapter 7, proposal): it jumps from flower to flower of the sunflower field and kicks.
- **A giant spider** (chapter 8): the cave is full of spiders. The cocoons of the cave (a shot cocoon releases spiderlings) and the spider mothers fit this chapter.
- **The final boss: a death's-head hawkmoth** (chapter 10, proposal): a very large moth that flies at night, with the picture of a skull on its back. It comes to the light of the lanterns in the garden at night. It is large and eerie: a boss for the end.

The first ideas for some built bosses: the large caterpillar (2026-12-02) is slow and eats a leaf, and it teaches what a boss is (a bar of its health, a weak spot, and phases). The stag beetle lives in dead wood (an idea of 2026-11-30; its phases: first its large antlers, then its armor, its year rings and its flight, then it is angry). The picnic attracts the wasps. The giant mosquito lives at the water of the pond. The woodlouse lives in the damp cellar (its German name is "Kellerassel", the woodlouse of the cellar).

## The entrance of a boss

The user's idea (2026-12-02): each boss fight starts with an **entrance**, as in action games such as Silksong (the user's example). Bugfight has its own look for it. It applies to each boss, and to the mini boss of the tutorial too. Built for all bosses.

0. **The arrival** (built in 55.0, the user's wish of 2026-12-09): Seven flies over the scene into the arena, as to a workshop. The ground gets fast and brakes (`ARRIVAL` in `src/content/tuning.ts`, `src/sim/arrival.ts`), and the things of the arena come with it from out of the field, for example the tree of the big caterpillar, the hill of the queen and the stump of the stag beetle. Nothing pops up or fades in. A new try after a death has no arrival: the arena is there at once. The workshops have the arrival too: their stand comes with the ground.
1. **The boss comes in** from its place in the scene, for example the queen of the ants out of a tunnel.
2. **The cry:** the boss rears up and cries out. The picture shakes (the screen shake of the effects), the scene gets dark and nearly gray, rings of light with sharp spikes grow out of its mouth (as in Silksong), and dust or pieces of its scene fly through the air. The particles are not golden: golden dots are the pollen. Each boss has its own cry, and a cry of rage at each new phase (`BOSS_ROARS` and `BOSS_RAGES` in `src/audio/event-sounds.ts`; the user's wish, 2026-12-10). While it cries at the start of a new phase, no enemy shot is in the field (the user, 2026-12-26: the rings hide the shots, and Seven got hit by one that the player did not see; `clearInRage()` in `src/sim/boss.ts`). That also counts for the shots of its helpers and for what it threw.
3. **The name:** at the bottom right (the cockpit is at the bottom left), a small line over a large name, in the font of the title of Bugfight, for example "Chapter 1" over "The Queen of the Ants" (German "Kapitel 1" and "Die Ameisenkönigin"). The name shows for 2 to 3 seconds and fades out. The texts are in English and German.
4. **Then the fight starts.** During the entrance, nothing can hurt Seven, and the boss does not attack.

Notes:

- The entrance is short: about 3 seconds (the big caterpillar: about 7 seconds the first time, the user agreed on 2026-12-04). The arrival comes before it (4.5 seconds, `ARRIVAL.seconds`). After Seven dies, the boss fight starts again (see "When Seven dies"): then the entrance is shorter. (A click that skips it is not needed: the user found the short entrance short enough.)
- **Each boss has its own battle music** (the user's wish of 2026-12-12; built 2026-12-13, `BOSS_MUSIC` in `src/content/music.ts`, the prompts in `sound-library/README.md`). It fits the boss, for example war drums for the bullet ant, a stomping tuba and cracking wood for the seed cracker, a royal fanfare for the queen, a whirling guitar for the giant leafcutter, crawling low strings for the giant centipede, French horns for the stag beetle. In the last third of its phases, the piece goes on 6 % faster.
- **Each chapter has its own map music** (the user's wish of 2026-12-17; built in 80.0, `MAP_MUSIC` in `src/content/music.ts`). The tutorial keeps `musicMap`. The map and the gear screen of a chapter play its piece. A workshop plays the music of the levels after it (the user, 2026-12-23; before, the map music). Each piece keeps the calm journey of `musicMap` and adds the place: low marimba and clicks in the ant nest, a calm marimba, a bassoon and a recorder on the forest floor (as the ant nest, but calmer: the user, 2026-12-17), accordion and whistling at the picnic, harp and vibraphone at the pond, a low clarinet and a music box in the cellar (a little threatening).
- **After a workshop, the music changes** (the user's wish, 2026-12-13: "Die Musik in den Levels nach einem Workshop muss immer eine Variation sein"): the first levels of a chapter have the piece of the place. After each workshop between the levels comes the next variation: the same tempo, other instruments (`FIGHT_VARIATIONS` in `src/content/music.ts`, `workshopsUpTo()` in `src/content/campaign.ts`). The workshop already plays the new variation, on the flight to it and at its bench: not the music from before the mini boss (the user, 2026-12-23). For example, the ant nest gets sneakier (plucked low strings, log drums), then an alarm (war drums, rushing strings). The forest gets misty (harp, low whistle), then wild (bagpipe, stomps). The fork workshop at the start of a chapter does not count: the new chapter brings its own piece. A new chapter needs a variation for each of its workshops. The bosses and the rain keep their own music. A level can have its own music too (`music` of the level): the brood chambers play the deep drums of the cave (`musicCave`), because the music of the place was too calm there (the user, 2026-12-23).

## The frame of the campaign (built in version 31.0)

The parts that each kind of level needs. They hold for all parts.

- **The title** has three buttons: "Campaign" ("Kampagne", the main button: the Enter key does the same), "Free Play" ("Freies Spiel", the setup of each game, as before) and "Settings". The free play stays: it has all enemies, bosses and locations.
- **The levels** are in `src/content/campaign.ts` (`CAMPAIGN`): the parts of the campaign, each with its location and its levels in their order. A level has an id, its kind, its pollen and its content.
- **The map** (`ui/campaign-screen.tsx`, `ui/level-map.tsx`; the user's wish, 2026-12-12: "the steps of a chapter as a snake; each mini boss is a curve and can be larger; the end boss is very large, in the middle or so"): the path of a part winds around the map. Each mini boss sits in a curve, with its face, larger than the other levels. The end boss sits very large, near the middle or at the end of the snake (in chapter 1: on the painted map, in front of her hill, right of the middle). A workshop shows a wrench, the fork two arrows, a gift a present. The other levels show what the player meets there (the user, 2026-12-12; `LEVEL_ICONS` in `ui/enemy-icons.tsx`), for example an aphid, an ant and a raindrop in the tutorial, a jet of water at the flood. The places are in `ui/map-places.ts`. Each chapter has its own path; the section of each chapter says how it goes.
  - **A painted map** (the user, 2026-12-15): the tutorial has a picture of the garden as the background of its map, made by the user with Gemini (`ui/map-pictures.ts`, `ui/maps/`). Its levels stand on the places of the picture: a snake around the old tree, with the big caterpillar at its foot. On a painted map, the path is a soft trail of earth under the dashes, and it goes behind the things that the picture shows in front of it (`behind`: the trunk). Chapter 1 has a picture too (the user, 2026-12-15): the ant nest from outside, in the sun. Claude put the parts of a first picture into a collage in the order of the levels, and Gemini painted it again as one picture. Each level stands at its place: the entrance on the trails, the bullet ant in front of the tunnel, the honey chamber at the honey, the seed cracker at the seeds, the fungus garden at its hollow, the flood at the puddle of a brook, the brood chambers at the pupae, and the queen in front of her hill with the cup of an acorn. Chapters 2 to 5 keep the scene of the game behind a dark veil until they get a picture.
  - The map shows the levels that the player won (with a check) and the next level. A small Seven flies in circles around the chosen level, all the time (the user, 2026-12-12). The level after it is in the fog with a question mark, always in the size of a step: it does not tell that a mini boss comes. The rest of the path is hidden: the player does not see where it goes (the user, 2026-12-01). Only the dark shadow of the end boss waits in the middle from the start: it is the goal.
  - **The two bonuses of each won level** (built in 71.0; the user, 2026-12-15: "dann weiß der Nutzer, ob er das Level unbeschadet bestanden hat und ob er alle Pollen eingesammelt hat"): a small pill under the level shows the ladybug shield ("no damage") and the flower ("all pollen"), the same symbols as on the end screen of a level (`ui/bonus-marks.tsx`). A bonus that he did not get yet is dim and gray. A boss shows only the shield: a boss fight has no bonus for all pollen. A workshop shows nothing. A bonus counts when it gave pollen, as on the end screen: a lit symbol there is a lit symbol on the map. Each bonus counts for itself: he does not need both in the same game. A file from before 71.0 knows only the sum of `earned`: a level with all its pollen shows both symbols, the other levels show their symbols after the next win there.
  - **The marks** (the user, 2026-12-12; `src/ui/level-marks.tsx`): a won level has a green check. A level from which Seven has all pollen (also both bonuses) has a golden check: the player sees where he still misses some. A beaten boss has a cross of red paint over its face, and a golden check only with all its pollen.
  - **One part at a time:** the map shows the part of the chosen level, with its levels from 1. Round arrows at the sides of the path go to the part before or after, when the player can play a level there. The arrow chooses the next level if it is in that part, else the last level of the part that the player can play.
  - A click on a won level chooses it again. "Start" asks first (`ui/replay-question.tsx`; the user, 2026-12-12): Seven starts the level with the spots that he has now. "Play again" after a won level asks too. After a lost level, it starts at once.
  - A workshop opens only one time, and the player beats a boss only one time (the user, 2026-12-12; `isClosed()`): both stay on the map with their check, but they are closed. The other levels stay open: there, the player can still collect the pollen that he missed. A workshop says that it opens only once, and the end screen of a boss has no "Play again". The journey flies past the closed levels. The free play has all bosses.
  - At the bottom left: the name of the chosen level (and "Boss fight" under a boss fight) and its pollen. At the bottom right: "Start". At the top left: the pollen of Seven, as in a level. Between them, Seven waits, with his gear and the button "Gear" (not in the tutorial; see "What a workshop sells"). The map does not say that a level has waves: the waves are only inside the game (the user's wish). After the last level, the map says that the last chapter is complete and the next one comes soon ("Chapter 5 complete! Chapter 6 comes soon."). The scene of the part is behind the map.
- **A level of the campaign** plays as a game of the free play, with these differences: the primary weapon is always the "Kernspucker" with the upgrades, the ways, the special weapons and the talismans that Seven owns (see "Weapons" and "The workshop and the mechanic"). The toughness, the pollen and the drops are normal (see "Drops"; no drops by chance before and in the Toolbox, which teaches them). The fire power starts at level 1, and the workshops make it stronger. A part can make some kinds of enemies tougher (`tougher` of the part, see "Rules of all chapters").
- **The way to the goal:** a level with waves shows no "Wave 2 / 5". A bar at the top shows the way to the goal: a golden track that fills, a small Seven that flies along it, and a flower at its end (`ui/level-progress.tsx`). It counts the waves that are over and the part of the dead enemies of this wave (`roundProgress()` in `sim/round.ts`). It never goes back: enemies that come later in a wave (for example spiderlings) do not move it back. A boss fight has the bar of the boss instead. In the first level ("First Wings"), Seven has only the "Kernspucker": no special weapon (`onlyPrimary`), and the cockpit does not show it. It comes in "The Toolbox".
- **The end of a won level** ("Level cleared!", "Level geschafft!"): a jar of pollen (the user's idea, after the jar of Rayman Legends, `ui/cleared-screen.tsx`). The collected pollen fly into the jar, and its label shows them out of all, for example "17 / 19" (the fixed sum of the level, see "Currency: pollen"). Then each bonus plays its own small scene and gives its grains to the jar: the bonus without damage (a fifth of the pollen once more, `NO_DAMAGE_BONUS` in `content/tuning.ts`; a lost spot ends the bonus), the bonus for all pollen, and the pollen pouch. The big number under the jar is the sum. See "The end of a won level of the campaign" in DESIGN.md, topic 12. All pollen of Seven are at the top left, so the screen does not show them again, and it does not show his spots (the user, 2026-12-12). "Continue" goes to the map, where Seven flies around the next level. "Play again" plays the level again. A level that the player plays again gives only the pollen above what it gave him before: the line "New for you" shows it.
- **When Seven dies,** the end screen offers "Play again" (the level starts again; its pollen is gone) and "Map". The pause offers "Map" in place of "Main menu". See "When Seven dies".
- **Skip and start again (the user, 2026-12-12):** the map of the tutorial has the button "Skip tutorial" until the player won all its levels. Then they all count as won, without their pollen: the player can still play them and earn it. He starts chapter 1 with at least 50 pollen (`SKIP_POLLEN`; the user, 2026-12-13), all 7 spots, and, if he has none yet, a special weapon that the dice choose (`progressAfterSkip()`). The settings have the row "Restart campaign" in "Save game": after a question, the campaign is at its first level, without pollen, upgrades and ways. The records and the settings stay.
- **Saving:** see "Saving". The records in the settings (games, wins, the most pollen) count only the free play.

## Rules of all chapters

- **A mini boss in each chapter** (the user's idea, 2026-12-10): each chapter gets a mini boss at about its middle, as the tutorial has the big caterpillar. The user let Claude choose the ant of chapter 1: the seed cracker (59.0). Two other ant mini bosses came on 2026-12-10 (the user: "Mini Bosse sind toll"): the bullet ant, the first mini boss of chapter 1 since 61.0, and the giant leafcutter, the first mini boss of chapter 2 since 2026-12-13. Since then, each chapter has two mini bosses (the user missed a second one in chapter 2, 2026-12-13). At least 3 levels lie between two mini bosses (the user, 2026-12-10). See "The giant leafcutter" and "The bullet ant" in DESIGN.md.
- **At least 3 levels before each boss** (the user, 2026-12-12): between two bosses (mini boss or end boss) lie at least 3 levels with a fight. A workshop does not count. A test checks it (`src/content/campaign.test.ts`).
- **A workshop after each mini boss** (the user, 2026-12-10), and one just before the end boss.
- **Chapter bosses have 5 phases, mini bosses 3** (the user, 2026-12-10). A new chapter boss gets 5 phases in `phases` of its numbers; the shared parts of a boss (`sim/boss.ts`) read the number of the phases from there.
- **The rule of variety** (the user's wish, 2026-12-10: the waves moved nearly always in the same way; Chicken Invaders has many creative movements): each wave with a block names its moves (`moves` of the level in `src/content/campaign.ts`): a way in, a motion at the places and, for a block alone, a formation (see "Motions, more formations and more ways in" and "A larger palette of formations" in DESIGN.md). No two waves of a level have the same motion or the same way in (a flyby and the lanes have no way in: their moves have no `entry`). A mixed wave keeps its blocks in their bands and has a motion that moves all bands in step (`BAND_MOTIONS`). A test checks the rule (`src/content/campaign.test.ts`). Chapters 3 and 4 brought new formations, ways in and motions (see their sections). The lessons of the tutorial keep the classic block from the corners that sways.
- **Own ways in** (the user, 2026-12-12: "I miss more variations of the formations that fly in, in chapter 1"): in a mixed wave, each kind can have its own way in and its own rows (`own` of the moves). Before, all kinds of a wave came on the same way. Five ways in came for it: `helix`, `heart`, `eight`, `pincer` and `burst` (see "Five more ways in" in DESIGN.md).
- **Tougher enemies** (the user, 2026-12-13: the enemies of chapter 2 were partly too weak): from chapter 2 on, each chapter makes the known kinds tougher (`tougher` of the part: `CHAPTER_2_TOUGHER` to `CHAPTER_5_TOUGHER` in `src/content/campaign.ts`). Seven comes with a stronger weapon. The new kinds of a chapter get their own life for it. The free play and chapter 1 keep the plain numbers.
- **An enemy never gets weaker** (the user, 2026-12-24: "Es kann ja nicht sein, dass mit fortschreitenden Kapitel die Lebensanzahl geringer wird"): in each chapter, a kind has at least the life that it had in the chapter before where it came. Until 101.1, seven kinds had less life in chapter 4 than in chapter 3, the egg clusters less in chapter 5, and the ants and the mosquitoes a little less in chapter 7. The test is `src/sim/enemy-growth.test.ts`. If a level gets too hard, take enemies away (`amount`), not life.
- **No growth from chapter 5 on, for now** (the user, 2026-12-24, who had not played these chapters yet): the known kinds keep the life of chapter 4, or of the last chapter where they came before (`KNOWN_LIFE` in `src/content/campaign.ts`). A new kind keeps the life of its first chapter. The bosses do not change. The balance numbers of chapters 5 to 9 in this file are from before this rule: these chapters are easier now.
- **The toughness of a chapter** (Claude, 2026-12-23): since 100.2, the fire power grows more slowly (2.2 times the damage at the level 7, before 3.8 times), but the life of the enemies in chapters 4 to 7 was set for the old fire power. Thus each of these parts has one factor for all its enemies, also the new kinds and the bosses, on top of `tougher`: `toughness` of the part, 0.7, 0.55, 0.5 and 0.43 for chapters 4 to 7. The things of the hazard levels that a stone hits (bales, clods, drops of wax, water nuts) follow it too (`onThing()` in `src/sim/thing-damage.ts`). A flying ant has 1.65 times its life there (1.8 in chapter 3). With it, the bot wins each level with the gear of a player again. The user has not played these chapters with it yet.
- **The leafcutter ants come only with other ants** (the user): alone, they only drop leaves that do no harm. A unit test checks it. From chapter 3 on, they also come with other insects that attack (Claude's choice): the player is never alone with the leaves there.
- **Each level has its own form of the scene** (the user's wish: the place changes a little with each level; first in chapter 1 in 50.0). A level names a form of the scene of its part (`form`, `SCENE_FORMS` in `src/content/scenes.ts`). The free play keeps the scenes with no form. **The middle is not empty** (the user, 2026-12-07): things in the middle may stand out, and the figures and the shots still show well on them.
- **The journey from form to form:** in the journey, Seven flies through a dark passage to the form of the next level: the floor gets dark, the new form comes, and the floor gets light again (`render/passage-view.ts`; the user wanted a soft change, not a cut).
- **The bot checks each level.** The tests let the bot play the levels of each chapter (`src/sim/play-chapter*.test.ts`). The balance notes of each chapter tell what it measured.
- **The difficulty rises like a saw** (Claude's recommendation of 2026-12-16, measured and tuned on 2026-12-21 with the user's OK): inside a chapter, the enemies stay the same and Seven gets stronger in each workshop. At a new chapter, the difficulty jumps up. Each chapter is tuned for the gear at its start, not at its end, and gets harder through danger (more enemies at a time, more shots), not only through hit points. Measured with the bot, the levels with waves, 16 games each (the mean of the spots lost in a level, with the start gear → with the end gear of the chapter):

  | Chapter | Start gear (after the fork of the chapter)      | Spots lost | End gear (about 80 % of the pollen)  | Spots lost |
  | ------- | ----------------------------------------------- | ---------- | ------------------------------------ | ---------- |
  | 1       | fire power 1, piercing 1                        | 0.9        | fire power 3, magazine 1             | 0.5        |
  | 2       | fire power 3, double barrel 1                   | 2.9        | fire power 4, piercing 2, magazine 2 | 2.3        |
  | 3       | fire power 4, piercing 2, double 1, the firefly | 2.1        | fire power 5, piercing 3, double 2   | 1.6        |
  | 4       | fire power 5, fan 1                             | 2.8        | fire power 6, double 3               | 2.5        |
  | 5       | fire power 6, chili 1, fan 2                    | 2.7        | chili 2, fan 3                       | 2.1        |
  | 6       | fire power 6, chili 3, fan 2                    | 3.6        | fire power 7, fan 3, magazine 5      | 2.5        |
  | 7       | fire power 7, fan 3, refill drum 1              | 3.2        | refill drum 3                        | 2.8        |

  Chapters 3 to 7 were measured again on 2026-12-23 for 100.0 (16 games of each level), without a drum before chapter 7 and with the little firefly. The firefly gives back about what the drum gave: with the same gear and the refill drum, but no firefly, the bot lost 2.3, 2.8, 3.6, 3.1 and 2.8 spots with the start gears of chapters 3 to 7. Thus no wave needed a change. The numbers below are from before 100.0.

  Chapters 4 and 5 were measured again on 2026-12-24 for 102.0, which swapped their forks (16 games of each level; the start gears are the mean of four builds). In chapter 4, the bot without the chili lost 3.6 spots at first. The guests of the pond now have 0.7 times their life. Before the Storm has 1.6 instead of 1.9 times the enemies, and the wild brook 1.8 instead of 1.9 times. In chapter 5, the new guests are 1.4 instead of 1.5 times as tough as at first. The bosses did not change: they never burned. The end gear of chapter 4 in the table is from before 102.0. The weakest build in chapter 4 is piercing stones with the double barrel and the sight (3.6 spots).

  Each gear has the gear of the row before it. Chapter 1 has 5 games of each level. Chapter 2 is hard for the bot (Mushroom Glade, the old oak), but the user found it "very doable" (2026-12-21). The values have a noise of about ±0.2 spots. Before 2026-12-21, chapters 3 and 4 lost only 1.8 and 1.9 spots with the start gear: their levels got 5 to 25 % more enemies (`amount`), and the water lilies a sixth wave. The upgrades make a wave 10 to 20 % faster and cost the bot fewer spots. Chapter 5 was measured again in 89.2, with the weaker fan and crank and 1.5 times as tough enemies (48 games of each level): 3.0 to 3.04 and 2.35 to 2.4 before. Chapter 6 was measured on 2026-12-22 with 24 games of each level (16 with the end gear): from 1.9 spots in the Tomato House to 4.0 in the Jungle. Its hazard levels and bosses cost the bot 0 to 3.1 spots, as in chapter 5 (0 to 1.75): the bot is better at them than a player. Chapter 7 was measured on 2026-12-22 with 12 games of each level: from 0.5 spots in Crosswind and 0.8 in Morning Dew to 4.9 in The Scarecrow. The bot fires no special weapon, so its end gear is its start gear. Its hazard levels and bosses cost the bot 0.1 to 3.3 spots.

## Add a chapter

A list from the work on chapters 2 to 5. It names the places in the code. The rules of the sections above apply.

1. **The levels** in `src/content/campaign.ts`: a new id in `PART_IDS`, then the levels in their order (see "Structure"), with the `pollen`, the `form` and the `moves` of each level.
2. **The workshops:** a stock for each one (for example `STOCK_OF_CHAPTER_4`, or one stock for each workshop as `CHAPTER_5_FORK` and `CHAPTER_5_FIRST` in `src/content/campaign.ts`; see "What a workshop sells"), a greeting (`WORKSHOP_GREETINGS`) and a stand (`SHOP_STANDS`).
3. **The tougher enemies:** `CHAPTER_<n>_TOUGHER` in `src/content/campaign.ts`.
4. **The forms of the scene:** `SCENE_FORMS` in `src/content/scenes.ts`, and a painter for each form in `src/render/`.
5. **The bosses:** each new boss in `CHAPTER_BOSSES` in `src/content/waves.ts` (the end boss with 5 phases), its cry (`BOSS_ROARS` in `src/audio/event-sounds.ts`), its music (`BOSS_MUSIC`) and a music variation for each workshop (`FIGHT_VARIATIONS`, both in `src/content/music.ts`).
6. **The map:** the places of the levels (`MAP_PLACES` in `src/ui/map-places.ts`) and their pictures (`LEVEL_ICONS` in `src/ui/enemy-icons.tsx`). A painted map is optional (`MAP_PICTURES` in `src/ui/map-pictures.ts`). The map music of the chapter goes into `MAP_MUSIC` in `src/content/music.ts`: the typecheck fails without it. The prompts are in `sound-library/README.md` ("The music of the maps").
7. **The texts:** the names of the levels and of the new figures, in English and German (`src/ui/texts.ts`).
8. **The tests:** the bot plays each level (`src/sim/play-chapter<n>.test.ts`). `src/content/campaign.test.ts` checks the rules of all chapters.
9. **The save game:** a new schema version only if the progress gets a new field (see "Saving").

## The tutorial (built in 31.0 to 48.0)

The tutorial is in the garden (the user decided this). It teaches the controls: move, the primary weapon, the special weapons, pollen and the drops (the gas too, until the user removed it from the campaign on 2026-12-10; see "Weapons"). It ends with a **mini boss** (the user decided this on 2026-12-02): a first, easy boss fight that teaches how a boss works. Before the mini boss comes a first workshop (the user's wish, 2026-12-04: in the tutorial, the pollen had no use). The user agreed to this order on 2026-12-03 and added the workshop on 2026-12-04. The plan had an encounter at the start: the mentor greets Seven, with 2 or 3 lines of the story. It is not built. The levels:

1. Lesson "First Wings" ("Erste Flügel"): fly to three glowing flowers, shoot aphids that do not shoot back, collect their pollen, empty the drum and see it fill again. Then a small wave of ants that do not spit. (The first plan had the drum before the pollen; the pollen comes first, so that the player collects it while it lies there.) See "The lesson".
2. Lesson "The Toolbox" ("Werkzeugkiste"): a raindrop takes a spot and a bubble gives it back, a bubble with a charge for the silk bomb against a group, then the waves with the sugar rush and the shield of dew. (Until 2026-12-10 it started with the gas against a dense swarm. Until 90.0 it had a step with the chestnut rocket, and only the sugar rush.) Then ants that spit, together with caterpillars, then fire ants.
3. Hazard level "Shower of Rain" ("Regenschauer"): giant drops fall; Seven dodges them and shoots the large drops (the user wanted the rain in the tutorial: the player meets each kind of level early). See "The shower of rain".
4. Workshop: the mechanic gives Seven one of his two special weapons and sells spots. The first upgrades come in chapter 1 (the user, 2026-12-12). See "The first workshop".
5. Boss fight: the big caterpillar, in a storm under an old tree. See "The storm of the mini boss", "The tree of the mini boss", and "The big caterpillar, the first boss" in DESIGN.md.

The map of the tutorial is painted (72.0, see "The frame of the campaign"). After the tutorial, the map shows chapter 1.

### The storm of the mini boss (built in version 42.0)

The user wanted a dark place for the mini boss (2026-12-04), and chose this idea: after the shower of rain the sun is out, and the player thinks that the danger is over. Then the storm comes back with the big caterpillar. The numbers are in `storm` in `BIG_CATERPILLAR` (`src/content/enemies.ts`). `weatherOf()` in `src/sim/weather.ts` gives the weather of each game: the shower of rain, the storm of the caterpillar, the gloom of some later bosses (the queen of the ants, the stag beetle, the wasp queen, the giant mosquito), the thunderstorm of the pond, or the sun.

- **The clouds** come in its entrance, from its start until its leaf is at its place, and are dark at its first cry. They are darker than in the shower of rain (1 is the dark of the rain): 1.3 in phase 1, 1.45 in phase 2, 1.6 in phase 3. Only the background gets darker than in the rain. The figures keep the light of the rain: they stay clear, and the shots stand out.
- **Lightning:** its first cry and each cry of rage come with a lightning and its thunder. While it fights, a lightning flashes each 7 to 11 seconds in phase 1, each 5 to 8 in phase 2 and each 2.5 to 5 in phase 3.
- **The drizzle** falls in the background, a little to the left in the wind: streaks in three depths (far ones short, faint and slow). It is only a picture: it does not hurt, and it does not look like the drops of the shower of rain. The sound of the rain (`ambRain`) follows it, with no patter.
- **After its death** the sun comes out softly: the view changes the clouds by 0.6 each second at most.
- The storm comes with the caterpillar in each place of the free play too.

### The tree of the mini boss (built in version 42.0)

The user wanted the player to see that the fight is under a tree, and that the caterpillar does not float (2026-12-04). The old tree stands just behind the top edge of the field. Its pictures are in `src/render/tree-painter.ts`, the view in `src/render/tree-view.ts`. It comes with the entrance of the caterpillar (also in the free play, but not behind the map of the campaign). Since 55.0, Seven flies to it in the arrival: the tree comes with the ground from out of the field, and nothing fades in (the user's wish, 2026-12-09; see "The entrance of a boss"). In a new try after a death, there is no arrival: the tree fades in, before the caterpillar comes. After the fight, it moves away with the flight and fades out in 1.5 seconds.

- **The roots:** thick roots come from the foot of the trunk over the top edge and run far into the lawn, with moss on their lit side and blades of grass over their edges. They lie under the plants and move with the ground.
- **The bough and the thicket:** a thick branch with leaves along the top edge, near to the camera. At the two sides, a thicket of branches, thin twigs and leaves runs down to about the middle of the field (the user's wish: the player must feel that the fight is under a tree). It is dense at the top corners and thin at its lower end, and it reaches at most about 150 units into the field. The twig of the caterpillar hangs from under it. It slides in over the top edge while the flight stops. **They are in front of the enemies** (the only part of a scene that is): the twig and the small caterpillars on their threads come from under the bough. They cover only the edges, and the shots of the enemies are in front of them.
- **The twig and the leaf of the caterpillar** are one painted picture in the style of the tree (`src/render/perch-painter.ts`): the user found the smooth 3D leaf "photoshopped" next to the painted leaves. A crooked twig of the same bark as the bough, with a side shoot and small leaves, and a large leaf with a lighter half, a light middle vein, side veins, drops of rain and the bites of the caterpillar with brown edges. The picture is a part of the figure (the shape "picture" in `src/models/model.ts`): it swings and flinches with the caterpillar, and the light of the figures falls on it.
- **The entrance** (the user's wishes, about 7 seconds the first time, and since 55.0 the arrival before it; numbers in `BIG_CATERPILLAR`, logic in `enterArena()` in `src/sim/bigcaterpillar.ts`):
  1. Seven flies to the tree in the arrival (4.5 seconds, `ARRIVAL.seconds`; before 55.0, the tree faded in for 2 seconds), and the clouds come. The caterpillar is still over the field, so high that its leaf does not show (`entryReach`). (A first version let it munch up there, with bits of its leaf that fell: the user found it strange, as nothing of it showed yet.)
  2. Its leaf comes down (1.4 seconds), faster and faster: its weight bends the twig. The leaf goes 40 units under its place and springs back, the twig swings a little, the screen shakes a little, and the twig creaks (`bossSwing`).
  3. It eats on for 1 second: it has not seen Seven.
  4. It sees Seven (0.9 seconds, the state "noticing", the motion "notice"): it stops chewing, lifts its head and stares with wide eyes, then its face turns furious with red eyes.
  5. Its cry, with a lightning. Its name card shows from its cry on (`cardTicks` of each boss).
  - **In a new try after a death** ("Play again", `again` of the round) the entrance is short: the tree fades in in 0.6 seconds, the leaf comes in 0.9 seconds, then at once the cry. No notice.
  - Nothing can hurt the caterpillar in its entrance, and it hurts nothing.
  - No click skips the entrance: the user found it short enough (2026-12-04).
- **The shadow of the crown in a lightning:** the clouds give no sharp shadow. In a lightning, the light falls through the gaps of the crown: for a moment, the player sees the dappled shadow of the whole crown, with its limbs and leaves, on the ground and on the figures. Under the tree, only 30 % of the light of a lightning reaches the whole picture; the rest falls through the gaps.

## Chapter 1 (built from version 50.0)

The ant nest (`antnest`). The user decided the place and the queen of the ants as its boss. The user started chapter 1 on 2026-12-07. After the first try, the user found it too short, with too few levels, and decided the structure: **9 levels and the boss fight with the queen**. 2 of the 9 are workshops, one of them just before the queen. The other 7 are 5 levels with waves and 2 hazard levels (levels to dodge things). This replaced the first plan of 5 levels and 2 encounters. Then it grew: the cave-in was no fun for the user, and the nuptial flight took its place (2026-12-10). The second hazard level is the honey chamber (58.0, the user's wish after a level of Chicken Invaders 3). Then came the seed cracker (59.0), and since 61.0 the chapter has two mini bosses (the user, 2026-12-10): the bullet ant comes first. The flood came for the rule "at least 3 levels before each boss" (2026-12-13). Since 65.0, a workshop with a fork comes at the start of the chapter (see "Upgrades with a choice"). Today the chapter has 16 levels, with its three bosses and four workshops. The order:

0. "The Fork" ("Die Gabelung"), a workshop with the fork of the stones, on a mound at the entrance of the nest, in the form "trails" (built in 65.0, the user's decision of 2026-12-10: the first level of a chapter is a workshop). The sister of the mechanic offers the piercing and the splitting stones. The player takes one for free and goes on only with a way. Since 66.0, it also sells all things of a workshop of the chapter (see "What a workshop sells").
1. "The Entrance" ("Der Eingang"), waves: flying ants; fire ants; flying ants with leafcutter ants; wood ants. 0.8 times the normal number, in the form "trails". (The first draft had guard ants here: the user found them wrong at the entrance.)
2. "The Tunnels" ("Die Gänge"), waves: carpenter ants; leafcutter ants with wood ants; fire ants with wood ants; flying ants with carpenter ants. 0.85 times, in the form "brookside". (The guard ants were in this level and in the later ones: the user found them no fun, 2026-12-08. They stay in the free play.)
3. The hazard level: "The Nuptial Flight" ("Der Hochzeitsflug"), swarms of winged ants in the form "meadow" (built in 57.0, see "The nuptial flight"). It took the place of the cave-in (built in 51.0, see "The cave-in").
4. The first mini boss: "The Bullet Ant" ("Die Patronenameise"), in the form "burrow": she lurks in her burrow in the floor (built as a prototype on 2026-12-10, in the campaign since 61.0; see "The bullet ant" in DESIGN.md). 978 hit points (1150 until 104.0): the first and easier mini boss.
5. Workshop 1 ("Werkstatt"), in the form "burrow", just after the bullet ant (built in 54.0, moved in 61.0; the user, 2026-12-10: a workshop comes after each mini boss; see "The workshops of the ant nest").
6. "The Storerooms" ("Die Vorratskammern"), waves: army ants; leafcutter ants with carpenter ants; fire ants with carpenter ants; flying ants, fire ants and leafcutter ants. 0.9 times, in the form "stores".
7. The second hazard level: "The Honey Chamber" ("Die Honigkammer"), honeypot ants that lay drops of honey, in the form "stores" (built in 58.0, see "The honey chamber").
8. "The Fungus Garden" ("Der Pilzgarten"), waves: kamikaze ants; carpenter ants with wood ants; trap-jaw ants; army ants, carpenter ants and flying ants. The normal number, in the form "hollow".
9. The second mini boss: "The Seed Cracker" ("Der Körnerknacker"), a major worker of the harvester ants, in the form "granary" (built in 59.0, see "The seed cracker, the mini boss of chapter 1" in DESIGN.md).
10. Workshop 2 ("Werkstatt"), in the form "granary", just after the seed cracker (new in 61.0). The sister of the mechanic: "The seed cracker is down!"
11. "The Crumbling Roof" ("Die bröckelnde Decke"), waves and falling rocks at the same time (built in 51.0, reworked in 100.1, see "The crumbling roof"): fire ants; flying ants with leafcutter ants; carpenter ants with wood ants; army ants with fire ants. 0.85 times, in the form "hollow".
12. The third hazard level: "The Flood" ("Der Wassereinbruch"), rafts of fire ants and jets of water, in the form "brookside" (built on 2026-12-13, see "The flood"). It is there because at least 3 levels lie before each boss (the user, 2026-12-12).
13. "The Brood Chambers" ("Die Brutkammern"), waves: five mixed waves, the longest level. The normal number, in the form "nursery".
14. Workshop 3 ("Werkstatt"), just before the queen, in the form "nursery" (built in 54.0).
15. "The Queen" ("Die Königin"): the boss fight, in front of her hill (the form "anthill"): the painted picture of the user, with her tunnel and the cup of an acorn on its top. Since 100.1 it is twice as large, and its edge fades into the sand (the user, 2026-12-23). Worn trails go from it down over the sand, and her court stands in a loose crowd on the floor, which drums from phase 2 on (see "Her hall, her court and the alarm" in DESIGN.md). She is a chapter boss: 5 phases. She calls each kind of ant of the waves but the guard ant: the easy kinds in phase 1, the hard kinds in phase 4 and 5 (see "Her command" in DESIGN.md). Phase 4 brings her smash (her ram and her ring in one), phase 5 her whirl of acid, and her hall trembles with the drums of her court (see "The queen of the ants, the boss of chapter 1" in DESIGN.md). Her ants drop 1.75 times as often as in the levels (`drops` of the level; the user, 2026-12-12).

Rules and numbers:

- **Long ways in** (the user's wish, 2026-12-07: waves get more varied when the ants first fly complex paths and take their places very late): many waves of chapter 1 fly in on a long way, "swoop", "spiral" or "zigzag" (see "Formations and ways in of a block" in DESIGN.md).
- **The moves of chapter 1** (the rule of variety, see "Rules of all chapters"). Chapter 1 uses each motion and the formations and ways in up to 65.0 (also the palette of 2026-12-11: checker, pillars and coil; the fountain; ripple, lanes, bounce, sweep and breathe):
  - "The Entrance": the flying ants draw a heart (`heart`) and turn in rings (`ring`, `orbit`); the wheels of the fire ants after a swoop turn and sway (the carousel); the flying ants come from the sides while the leafcutter ants fall as rain, then they dive (`dive`); the wood ants come as a double helix (`helix`), and their squads fly a figure eight.
  - "The Tunnels": the carpenter ants rise from under the bottom edge in pillars and swing (`pendulum`); the leafcutter ants drop in as a fountain while the wood ants close around Seven as the jaws of an ant (`pincer`), then they bounce from the edges (`bounce`); the fire ants and the wood ants fly by from the sides (`flyby`); the flying ants zigzag while the carpenter ants come from the sides, then they circle.
  - "The Storerooms": the army ants (no block); the leafcutter ants fly a large lying eight (`eight`) while the carpenter ants come from the corners, then they sweep from side to side, a step lower at each turn (`sweep`); the fire ants rise while the carpenter ants cross the field as a snake; the flying ants fly a loop, the fire ants come from the sides and the leafcutter ants fall as rain.
  - "The Fungus Garden": the kamikaze ants come as one ball that bursts in the middle of the field (`burst`) into their staggered rows (`checker`), and a wave runs through them (`ripple`); the carpenter ants fly a spiral while the wood ants drop in as a fountain, then they split; the trap-jaw ants (no block); the carpenter ants and the ants fly by with the army ants.
  - "The Crumbling Roof": the fire ants come as a double helix and turn in coils that get larger and smaller (`breathe`); the ants come on a spiral and the leafcutter ants as rain, then they sweep from side to side (until 100.0 they slid as in lanes, `lanes`: half of them was out of the field and did not shoot, and the user saw ants flash up for a moment); the carpenter ants zigzag while the wood ants come from the sides, then they dive; the fire ants draw a heart and sway, with the army ants.
  - "The Brood Chambers": a spiral and rain, then a figure eight; a flyby; a fountain and a snake, then sweeping; a burst, a rise and the corners, then splitting; an eight, the sides and a pincer, then swaying.
- **The low ways in** (the user, 2026-12-08: at the bottom edge, Seven was safe from all flights of the ants): the ways "swoop", "zigzag" and "loop" go along the bottom edge (`BOTTOM_PASS` in `src/sim/formations.ts`). An ant on them touches Seven also at the lowest place that he can reach. Since 2026-12-10, "rise" comes from under the bottom edge. "Spiral", "corners", "snake", "rain" and "sides" stay higher.
- **The levels get longer and harder.** Balance (the bot with the fire power 1, the "Kernspucker", the chestnut rocket and drops, 8 games of each level): with the five ways in of 2026-12-12, it won all levels 8 of 8: the entrance in 1.4 minutes, the tunnels 2.5, the storerooms 2.5, the fungus garden 1.7, the crumbling roof 3 (the lanes: the player waits for the members out of the field), the brood chambers 2.8. The lanes with the carpenter ants were too hard: in the storerooms and in the brood chambers, the bot lost a game, so the lanes moved to the crumbling roof. A test plays 3 games of each level and asks for 2 wins.
- **The queen** is good with the strength 2 to 3 (the user, 2026-12-07): the player can buy it in the workshops of chapter 1. The bot dodges worse than a player: its test gives it more than chapter 1 sells, the fire power 6 and the double barrel (since 2026-12-13, when the strength lost its second stone), but a player is better than the bot. The user checks in a real play if the strength 2 to 3 is still enough.
- **The forms of the ant nest** (`NEST_FORMS` in `src/content/scenes.ts`, `NEST_ARTS` in `src/render/nest-forms.ts`): new in 75.0 (the user, 2026-12-15: remove the old forms and make new ones, with the quality of chapters 3 to 5, and take the ideas from the painted map of chapter 1). The old forms were parts of the nest under the ground: the same corridor of earth with other colors, walls and side chambers. The new forms are the places of the painted map, seen from above in the sun, on the ground over the nest: "trails", "brookside", "meadow", "burrow", "stores", "hollow", "granary", "nursery" and "anthill". Their looks, their light and their colors are in "The forms of the ant nest" in DESIGN.md. The free play keeps its nest under the ground, as before (`src/render/antnest-painter.ts`).
- **The map:** on the painted map of chapter 1 (74.0). Along the top from the trails over the brook to the bullet ant in front of the tunnel in the right curve, back along the bottom past the store with the honey to the seed cracker at the seeds in the left curve, then through the middle: the fungus garden, the puddle of the brook, the brood, and the queen in front of the mouth of her hill.

## Chapter 2 (built in 65.0, 2026-12-13)

The forest floor (`forest`). The user let Claude decide on 2026-12-13: "Work on chapter 2. Set the priorities yourself. I trust your judgement." Thus everything here is Claude's choice. The user played it twice on 2026-12-13 and found the boss fantastic. Claude built the wishes of the user (more danger, tougher enemies, the giant centipede, "The Old Leaves" and "The Ball Rollers").

**The idea:** after the ants of chapter 1, the other insects of the game come, in the order of the danger. Nearly each level brings kinds that the player did not meet in the campaign yet (only the Leaf Road mixes known ones in a new way). The way goes from the sunny edge of the forest into the dark, to the old oak where the stag beetle lives. The three hazard levels are tributes to classic arcade games.

0. "The Fork" ("Die Gabelung"), a workshop with the fork of the barrel: a double barrel or a long barrel. Free, and the player goes on only with a way. Since 66.0, it also sells all things of a workshop of the chapter, after the choice.
1. "The Forest Edge" ("Der Waldrand"), waves: wood ants; rose chafers with flying ants; processionary caterpillars; green caterpillars with wood ants; carpenter ants with rose chafers.
2. "The Dead Wood" ("Das Totholz"), waves: rhinoceros beetles; carpenter ants with earwigs; bombardier beetles with fire ants; rhinoceros beetles with carpenter ants; bombardier beetles with earwigs and flying ants.
3. The first hazard level: "The Puffballs" ("Die Boviste"), see "The puffballs".
4. "The Leaf Road" ("Die Blattstraße"), waves: leafcutter ants with wood ants; kamikaze ants with rose chafers; processionary caterpillars with trap-jaw ants; army ants with green caterpillars; leafcutter ants with bombardier beetles and carpenter ants.
5. The mini boss: "The Giant Leafcutter" ("Die Riesen-Blattschneiderin"), on her road of leaves (a prototype of 2026-12-10, see DESIGN.md). She is the mother of the road: her ants cut the leaves of the forest.
6. Workshop 1, just after her, on a stump at the road.
7. "The Mushroom Glade" ("Die Pilzlichtung"), waves: stink bugs; mortar beetles with flying ants; green caterpillars with stink bugs (peacock caterpillars until 2026-12-21, the user's wish); mortar beetles with wood ants; stink bugs with bombardier beetles.
8. The second hazard level: "The Egg Thieves" ("Die Eierdiebe"), see "The egg thieves".
9. "The Spider Thicket" ("Das Spinnendickicht"), waves: orb weavers; glowworms with fireflies; spider mothers with green caterpillars; wasp spiders with kamikaze ants; orb weavers with fireflies.
10. The second mini boss: "The Giant Centipede" ("Der Riesen-Hundertfüßer"), see DESIGN.md. The user missed a second mini boss (2026-12-13); chapter 1 has two.
11. Workshop 2, just after it.
12. "The Old Leaves" ("Das alte Laub"), waves: earwigs with rose chafers; trap-jaw ants with carpenter ants; army ants; kamikaze ants with rose chafers; rhinoceros beetles with fire ants and stink bugs. (Until 2026-12-23, the hornets came here for the first time. The user wants no hornets in chapter 2, also not with the stag beetle: now they come first in chapter 3.)
13. The third hazard level: "The Ball Rollers" ("Die Pillenwälzer"), see "The ball rollers".
14. "The Old Oak" ("Die alte Eiche"), six waves with nearly all kinds of the chapter: the longest level.
15. Workshop 3, just before the stag beetle.
16. "The Stag Beetle" ("Der Hirschkäfer"): the boss fight.

Rules and numbers:

- **At least 3 levels before each boss:** four before the giant leafcutter, three before the giant centipede, three before the stag beetle.
- **Balance** (2026-12-13, 4 games of the bot for each level with waves, with the tougher enemies): with the weapons that a player brings (the fire power 3, piercing stones, the double barrel), the bot wins 22 of 24 games, in 1.4 to 2.5 minutes, and about 3 at the old oak. It loses 1 to 6 spots. With the fire power 4, it wins all. The first draft had one wave less in each level and fewer enemies: with a good weapon, a level was over in 50 seconds.
- **Tougher enemies** (the user, 2026-12-13: the enemies were partly too weak; the first chapter with `tougher`, see "Rules of all chapters"): in chapter 2, some kinds hold more (`CHAPTER_2_TOUGHER` in `src/content/campaign.ts`): all ants, the rhinoceros beetles and the rose chafers 1.5 times (before 2026-12-23: most ants and the chafers 1.7 times, the beetles 2 times), the spiders and the processionary caterpillars 1.5 times, the fireflies 1.2 and the glowworm females 1.5 times. The free play and chapter 1 keep the plain numbers. (The user's other wishes changed the plain numbers: the giant leafcutter has 1625 hit points, a closed glowworm 56, a processionary caterpillar 20.) The processionary caterpillars and the glowworms also got new attacks (see DESIGN.md).
- **Upgrades:** the workshops sell the next steps: the step 3 of the strength (the fire power 4, 300 pollen), the step 2 of the magazine (250) and the first extra charge (200). The player brings the steps that he did not buy in chapter 1 with him. All other things: see "What a workshop sells".
- **The forms** (`FOREST_FORMS` in `src/content/scenes.ts`): nearly each level has its own picture of the forest, as in the ant nest. Some levels share a picture: the puffballs fly over the glade of the mushrooms, the egg thieves run through the thicket of the spiders, and the old leaves and the ball rollers have the deep litter. On the whole, the forest gets darker and deeper up to the old oak. Each form has its own floor, its own light and its own things in the middle (`FOREST_ARTS` in `src/render/forest-forms.ts`, one painter file for each form). The free play keeps the forest with no form.
  - `edge`: a sunny meadow with white and blue flowers and a fallen birch; needles only at the left.
  - `deadwood`: rotten trunks and branches across the floor, bracket fungus, beetle galleries, wood dust.
  - `leafroad`: the pale road of the leafcutter ants, with lines of ants that carry leaves, and gnawed plants at small side paths.
  - `glade`: deep green moss with fairy rings and many kinds of mushrooms, seen from above, in cool mist.
  - `thicket`: blue-green dusk, thorny brambles, webs with dew at the sides, a few weak teal fungi.
  - `litter`: the deep leaf litter at night. Layers of beech and hornbeam leaves in muted brown, plum and gray, leaf skeletons, beech nuts, snail shells and a feather. Pale shafts of moonlight fall on it.
  - `oak`: huge roots, oak leaves and acorns in the red evening light.
  - `sapstump`: the arena of the stag beetle. Dark earth with sawdust and sap, and on it the stump of an oak as one large picture (`sap-stump-view.ts`). The stump comes with the ground in the arrival, and then it stays.
- **No black caterpillars** (the user, 2026-12-23): the peacock caterpillars come for the first time in chapter 3.
- **The mortar beetles are always two** (the user, 2026-12-23), also in a large wave: with three or four, there were too many rings on the ground.
- **The clocks of giant dandelions** (the user, 2026-12-23): on the forest edge and at the leaf road, giant dandelions stand at the edges. A stone that hits a clock blows its seeds into the enemies, as with the ripe sunflowers of chapter 7 (`FOREST_SEEDHEADS` in `src/content/seedheads.ts`). There are half as many of them, and a dandelion that lost its seeds stays bare. Before, sunflowers stood on the forest edge by mistake: both places have a form "edge". The user: "it is not autumn".
- **The workshops** stand on a tree stump (the mound kind "stump", `stump-stand-painter.ts`), as high and as large as the mounds of the ant nest. All colors follow the rule: nothing is pink, nothing is golden (`forest-forms.test.ts`).
- **The stag beetle:** see "The stag beetle, the boss of chapter 2" in DESIGN.md.
- **The map:** on the painted map of chapter 2 (79.0): the forest floor around the stump of a cut old oak, made from a layout sketch of Claude. Along the bottom from the meadow at the forest edge over the dead wood and the puffballs, on the leaf road to the giant leafcutter at her mound of leaves in the right curve, back along the top past the fairy ring, the eggs and the spider thicket to the giant centipede at its flat stone in the left curve, then through the leaf litter and over the roots of the oak to the stag beetle on its stump.

## Chapter 3 (built in 67.0, 2026-12-13 and 2026-12-14)

The picnic (`picnic`). The user let Claude decide again on 2026-12-13: "Leave all decisions to you again, so far you have a good hand. A variety of enemies is important, places too. Vary the attack formations and the levels." Thus everything here is Claude's choice. The user played it on 2026-12-14 (see the words of the user in "Chapter 4"), and Claude built the fixes of the user in 67.0.

**The idea:** a summer picnic from noon to dusk. The food pulls the guests that nobody invited: hover flies, house flies, fruit flies, greenbottles, harlequin ladybugs and wasps. Ants are rare here: after the blocks of chapter 1 and the crawlers of chapter 2, this is the chapter of the good fliers. The way goes over the lawn, the blankets and the food to the grill at dusk, and then into the paper nest of the wasps.

0. "The Gift" ("Das Geschenk"), a workshop on a picnic basket with the first gift of the mentor: a companion, the little firefly or the little butterfly (since 100.0; until 99.0, the fork of the drum was here).
1. "On the Lawn" ("Auf der Wiese"), waves: the hover flies as a daisy on a carousel; house flies; hover flies with rose chafers; house flies with fire ants; hover flies with the green caterpillars. 1.15 times (before 2026-12-21: 1.1).
2. "The Picnic Blanket" ("Die Picknickdecke"), waves: house flies with leafcutter ants; the fruit flies; army ants with hover flies; fruit flies with carpenter ants; house flies, hover flies and peacock caterpillars. 1.35 times.
3. The first hazard level: "The Fly Swatter" ("Die Fliegenklatsche"): a person hits at the flies, and Seven flies among them (see "The fly swatter").
4. "The Cream Cake" ("Die Sahnetorte"), waves: the greenbottles and their bombs; fruit flies with hover flies; greenbottles with house flies; kamikaze ants with rose chafers; greenbottles, fruit flies and fire ants. 1.4 times.
5. The first mini boss: "The Lord of the Flies" ("Der Herr der Fliegen"), in the form "blanket": he brings his own cake, and he eats it up. 3250 hit points.
6. Workshop 1, over the cake.
7. "The Melon" ("Die Melone"), waves: the harlequin ladybugs, the rivals of Seven; fruit flies with stink bugs; harlequins with hover flies; house flies with trap-jaw ants; harlequins with greenbottles. 1.65 times (before 2026-12-21: 1.5).
8. "At the Grill" ("Am Grill"), waves in the light of the embers: fire ants as a windmill; hornets with house flies; bombardier beetles with hover flies; harlequins with fireflies; hornets, greenbottles and wood ants. 1.5 times: a hard level.
9. The second hazard level: "Popcorn!" ("Popcorn!"): hot kernels fly out of the pan on the grill, and Seven guards the muffins (see "The popcorn"; a tribute to Missile Command).
10. The second mini boss: "The Harvestman" ("Der Weberknecht"), in the form "grill": eight giant legs, and a small body high over them. 4940 hit points.
11. Workshop 2, at the grill.
12. "The Jam Jars" ("Die Marmeladengläser"), waves: the wasps with their nests (for the first time in the campaign), the cuckoo wasps, and a block of hover flies as an hourglass that swaps its halves. 1.65 times (before 2026-12-21: 1.5).
13. The third hazard level: "The Bottle Run" ("Der Flaschenslalom"): a fast flight between tall bottles (see "The bottle run").
14. "The Paper Nest" ("Das Papiernest"), six waves with nearly all guests of the chapter: the longest level. 1.75 times (before 2026-12-21: 1.6).
15. Workshop 3, just before the queen.
16. "The Wasp Queen" ("Die Wespenkönigin"): the boss fight, a duel with 5 phases in her hall of combs (the form "comb").

Rules and numbers:

- **New enemies:** the hover fly (the base enemy of the chapter, in blocks of 40), the house fly, the fruit fly, the greenbottle, the harlequin ladybug and the cuckoo wasp. See their sections in [DESIGN.md](DESIGN.md).
- **New moves:** the levels use the four new formations (windmill, daisy, chevrons, hourglass), the four new ways in (cascade, braid, curls, carousel) and the four new motions (dart, march, swap, scatter). The test of the rule of variety asks for each of them.
- **Tougher enemies:** the known kinds have 1.8 times their life (`CHAPTER_3_TOUGHER`; 1.6 times was too weak in the play test; the user, 2026-12-23; before, 1.6 to 2.5 times). The hornets have 1.5 times (120 hit points), the bombardier beetles and the stink bugs 1.2 times, the fireflies 1.2 times and the caterpillars 2 times, and 4 times in chapter 4 (the user, 2026-12-24). The new kinds got their own life for this chapter.
- **Balance** (2026-12-14, the bot with the fire power 4, the piercing stone and the double barrel, 4 games of each level with waves): all 28 games won, in 90 to 137 seconds. The grill is the hardest level (3 to 6 of 7 spots lost). The mini bosses take about 70 and 60 seconds, the wasp queen about 115.
- **A bug that the bot found:** the last two hover flies copied the moves of Seven without an end, beside his line of fire: the wave never ended. Now the last five come one at a time, with a pause at their places (`HOVERFLY.last`).
- **The forms** (`PICNIC_FORMS` in `src/content/scenes.ts`): `lawn` (noon), `blanket`, `cake`, `melon`, `grill` (dusk, with sparks), `jars` (the blue evening), `paper` (in the nest) and `comb` (the arena of the queen). The free play keeps the picnic with no form.
- **The workshops** stand on a closed picnic basket (the stand "basket"). They sell the step 4 of the strength (the fire power 5, 400 pollen), the step 3 of the magazine (350), the second extra charge (300), the second place for a talisman (250), the snowberries (a new special weapon, 120) and the steps of the two forks. Two new talismans came with this chapter: the maple seed and the nettle. Each workshop of the game can deal them (see "What a workshop sells"). The details are in "The things of the workshops of chapter 3" in DESIGN.md.
- **The music:** three pieces for the levels (the picnic, the dusk after the first workshop, the wasps after the second), and one for each boss.
- **The map:** on the painted map of chapter 3 (81.0): the picnic on the lawn, made from a layout sketch of Claude. Along the bottom from the basket on the lawn over the quilt with the fly swatter and the cream cake to the Lord of the Flies at the plates in the left curve, back along the top past the melon, the grill and the pan of popcorn to the harvestman on a second grill in the right curve, then through the middle past the jam jars and the bottles, along a low branch to the wasp queen in her hanging nest.

## Chapter 4 (built in 68.0, 2026-12-14)

The pond (`pond`). The user after chapter 3: "Das ist das abwechslungsreichste Kapitel bisher" ("the chapter with the most variety so far"), "that is why it is so much fun". Thus variety stays the first goal. The boss is the user's choice. The other things are Claude's choice. The user played the chapter on 2026-12-14 (see the words of the user in "Chapter 5"), and Claude built the wishes of the user (for example fewer damselflies, diving beetles and water scorpions, and the overview of all upgrades).

**The idea:** the surface of the water. Until now, all enemies were over the ground. Here, they are over the water, on it and under it. An enemy under the water is a dark shade: no shot reaches it, and it does not hurt Seven. Rings and bubbles on the surface warn him before it comes up. The day passes from the misty morning over a hot noon, a thunderstorm and a red evening to the black water at night.

0. "The Fork" ("Die Gabelung"), a workshop on a raft of bark with the fork of the attachment: a fan or a sight (until 92.0, a crank was in the place of the sight). It goes on top of the barrel and does not replace it. (Until 102.0, the fork of the coating was here. The user swapped the two on 2026-12-24.)
1. "The Misty Shore" ("Das neblige Ufer"), waves in the form `mist`: whirligig beetles; a water lily of hover flies that skip over the water; water striders; whirligig beetles with fire ants out of the water; water striders with mosquitoes. 1.7 times (before 2026-12-21: 1.4).
2. "In the Reeds" ("Im Schilf"), waves in `reeds`: damselflies, alone, with whirligig beetles and with hover flies; between them leafcutter ants with mosquitoes, and a fish of carpenter ants. 1.7 times (before 2026-12-21: 1.4).
3. The first hazard level: "Don't Move!" ("Nicht bewegen!"): a frog sees only what moves (`lilies`). See "The two hazards of the pond" in DESIGN.md.
4. "The Water Lilies" ("Die Seerosen"), waves in `lilies`: diving beetles, alone, with mosquitoes and with leafcutter ants; a paper boat of hover flies in a whirlpool; harlequins with fruit flies; since 2026-12-21 a sixth wave of mosquitoes with fruit flies (the level was the shortest one). 1 time: each diving beetle is a hard enemy.
5. The first mini boss: "The Emperor Dragonfly" ("Die Königslibelle"), in `lilies`: first a larva in the water, then a hunter that aims at the place where Seven will be.
6. Workshop 1.
7. "Before the Storm" ("Vor dem Gewitter"), waves in `storm`: ants as a windmill in a whirlpool; hornets with whirligig beetles; wood ants and ants; damselflies with diving beetles; hornets with fire ants. 1.6 times (1.9 until 102.0; before 2026-12-21: 1.5).
8. The second hazard level: "The Thunderstorm" ("Das Gewitter"): the lightning jumps from cattail to cattail. See "The two hazards of the pond" in DESIGN.md.
9. "The Wild Brook" ("Der wilde Bach"), waves in `brook`: water scorpions between drifting leaves, alone, with mosquitoes and with whirligig beetles; leafcutter ants with water striders; carpenter ants with bombardier beetles. 1.8 times (1.9 until 102.0; before 2026-12-21: 1.5).
10. The second mini boss: "The Master Builder" ("Der Baumeister"), in `brook`: a giant caddisfly larva in a case of stones, shells and sticks. 6600 hit points.
11. Workshop 2.
12. "The Dance of a Day" ("Der Tanz für einen Tag"), waves in `dusk`: mayflies, alone, with hover flies and with the green caterpillars; fireflies with damselflies; cuckoo wasps with water striders. 1.7 times (before 2026-12-21: 1.35).
13. The third hazard level: "The Water Pearl" ("Die Wasserperle"), in `dusk`: a pearl of water bounces off the back of Seven and breaks the water plants; a tribute to Breakout and Arkanoid. See "The water pearl, the third hazard of chapter 4" in DESIGN.md.
14. "The Black Water" ("Das schwarze Wasser"), six waves with nearly all guests of the chapter, in `swamp`: the longest level. 1.3 times.
15. Workshop 3.
16. "The Giant Mosquito" ("Die Riesenmücke"): the boss fight with 5 phases, in `mirror`.

Rules and numbers:

- **New enemies:** the whirligig beetle, the water strider in its new form, the diving beetle, the water scorpion, the damselfly and the mayfly. See their sections in [DESIGN.md](DESIGN.md).
- **New moves:** the blocks move as water and as the things on it: the formations `lily`, `fish` and `paperboat`, the ways in `surface`, `skipping` and `whirlpool`, the motions `ringwave`, `tide` and `current`. The test of the rule of variety asks for each of them.
- **Tougher enemies:** the known kinds have up to 2.9 times their life (`CHAPTER_4_TOUGHER`). The new kinds got their own life for this chapter.
- **Balance** (2026-12-14, the bot): with the fire power 4 to 5, two or three steps of the stones and a coating, it won 78 of 84 games of the levels with waves, in 85 to 172 seconds. It won all games with the bosses and the hazard levels. The Emperor Dragonfly takes about 95 seconds, the Master Builder about 65 and the giant mosquito about 170. The first draft had six diving beetles in a wave: the bot lost all games.
- **The workshops** stand on a raft of sticks and bark (the stand "raft"). They sell the step 5 of the strength (the fire power 6, 500 pollen), the step 4 of the magazine (450), the touch-me-not (a new special weapon, 120) and the steps of three forks. Two new talismans came with this chapter: the river pearl and the diving bell. See "What a workshop sells" and "The things of the workshops of chapter 4" in DESIGN.md.
- **The music:** three pieces for the levels, and one for each boss.
- **The map:** on the painted map of chapter 4 (82.0): the pond, made from a layout sketch of Claude. Along the top from the raft at the misty shore past the reeds, the frog on its pad and the water lilies to the Emperor Dragonfly at its reed with the empty larval skin in the left curve, back along the bottom past the storm cattails to the wild brook and the Master Builder at the caddis case in the right curve, then through the middle past the lotus with the water pearl, the duckweed and the dead tree to the giant mosquito at the dark, still pool.

## Chapter 5 (built in 69.0, 2026-12-14)

The vaulted cellar (`cellar`). The user after chapter 4: "Die Level machen brutal Spaß". The user started this chapter on 2026-12-14 ("Ich bin gespannt!") and decided nothing in it: everything here is Claude's choice. The user played it on 2026-12-14, and Claude built the wishes of the user (for example the first special weapon as a choice, the running mousetraps, the mat "Basics" in the workshops, and the show of each bonus on the screen "Level cleared").

**The idea:** light and dark. The floor is full of creatures that hate the light, and the air is full of some that love it. **The lamps are a tool of the player:** a stone that hits a lamp makes it flare up for some seconds. The flare draws the moths into one place and drives the cockroaches and the silverfish out of it. The dark never hides Seven, the shots or a warning. An enemy in the dark is a dark figure with shining eyes. The way goes down: from the last daylight at the stairs, past the stores, the wine, the coal and the boiler, to the old vault under the house.

0. "The Fork" ("Die Gabelung"), a workshop with the fork of the coating: chili (the enemies burn) or resin (they stick and are slow; no damage since 103.0). The coating goes on top of the piercing or the splitting stones and does not replace them (the user's idea, 2026-12-14). (Until 102.0, the fork of the attachment was here.)
1. "Down the Stairs" ("Die Kellertreppe"), waves in the form `stairs`, with the first lamps: woodlice; hover flies; woodlice with flying ants; fruit flies with leafcutter ants; woodlice. 1.05 times.
2. "The Pantry" ("Die Vorratskammer"), waves in `pantry`, the meal moths in the light: meal moths; leafcutter ants; meal moths with fruit flies; house flies with woodlice; meal moths with hover flies. 1.7 times.
3. The first hazard level: "The Mousetraps" ("Die Mausefallen"), in `pantry`: the floor runs, and each trap that Seven shoots flies at the crickets and sets off the next ones. At the end, he leads the paw of the mouse onto a giant trap. See "The two hazards of the cellar" in DESIGN.md.
4. "The Wine Cellar" ("Der Weinkeller"), waves in `wine`: silverfish; mosquitoes; cellar spiders; silverfish with meal moths; cellar spiders with silverfish. 1.3 times.
5. The first mini boss: "The Deathwatch" ("Die Totenuhr"), in `wine`: a deathwatch beetle in an old barrel that fights as a clock.
6. Workshop 1.
7. "The Coal Cellar" ("Der Kohlenkeller"), waves in `coal`: cockroaches; fire ants; cockroaches with flying ants; woodlice with carpenter ants; cockroaches with woodlice. 0.85 times.
8. The second hazard level: "The Coal Chute" ("Die Kohlenrutsche"), in `coal`: big lumps break into small ones; a tribute to Asteroids. See "The coal chute, the second hazard of chapter 5" in DESIGN.md.
9. "The Boiler" ("Der Heizkessel"), waves in `boiler`, the millipedes on the hot pipes: millipedes; fireflies; millipedes with hover flies; fire ants with cockroaches; millipedes with fireflies. 0.8 times.
10. The second mini boss: "The Cockroach King" ("Der Schabenkönig"), in `boiler`: he loses his head, and both parts go on.
11. Workshop 2.
12. "The Old Drain" ("Der alte Abfluss"), waves in `drain`, the wet guests of the cellar: silverfish with malaria mosquitoes; greenbottles; cellar spiders with cockroaches; mosquitoes with house flies; millipedes with silverfish. 1.15 times.
13. The third hazard level: "Candlelight" ("Kerzenlicht"), in `vault`: Seven keeps the candles burning. See "The two hazards of the cellar" in DESIGN.md.
14. "The Old Vault" ("Das alte Gewölbe"), six waves in `vault` with nearly all guests of the chapter: the longest level. 1.15 times.
15. Workshop 3.
16. "The Iron Woodlouse" ("Die Eiserne Assel"): the boss fight with 5 phases, in `well`, on the round cover of the old well.

Rules and numbers:

- **New enemies:** the woodlouse, the cockroach, the cellar spider, the millipede, the meal moth and the silverfish. The house cricket and the death's-head hawkmoth come only in their hazard levels. See their sections in [DESIGN.md](DESIGN.md).
- **The lamps** are in each level (`src/sim/lamps.ts`). They hang at other places in each form of the cellar. The Cockroach King has a lamp of his own, with a switch.
- **Tougher enemies:** the known kinds have 10 % more life than in the chapters before since 103.0 (`KNOWN_LIFE`; the user, 2026-12-24; in 102.0, the life of chapter 4; before, up to 5.1 times their life). The new kinds of the cellar got their own life for this chapter, and 1.4 times that (1.5 times until 102.0). (Since 89.2, all enemies of the chapter are 1.5 times as tough: the fan and the crank got weaker, and with 1.6 times the bot lost 3.3 to 3.5 spots in a level with the start gear, before 3.0. With 1.5 times: 3.1 with the start gear and 2.25 to 2.5 with the end gear, as before. From 77.1 to 89.1, all enemies of the chapter were 1.6 times as tough: the user, 2026-12-16, found the chapter still too easy, and 1.3 times was not enough. Claude recommended tougher enemies, not weaker upgrades: the upgrades must feel strong, and a change of an upgrade also changes chapters 1 to 4. The known kinds had up to 3.4 times their life before. The bosses and the egg clusters stay as they were.)
- **Balance** (2026-12-14, the bot): with the fire power 6, the third steps of the stones and the barrel, and the fan, it won all games of all 13 levels with a fight. The levels with waves take 60 to 110 seconds, the hazard levels 60 to 87, the Deathwatch about 75, the Cockroach King about 55 and the Iron Woodlouse about 100. With a weaker gun (the fire power 5, the second steps), it won too, in 70 to 150 seconds.
- **A bug that the bot found:** a cockroach that got behind Seven stayed there for minutes: no stone reached it, and it did not attack. Now it runs out of the bottom and comes in again over him.
- **The workshops** stand on the head of a large wine barrel (the stand "barrel"). Each of the four workshops has something new: the coating, the champagne cork (a new special weapon, 130) and a new talisman (the rubber ring). The strength and the magazine have no new step. See "What a workshop sells" and "The things of the workshops of chapter 5" in DESIGN.md.
- **The music:** three pieces for the levels (the cellar, the coal after the first workshop, the vault after the second), and one for each boss.
- **The map:** on the painted map of chapter 5 (85.0): the vaulted cellar as one large hall without its roof, made from a layout sketch of Claude. The way goes down: along the top from the stairs in the daylight past the pantry with the mousetraps to the wine cellar and the Deathwatch at its old barrel in the right curve, back through the middle past the coal and the chute to the boiler and the Cockroach King in the left curve, then along the bottom past the old drain and the candles of the old vault to the Iron Woodlouse on the edge of the old well.

## Chapter 6 (built in 91.0, 2026-12-21 and 2026-12-22)

The greenhouse (`greenhouse`). The user on 2026-12-21: "Dann Zeit für chapter 6. Überspring aber erstmal die Gabelung, den Rest darfst du machen." Everything here is Claude's choice. It has no fork. From 100.0 to 103.0, it had a gift, the double holster. Its gift is open now (the user, 2026-12-26: "dann teste ich und komme darauf zurück").

**The idea: the plants fight back.** The greenhouse is full of plants that eat insects or defend themselves. **The Venus flytraps are a tool of the player:** they stand in pots at the edges of most levels. A stone that hits the open trap makes it snap shut: it catches each enemy in its jaws. Then it needs some seconds to open again. Thus the player leads the enemies over a trap and shoots it at the right moment. Seven must not fly over an open trap (100.0; the user, 2026-12-23: "Wenn aber jetzt meine Figur über eine fleischfressende Pflanze fliegt, soll sie auch zuklappen und eventuell Schaden verursachen"): it trembles for 0.5 seconds (`touchSeconds`), a mark shows where it bites, and then it snaps. If he is still there, he loses a spot. The enemies in its jaws die too, thus he can also set a trap off in this way. A trap that a stone sets off never hurts him. The way goes from the cool potting bench in the morning, through the tomatoes, the orchids, the cacti and the palm house, to the bench of the carnivorous plants and the glass dome in the middle of the greenhouse, where the mantis waits.

0. A workshop in the form `potting`. From 100.0 to 103.0, the mentor gave the double holster here. The user wants to choose another gift later (2026-12-26).
1. "The Seed Trays" ("Die Anzuchtschalen"), waves in `potting`: the fungus gnats rise out of the soil of the trays. Fungus gnats; flying ants; fungus gnats with fire ants; leafcutter ants with fungus gnats; fungus gnats with hover flies. 1.4 times.
2. "The Tomato House" ("Das Tomatenhaus"), waves in `tomatoes`: the potato beetles play volleyball with a tomato. Potato beetles; fire ants; potato beetles with fungus gnats; potato beetles with carpenter ants; mosquitoes with potato beetles. 1.7 times.
3. The first hazard level: "Pest Control" ("Schädlingsbekämpfung"), in `tomatoes`: Seven himself carries the sprayer of the gardener. A gassed pest gets sick, bursts, and makes its neighbors sick: a chain through the whole crowd. Cans of gas float down. New in 104.0 (the user, 2026-12-26: the first version was no fun): before, the gardener sprayed, and Seven led the pests into the clouds.
4. "The Orchid House" ("Das Orchideenhaus"), waves in `orchids`: the froghoppers and their foam. Froghoppers; hover flies; froghoppers with potato beetles; wood ants with froghoppers; froghoppers with fungus gnats. 1.25 times.
5. The first mini boss: "The Walking Leaf" ("Das Wandelnde Blatt"), in `orchids`: a giant leaf insect that hides among the leaves that fall.
6. Workshop 1.
7. "The Cactus House" ("Das Kakteenhaus"), waves in `cacti`: the mealybugs in their wax wool. Mealybugs; froghoppers; mealybugs with fungus gnats; fire ants with potato beetles; mealybugs with froghoppers. 1.15 times.
8. The second hazard level: "Midday Heat" ("Mittagshitze"), in `cacti`: the drops on the glass of the roof focus the sun. Burning spots move over the field: they burn the enemies that fly through them, and they hurt Seven. The guests are ants, hover flies and the mealybugs with their ants.
9. "The Palm House" ("Das Palmenhaus"), waves in `palmhouse`: the owl butterflies with the eyes on their wings. Owl butterflies; leafcutter ants; owl butterflies with potato beetles; mealybugs with owl butterflies; owl butterflies with froghoppers. 0.75 times.
10. The second mini boss: "The Atlas Moth" ("Der Atlasspinner"), in `palmhouse`: a giant moth whose wing tips look like the heads of snakes.
11. Workshop 2.
12. "The Bog Bench" ("Das Moorbeet"), waves in `carnivores`, among the pitcher plants and the sundews. Fungus gnats with potato beetles; kamikaze ants; froghoppers with mealybugs; owl butterflies; mealybugs with fire ants. The normal number.
13. The third hazard level: "Feeding Time" ("Fütterungszeit"), in `carnivores`: large flytraps at the sides and at the top (the bottom stays free for Seven), and swarms that Seven feeds to them. These traps are hungry: they bite by themselves, and a bite can hurt Seven.
14. "The Jungle" ("Der Dschungel"), six waves in `carnivores` with nearly all guests of the chapter: the longest level. Owl butterflies with fungus gnats; flying ants; froghoppers with potato beetles; mealybugs with hover flies; owl butterflies with froghoppers; mealybugs, owl butterflies and fungus gnats. 0.7 times.
15. Workshop 3, in `dome`.
16. "The Praying Mantis" ("Die Gottesanbeterin"): the boss fight with 5 phases, in `dome`, on the crown of a large plant under the glass dome. She hides as a stem and strikes fast. She never holds Seven.

Rules and numbers:

- **New enemies:** the fungus gnat (it comes from below, out of the pots), the potato beetle (since 104.0 in the place of the whitefly: teams of three that pass a tomato and smash it at Seven), the froghopper (it jumps far, and it leaves a ball of foam that stops stones), the mealybug (its wax wool takes the first hits; it does not fly, so ants carry it) and the owl butterfly (it opens its wings to show two large eyes and shoots; open, it takes more damage). See their sections in [DESIGN.md](DESIGN.md).
- **The flytraps** are in each level of the chapter, at other places in each form (`GREENHOUSE_FLYTRAPS` in `src/content/flytraps.ts`, `wavesOfLevel()` gives them to the waves). The bosses have none.
- **The map** has no painted picture yet: the path is the snake of chapter 5, which has the same order of levels. New signs: the poison, the heat, the bog bench (a pitcher plant), the feeding time (an open flytrap) and the jungle (eyes between large leaves).
- **Tougher enemies:** the nine known kinds in its waves have 10 % more life than before since 104.0 (`KNOWN_LIFE_FROM_6`; the user, 2026-12-26), and keep it in the later chapters. Seven comes with the end gear of chapter 5. The chapter is harder through more danger, not only through hit points (see "The difficulty rises like a saw").
- **The workshops** stand on a large clay pot (the stand "pot"). They sell the third place for a talisman, the bark doll (a special weapon, 130), the talismans of chapter 6, the fifth step of the magazine (550, after the Walking Leaf) and the fire power 7 (600, after the Atlas Moth).
- **The music** reuses pieces of the library (the user, 2026-12-21: few credits are left for music): the greenhouse piece for the levels, its second take after the first workshop, the second take of the pond piece after the second workshop, the old piece of the giant centipede for the Walking Leaf, the alarm of the ant nest for the Atlas Moth, the western title for the mantis (a duel), and the calm title for the map.

## Chapter 7 (built in 99.0, 2026-12-22)

The sunflower field (`sunflowers`). The user on 2026-12-22: "Starte mit Kapitel 7. Top dich komplett aus. Sei kreativ." And: ""Gabelung" erstmal weglassen. Vielleicht auch mal ein Level, bei dem die Gegner von rechts kommen und Seven links ist? So hat es Chicken Invaders auch mal gemacht. Ansonsten bist du frei." Everything else here is Claude's choice. Since 100.0, the chapter has the fork of the drum, which was in chapter 3 before.

**The idea: harvest time.** The field is ripe, and all want its seeds: the locusts come with the wind, and the machines come too. **The ripe sunflowers are a tool of the player:** heavy ripe heads stand at the edges of most levels. A stone that hits a ripe head shakes it: it throws a fan of seeds into the field, and the seeds hit the enemies. Then the head is empty and gets ripe again after some seconds. A ripe head never hurts Seven. The day passes with the levels: from the dew of the morning at the edge of the field to the last light of the evening on the largest flower.

0. "The Fork" ("Die Gabelung"), a workshop in the form `edge`, with the fork of the drum: a drum that gets stones back from a kill ("refill"), or a drum with a strong last stone ("finale").
1. "Morning Dew" ("Morgentau"), waves in `edge`: the first locusts. Locusts; hover flies; locusts with ants; caterpillars with hover flies; locusts with kamikaze ants. 1.4 times the normal number.
2. "The Long Rows" ("Die langen Reihen"), waves in `rows`: the click beetles. Click beetles; fire ants; click beetles with hover flies; locusts with carpenter ants; click beetles with ants. 1.2 times.
3. The first hazard level: "The Harvester" ("Der Mähdrescher"), in `rows`: a combine harvester drives through the field. Seven flees from its reel and jams its gears with stones, then he flies over the machine and breaks its fuses.
4. "The Blossoms" ("Die großen Blüten"), waves in `blossoms`: the crab spiders on the petals. Crab spiders; hover flies; crab spiders with locusts; wood ants with click beetles; crab spiders with kamikaze ants. The normal number.
5. The first mini boss: "The Diva" ("Die Diva"), in `blossoms`: a giant cicada. She sings, and her song is her weapon.
6. Workshop 1.
7. "Crosswind" ("Seitenwind"), waves in `gale`: **the level from the side.** Seven is at the left and flies to the right, and the enemies come with the wind from the right. Six waves: hover flies; locusts; kamikaze ants; locusts with damselflies; wood ants; hornets with mosquitoes. 1.7 times.
8. The second hazard level: "The Pinwheel" ("Das Windrad"), in `wildflowers`: a large toy pinwheel turns in the middle of the field. Seven drives it with his stones, and its sails mow the enemies.
9. "The Poppy Strip" ("Der Mohnstreifen"), waves in `wildflowers`: the robber flies aim at the place where Seven will be. Robber flies; leafcutter ants with click beetles; robber flies with crab spiders; locusts with fire ants; robber flies with hover flies. 1.2 times.
10. The second mini boss: "The Black Biker" ("Der Schwarze Brummer"), in `wildflowers`: a giant carpenter bee, black with violet wings, that rides like a heavy motorbike.
11. Workshop 2.
12. "The Stubble Field" ("Das Stoppelfeld"), waves in `stubble`: the cicadas on their stalks. Cicadas; ants; cicadas with click beetles; robber flies with locusts; cicadas with fire ants. 0.9 times.
13. The third hazard level: "Rolling Bales" ("Rollende Ballen"), in `gale`, from the side again: the storm rolls bales of straw toward Seven.
14. "The Scarecrow" ("Die Vogelscheuche"), six waves in `scarecrow` with nearly all guests of the chapter: the longest level. Locusts with robber flies; carpenter ants; crab spiders with click beetles; cicadas with mosquitoes; click beetles with hover flies; locusts, cicadas and robber flies. 0.85 times.
15. Workshop 3, in `sunset`.
16. "The Green Knight" ("Der Grüne Ritter"): the boss fight with 5 phases, in `sunset`: a giant great green bush-cricket ("Grünes Heupferd") with a head like the armor of a horse, antennae like lances and a sword at its tail.

Rules and numbers:

- **New enemies:** the locust (a flock is a river that flows over the field), the click beetle (it dives with its hard back in front, then it lies on its back for a moment), the crab spider (it has the color of its petal), the robber fly (it aims ahead of Seven) and the cicada (its song comes in rings with gaps). See their sections in [DESIGN.md](DESIGN.md).
- **The ripe heads** are in the levels with waves, at other places in each form (`SUNFLOWER_SEEDHEADS` in `src/content/seedheads.ts`). The bosses, the hazard levels and the levels from the side have none.
- **The level from the side:** `view: "side"` of a level with waves, and always for the hazard `bales`. See "The level from the side" in DESIGN.md: only some kinds of enemies can come there.
- **The map** has no painted picture yet: the path is the snake of chapter 6, mirrored. Its sides alternate with each chapter.
- **Tougher enemies:** the known kinds keep their life of the chapters before (`KNOWN_LIFE`, since 102.0). The new kinds have their own hit points for this chapter.
- **The workshops** stand on a giant sunflower (the stand "flower"). They sell two new special weapons: the whirl spring from the first workshop on (140), and the air vortex after the Diva (200), the strongest one. With eight special weapons, their page of the workshop has two rows of four, and so has the gear. The drum has all its steps here, from the fork on. No other way and no upgrade has a new step.
- **The music** reuses pieces of the library (the user, 2026-12-22: "musik erstellen erstmal nicht, nimm bestehende"): the sunflower piece until the first workshop, its second take after it, an autumn piece after the second workshop, titles in the style of the 80s and of rock for the Diva and the Black Biker, and an old take of the stag beetle for the Green Knight. The sounds are new: see `sound-library/README.md`.

## Chapter 8 (built in 101.0, 2026-12-23)

The cave (`cave`). The user on 2026-12-23: "mache Kapitel 8 und 9 komplett fertig", with new enemies, bosses and "viel Kreativität". No new music. The giant spider is the user's choice, and so are the cocoons that release spiderlings. Everything else here is Claude's choice.

**The idea: listen in the dark.** The way goes from the daylight at the mouth down into the dark. The cave is full of silk, sound and hidden things. Each part of the chapter uses one of them: a boss that is blind and hears the shots, a bat that sees with its cry, a web that trembles before the spider comes.

**The cocoons are the tool of the player:** cocoons of silk hang at the edges of the levels with waves. Each one moves and shows in its own way what is in it. A cocoon with a warm light holds a caught firefly: stones free it, and as thanks it flies into the crowd and bursts in sparks of light that hurt only the enemies. A cocoon with dark legs in it releases spiderlings. Thus the player looks first, then shoots.

0. "The Fork" ("Die Gabelung"), a workshop in the form `mouth`, with the fork of the trigger: "Rapid Fire" ("Dauerfeuer"), the longer he fires the faster it gets, or "Drawn Shot" ("Spannschuss"), after a short rest the first stone is a big one.
1. "The Mouth of the Cave" ("Der Höhleneingang"), waves in `mouth`: the springtails.
2. "The Dripstones" ("Die Tropfsteine"), waves in `dripstones`: the cave crickets.
3. The first hazard level: "The Dripstone Organ" ("Die Tropfsteinorgel"), in `dripstones`: the player plays the pipes of an organ of stone with his shots, and each tone blows the enemies out of its column.
4. "The Crystal Hall" ("Die Kristallhalle"), waves in `crystals`: the whip spiders.
5. The first mini boss: "The Blind Watchman" ("Der blinde Wächter"), in `crystals`: a giant blind cave beetle. He sees nothing. He hears the shots, and he hears the crystals ring.
6. Workshop 1.
7. "The Silk Gallery" ("Die Seidengalerie"), waves in `silk`: the spitting spiders.
8. The second hazard level: "The Glowing Curtain" ("Der leuchtende Vorhang"), in `glowthreads`: threads with drops of glue hang as curtains across the way. The larvae that hold them glow.
9. "The Trapdoors" ("Die Falltüren"), waves in `burrows`: the trapdoor spiders.
10. The second mini boss: "The Count" ("Der Graf"), in `roost`: a bat, wrapped in its wings as in a cape. It sees with rings of sound.
11. Workshop 2.
12. "The Black Lake" ("Der schwarze See"), waves in `lake`.
13. The third hazard level: "The Echo" ("Das Echo"), in `lake`: it is dark. Each stone that hits something makes a ring of light, and only the rings show what is there.
14. "The Larder" ("Die Speisekammer"), waves in `larder`, with nearly all guests of the chapter: the longest level.
15. Workshop 3, in `lair`.
16. "The Great Weaver" ("Die Große Weberin"): the boss fight with 5 phases, in `lair`: a giant spider in the middle of her great web.

Rules and numbers:

- **New enemies:** the springtail (it flips through the air in crowds), the cave cricket, the whip spider, the spitting spider (it throws glue) and the trapdoor spider (it waits under a lid). See their sections in [DESIGN.md](DESIGN.md).
- **The map** has no painted picture yet: the path is the snake of the chapters before.
- **Tougher enemies:** the known kinds keep their life of the chapters before (`KNOWN_LIFE`, since 102.0). The part has no `toughness`: its numbers are for the fire power of today (since 100.2). The new kinds and the bosses have their own hit points for this chapter. Two bosses have a factor on top: the Count 1.35 and the Great Weaver 1.2.
- **The companion on the map** (the user, 2026-12-23): the little firefly or butterfly flies beside the mini Seven on the map, in each chapter after its gift.
- **The workshops** stand at an open geode (the stand "geode"). They sell all that the workshops of chapter 7 sell, and the steps of the trigger (280 and 400 pollen). There is no new special weapon.
- **The music** is old: takes of the library that no place played until now (see `sound-library/README.md`). The sounds are new.
- **Measured with the bot** (2026-12-23, 6 games of each level with waves and 5 of each boss, with the gear of the end of chapter 7 and the trigger): it won 4 to 6 of 6 games in each level. The Larder was too hard: with 0.55 times the enemies it won 5 of 10 games, with 0.4 times (now) 10 of 10. It won all fights with the bosses: the Watchman in 87 to 92 seconds, the Count in about 80 to 110 and the Great Weaver in 113 to 164 seconds, with 2 to 7 spots left. The user has not played the chapter yet.

## Chapter 9 (built in 101.0, 2026-12-23)

The autumn garden (`autumn`). The user on 2026-12-23: "mache Kapitel 8 und 9 komplett fertig", with new enemies, bosses and "viel Kreativität". No new music. The gift of the chapter is still open (the user), so the first level is a plain workshop. Everything else here is Claude's choice.

**The idea: the last feast before the frost.** All animals eat and collect as if there were no tomorrow. The way goes from a golden day in October through the fog and the storm to the first night with frost. The bosses are no longer only insects: the large animals of the garden are hungry too.

**The chestnut husks are the tool of the player:** green, spiny husks hang on twigs at the edges of the levels with waves. Stones crack a husk. Then a shiny chestnut shoots out and bounces through the crowd as in a pinball machine. It hurts only the enemies. A stone on a rolling chestnut gives it a new push. New husks come with the ground.

0. A plain workshop in `orchard`. (Later the gift of the chapter.)
1. "Windfall" ("Fallobst"), waves in `orchard`: the red admirals, drunk from the old fruit. They reel, and so do their shots.
2. "Under the Oak" ("Unter der Eiche"), waves in `oak`: the acorn weevils. They stick their long snout into the ground and spin around it.
3. The first hazard level: "Chestnut Rain" ("Kastanienregen"), in `chestnuts`: the wind shakes the tree. Shades grow, husks and acorns fall. The player shoots them away in the air, into the enemies.
4. "The Ivy Wall" ("Die Efeumauer"), waves in `ivy`: the ivy bees. They hold on to each other in a rolling ball.
5. The first mini boss: "The Drillmaster" ("Der Bohrmeister"), in `woodpile`: a giant wood wasp. It drills into the logs and comes out in another place.
6. Workshop 1.
7. "The Pumpkin Patch" ("Das Kürbisbeet"), waves in `pumpkins`: the crane flies. They throw off their legs, and the legs twitch on.
8. The second hazard level: "The Kite" ("Der Drachen"), in `meadow`: a kite dances over the meadow in the storm. The player steers it with his stones, and its long tail sweeps the enemies out of the field.
9. "Morning Fog" ("Morgennebel"), waves in `fog`, with a mix of the guests.
10. The second mini boss: "The Fog Crow" ("Die Nebelkrähe"), in `fog`: a hooded crow. Her shade comes first, then her beak. She collects shiny things and throws them.
11. Workshop 2.
12. "A Cold Night" ("Eine kalte Nacht"), waves in `frost`: the winter moths. Their dust freezes to stars of ice.
13. The third hazard level: "The First Frost" ("Der erste Frost"), in `frost`: ice grows from the edges into the field. Stones break it. Enemies in the ice burst into shards that hit the others.
14. "The Last Feast" ("Das letzte Festmahl"), waves in `feast`, with nearly all guests of the chapter: the longest level.
15. Workshop 3, in `leafpile`.
16. "The Thorn King" ("Der Stachelkönig"): the boss fight with 5 phases, in `leafpile`: a giant hedgehog. He sleeps under the leaves, and he wakes up in a bad mood.

Rules and numbers:

- **New enemies:** the red admiral, the acorn weevil, the ivy bee, the crane fly and the winter moth. See their sections in [DESIGN.md](DESIGN.md).
- **The map** has no painted picture yet: the path is the snake of the chapters before.
- **Tougher enemies:** the known kinds keep their life of the chapters before (`KNOWN_LIFE`, since 102.0). The part has no `toughness`, as chapter 8.
- **The workshops** stand in a pumpkin (the stand "pumpkin"). They sell the same as in chapter 8 (`STOCK_OF_CHAPTER_9`): a player who has all things finds nothing new. The gift of the chapter is open.
- **The music** is old, as in chapter 8. The sounds are new.
- **Measured with the bot** (2026-12-23, as in chapter 8): it won 4 to 6 of 6 games in each level. The hardest one is the Last Feast (4 of 6). It won all fights with the bosses: the Drillmaster in 81 to 102 seconds, the Fog Crow in 82 to 100 and the Thorn King in 141 to 157 seconds, with 3 to 7 spots left. The user has not played the chapter yet.

## The difficulty (built in version 105.0)

The user's wish (2026-12-26): three grades, a choice in the settings ("Difficulty of the campaign", "Schwierigkeit der Kampagne"). "Normal" is the default. The player can change it at any time: it counts from the next level. The rules are in `src/content/difficulties.ts`. The enemies are the same in all grades.

| Grade             | Spots at the start of a level                                    | Prices in the workshop    | Drops          |
| ----------------- | ---------------------------------------------------------------- | ------------------------- | -------------- |
| Easy ("Leicht")   | All 7. No workshop sells spots                                   | Half, in whole grains, up | Twice as often |
| Normal ("Normal") | The ones that he has left, at least 3 (`LEAST_SPOTS`)            | As in this document       | As in "Drops"  |
| Hard ("Schwer")   | The ones that he has left, also only 1. He can buy more, as ever | As on normal              | As on normal   |

On easy, a won level starts again without a question: he cannot lose spots for the next level. All other numbers in this document are for "Normal".

## The journey (a test since 2026-12-07, a setting since 53.0)

The user's idea (2026-12-07): a part of the campaign is one flight, not a list of levels that the player starts on the
map. The levels are only checkpoints. First it was a test behind the address option `?flow=journey`. Since 53.0 it is a
setting (the user's wish, 2026-12-08). The setting is "Campaign" in the settings. Its choices are "Level by level" (the
default) and "One flight" ("Level für Level", "Durchgehend"). The user decided on 2026-12-15 that it stays a setting,
with "Level by level" as the default. The save game keeps it (`flow` in the data file, since schema version 7). Without a
data folder, it lasts only in the tab. The address option still makes a journey, for tests. It works in each part:

- **A checkpoint:** a won level saves the progress as before, and the next level of the part starts at once: no screen,
  no map, no slow motion, no fanfare. The picture goes on, and Seven keeps his place and his spots; his weapons are
  full again. The sign at the bottom right shows a turning circle with "Checkpoint" for 2 seconds (the user's idea: a spinner, as games show a save), with no sound. It stands for the save too: one sign is enough.
- **The pollen:** the counter at the top left shows all pollen of Seven, as in each level of the campaign (the user, 2026-12-12). It grows with each grain that he does not have yet: in a replay, only with the grains that he missed before. A lost game keeps nothing. The jar comes once, at the end of the part (after
  its end boss), with the pollen of all its levels.
- **A death:** "Play again" starts at the last checkpoint: the start of the level, with the pollen and the upgrades of
  then.
- **The workshop:** Seven comes from where the level before ended. He glides to his start first, his head in his way
  (he never flies on a slant), and turns up. Then the scene runs as before. After "Continue", he takes off from his
  landing place and looks up, the flight goes on fast (`VISIT.depart`), and the stand of the workshop (for example the
  tree of the tutorial) goes down out of the field. At the tree, he flies under its crown: the parts of a tall thing over
  450 units (higher than the figures) are in front of the figures. Then the next level comes.
- **The map** stays as it is: "Start" on a level starts the journey from there.

## The lesson (built in version 35.0)

A lesson is a level of the tutorial that teaches the controls step by step (`kind: "lesson"` in `content/campaign.ts`, the logic in `src/sim/lesson.ts`). Its steps come first; then its waves come, as in a level with waves.

- **A step** shows a hint at the top of the field, under the way to the goal: a big line in the letters of the game, and under it a small box with the control that does it (a key or a mouse button) and a small picture (`ui/lesson-hint.tsx`). The hint pops in. The step waits until Seven does what it asks, and it lasts at least 1.2 seconds, so that the player sees each hint. Then the next step starts (the event `lesson-step`, with the sound of a wave that is done). The kinds of steps:
  - "fly": glowing flowers stand in the field: daisies, bigger than the daisies of the garden, with a warm glow behind them that pulses (`models/flower.ts`, `render/lesson-view.ts`). Seven flies to each one; a reached flower pops into petals (the event `flower-reached`, with the sound of pollen). Hint: "Fly to the glowing flowers", key "Mouse or WASD".
  - "shoot": the enemies of the step come (the step names its wave in `content/campaign.ts`; in "First Wings" aphids), and Seven shoots them all. Hint: "Shoot the aphids", control "Left mouse button or Space". Aphids never leave the field: the step cannot get stuck.
  - "collect": Seven collects all pollen in the field (after "shoot", the pollen of the shot enemies). Hint: "Collect the pollen", key "Fly over it". In a lesson, pollen lies until Seven collects it (else it goes away after a moment): the step always has its pollen.
  - "empty": Seven fires until the magazine of his primary weapon (the drum of the "Kernspucker") is empty. Hint: "Fire until your drum is empty", control "Left mouse button or Space". Then the hint changes to "It refills by itself", with an hourglass and "Wait a moment", and the step ends when the magazine is full again. If the magazine is empty when the step starts (Seven emptied it on the aphids), the step first waits until it is full: Seven empties it himself.
  - "spray": no lesson has this step since 2026-12-10: the campaign has no gas (see "Weapons"). The code stays for a return of the gas. A swarm comes (aphids close together), and Seven sprays it with the gas. First the hint is "Take the gas" (control "Key 2 or the mouse wheel", with a picture of the key 2); while Seven carries the gas, it is "Fly close and spray the swarm" (control "Left mouse button or Space"). Only the gas hurts the swarm: a stone or a rocket glances off, with sparks (the user found that the step went on without the gas). The step ends when the swarm is dead.
  - "rocket": a group comes, and Seven fires a special shot at it. Hint: "Fire a chestnut rocket", control "Right mouse button or F". The step fills his charges at its start: he may have used them before. After a rocket that kills an aphid, the hint is "Shoot the aphids" for the rest of the group. A rocket that hits nothing does not count: the hint stays. When all charges are gone without a hit, they fill again (the user asked what happens then). A group that dies without a rocket kill comes again: the step teaches the special weapon. The aphids fly close together (width 0.1): the player sees that this group is a new task.
  - "silk" (2026-12-14): the same with the silk bomb. Hint: "Throw a silk bomb". It must wrap one of the enemies: then the hint is "They are stuck: shoot them!".
  - "catch": a bubble with a drop floats down, and Seven catches it. Optional: a swarm of aphids with it (see "Drops", "The tutorial"). Each drop has its own hint.
- **The way to the goal:** the steps count as one wave of the bar. With one wave after the steps, the steps fill the first half; with two waves, the first third.
- **The game waits** for the steps: an empty field does not win a lesson. After the last step, the first wave comes after 1.5 seconds. A lesson without waves ends after its last step.
- **The bot** plays a lesson too: it flies to the flowers and to the pollen, and it fires in the step "empty". Thus the tests can win a lesson.
- **"The Toolbox"** ("Werkzeugkiste"): the "Kernspucker" and the silk bomb (the user, 2026-12-21: only the silk bomb in the tutorial, and all drops, not only the rush). Steps (the user, 2026-12-21): a raindrop falls slowly on Seven with a whistle (`dropFalling`), and he cannot move until it hits him; then a bubble gives the spot back. A bubble with a charge comes; Seven throws the silk bomb at a group of 8 aphids and shoots them in the silk. A miss brings a new bubble with a charge, until the silk bomb wraps one (`chargeBubble`). Then the waves: a bubble with a sugar rush comes with the first ants, and a bubble with a shield of dew with the fire ants (`bubbles` of the level), each with its hint, and again when Seven missed it. Seven carries only the silk bomb in this lesson, also when he plays it again with other special weapons. Then two waves, 0.7 times the normal number: flying ants that spit together with caterpillars (the user's wish), then fire ants (the user wanted another kind of ant after the ants). The fire ants come when the flying ants are dead: the caterpillars do not hold the wave, they fight on with the fire ants (the user wants this overlap). The pause before the fire ants is only 0.5 seconds (the normal pause is 2.5 seconds): the player must not wait long. The level is won when all are dead.
- **"First Wings"** ("Erste Flügel"): only the "Kernspucker" (no gas, no special weapon). Steps: fly to three flowers (one at the left, one in the middle, one at the right of the field); shoot 6 aphids; collect their pollen; empty the drum and wait until it is full. Then one wave: a block of flying ants with half the normal number of ants, which are calm: they do not spit.

## Hazard levels

A hazard level makes the game less uniform. Seven dodges things, and sometimes he shoots at them or uses them. Each chapter gets hazards that fit its location: three in each built chapter. Chapter 1 also has the crumbling roof: a level with waves and falls (see "The crumbling roof"). The hazards are in `HAZARDS` in `src/content/campaign.ts`. `?hazard=<name>` plays each of them (but the rain) in the free play.

| Location        | Hazards                                            | Status                                      |
| --------------- | -------------------------------------------------- | ------------------------------------------- |
| Garden          | A shower of rain (`rain`)                          | Built in 42.0. Idea for later: a sprinkler  |
| Ant nest        | The nuptial flight, the honey chamber, the flood   | Built in 57.0, 58.0 and on 2026-12-13       |
| Forest floor    | The puffballs, the egg thieves, the ball rollers   | Built on 2026-12-13                         |
| Picnic          | The fly swatter, the popcorn, the bottle run       | Built on 2026-12-14                         |
| Pond            | The frog, the thunderstorm, the water pearl        | Built on 2026-12-14, see DESIGN.md          |
| Vaulted cellar  | The mousetraps, the coal chute, the candles        | Built on 2026-12-14, see DESIGN.md          |
| Greenhouse      | The pest control, the midday heat                  | Built on 2026-12-21, new pest control 104.0 |
| Sunflower field | The pinwheel. Idea for later: a bird that pecks    | Built on 2026-12-22, see DESIGN.md          |
| Cave            | The dripstone organ, the glowing curtain, the echo | Built on 2026-12-23, see DESIGN.md          |
| Garden at night | Moths around a lamp, a bat                         | Idea                                        |
| Autumn garden   | The chestnut rain, the kite, the first frost       | Built on 2026-12-23, see DESIGN.md          |

The first plan had only one kind of hazard level: dodge things that fall, with another look in each location. It grew into many kinds. The nuptial flight (57.0) is a challenge stage, as in the classic shooters. The honey chamber (58.0) has few big, slow enemies that lay slow drops. Many hazards since chapter 2 are tributes to classic arcade games (Asteroids, Defender, Donkey Kong, Missile Command, Breakout).

Rules of a hazard level:

- It ends at a fixed time (the rain) or when its last thing is gone (for example the last swarm of the nuptial flight). `HAZARDS` in `src/content/campaign.ts` says when each one ends.
- A hit costs one spot, as the hit of an enemy does.
- Some things break when Seven shoots them, for example a large drop. They can drop pollen. Pollen that he does not get is lost: only a perfect player gets all pollen of a hazard level.

### The shower of rain (built in version 42.0)

The hazard level of the tutorial: "Shower of Rain" ("Regenschauer"), the third level, before the workshop and the mini boss. The level is `{ kind: "hazard", seconds: 35 }` in `src/content/campaign.ts`. Its one wave has the group `rain` and no enemies at its start. The numbers are in `RAIN` and `RAINDROP` in `src/content/enemies.ts`, the logic is in `src/sim/rain.ts`.

- **The weather** (the user's idea): the clouds come, and in 4.5 seconds the garden slowly gets darker (a dark blue shade over the background; the figures get less light too, but stay clear). From 2 seconds, the birds of the garden fade, and the sound of the rain comes slowly. At 5 seconds, the first drops fall. While it rains, a lightning flashes from time to time: the first after 8 seconds, then each 5 to 10 seconds, but not in the last 2 seconds of the rain. The flash lights up the whole picture twice, and the thunder follows 0.35 seconds later. After the rain, the sun comes out in 4 seconds: the garden gets bright, the rain fades, and the birds sing again. Then the level is won. The clouds and the sound of the rain are `cloudsOf()` and `rainSoundOf()` in `src/sim/rain.ts`, the picture is `src/render/weather-view.ts`.
- **The start:** the hint "Dodge the drops, burst the big ones" and "Big drops give pollen" shows for 6 seconds, in the place of the hint of a lesson.
- **Small drops** fall fast and straight down from the top edge. Seven cannot shoot them: they are drops, as the shots of the enemies, and a stone flies through them. A hit costs one spot. The view draws them as blue raindrops, not as pink shots: no enemy shoots. Each fifth drop falls near Seven: he must move.
- **Big drops** ("Raindrop", "Regentropfen") are a kind of enemy: they fall slowly and sway a little. A touch costs one spot. Three stones burst one (a splash of blue splinters), and it always drops pollen. Ten big drops fall in each shower, at fixed times, and each one holds 2 grains: 20 in all. Their pollen jumps only a quarter as far as other pollen and comes down near Seven. (Before, the user burst all big drops and got 14 of 20, 2026-12-12: the player must dodge at the same time.) In the free play, it holds 2. A big drop under the bottom edge is gone with no splash.
- **The rain gets denser:** at the start, a small drop each 0.3 seconds and a big drop each 3.3 seconds; at the end, each 0.12 and 1.9 seconds. In the second half, 15 % more small drops fall (the user's wish).
- **The weapons:** Seven has all his weapons, as in "The Toolbox".
- **The end:** the rain stops after 35 seconds, and the level ends 4 seconds later, when the sun is out. The last big drop comes early enough to leave the field when the rain stops. The way to the goal counts the whole time.
- **The bot** shoots the big drops in the upper half of the field and gets out from under them in the lower half. In 10 games, the bot won each one and lost 1 to 3 of its 7 spots.
- **The music:** calm music of its own, quiet under the rain (`musicRain`, the user's wish: the fight music was too much here).
- **The sounds:** in place of the birds of the garden, steady rain and a far thunder (`ambRain`, a loop of 13.5 s, as the sound of a place), a steady patter (`rainLoop`, a loop of 2.4 s), both while it rains, the thunder after each lightning (`thunder`, each play one of three takes), and a wet splash when a big drop bursts (`raindropSplash`, each play one of three takes). All of them come from ElevenLabs (see `sound-library/README.md`).
- **The look of the small drops:** a small blue teardrop with a dark rim, a white shine and a faint streak over it. It looks 25 % larger than its hit area.

### The cave-in (built in version 51.0, removed in 57.0)

The cave-in ("Einsturz") was the hazard level of the tunnels of chapter 1, for 90 seconds. No enemy came: crumbs and big clods fell from the roof. Each fall cast a shadow first, then it landed and hurt Seven in its shadow. Patterns of falls came (a star, a ring, a checkerboard, a corridor, a cross, a giant clod, a field with one gap), and at the end the tunnel collapsed behind Seven. The user found it no fun: the player only dodges. The nuptial flight took its place on 2026-12-10. The code of the cave-in is in the git history before 57.0. Its falls, shadows, clods and sounds live on in the crumbling roof (see below).

### The nuptial flight (built in version 57.0)

The user found the cave-in no fun (2026-12-09) and wanted the second hazard level to be something else. It came at the place 8 of chapter 1 first. The user liked it more than the cave-in, and it took the place of the cave-in (2026-12-10). In the cave-in, Seven only dodges: the player waits, reads shadows and flies away. The nuptial flight ("Hochzeitsflug") is a challenge stage, as in the classic shooters (Galaga, Chicken Invaders): Seven shoots all the time, and the danger moves. The numbers and the swarms are in `NUPTIAL` in `src/content/enemies.ts`, the logic in `src/sim/nuptial.ts`.

- **The idea:** on a warm summer day, the winged males and the young queens of the nest leave it on their nuptial flight. They fly in swarms over the meadow above the nest (the form "meadow").
- **The swarms:** 19 swarms in about 66 seconds, one each 3 to 4 seconds, two columns at once. Each swarm is a chain of 6 to 12 males (`drone`, "Geflügeltes Männchen": small and almost black, one stone) on one path through the field and out again, 0.17 seconds apart. Four swarms have a young queen at their end (`princess`, "Jungkönigin": 1.45 times as large, golden, three stones). The paths (`PATH_POINTS` in `sim/nuptial.ts`): an arc, a wave, a loop, a dive along the bottom, a figure eight, a zigzag, a spiral, and a column that falls straight down. A column falls at Seven or at his sides: its `aim` takes his place at the start of the swarm. Two columns at once leave a corridor around him. Later swarms are faster (430 to 480 units per second). (At the place 8, the level had 23 denser swarms at 460 to 560 units per second: at the place 3, the player has no upgrade yet, 2026-12-10.)
- **The danger:** the members do not attack, but a touch of their bodies costs a spot. A player who does nothing dies after about 66 seconds: the columns fall at him.
- **The pollen:** 60 grains in all. All males together hold 14, spread evenly over the swarms; each of the 4 young queens holds 2. A swarm in which Seven hits each member is perfect: 2 more grains, a ring of gold, a golden pop, and the hint "Perfekt! Der ganze Schwarm!" for 1.6 seconds. A member that leaves the field at the end of its path is gone: its swarm can no longer be perfect.
- **The end:** the level is won when the last member of the last swarm is gone. The way to the goal counts the time. The hint at the start says "Hochzeitsflug: Schieß die Schwärme ab!" and "Sie greifen nicht an. Aber berühr sie nicht".
- **The bot** (with the "Kernspucker" and no upgrade): it hits 138 of 177 members and 10 of 19 swarms whole, collects about 20 of the 60 grains of pollen and loses 1 of 7 spots. (With the denser swarms of the place 8, it lost 5.)
- **A saved game** stays valid: the data file keeps the ids of the won levels as text, and the id "cave-in" is not a level now. A player who already won the cave-in plays the nuptial flight next, then the levels after the last won one.
- **Still open:** own sounds (a buzz of the swarm). (The light of a summer day from above came with the new form "meadow" in 75.0.)

### The honey chamber (built in version 58.0)

The user liked the nuptial flight and showed a level of Chicken Invaders 3 (2026-12-10): big ships fly an S through the field and drop three slow eggs. The honey chamber ("Honigkammer") is the second hazard level of chapter 1, with this idea in the ant nest. It is the opposite of the nuptial flight: few big enemies that take many stones, in place of many small ones that take one. The numbers and the passes are in `HONEY` and `HONEYPOT` in `src/content/enemies.ts`, the logic in `src/sim/honey.ts`, the paths in `src/sim/flight-paths.ts`.

- **The idea:** in the storerooms (the form "stores"), the nest keeps its honey in living pots: honeypot ants. Their back body is a big ball full of honey (see "The honeypot ant" in DESIGN.md). They fly slowly through the field on long paths.
- **The passes:** 14 passes of 28 ants in about 60 seconds (until 104.0, 18 passes of 35 ants in 75 seconds: 20 % too long for the user, 2026-12-26). A pass is 1 to 3 ants in a chain on one path, 1.4 seconds apart, at 190 to 220 units per second. Often two passes come at once, some on mirrored paths that cross. The paths are the paths of the nuptial flight, and a new one: "snake", a big S from the top edge to the bottom edge (the line that the user drew on the picture). (The first list, 11 passes of 23 ants, was much too easy for the user, 2026-12-10.)
- **The honey:** in the field, an ant lays a clutch of 3 drops of honey, 0.45 seconds apart, first 1 second after it came in, then each 3 seconds. The drops fall straight down, slowly (170 units per second), with a radius of 16 (the user wanted them larger and farther apart: first 12, and 0.22 seconds apart). Seven cannot shoot them. An ant lays no drops in the lowest 220 units of the field, and a clutch stops there: there the drops were at once on Seven. Before each clutch, the ant warns for 0.8 seconds (the user, 2026-12-12; `honeyWarning()`): its ball of honey swells, trembles and blinks, and a drop grows under it. A drop and the body of an ant cost a spot. The drops are golden teardrops with a dark rim and the pink glow of the shots of the enemies: the player sees honey, and he sees that it hurts. Each drop plops (`honeyDrop`).
- **The pollen:** an ant takes 100 hit points (about twelve stones at the fire power 1; 80 were too few for the user). A hit on the ball of honey sounds sticky (`hitHoney`). It bursts in a splash of honey with its own sound (`deathHoneypot`), and 2 grains of pollen fall (28 ants: 56 grains). An ant that flies out of the field takes its pollen with it.
- **The end:** the level is won when the last pass is gone. The way to the goal counts the time. The hint at the start says "Honigtopfameisen: Abschießen, dem Honig ausweichen!" and "Jede platzt voller Pollen".
- **The bot** (with the "Kernspucker"): with the fire power 2 to 3 (the strength of a player at this place), it kills about half of the ants, collects about 10 grains of pollen and loses 4 to 5 of 7 spots. With the fire power 1, it loses. It dodges much better than a person. A player who does nothing dies after about 34 seconds. (With 120 hit points or drops of the radius 18, the bot lost: it killed too few ants, and their drops filled the field.)
- **The user's verdict** (2026-12-10): "passt so". The sounds stay at candidate A. **Maybe later:** a splash of honey on the floor where a drop lands.

### The flood (built on 2026-12-13)

The user's rule of 2026-12-12 (at least 3 levels before each boss) left a place between the crumbling roof and the brood chambers. The user let Claude decide what comes there. After two levels with waves of ants, a hazard level brings the change. The crumbling roof tells the story: the roof breaks, and then the water comes in. The numbers, the rafts and the jets are in `src/content/flood.ts`, the logic is in `src/sim/flood.ts`.

- **The real animal:** when their nest is flooded, fire ants hold on to each other with their legs and jaws. They float as a living raft, with the brood and the queen in the middle.
- **The rafts** ("Ameisenfloß", the kind `raft`, 150 hit points): 20 rafts drift down at 80 units per second, sway and turn, later two at a time. The ants on a raft spit at Seven each 2 seconds: one drop, and from 10 seconds on a fan of three. They rear up for 0.6 seconds before. A raft that is less than 190 units over Seven does not spit. A dead raft falls apart and drops 3 grains of pollen: 60 in all.
- **The jets:** 31 jets of water shoot out of the left or the right wall. For 1 second, the wall cracks, water dribbles out, and arrows show the way of the jet on the water. Then the jet shoots for 1.3 seconds across most of the field. The last part at the other wall stays dry. A jet costs one spot. It takes a raft along. The jets and their warning are blue and white, not pink, as the drops of the rain: no enemy shoots them. The jets come one after the other, then two at a time, then as stairs, at the end from both walls. Some go along the bottom edge: no corner is safe. Seven is never held or pushed: the user wants no loss of control.
- **The picture** (`src/render/flood-view.ts`, `flood-painter.ts`): shallow water with a net of light and foam flows down over the floor of the nest.
- **The end:** the level is won when the last raft and the last jet are gone, after about a minute.
- **The bot** (with the "Kernspucker"): with the fire power 2, it loses 3 of 7 spots and shoots 12 of 20 rafts; with 1, it loses 4 spots, with 3, only 1. A player who does nothing dies after about 15 seconds.
- **The sounds** (ElevenLabs): the stream (`ambFlood`), the crack of the wall (`jetCrack`), the jet (`jetBurst`) and a raft that breaks apart (`deathRaft`).

### The puffballs (built on 2026-12-13)

The first hazard level of chapter 2. Claude's idea, after the arcade game "Asteroids". The numbers are in `src/content/puffballs.ts`, the logic is in `src/sim/puffballs.ts`.

- **The real mushroom:** a ripe puffball of the genus Bovista comes loose from the ground. The wind rolls it away, and it loses its spores on the way.
- **The puffballs** (the kind `puffball`): 18 big ones come from the top. A shot big one (100 hit points) bursts into two middle ones (40), and each of these into two small ones (12). The pieces fly apart across the line from Seven, so that none flies straight at him. They bounce off the sides of the field. A touch costs a spot.
- **The aim:** 7 of the 18 big ones come right over Seven. A player who stays in one place gets hit.
- **The gusts:** 7 gusts blow all puffballs to the side, the small ones the most. Streaks of air and dry leaves show the gust 0.7 seconds before it pushes (`src/render/wind-view.ts`).
- **The pollen:** only the small ones have pollen, one grain each: 72 in all. Thus the player must shoot each puffball down to its last pieces, and the field gets full. Puffballs that leave the field take their pollen with them.
- **The spores** are only a cloud: they do no harm, and they are gone after a second.
- **The bot** loses no spot and shoots about half of them. A player who does nothing loses 3 of 7 spots and gets no pollen.
- **The sounds** (ElevenLabs): the burst (`deathPuffball`) and the gust (`windGust`).

### The egg thieves (built on 2026-12-13)

The second hazard level of chapter 2. Claude's idea, after the arcade game "Defender": for the first time, Seven protects something. The numbers are in `src/content/egg-thieves.ts`, the logic is in `src/sim/egg-thieves.ts`.

- **The story:** three clutches with 4 golden eggs of the ladybugs lie on leaves at the bottom. The ground stands still in this level.
- **The thieves** (the kind `thief`, 75 hit points): 32 golden ground beetles run down from the top, first one, at the end four at a time. They cannot fly. They dart from side to side, so that a stone misses them easily. On the way, a thief squirts acid at Seven when he is in front of it.
- **The theft:** a thief stands at an egg for 0.7 seconds, takes it and carries it up. It is slow then. When it leaves the field, the egg is lost.
- **The rescue:** a shot thief loses its egg. The egg lies on the ground and shines. Seven picks it up (it hangs behind him, also more than one) and brings it to any leaf: it flies to its place. Another thief can take an egg from the ground too.
- **No egg left:** the thieves hunt Seven.
- **The pollen:** each thief drops 1 grain. At the end, the saved eggs open one after the other, and each one gives 4 grains that fly to Seven by themselves: 80 in all.
- **The bot** with the weapons of chapter 1 saves 11 of 12 eggs after 10 thefts. With the fire power 1, it loses all eggs, but not the level. A player who does nothing dies.
- **The sounds** (ElevenLabs): the alarm (`eggStolen`), an egg that is saved (`eggHome`) or lost (`eggLost`), and a dead thief (`deathThief`).

### The ball rollers (built on 2026-12-13)

The third hazard level of chapter 2. Claude's idea, after the arcade game "Donkey Kong", bowling and billiards. The numbers are in `src/content/rollers.ts`, the logic is in `src/sim/rollers.ts`.

- **The real animal:** the beetle Sisyphus schaefferi ("Matter Pillenwälzer") lives in Central Europe. It is small and black, with very long bent hind legs. It rolls a ball backwards, often two beetles together. In the game, the balls are of earth and old leaves.
- **The balls** (the kind `rollball`): the beetles roll them from the top or out of the sides to Seven. There are three sizes: a small, fast one, a middle one, and a big, heavy one with two beetles. A touch costs a spot. Then the ball rolls off to the side and does no harm for 2.5 seconds. The ground stands still in this level.
- **The push:** no weapon breaks a ball. Each hit pushes it straight away from the place of the hit: a stone in the middle rolls it back up, a stone left of the middle also rolls it to the right. A heavy ball takes more stones. The beetles push against it.
- **The beetles** (the kind `roller`, 12 hit points): a ball that rolls back runs over all beetles in its way. They fly off, as pins. When the ball rolls off to the side, the beetle is startled, then it fetches a free ball near to it, or it runs at Seven. Then one or two stones stop it.
- **The knocks:** two balls knock into each other as on a billiard table, and they bounce off the sides of the field.
- **The order:** 22 balls in 46 seconds. First single ones, then fast small ones, a pair with a big ball, balls out of the sides, rows. The small ones out of the sides come in low: a player who stays in one place cannot shoot them. Near to Seven, a ball keeps its way: he can step aside.
- **The finale:** ten small balls in four rows come as the pins of a bowling alley, right over Seven. They come in with a run, so that all of them are in the field. One good push on the first one runs over many beetles. Five beetles in a row are a "Strike!".
- **The pollen:** 70 in all, 2 for each of the 35 beetles. A shot beetle gives 1 grain. One that a ball runs over gives 2, and each further one in a chain 1 more, up to 4. Each beetle that still comes keeps at least 1 grain. A player who rolls over about 25 beetles gets all 70.
- **The bot** with the weapons of this place (the fire power 3, the double barrel, piercing stones) wins in 65 seconds. It loses 1 spot, rolls over 20 beetles and shoots 7. With the fire power 4, it makes a strike of 10 and gets all pollen. A player who does nothing dies after 38 seconds. A player who stays in his place and only shoots loses 4 of 7 spots.
- **In its run from the top edge, a ball is hard to push** (12 % of a push) until it is a good way into the field; the finale waits until its last row is in. Else a player with a strong weapon pushed the balls back half behind the progress bar, and nobody saw the strike.
- **The sounds:** see "The ball rollers" in `sound-library/README.md`. The balls rumble over the leaves as long as one is there.

### The fly swatter (built on 2026-12-14)

The first hazard level of chapter 3, on the blanket of the picnic ("Die Fliegenklatsche", the hazard `swatter`). The numbers are in `src/content/swatter.ts`, the logic is in `src/sim/swatter.ts`.

- **The idea:** a person hits at the flies, and Seven is in the middle of them. The rule for the player: get out of the shadow. The clever player leads the shadow over the flies.
- **The real animal:** a house fly feels the wind of a flat hand and is gone in a tenth of a second. A swatter has holes, so that the air goes through it. The lazy flies here ate too much cake.
- **A stroke:** the large, soft shadow of the swatter follows Seven with a delay. It stops and gets small, sharp and dark, with a pink rim: the mark. After 0.55 to 1.15 seconds the swatter slams down. It hurts for 0.08 seconds.
- **The round hole:** the head (350 x 390 units) has one large hole (radius 74) with a pale blue light. Seven is safe in it. This is the quick way out in the fast part of the level.
- **The lazy flies** (the kind `lazyfly`, 26 hit points): 50 flies come in 11 groups and sit on five pieces of food. They do Seven no harm. A stroke also scares the flies beside it: they fly to another food.
- **The order:** 20 strokes in 57 seconds. The first one hits the flies, far from Seven: it tells the rule without words. New moves: two slams in a row (18 s), a sweep out of the side with a lane of arrows (22 s), a rolled-up newspaper with three strokes and no hole (36 s), a red and a green swatter in turn (44 s). The last stroke has a larger head and a longer mark, and it breaks the swatter. The person pulls back only the handle, and a fly sits down on the broken head.
- **Mercy:** after a stroke that hit Seven, the next one goes to the flies.
- **The pollen:** 90 in all. A shot fly gives 1 grain. A squashed fly gives 2, and each further one of the same stroke 1 more, up to 4. Each fly that still comes keeps 1 grain.
- **The bot** (fire power 2 to 4) wins in 60 seconds and loses no spot. It squashes 15 to 27 flies, and 84 to 90 grains fall. A player who does nothing loses his 7 spots after 57 seconds.
- **The sounds** are its own (`sound-library/README.md`).

### The popcorn (built on 2026-12-14)

The second hazard level of chapter 3, at the grill of the picnic ("Popcorn!", the hazard `popcorn`), after the arcade game "Missile Command". The numbers are in `src/content/popcorn.ts`, the logic is in `src/sim/popcorn.ts`.

- **The idea:** hot kernels of corn jump out of a pan and fall to five muffins. Seven guards the muffins. A shot kernel pops, and its burst pops the kernels near it: a chain.
- **The real thing:** a kernel of corn has a drop of water in its hard shell. At 180 degrees, the steam breaks the shell, and the starch foams up to 40 times its size.
- **The kernels** (the kind `kernel`) glow dark red and leave smoke: golden things are pollen. A small one needs one stone. One with seams blinks and splits into three in the middle of its way. A big one with a black crust has 130 hit points, the giant one with a face has 560. A kernel that touches Seven costs a spot and pops on him.
- **The jump:** in the first 20 % of its way, a kernel is high over the cloth, and no weapon reaches it. Without this, Seven stood under the pan and popped each kernel at once.
- **The bursts:** the orange rim shows the reach (92 units for a small kernel, 115 for one with seams, 175 for a big one). The burst of the giant kernel reaches all kernels in the field. A number shows the length of the chain. From 6 kernels on, the words "Chain reaction!" show.
- **The muffins:** a pink ring closes around a muffin while a kernel falls to it. A hit burns the muffin: it is black and smokes. The next kernels take the nearest fresh muffin. The level is not lost without muffins. At the end, each fresh muffin gets a crown of popcorn and gives its pollen.
- **The order:** five rounds in 66 seconds, 109 kernels: single kernels; the first bunch and the first ones that split; bunches at both sides and two big ones; a fast round; the finale with the giant kernel. The user found the first version great but too easy (2026-12-14): it had 78 kernels, and they flew a quarter slower. The pan rattles before each round.
- **The pollen:** 90 in all: 9 in each muffin, and 1 for each kernel of a chain after its first one. The chains cannot take the grains of the fresh muffins.
- **The bot** wins in 72 seconds and loses no spot. With the fire power 3 or 4, it loses none to three muffins, most of them in the finale, and 52 to 88 grains fall (first, it saved all). A player who does nothing loses all muffins, and his 7 spots after 46 seconds.
- **The sounds** are its own (`sound-library/README.md`).

### The bottle run (built on 2026-12-14)

"Der Flaschenslalom", the third hazard of chapter 3. Nearly all other levels stand still or move over a slow ground. Here Seven races: he flies low over the picnic in the blue evening, and bottles, jam jars, wine glasses and wind lights rush at him. The rule needs one sentence: "Dodge the bottles!"

- **The run:** 58 seconds, with one speed (520 units per second). It starts softly in 2.6 seconds and brakes at the finish. Its sections: an easy start, two lanes, a slalom and gates (the dice choose their order), the forest of bottles, the chase, the finish. The dice also mirror each section and move its gaps. Thus no run is the same.
- **What is solid:** the circle of a thing at the height of Seven (the shoulder of a bottle, with a fine bright line). The neck is higher: it leans over him and does no harm. A touch costs one spot, the thing falls over, and the flight goes on. Seven never loses the control.
- **The things:** a thick bottle, a jar and a wind light clink and swing: no stone breaks them. A thin glass breaks by one stone and opens a way. A bottle of sparkling wine with its golden foil pops after about three stones: it flies off as a rocket and breaks all in its lane. Bottles on their side roll across the way.
- **The chase:** two troops of four racing wasps come from behind (pink marks at the edge). They follow Seven. One after the other, they buzz (a pink lane shows the way), then shoot up past him. A wasp that he leads into a bottle gives 2 grains, a shot one gives 1.
- **The pollen:** 80 grains in all (`bottlePollen()`). 64 lie on the way: they show the best line, and the risky places have more. 12 of them are the prize in the narrow street of lights at the finish. 16 come from the wasps. One sure drop comes before the forest.
- **The finish:** the run stops between two bottles of sparkling wine. Their corks pop, foam and paper snippets fly, and the level is won.
- **Fair:** a test searches a way through 10 courses, from the start to the finish, with a margin of 22 units, at a calm speed and without a stone.
- **Balance:** in 8 runs with the fire power of the chapter, the bot lost no spot and took 53 to 67 grains. A hasty pilot lost 0 to 2 of 7 spots, a sloppy one 4 to 6 (1 of 8 died). A player who does nothing dies after 20 to 27 seconds.
- **For the developer:** `?hazard=bottles&scene=picnic` plays the run in the free play. The numbers are in `BOTTLES` in `src/content/bottles.ts`. The picture is described in DESIGN.md ("The bottle run").

### The crumbling roof (built in version 51.0)

The user's wish after the first play of chapter 1 (2026-12-08): a level that is not only waves and not only falls, but a mix. The numbers are in `ROOF` and `CLOD` in `src/content/enemies.ts`, the logic is in `src/sim/cavein.ts`.

**Reworked in 100.1** (the user's idea, 2026-12-23): rocks come from the top of the screen, they also hit the ants, and Seven can shoot them down. Until 100.0, crumbs and clods fell from the camera down to the floor, with a shadow as the warning. They hurt only Seven, and the user found that they need a rework.

- **The group:** the group `cavein` of a wave is the crumbling roof. A level with waves gets the roof in each wave with `roof: true` (`ROOF.waves`).
- **The rocks** (the enemy kind `clod`): one each 1.9 seconds on average. A rock falls in at the top edge with the crack of the roof, and with no warning in the picture (first a spot filled there for 0.9 seconds: the user did not want it, 2026-12-23). It falls straight down through the field, and leaves it at the bottom. Each rock has its own speed. About two of three are small, the others are big. With the size, the hit area, the stones that it takes (four at the size 1), the picture and the damage grow. 40 % fall near Seven.
- **They hit all:** a rock hurts Seven. It hurts the enemies in its way too: a big rock kills a flying ant. A small rock hurts one enemy at most, a big one two: without this limit, the rocks alone cleared a whole wave.
- **Pollen:** a rock that Seven shoots drops 1 grain (small) or 2 (big). Half of the big ones have veins of pollen that shine golden: they drop 4. An enemy that a rock kills drops its pollen as always.
- **When:** after 4 calm seconds at the start of each wave, and only while other enemies live. The way to the goal counts only the other enemies. In the first wave of the level, a hint shows for 5 seconds (`ROOF.hintSeconds`).
- **Kinds of earth:** loam, red clay, dark humus, pale sand or gray stone (`EARTHS` in `src/render/clod-painter.ts`), and the golden one. About a third of the rocks tumbles, the others only rock a little (`fallTurn` in `src/models/clod.ts`).
- **The bot** keeps out of the way of each rock (`botKeep`).
- **The picture:** the sand behind each rock is in `src/render/falls-view.ts`. A shot rock breaks apart in big chunks and dust.
- **The sounds** (ElevenLabs, see `sound-library/README.md`): a soft rumble of the earth (`ambCavein` at 0.35, with `rumbleOf()`), the crack of the roof (`roofCrack`), the hit of a small rock (`caveinCrumb`) and of a big one (`caveinClod`) on an enemy, and the burst of a shot rock (`clodBurst`).
- **Balance:** the bot with the fire power 3 and piercing stones wins 8 of 8, in 67 to 86 seconds.

## Numbers

The numbers are in `src/content/`: the bonuses in `tuning.ts`, the pollen of each level in `campaign.ts`, the drops in `drops.ts`, the prices and the steps in `upgrades.ts`, `forks.ts`, `workshop.ts` and `talismans.ts`, and the numbers of each hazard in its own file (for example `flood.ts`). Each new chapter sets them again with the bot (see the balance notes of each chapter).

## Currency: pollen

- **Pollen is the only currency.** There is no second currency, for example nectar.
- **Each level has a fixed sum of pollen** (the user's wish, 2026-12-12: "I would like to fix how many pollen each level has"): `pollen` of each level in `src/content/campaign.ts`. Thus we can set the prices. Before, pollen fell by chance.

  | Level (tutorial, chapter 1) | Pollen | Level (chapter 1)  | Pollen |
  | --------------------------- | ------ | ------------------ | ------ |
  | First Wings                 | 15     | The Storerooms     | 50     |
  | The Toolbox                 | 25     | The Honey Chamber  | 56     |
  | The Shower of Rain          | 20     | The Fungus Garden  | 60     |
  | Mini boss                   | 40     | The Seed Cracker   | 60     |
  | The Entrance                | 40     | The Crumbling Roof | 60     |
  | The Tunnels                 | 50     | The Brood Chambers | 70     |
  | The Nuptial Flight          | 60     | The Flood          | 60     |
  | The Bullet Ant              | 50     | The Queen          | 100    |

  In all, with the 100 pollen of the tutorial: 300 before the workshop after the bullet ant, 226 more before the workshop after the seed cracker, 190 more before the workshop before the queen. (The fork workshop at the start of the chapter gives its way for free.)

  | Level (chapter 2) | Pollen | Level (chapter 2)  | Pollen |
  | ----------------- | ------ | ------------------ | ------ |
  | The Forest Edge   | 60     | The Mushroom Glade | 70     |
  | The Dead Wood     | 70     | The Egg Thieves    | 80     |
  | The Puffballs     | 72     | The Spider Thicket | 80     |
  | The Leaf Road     | 70     | The Old Oak        | 90     |
  | Giant Leafcutter  | 70     | The Stag Beetle    | 120    |
  | Giant Centipede   | 70     | The Old Leaves     | 70     |
  | The Ball Rollers  | 70     |                    |        |

  In all: 342 before the first workshop of the forest, 300 more before the second, 230 more before the third. Together with the 100 of the queen, that is enough for both upgrades (550), the spots and one more way (250). Since 66.0, the workshops sell much more than the player can pay: he chooses.

  | Level (chapter 3)  | Pollen | Level (chapter 3) | Pollen |
  | ------------------ | ------ | ----------------- | ------ |
  | On the Lawn        | 70     | At the Grill      | 80     |
  | The Picnic Blanket | 80     | Popcorn!          | 90     |
  | The Fly Swatter    | 90     | The Harvestman    | 80     |
  | The Cream Cake     | 80     | The Jam Jars      | 80     |
  | Lord of the Flies  | 80     | The Bottle Run    | 80     |
  | The Melon          | 80     | The Paper Nest    | 100    |
  |                    |        | The Wasp Queen    | 130    |

  In all: 400 before the first workshop of the picnic, 330 more before the second, 260 more before the third, and the 120 of the stag beetle. The strength 4, the magazine 3 and the second place for a talisman alone cost 1000: the player chooses again.

  | Level (chapter 4)     | Pollen | Level (chapter 4)  | Pollen |
  | --------------------- | ------ | ------------------ | ------ |
  | The Misty Shore       | 80     | The Wild Brook     | 80     |
  | In the Reeds          | 80     | The Master Builder | 90     |
  | Don't Move!           | 100    | The Dance of a Day | 80     |
  | The Water Lilies      | 80     | The Water Pearl    | 110    |
  | The Emperor Dragonfly | 90     | The Black Water    | 110    |
  | Before the Storm      | 80     | The Giant Mosquito | 140    |
  | The Thunderstorm      | 100    |                    |        |

  In all: 430 before the first workshop of the pond, 350 more before the second, 300 more before the third. The fork workshop at the start sells things too: there, the player has the 130 of the wasp queen.

  | Level (chapter 5) | Pollen | Level (chapter 5)  | Pollen |
  | ----------------- | ------ | ------------------ | ------ |
  | Down the Stairs   | 80     | The Boiler         | 80     |
  | The Pantry        | 80     | The Cockroach King | 90     |
  | The Mousetraps    | 100    | The Old Drain      | 80     |
  | The Wine Cellar   | 80     | Candlelight        | 95     |
  | The Deathwatch    | 90     | The Old Vault      | 110    |
  | The Coal Cellar   | 80     | The Iron Woodlouse | 150    |
  | The Coal Chute    | 108    |                    |        |

  In all: 430 before the first workshop of the cellar, 358 more before the second, 285 more before the third, and the 140 of the giant mosquito at the fork. Some hazard levels compute their sum from their content (`COAL_POLLEN`, `PEARL_POLLEN`).

- **How it falls** (`src/sim/pollen-budget.ts`, `dropShare()` in `src/sim/loot.ts`): each wave has the same part of the sum. Its enemies share it by chance, and the last one drops the rest. A boss keeps all pollen of its level: its helpers and its seeds drop none. Else the player shoots the helpers again and again for their pollen (the user, 2026-12-12; until then, they shared 40 %). The shower falls when the boss bursts, not at the last hit 1.8 seconds before it. In the hazard levels, pollen that Seven does not shoot is lost: the nuptial flight, the honey chamber and the rain give all their pollen only to a perfect player.
- **A level gives its pollen one time:** a replay gives only what the player missed before (`campaign.earned` in the data file). Else the player could play the first level again and again for an upgrade. The map shows "Pollen from this level: 12 of 20": the sum with both bonuses.
- **Bonus:** a level without damage gives a fifth more pollen. The raindrop of the Toolbox that takes a spot belongs to the lesson and does not count (the user, 2026-12-23). (It was half more until 65.0. Claude lowered it: else the bonus decides about the upgrades more than the pollen of the levels.) A level in which Seven collects all pollen gives a tenth more (the user, 2026-12-12), but not a boss fight: there, all pollen fall at once. The end screen shows both bonuses in one line.
- The free play has no sum: there, pollen falls by chance.
- The player spends pollen in the workshop.
- **The score is separate.** It comes from the performance and shows at the end of a level: kills, hit rate, no damage. A purchase does not lower the score.

## Drops (built in version 49.0)

The weapon capsules are gone, in the campaign and in the free play (the user's choice of 2026-12-07). With the workshop, they would be a second way to get stronger, and the balance would break. In their place come four drops. The numbers are in `src/content/drops.ts`, the logic in `src/sim/drops.ts` and `src/sim/loot.ts`.

- **The four drops:**
  - **A spot comes back:** one life (at most the 7 spots of the start). In the campaign, the player buys spots in the workshop: there a spot drop is very rare (a tenth of its weight) while Seven has more than 3 spots (the user's wish, 2026-12-10; `DROPS.rareSpot`). With 3 spots or fewer, the dead enemies drop twice as often, and at least about each second drop is a spot (the user's wish, 2026-12-12; `DROPS.fewSpots`).
  - **A charge for the special weapon** (at most its 3 charges, and one more for each step of the upgrade "Extra charge"). It has its own chance (see below).
  - **A shield of dew** ("Tauschild"): for 5 seconds, nothing hurts Seven; a shot of an enemy that touches it bursts on it, and the stink clouds do not hurt.
  - **A rush of sugar** ("Zuckerrausch"): for 6 seconds, the primary weapon fires 1.5 times as fast and does not empty (the burning glass burns 1.5 times as hot and does not get hot). The user found twice as fast too much. It starts with a full drum or clock, or a cool glass, and Seven takes his primary weapon, also when he carried the gas (the user's wish). It keeps the good feeling of the capsule, but only for a short time.
- **No drops of ammunition** for the primary weapon: the drum and the dandelion clock grow back by themselves.
- **How they fall** (researched: a small chance for each dead enemy with bad luck protection is usual in games): each dead enemy drops a spot, a shield or a rush with a chance of 0.85 %, and the 95th dead enemy with no such drop before it drops one for sure. On the average, that is about each 65th dead enemy. **The charge of the special weapon has its own chance** (the user, 2026-12-13: more often, and independent of the other drops; `DROPS.charge`): 0.6 %, and the 140th for sure, only while Seven lacks a charge. That is about each 95th dead enemy; before, it was about each 180th. The other drops come about as often as before: they came each 55th with all charges, and each 80th while Seven lacked one. (The capsules came about each 6th, but they were weaker.) The numbers before were too often for the user: 4 % and the 25th (about each 16th, 2026-12-08), then 2 % and the 50th (about each 32nd, about 4 drops in a level of 120 enemies, 2026-12-11), then 1 % and the 80th for all four together. The setting "Drops" of the free play made this half or twice as often until 90.0: the talismans do this now. A boss drops no drop by chance: its death ends the fight. Each boss drops a heart: an end boss its heart, a mini boss a little heart (see "When Seven dies"). In the fight with the queen, her ants drop 1.75 times as often (the user, 2026-12-12; `drops` of the level). At the stag beetle, one sure drop falls at the start of his phases 3 and 5, when his armor and his antler break (`helpPhases`). While the steps of a lesson run, no drop comes by chance: the lesson brings its own. In the campaign, the drops come by chance only after the Toolbox, which teaches them: not in the first level (the user saw one there), and in the Toolbox only its own bubble (the user had two or three rushes there: one is enough).
- **Only what Seven needs:** no spot with all spots, no charge with all charges (and none in a level with only the primary weapon). A spot is more likely with each lost spot. A shield and a rush can always come.
- **The look:** each drop floats in a soap bubble (`src/render/drop-painter.ts`): clear, with a rim in the colors of a soap film, a bright shine, and a soft halo. It sinks slowly, sways to the sides and wobbles a little, and the magnet of the pollen pulls it to Seven. In it: a small ladybug (a spot), the chestnut or the ball of silk (a charge, as the special weapon of Seven), a drop of dew (the shield), a sparkling cube of sugar (the rush). When Seven catches it, it pops with drops of soap film and sparks in its colors.
- **The shield and the rush on Seven:** the shield is a clear drop of dew around him with a light blue film; it blinks in its last 1.5 seconds. The rush is a warm glow under him that throbs fast. Over the cockpit, a small board shows each with its sign and a bar that runs out.
- **The sounds** (ElevenLabs, see `sound-library/README.md`): a soft wobble when a bubble comes, its own pop for each drop, and a fading shimmer when the shield or the rush ends.
- **The tutorial:** the lesson "The Toolbox" teaches all four drops, one bubble each, from the top (again, when Seven misses it): "Catch the bubble: it gives back a lost spot!", "… a charge for your special weapon!", then in the waves "… a sugar rush!" and "… a shield of dew!" (2026-12-21, the user: "introduce not just the sugar rush, but also the other drops"). The step counts a catch, not the effect: a spot or a charge counts also when Seven has all of them (`caughtDrops` of the state). Seven has all spots in the lesson: thus a raindrop falls on him first, slowly and with a whistle, and he cannot move until it hits him (the user, 2026-12-21). Then the bubble with the spot comes.
- **The signs of a catch** (the user, 2026-12-21: "Beim Herzen muss man besser visuell erkennen, dass man einen Punkt dazubekommt", and the same for the charge; `render/catch-signs.ts`): "+1" rises over Seven, red for a spot, gold for a charge ("+2" with the twin cherries). "MAX" when he had all of them. The spot grows over the bubble and flies into Seven, and the spot on his back pops when it arrives. The charge flies from Seven to the cockpit, and its icon there pops when it arrives. When the steps are done, the waves come after the usual pause. The bubble with the sugar rush falls with the first ants, thus Seven feels the rush on them at once (the user found the rush gone before the first wave came). The bubble with the shield of dew falls with the second wave, the fire ants. A missed bubble comes again while its wave is in the field.
- **The fire power in the free play:** without capsules, Seven stays at his fire power in a game. The setup screen has a choice of the fire power at the start, 1 to 9 (1 to 7 before 100.2; first 1 to 5, the user's choice; since 2026-12-13 a level gives no second stone, and a level is worth less). The bot beats the ant queen with the "Kernspucker" only with the double barrel and the level 6, or sometimes with the single one and the level 7.

## Weapons

**The weapons of the campaign** (the user's decision of 2026-12-07): the campaign uses only the standard weapon, the "Kernspucker". The workshop makes it stronger (its upgrades), but it unlocks no other primary weapon. The burning glass and the dandelion stay in the free play.

**No gas in the campaign** (the user's decision of 2026-12-10, for now: "Entferne Gas aus der Campaign erstmal"). In each game of the campaign, Seven has no gas: the key 2 does nothing (the mouse wheel changes the special weapon since 66.0), the tank does not show on his back, and no hint names the gas. One rule does it: `CAMPAIGN_WEAPONS.gas` is false, and the game gives Seven `hasGas: false` (`src/game/game.ts`; `step()` in `src/sim/step.ts` ignores the change to the gas without it). The lesson "The Toolbox" lost its first step (spray a swarm with the gas); it starts with the silk bomb now. The free play keeps the gas as a choice, and the code of the gas stays. The bot never took the gas in the levels and boss fights of the campaign before (measured on 2026-12-10, 2 games of each level): the balance does not change.

| Slot      | Weapons in the campaign         | Change                                                                                                                                                                   |
| --------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Primary   | The "Kernspucker". Always.      | Never; the workshop upgrades it                                                                                                                                          |
| Secondary | None (the gas until 2026-12-10) | Maybe later: the gas again                                                                                                                                               |
| Special   | The silk bomb                   | The workshops sell the chestnut rocket from chapter 1 on, the snowberries from chapter 3 on, the touch-me-not from chapter 4 on and the champagne cork from chapter 5 on |

**The start** (the user decided this): 0 pollen, the "Kernspucker" and the silk bomb (see below).

The special weapons (the user's decisions of 2026-12-07, 2026-12-13 and 2026-12-14):

- **The silk bomb from the start** (the user, 2026-12-21: "let's start with the silk bomb only (don't provide an option to pick one over the other)"): Seven owns and wears the silk bomb from the start of the campaign (`START_SPECIALS` in `src/content/gear.ts`). The lesson "The Toolbox" teaches it. The workshops of chapter 1 sell the chestnut rocket. Migration 19 gives the silk bomb to an old file in which Seven owns no special weapon yet. An old file with the rocket from the tutorial keeps it, and its silk bomb is for sale. (From 2026-12-14 to 90.0 it was "Try both, take one": the Toolbox taught both, and the mechanic of the tutorial gave him one of them, with the screen of a fork. The user found the choice too early.)
- Each workshop from the fork of chapter 1 on sells the other one for 90 pollen. The player changes between them on the map ("The gear") and in each workshop.
- In a lesson, Seven always has both, also when he plays it again.
- The plan before (2026-12-01) also unlocked the burning glass and the dandelion: this is replaced, they stay in the free play.
- **The bark doll** ("Rindenpuppe", 78.0; the user's idea of 2026-12-17: a decoy, first as a talisman, then "Bark doll should be a special weapon"): a small ladybug of bark. Seven throws it just above himself (the user: "right above Seven"). It stands there for 5 s (the user: "5 s is better"). The normal enemies aim their new shots and their dives at it, not at Seven (`aimPointOf()` in `src/sim/target.ts`, used in the files of the enemies that aim). The bosses do not fall for it: each one aims in its own way. The hazards (the rain, the frog, the mousetraps, the coal) do not see it. An enemy shot that touches it is gone, also a shot of a boss; the rain, the honey, the petals in the wind and the bait of a mousetrap fly on (`isShot()` in `src/sim/enemy-shots.ts`). Each of the first two steps of its power makes the time 25 % longer and the doll 12 % larger. The third step makes it throw the shots back. At the end of its time it bursts (the user, 2026-12-22): 40 damage in a circle of 150, and the enemy shots there are gone (`BARK_DOLL.blast`). A new doll makes the old one burst. All normal enemies attack it since 94.0, also the ones that fly to Seven first (the hover fly, the diving beetle, the damselfly). Today it is only in the free play. The workshops of chapter 6 will sell it (130 pollen): the workbench of the gear needs a place for it then.

## The workshop and the mechanic

- The mechanic (the jumping spider in the gallery) has **many sisters**. Thus a sister can run a workshop at each location. Spiders hatch from one egg sac in large numbers, so this fits.
- **Lives for sale** (the user's decision of 2026-12-10, it replaces "no extra lives for sale"): the spots of Seven do not come back from level to level, only after the end boss of a part (see below). The player buys spots in the workshop, up to 7: "this makes the game pleasantly hard". Seven has at most 7 spots: the name of the hero depends on it. Built in 60.0: the save game keeps the spots (`spots` in the progress, schema version 9: an old save game starts with 7). A level starts with them, but always with at least 3 (`LEAST_SPOTS` in `src/content/upgrades.ts`; the user, 2026-12-10: else a death gave more spots than a win with 1 spot), and a won level keeps the spots that are left. Each workshop sells spots, each next one 5 pollen dearer: from 3 to 4 spots 15 pollen, then 20, 25 and 30 (`spotPrice()`), up to 7. In German, the spots are "Lebenspunkte" (the user, 2026-12-10: "Punkte" alone can also mean the score, and "Tupfen" was a poor word); its row shows the spots as black dots on a red strip, as on the wing covers of Seven. See "When Seven dies".
- **Upgrades with a choice** (the user agreed on 2026-12-10): each upgrade changes the feel, not only a number, and at some places the player takes one of two ways (a choice with consequences: each player has their own "Kernspucker"). The forks of the campaign (`FORKS` in `src/content/forks.ts`):

  | Chapter | Fork (part)             | The two ways                                                                                                                           | Built in                                    |
  | ------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
  | 1       | The stones (`core`)     | Piercing (columns, chains) or splitting (blocks, swarms)                                                                               | 65.0                                        |
  | 2       | The barrel (`barrel`)   | A double barrel (swarms) or a long barrel (tough enemies, bosses)                                                                      | 65.0                                        |
  | 4       | The attachment (`top`)  | A fan (two side stones) or a sight (each hit on the same enemy makes the next ones stronger; until 92.0 a crank), on top of the barrel | 69.0 in chapter 5; here since 102.0         |
  | 5       | The coating (`coat`)    | Chili (the stones burn) or resin (they stick), on top of the stones                                                                    | 68.0 in chapter 4; here since 102.0         |
  | 7       | The drum (`drum`)       | A refill drum (stones back from a kill) or a finale drum (a blast stone at last)                                                       | 67.0 in chapter 3; in chapter 7 since 100.0 |
  | 8       | The trigger (`trigger`) | Rapid fire (the longer he fires, the faster) or a drawn shot (after a short rest, the first stone is a big one)                        | 101.0                                       |
  - **Two forks, then a gift** (the user's idea, 2026-12-23; built in 100.0, `src/content/gifts.ts`): chapters 1 and 2 have a fork, chapter 3 a gift, chapters 4 and 5 a fork, chapter 6 a gift, chapters 7 and 8 a fork, chapter 9 a gift. Chapter 10 is the finale. The gifts:

  | Chapter | Gift                                                                | What it does                                                                   |
  | ------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
  | 3       | The little firefly or the little butterfly (`firefly`, `butterfly`) | A companion: it flies beside Seven and shoots a weak shot at the nearest enemy |
  | 6       | Open since 104.0 (100.0 to 103.0: the double holster, `holster`)    | -                                                                              |
  | 9       | Open (the user, 2026-12-23: "erstmal auslassen")                    | -                                                                              |

  The rules for a gift: it gives something new, not only better numbers. It costs nothing, and no workshop sells it. The mentor gives it (`gifts` of the level, `src/ui/gift-screen.tsx`): it lies alone on the bench, and the player takes it with a button. In chapter 3, two companions lie there, and the player chooses one for the whole campaign (the user, 2026-12-23: "würde ich vorschlagen, dass man sich für ein Geschenk entscheiden muss"). Then the normal workshop opens. The companion flies beside Seven also at the bench and in the gear. A gift is not on the list of the gear: he cannot take it off.
  - **The little butterfly** (`src/models/butterfly.ts`) is the other companion. It does exactly the same as the little firefly (the user, 2026-12-23: "Ein Begleiter schießt genau gleich"): a choice of the heart, not of strength. Thus the balance is the same for both. It must look and move in another way: two versions of a bumblebee were "noch viel zu ähnlich". The firefly is slim, brown and yellow, and it buzzes and turns around itself for joy. The butterfly is wide and sky blue, it flaps slowly, and it hops for joy.
  - **The choice of the friend** (`src/render/friend-choice.ts`): the two hover on their mats, each at its own pace. A click on one makes it jump, and hearts fly up; the other one hangs its head. After "Komm mit!", the new friend flies a loop around Seven with a trail of hearts, and only then the workshop opens.
  - **The little firefly** (the user: "Man sieht es immer, und es wächst einem ans Herz"): one shot each 0.9 seconds with half of the damage of a plain stone, at an enemy within 780 units (`COMPANION`, `src/sim/companion.ts`). It gets stronger with the fire power of Seven. Nothing hurts it, and nothing aims at it. Its shots only hurt enemies (`src/sim/friend-shots.ts`): they set off no flytrap, ripe head, lamp or mousetrap, they get nothing from the sight and the rubber ring, and they leave a sleeping water scorpion and the parry of the wasp queen alone. The player does not aim them, so they must not spoil his plan. It wears a red scarf with black dots, as the back of Seven, and it hops for joy when he wins (`src/models/companion.ts`, `src/render/companion-view.ts`).
  - **Save games** (schema version 23): who was in the first workshop of chapter 3 or 6 already has the gift. Who has a drum keeps it with its steps.

  The first plan (2026-12-10) had these ideas: for the barrel later a fan of three or a precise barrel, for the stones later burning or sticky stones, for the drum a larger drum or a fast reload, later 2 stones back for each kill or 5 strong stones after a pause. The fan, the coatings and the refill and finale drums came from them.
  - **The player visits each workshop only one time** (the user, 2026-12-12): what he does not buy there, he buys in the next one.
  - **The fork workshop is the first level of a chapter with a fork** (the user's decision, 2026-12-10): the player chooses his new way before the chapter and plays the whole chapter with it. Since 66.0, it is a workshop as all others, with one thing for free (the user, 2026-12-13). A choice as strong as the piercing or the splitting stones comes at most once in each chapter (the user, 2026-12-10: they look very strong). The strength stays as a simple step.
  - **At most 3 parts with a way** (the user, 2026-12-12): the core of the stones, the barrel and the drum of the "Kernspucker" each get one way. Chapters 1, 2 and 7 open one part each (chapter 7: the drum, until 99.0 in chapter 3). The forks of chapters 4 and 5 (the attachment and the coating; until 102.0 the other way round) open no new part: from chapter 4, a new fork extends the way of a part and does not replace it (the user's idea, 2026-12-14): the chili or the resin is a coating on top of the piercing or the splitting stones (`COATING_FORK`). In chapter 4, a fan or a sight goes on top of the barrel in the same way (`TOP_FORK`, 2026-12-14): the fan throws two small stones more to the sides (better against waves), and the sight makes each hit on the same enemy stronger (better against bosses). The details and the numbers are in DESIGN.md, "The things of the workshops of chapter 5". Thus each choice stays noticeable, and the bot can check all combinations. The fire power stays the simple step that grows with the chapters.
  - **The second way costs many pollen** (the user, 2026-12-12: "muss aber teuer sein", then "viel teurer"): the first choice at a fork is free, and it counts at once (until 66.0, the player could change it for free until "Continue"). From then on, each workshop sells the other way of each fork that the player passed, for 250 pollen (`WAY_PRICE` in `src/content/forks.ts`). Since 66.0, the player keeps both ways then and changes between them on the map for free ("The gear"). To test it at once: `?campaign=nest-workshop&core=pierce&pollen=300`.
  - **Each way has 3 steps, and a way of the stones, the barrel, the attachment and the coating has 4** (Claude's decision after the user's question, 2026-12-13; the step 4: the user, 2026-12-23): see "What a workshop sells".
  - **Built in 65.0** (2026-12-12): the fork of the stones in chapter 1 (`STONE_FORK`, the level "fork-workshop"). The data file keeps the ways (`campaign.forks`, schema version 10: the core, the barrel and the drum; "plain", "single" and "plain" before a fork). Each game of the campaign starts with them; the address options `?core=`, `?coat=`, `?barrel=`, `?drum=` and `?top=` go on top (see "Address options for tests"). On the workbench, the two ways are a long red-brown piercing stone with a point, and a cherry stone in two halves with a bright gap. A taken way flies to the weapon with sparks, as a bought upgrade. The map says "Choose a way" ("Wähle einen Weg") under its name. An old save game in the middle of chapter 1 gets the fork as its next level: then it goes on where it was.
  - **The prototype** (built 2026-12-10): the piercing and the splitting stones (`SEED_CORES` in `src/content/weapons.ts`, `flyOn()` in `src/sim/hits.ts`). A piercing stone flies through one enemy and hits the next one with 75 % of its damage; a splitting stone bursts into two splinters with 50 % each. Measured with the bot (2026-12-10): the splitting stone is faster against blocks of weak ants (18.8 s against 24.2 s for the block of flying ants), the piercing stone against columns and tough enemies (army ants 9.5 s against 11.1 s, carpenter ants 18.7 s against 22.3 s). With the full damage, the piercing stone was the best against nearly all: no fair choice. To test them in the free play: the address option `?core=pierce` or `?core=split`. A piercing stone is longer and red-brown; a splinter is small and flies at a slant.
  - **The prototype of the barrel and the drum** (built 2026-12-10; the user's wish: first prepare all forks as prototypes, build them into the workshop later): the barrel (`SEED_BARRELS`) is a double barrel (two stones side by side, twice as far apart, 70 % damage each) or a long barrel (stones 1.25 times as fast, 1.4 times the damage). The drum (`SEED_DRUMS`) is a big drum (twice the stones) or a fast drum (it fills again in half the time). The numbers are in `barrels` and `drums` of `SEED_SHOOTER`. Measured with the bot (4 games each, fire power 1 and 3): the double barrel clears blocks of ants, wasps and the soldiers of the queen faster (block of flying ants at fire power 3: 13.8 s against 21.2 s plain and 16.2 s long; the queen 2 of 4 wins, all others 0); the long barrel is better against fire ants, carpenter ants and the seed cracker (carpenter ants 9.9 s against 11.3 s double and 14.6 s plain; seed cracker 44.7 s and 3 spots lost against 60.8 s and 6 spots plain). The drums are about equal, and only 5 to 15 % better than the plain drum: a smaller fork than the barrel. Thus the campaign does not use the big and the fast drum: the fork of the drum has the refill and the finale drum. On Seven, the double barrel shows twice the barrels, the long barrel longer ones. To test them: `?barrel=double`, `?barrel=long`, `?drum=big`, `?drum=fast` (together with `?core=` too).
  - **The prototype of the chili and the resin stones** (built 2026-12-10): the second fork of the stones (`SEED_CORES` "chili" and "resin", the numbers in `chili` and `resin` of `SEED_SHOOTER`, the logic in `src/sim/core-effects.ts`). A chili stone hits with 80 % of the damage and sets the enemy on fire: each hit adds its damage to the fire, and the fire burns all of it in pulses in the 2 seconds after the last hit, through armor and plates. A resin stone hits with the full damage and sticks the enemy for 1.5 seconds: it moves and attacks at 35 % of its speed. Neither works on a boss (the user's wish, 2026-12-10): a chili stone hits a boss like a plain stone. Measured with the bot (4 games each, fire power 3): the chili stone is strong against tough and armored enemies (rhino beetles 10.6 s against 14.9 s plain, guard ants 12.2 s against 33.0 s), a little slower against swarms of weak ants and mosquitoes. The resin stone is as fast as plain and safer against divers (kamikaze ants, carpenter ants). A chili stone is a small fireball with a long trail of flame and sparks; a burning enemy has flickering flames, and each pulse of the fire throws a burst of flame. A resin stone is a golden drop, and resin drips from a sticky enemy. To test them: `?coat=chili`, `?coat=resin` (the old `?core=chili` and `?core=resin` give plain stones with this coating). With 60 % at once, the chili stone was slower than plain against nearly all waves; with 90 % and half the speed for 1.2 seconds, the resin stone was not safer than plain. **Since 2026-12-14, both are coatings** (`SEED_COATS`) on top of each kind of stone, with other numbers: see "The things of the workshops of chapter 4" in DESIGN.md.
  - **The prototype of the refill and the finale drums** (built 2026-12-10): the second fork of the drum (`SEED_DRUMS` "refill" and "finale", the numbers in `drums` of `SEED_SHOOTER`). The refill drum gets back the stones that hit an enemy when a stone kills it: 1 for a kill with one stone, 2 for two stones, at most 3 (the user, 2026-12-10: first it was always 3, but stones must not come out of nothing; the game counts the stones in each enemy in `state.stoneHits`). The player sees the cherry stones fly in bows from the enemy into the drum of Seven (`render/refills-view.ts`; the user found the refill not clear at first, and then too much like pollen with a gold glow: now they look as the stones that Seven shoots). The finale drum makes the last shot of a full drum a big glowing blast stone: in the last 6 stones, a hot red glow at the muzzle grows and beats faster, each of these shots ticks, two half tones higher each time (`finaleTick1` to `finaleTick5`), and when only the blast stone is left, a ring of sparks and a sound tell it (`render/finale-view.ts`; the user wanted a warning). At its hit, it bursts in a ball of fire and hurts each enemy in a radius of 100 with 4 times the damage of a stone. The two ways pull against each other: the refill drum seldom gets empty, the finale drum wants to be empty. A rest pulse (after 0.6 seconds without a shot, the next shots were stronger) came first; the user found it dull, and the finale took its place. Measured with the bot: the refill drum clears swarms of weak enemies faster (army ants 7.0 s against 8.5 s plain and mosquitoes 6.4 s against 7.4 s at fire power 3, flying ants 19.1 s against 24.6 s at fire power 1), the finale drum divers, wasps, beetles and bosses (the seed cracker 49.2 s and 4.3 spots lost against 60.8 s and 6). To test them: `?drum=refill`, `?drum=finale`. The campaign has one fork of the drum, in chapter 7 (until 99.0 in chapter 3): these two ways.

- **The upgrades and their prices** (the user's rules, 2026-12-12, after a play test in which the user could buy everything in the first workshop of the nest): the workshop of the tutorial sells no upgrade, only spots. Seven starts chapter 1 with the fire power 1, and the workshops of chapter 1 sell two steps of the strength: at most the fire power 3. The magazine grows one time, by 15 %. The strength costs 100 (150 before 100.2), then 200; the magazine 150 (`src/content/upgrades.ts`). All together cost 450, and the levels before the queen have 730. A player who collects about 80 % can buy one upgrade in each workshop, if he loses few spots.
- **The strength grows evenly** (100.2; the user, 2026-12-23: the growth was too big): each step adds 1.6 damage, 20 % of the damage at the start (8). There are 8 steps: 9.6, 11.2, 12.8, 14.4, 16, 17.6, 19.2 and 20.8 damage. Before, each step made a stone 25 % stronger than the step before: 6 steps, up to 30.5 damage. The user wanted no other change: the life of the enemies and the prices stay, but the first step costs 100 (before, 150). The balance notes of the chapters are from before 100.2: from chapter 3 on, a stone now does 18 to 42 % less damage with the same step.
- **The strength only makes a stone stronger** (the user, 2026-12-13: with the strength 4 and the double barrel, Seven had four barrels: "diese hochstufung bei der stärke muss komplett entfallen!"): each step gives more damage and a slightly larger stone, never one more stone or barrel. Only the fork of the barrel decides the number of barrels (`seedsOf()` in `src/content/weapons.ts`).
- Each workshop sells the steps of the upgrades up to its own step (`stock.upgrades`). A step that the player did not buy stays for sale in the next workshop.
- **The board of the basics** (the user's wish, 2026-12-12: "the workshop does not show me how strong I am"; `src/ui/basics-board.tsx`): it shows the fire power (with lights), the shots of the magazine and the special charges.

### What a workshop sells (built in 66.0, with new things in each later chapter)

The user's wishes of 2026-12-13: the fork workshops sell upgrades too, the ways and the special weapon have steps, and there are talismans. One list gives all offers (`offersIn()` in `src/content/workshop.ts`) and one purchase takes them (`progressAfterBuy()`). The `stock` of each workshop level says what it sells. The workshop of the tutorial still sells only spots.

| Thing                  | Chapter 1     | Chapter 2     | Chapter 3     | Chapter 4     | Chapter 5     | Pollen for each step       |
| ---------------------- | ------------- | ------------- | ------------- | ------------- | ------------- | -------------------------- |
| Strength               | steps 1 and 2 | step 3        | step 4        | step 5        | no new step   | 100, 200, 300, 400, 500    |
| Bigger magazine        | step 1        | step 2        | step 3        | step 4        | no new step   | 150, 250, 350, 450         |
| Extra charge           | no            | step 1        | step 2        | no new step   | no new step   | 200, 300                   |
| The stones (a way)     | all 4 steps   | all           | all           | all           | all           | fork or 250, 150, 250, 500 |
| The barrel (a way)     | no            | all 4 steps   | all           | all           | all           | fork or 250, 200, 300, 500 |
| The attachment (a way) | no            | no            | no            | all 4 steps   | all           | fork or 250, 200, 300, 500 |
| The coating (a way)    | no            | no            | no            | no            | all 4 steps   | fork or 250, 280, 400, 500 |
| Rocket, silk bomb      | yes           | yes           | yes           | yes           | yes           | one is free, 90            |
| Power of each special  | all 3 steps   | all           | all           | all           | all           | 120, 200, 500              |
| Snowberries            | no            | no            | yes           | yes           | yes           | 120                        |
| Touch-me-not           | no            | no            | no            | yes           | yes           | 120                        |
| Champagne cork         | no            | no            | no            | no            | yes           | 130                        |
| Talismans              | 2 random ones | 2 random ones | 2 random ones | 2 random ones | 2 random ones | 120 to 200                 |
| A second talisman      | no            | no            | yes           | yes           | yes           | 250                        |
| A spot                 | yes           | yes           | yes           | yes           | yes           | 15 to 30                   |

Chapter 6 sells the bark doll (130), the third place for a talisman (250), the magazine step 5 (550) and the strength step 6 (600). Chapter 7 sells the strength steps 7 (700, from its first workshop) and 8 (800, from its third one), the fork of the drum with all its steps (fork or 250, 200, 300), the whirl spring (140) and the air vortex (200).

- **The rule for the limits** (the user, 2026-12-23; 100.2): the steps of the ways and of the special weapons are for sale in each workshop, all of them. Only the pollen set the limit (`allSteps()` and `ALL_POWERS` in `src/content/campaign.ts`). Before, each chapter sold one more step. The strength and the magazine keep a limit for each chapter. For each new talisman and each new special weapon, we decide in which chapter it comes.
- The workshops of chapter 5 have one difference (`STOCKS_OF_CHAPTER_5`): the fork does not sell the champagne cork.
- **Not all is affordable, on purpose:** the pollen of the levels stay as they are. Chapter 1 gives about 730 pollen and the bonuses. Its things cost about twice as much. Each player builds his own Seven.
- **The steps of the ways** (`wayStepsOf()`, `WAY_STEP_PRICES` in `src/content/forks.ts`). The stones and the barrel have 4 steps since 100.2, the attachment since 102.0, the coating since 103.0. The last one costs 500 pollen and is a star, as the last step of a special weapon. For each way, we decide two values: the damage of the direct hit, and the damage to the enemies around it.
  - Piercing stones: through 1 enemy with 70 %, 85 % and 100 % of the damage for the next one; step 4: through 2 enemies with 100 %. (Before 100.2: through 1, 2, 3 enemies with 75 %, 85 %, 100 %.) A boss and a mini boss stop the stone (the user, 2026-12-23).
  - Splitting stones: 2 splinters with 30 %, 40 % and 50 % of the damage each; step 4: 3 splinters with 50 %. (First 40 %, 50 %, 60 % and 60 %: they aim on their own and nearly always hit, and the user found them too strong, 2026-12-23.) (Before 100.2: 2, 3, 4 splinters with 50 %.) The outer two fly to the neighbors at a slant of the hit enemy, if it has any within 230 units, else to the sides as before (`turnToNeighbor()` in `src/sim/seeds.ts`; the user, 2026-12-13: a hit on an ant of a formation must also hit its neighbor at a slant).
  - Double barrel: 50 %, 60 %, 70 % of the damage for each of the two stones (until 2026-12-23: 70 %, 80 %, 90 %. With all hits, it was as strong as the long barrel, and wider; the user wanted it weaker). Step 4: a third barrel, three stones with 70 %. Long barrel: 125 %, 140 %, 150 % (until 2026-12-23: 140 %, 160 %, 180 %). Step 4: each sixth shot (one each second) is a power shot with twice the damage: it glows golden, is larger and has a bass. Both steps 4 are the plan of the user and cost 500 pollen.
  - Fan: 15 %, 20 %, 25 % of the damage for each of the two side stones. Sight (since 93.0, in the place of the crank): each hit on the same enemy makes the next ones 1, 1.5 or 2 % stronger, up to 10, 15 or 20 %, also on a boss (the user, 2026-12-24, after chapter 4; 102.0 and 102.1: up to 15, 20 or 25 %; until 101.1: up to 20, 30 or 40 %). The old crank: up to 14 %, 20 %, 26 % more shots per second, after 2.5 seconds (89.2, the user, 2026-12-21: "deutlich zu stark"; before 30/40/50 % and 20/28/36 % after 2 seconds; first 30 %, 45 %, 60 %). Step 4 (102.0, the choice of the user): the side stones of the fan bounce once off the top or a side of the field, as from a mirror (`bounceOffEdge()` in `src/sim/attachment.ts`); with the sight, the stones bend a little to an enemy with three marks (`steerToMarks()` in `src/sim/sight.ts`; "not too strong": at most about 9 degrees on the way over the whole field). For the bot, both steps change little: the fan is 2 to 5 % faster in waves, the sight is the same, because the bot aims well by itself. Their steps cost 200, 300 and 500 pollen since 102.0, and the steps of the coating 280 and 400: the coating helps more in the waves, and it comes later.
  - Measured with the bot before 100.2: the steps of the stones help against groups (the block of flying ants with piercing stones: 15 s, 11 s, 9 s), not against a single boss. The steps of the barrel help against all.
- **Each special weapon has its own power** (`SPECIAL.blast`, `POWER_PRICES` in `src/content/upgrades.ts`, `powers` in the progress): the weapon itself gives the first power. Each of the first two bought steps makes its circle 12 % larger and its effect 25 % stronger: more damage, or a longer time in the silk. The third step gives a feature and no more strength (see the next point). Until 2026-12-14, one upgrade "Special power" counted for all of them, and the user did not see that it made the silk bomb stronger, too ("Special Power sollte nicht allgemein sein, sondern pro special weapon!"). "Extra charge" ("Extra-Ladung") stays general: one charge more for each special weapon. A special weapon that Seven owns and does not use has a small button "Use" over its tag: a click on the weapon itself buys its next step.
- **The third step of a special weapon is a feature** (the user, 2026-12-22; 94.0): more damage at each step was dull. `SPECIAL.featureStep` and `hasFeature()` in `src/sim/upgrades.ts` decide it. The strength of step 3 is the strength of step 2. It costs 500 pollen (first 300). In the free play, the page "Special weapon" has a row for the step (0 to 3; data file since schema version 21).
  - Silk bomb: silk links the cocoons of one net. If one of them takes damage, each other one takes 50 % of it (`src/sim/silk-links.ts`).
  - Chestnut rocket: three small chestnuts fly on out of the burst. Each one does 50 % of the damage.
  - Snowberries: each enemy that a berry hits burns. (The first idea was a chain of bursts. The user suggested fire.)
  - Touch-me-not: each pod that burst grows again one time.
  - Champagne cork: each bounce leaves a cloud of foam for 2.5 s. It swallows enemy shots and hurts the enemies in it (`src/sim/cork-foam.ts`). (The first idea was to catch the cork. The user did not want it.)
  - Bark doll: it throws each caught shot back at the nearest enemy, also at a boss.
  - Whirl spring: while Seven spins, the enemy shots near him are gone.
  - Air vortex: at its end, it pulls its enemies into its eye and bursts there (45 damage in a circle of 200). `src/render/end-blasts-view.ts` draws this burst and the one of the doll.
- **The special weapons compared** (measured 2026-12-22 for 94.0). One charge, without other shots, at the best of ten places; the average damage in 14 waves with toughness 1.5, and in 6 boss fights. The user wants the air vortex to be the strongest one.

  | Weapon          | Waves: plain, step 2, step 3 | Bosses: plain, step 2, step 3 |
  | --------------- | ---------------------------- | ----------------------------- |
  | Air vortex      | 226, 287, 335                | 42, 63, 132                   |
  | Champagne cork  | 134, 190, 260                | 91, 135, 171                  |
  | Touch-me-not    | 170, 221, 288                | 50, 75, 124                   |
  | Snowberries     | 141, 180, 216                | 20, 30, 37                    |
  | Chestnut rocket | 110, 153, 228                | 56, 90, 166                   |
  | Whirl spring    | 105, 144, 144                | 88, 133, 133                  |
  | Bark doll       | 0, 0, 23                     | 0, 0, 20                      |

  The silk bomb and the bark doll protect more than they hurt. The cork was too strong (181, 236, 319 and 125, 182, 226): it needs no aim. The user agreed to make it weaker: 6 bounces in place of 8, 15 damage in place of 18, and 4 in place of 5 for a bite of the foam.

- **The silk bomb holds a boss for a shorter time** (the user, 2026-12-14): 40 % of the time (`SILK_BOMB.bossPart`), 1.2 seconds without an upgrade and 1.8 seconds with all steps (2.1 seconds before 94.0). Before, five charges with all steps held a boss for 26 seconds: more than a quarter of a fight.
- **The double holster** was the gift of chapter 6 from 100.0 to 103.0, and no level gives it now (the user, 2026-12-26). Who has it keeps it (the user, 2026-12-23; from 2026-12-14 to 99.0 it was off, and before it was for sale). With it, Seven also takes a second special weapon into his hand at once, if he owns one. How it works (the user's wish of 2026-12-10: places for special weapons): it is the second place. He carries both weapons, and they share one supply of charges (100.0; the user, 2026-12-23: with own charges for each one, he had 10 special shots in a level, "deutlich zu stark"). The mouse wheel or the key E changes between them (`switchSpecial()`). The cockpit shows the other one small, without a number.
- **The talismans** (`src/content/talismans.ts`): small things on a ring. There are 16 (the twin cherries, the thistle head and the tooth of the stag beetle since 78.0). Each workshop deals two random talismans that Seven does not own yet (the user, 2026-12-13; first, each workshop had two fixed ones): `dealTalismans()` in `src/content/workshop.ts`. The save game keeps the hand (`shelf`) until Seven leaves the workshop: a reload does not deal again.
  - **The places and the chapters** (the user, 2026-12-17): Seven wears one talisman at a time from the start. The workshops of chapter 3 sell the second place, the workshops of chapter 6 will sell the third (250 pollen each). Each talisman comes in a fixed chapter (`TALISMAN_CHAPTERS`): the ones under 200 pollen from chapter 1 on, the ones for 200 from chapter 3 on, the ones for 250 or more from chapter 6 on: the river pearl, the thistle head (250 each), the stag beetle tooth and the scarab amulet (280 each). The chapter of a level is `chapterOf()` in `src/content/campaign.ts`. The user named the prices only to say which talisman comes when: the code keeps a list, not a rule of prices. The overview of all upgrades shows "From chapter N on" on each card of a later chapter. (From 2026-12-13 to 77.1, Seven wore two from the start, and each workshop could deal each talisman.) Seven can own 13 talismans until chapter 5. The workbench has 15 places for talismans: a later talisman needs a larger workbench.
  - Thistle head ("Distelkopf", 250; 78.0): the enemies are 20 % tougher (`round.toughness`), but each won level gives 30 % of its new grains on top, as the pollen pouch does. The screen after the level shows it as a bonus with its own picture. In the free play, more pollen falls instead. The user chose it from a list of ideas (2026-12-17).
  - Stag beetle tooth ("Hirschkäferzahn", 280; 78.0): Seven does 15 % more damage to a boss (also a mini boss) and 10 % less to all other enemies (`toothFactor()` in `src/sim/hits.ts`). The user chose it from the same list.
  - Scarab amulet ("Skarabäus-Amulett", 280; 104.0): a second chance. When Seven loses his last spot, he comes back with 2 spots, the shield of dew is around him for 3 seconds, and the enemy shots near him are gone (`src/sim/scarab.ts`). It works once in each level, and its icon in the cockpit glows until then. The user (2026-12-26): "Zweite Chance sollte ein Talisman werden." The scarab is the mentor, and in the old Egypt it stood for a new life.
  - The user did not like a first set of three (a honeycomb that gave spots back, a bee sting that pierced all enemies, a silk cocoon that took the deadly hit): too strong, and the cocoon was too near to the acorn cap. The user's idea of a decoy became a special weapon: the bark doll (see "Weapons").
  - Pollen pouch ("Pollenbeutel", 120): 15 % more pollen for each won level (the user, 2026-12-13; first 20 %). From chapter 1 to the end of chapter 2, that is about 250 pollen.
  - Acorn cap ("Eichelhut", 200): a helmet on the head of Seven. It takes the first hit of each level and flies off. A level counts as without damage then. (First, it was an eggshell around him. The user: it looks silly and takes too much room.)
  - Amber ("Bernstein", 120): a magnet: pollen and bubbles come to Seven from 4.8 times as far (2026-12-14: twice as far as before, the user found it too weak). (The first text spoke of rubbed amber. The user did not understand it.)
  - Dragonfly wing ("Libellenflügel", 180): a fan. The magazine fills again 30 % faster (the user, 2026-12-13; first 40 %). 25 % changed nearly nothing for the bot.
  - Lucky clover ("Glücksklee", 160): the enemies drop bubbles 50 % more often.
  - Royal jelly ("Gelée royale", 200; the user's idea of 2026-12-13): the shield and the rush last 40 % longer. (Until 77.1, it cost 160, and a charge and a spot also counted twice with a chance of 40 %. The user, 2026-12-17: too strong in one talisman. That part is now the twin cherries.)
  - Twin cherries ("Doppelkirsche", 200; the user, 2026-12-17): a charge or a spot from a bubble counts twice with a chance of 40 %.
  - The signs in a game (78.0; the user, 2026-12-17: "Talismans need to show me somehow what they do"): a round sign for each worn talisman at the left side, over the shield and the rush (`src/ui/talisman-signs.tsx`, `src/sim/talisman-signs.ts`). When a talisman worked one time, its sign pops, glows and shows the name for 1.5 s: the twin cherries gave two, the royal jelly made a boost longer, the clover gave a drop that came only through it (the event `talisman-worked`), the acorn cap flew off, the maple seed hit, the nettle burst, the diving bell burst, or the rubber ring sent a stone back. A sign also glows while its talisman works all the time: the horn with few spots, the pearl while it slows a shot, the wing while the empty magazine fills, the amber while it pulls a piece that the plain magnet does not reach, the diving bell while its bubble is around Seven, the thistle head always, and the stag beetle tooth while a boss lives. The pollen pouch works only after a level: its sign stays dark. The play log (`?log`) has a line for each `talisman-worked`.
  - **The pendants on Seven** (95.0; the user, 2026-12-22: the talismans must dangle on Seven, so that the player sees them): each worn talisman hangs on a short red thread, curled as a spring, at the end of his belly (`src/render/pendants-view.ts`, `src/render/pendant-painter.ts`), in both looks. The pendants swing against his flight, and the threads get longer and shorter. In a somersault or a spin they follow his belly in all three directions (`FigureView.matrixOf()`). A pendant hops and shines when its talisman works, at the same moments as its sign. The acorn cap (on his head) and the maple seed (around him) have no pendant: they show already. No shot hits a pendant. They also hang on Seven on the workbench (the workshop and the gear): a new talisman hangs there when it reaches him. The user likes the round signs at the left side too: they stay.
  - Beetle horn ("Käferhorn", 160): with one or two spots left, the stones hit 40 % harder.
  - (The old key, "Der alte Schlüssel", 120, made everything in the workshops 10 % cheaper from 2026-12-14 to 97.2. The user took it out, 2026-12-22: Seven wore it in each workshop and never else, thus it was no choice. Who has it gets 120 pollen back.)
  - The rubber ring ("Der Gummiring", 160; 2026-12-14): every third stone that misses bounces back once from the top or the sides, with half of its damage. (Until 102.1, each one: too strong, the user, 2026-12-24. The bot with the splitting stones, the long barrel and the sight needed 15 % less time for a level of chapter 4, now 6 %.)
  - The maple seed (200) and the nettle leaf (140) came with chapter 3, the river pearl (250; first 180, the user, 2026-12-17) and the diving bell (140) with chapter 4. See "The things of the workshops of chapter 3" and "of chapter 4" in DESIGN.md. (A lotus leaf of chapter 4 is gone: the user found it too strong next to the acorn cap.)
- **The gear** ("Ausrüstung", `src/content/gear.ts`, `src/ui/gear-screen.tsx`): a button on the map opens the workbench with all that Seven owns. A click uses a thing, for free: the other way of a fork, a special weapon, a talisman. A click on a talisman or a special weapon in use takes it off, and its place stays empty (`progressAfterPick()`; the user, 2026-12-14 for the talismans, 2026-12-23 for the special weapons). Seven can also fly without a special weapon: then the cockpit shows none, and no bubble with a charge comes. A workshop only sells (102.2; the user, 2026-12-24: "it's better to just stick to buying and upgrading"): there is no button to use a thing, to take it off or to change the way of a fork. What he buys in a workshop is in use at once, also a way with a new step. A workshop opens the gear too, with the button "Gear" over Seven; "Back" then goes back to the workshop. In a level, the player can only look at the gear (97.0; the user, 2026-12-22: "just viewing when playing"): from the pause with the button "Gear", or at once with the button View of a gamepad. The fight stands still (`gearLocked` in `GameInfo`), and "Back" goes back to where the player came from. The bubble shows only while the pointer or the focus is on a thing (98.0; the user, 2026-12-22: "I don't need this instruction if nothing is selected"). "Back" is the small button at the top left, as on the map: the place at the bottom is free for the last fork.
- **The button "Gear" stands alone** (97.2; the user, 2026-12-22: "these symbols above the button gear are not needed anywhere"), on the map (not in the tutorial), in the workshop and in the pause. From 2026-12-13 on, two boards with the special weapon and the talismans stood over it. From 98.0 on, the gear does not show them either (the user, 2026-12-22): the ribbons "In use" on the bench say the same, and the talismans hang on Seven.
- **A new color for Seven** (the user, 2026-12-13; `src/ui/paint-pots.tsx`): each workshop shows the six colors: on their own page, and in the tutorial at the bottom right. A click paints Seven for 10 pollen (`PAINT_PRICE`). This is the only place for it (the user, 2026-12-13): the settings had the color for free before.
- **What the player sees** (the user: "Es sollte visuell besser dargestellt werden, was gekauft werden kann und was nicht"): each thing has a tag with its steps (a full light, an empty one, or a lock for a step of a later chapter) and one line about its state (`ThingLook` in `src/ui/bench-thing.tsx`):
  - bright paper with a golden edge and a green price: he can buy it;
  - the thing in the dark, gray paper, the price and a red "45 too few": too few pollen;
  - dark wood with a lock, "Comes later": the highest step that this workshop sells (2026-12-14; first "In the next chapter", which is wrong where a later workshop of the same chapter sells the next step);
  - dark wood with a green check mark: he has it (on the pages only the mark at the name, see "Pages of the workshop");
  - a talisman or a special weapon that he owns: "In use" ("Im Einsatz"), or "Yours" ("Gehört dir"). To change it, the player opens the gear;
  - the green ribbon "In use" on the top of a tag: the way that he uses now;
  - dark wood without an edge: the other way of a fork, also when he can buy its next step. Its price is green or red, as at the other things.
- **Only one way of a fork at a time** (the user, 2026-12-13: the workshop did not show it; `src/ui/way-pairs.tsx`): the two ways of a fork lie on one tray with the name of the part: "Stones", "Coating", "Barrel", "Drum" or "Attachment". The half with the way that he uses is lit with a golden frame and has a green ribbon "In use". The other half is dark. Between them lies a golden coin "or" ("oder"). In the gear, as soon as Seven owns both, the coin is a button that changes to the other one. (Since 2026-12-14: before, a "+" between the stones and the coating, and a small check mark for the way in use, were not clear to the user.)
  - **The general upgrades lie apart** (the user, 2026-12-14: "sollen irgendwie gesondert zu den anderen upgrades stehen, sonst wird was verdeckt"): strength, magazine and extra charge have their own mat "Basics" ("Grundwerte") under the ways, with the board of the values of Seven at its left (`src/ui/basics-board.tsx`). Before, they lay between the trays, with a green "+" between them, and covered the stones.
  - The bubble shows two values for each thing with steps: "Now" and, in green, "Next step" (the user, 2026-12-14: the bubble showed only the next one; `src/ui/step-values.ts`).
  - All steps of a way show at once (the user, 2026-12-14: "soll man gleich alle Stufen und was die machen können sehen können?"): the player keeps a way for long, thus the player sees where it goes. The two cards of a fork name the later steps. In the workshop and in the gear, the bubble shows all steps of the way under the pointer (`src/ui/step-ladder.tsx`): a check mark for the ones that Seven has, green for the next one for sale, a lock for the ones of a later chapter. A special weapon that he owns shows its four steps in the same way. The upgrades in plain steps (strength, magazine, charges) keep "Now" and "Next step": all their steps do the same thing.
  - The thing under the pointer shows what it would change: the next light of the strength is green, or the magazine shows "28 → 31" (`src/ui/basics-board.tsx`).
- **The choice at a fork comes first** (`src/ui/choice-screen.tsx`; the user, 2026-12-13: "Es muss dem Nutzer klar werden, dass man sich zwischen 2 Sachen entscheiden muss"): "Choose one of two" ("Wähle eins von beiden"). Only the two ways lie on the bench, big, each on its own mat with its name and what it does, and "or" between them. A click only picks a way: its card gets a golden edge and a check mark, the other one goes dark and shows "Later 250 pollen". The button "I take it!" ("Das nehme ich!") takes it. Then the normal workshop opens, and the way flies to Seven. Until then, the workshop sells nothing and the player cannot go on (`openChoiceIn()` in `src/content/workshop.ts`). "Continue" works only 0.7 seconds after the workshop opens, also after the gear: it comes nearly at the same place, and a double click must not leave the workshop.
- **The overview of all upgrades** (the user, 2026-12-14; `src/ui/catalog-screen.tsx`): the button "All upgrades" ("Alle Upgrades") in the settings. Three pages: the "Kernspucker", the special weapons and the talismans. A table has a line for each thing and a column for each chapter. Each step stands with its price in the first chapter that sells it, and "Later" holds the steps that no chapter sells yet. What Seven has is gold. All of it comes from the plan of the campaign (`src/content/catalog.ts`): a new stock of a workshop changes it.
- **The music page** (the user, 2026-12-15; `src/ui/music-screen.tsx`): the button "Music" ("Musik") in the settings. It shows each piece of music of the game in four groups: the menus (the title, a shower of rain), the maps (the tutorial and each chapter, since 80.0), the places with their variations (piece 1, 2, 3: after each workshop of a chapter, the next one), and the bosses with the line of their place in the campaign. A click plays a piece, and the piece that plays is gold. The lists come from `src/content/music.ts`, the same lists that the game plays from.
- **To test it at once:** `?campaign=fork-workshop&pollen=400`, or `?campaign=leafcutter-workshop&core=pierce&steps=2&barrel=double&special=silk&talisman=amber&pollen=900`. For the coating: `?campaign=dragonfly-workshop&coat=resin&pollen=900`. For the attachment, add `&top=fan` or `&top=crank`.
- **Later** (the user, 2026-12-13): each upgrade and each talisman shows on the "Kernspucker" and on Seven (for example a bigger drum, or the talisman on his body). The function comes first. Some show already: the barrels, the attachment and, since 95.0, all talismans (see "The pendants on Seven").

### The workbench (built in version 60.0)

The user's wish (2026-12-10): the menu of the workshop was cut off in small windows, and the workshop shall be a picture with effects, "something completely creative". Now the workbench of the mechanic, seen from above, fills the field when the workshop opens (`src/render/workbench-view.ts`, its painted bench in `src/render/workbench-painter.ts`):

- **The scene:** warm planks with grain, knots and nails, a spool of red thread, pins and spilled pollen (the curls of shavings showed as half circles that did not belong there: gone since 66.0, the user, 2026-12-13); dark at the edges. The "Kernspucker" lay big in the middle until 2026-12-14: the user did not need it there, and it took the place of the things. The mechanic (in the nest her sister, the ant-mimic spider) stands at the top right and waves; she greets Seven in a bubble with a dark line, and its tail goes in a bow to her face (the user did not see that the first bubble came from the spider). Seven stands at the bottom right and shows his spots. He carries his "Kernspucker" with the barrel and the attachment that he uses (96.0: before, the old gas tank was on his back here).
- **The offers are things on the bench** (`src/models/workshop-items.ts`): a cherry stone with a glowing heart (the strength), a drum full of stones (the magazine), a pot of black paint with a brush (a spot). They lie on four mats: the ways of the "Kernspucker", the basics, the special weapons and the talismans. Each thing has its fixed place (`src/render/bench-places.ts`). The workshop has up to five pages (see below). Only the workshop of the tutorial, which sells just a spot, has no pages. Over each thing lies a button (`src/ui/bench-thing.tsx`, the places in `src/ui/offer-places.ts`) with a tag of paper: its name, its steps and its state. The bubble of the mechanic says what the thing under the pointer does. The thing under the pointer grows and glows.
- **Pages of the workshop** (from chapter 1 on since 100.2, the user, 2026-12-23; 96.0 had them from chapter 3 on; the user, 2026-12-22, about the bench with all things on it: "don't you think is is a little packed?"). Tabs over the bench (`src/ui/bench-pages.tsx`): "Basics" (the strength, the magazine and the extra charge, with the board of the values of Seven; first since 97.2, the user, 2026-12-22), "Seed Spitter" (only the ways of the forks, in a grid of three by two; the coating lies under the stones, the attachment under the barrel, and the place under the drum is free for the fork of chapter 8), "Special weapons", "Talismans" and "Color" (the six colors of Seven; the user, 2026-12-22: "changing the color should be its own tab"). Only the things of the open page lie on the bench, larger and with room around them. A tab shows how many of its things the player can buy now, and a sticker if news lies there: thus the player does not miss a page. With a gamepad, only LB and RB change the page: the cross and the stick do not reach the tabs (the user, 2026-12-23), and the first thing of the new page gets the focus. The mechanic, Seven, his gear, the pot of paint for a spot and "Continue" show on each page. Each workshop opens with the first page (`benchPage` in `src/game/game.ts`). On the pages, a thing with nothing more to buy has only its name with a check mark: no lights, no "Highest step". A talisman that Seven owns and does not wear still shows "Yours" and "Use it". The last step of a special weapon is a star, on the tag and in the bubble: it gives a new feature (the user, 2026-12-22). The bubble still says all. The tabs are tongues of the mats, in their colors, close together at the left: spread over the bench, the user read each one as the title of the column under it.
- **A page with nothing to buy is closed** (98.0; the user, 2026-12-22; `saleOn()` in `src/render/bench-places.ts`): its tab is pushed in behind the mat, faded, with a check mark ("you have all of it here") or a lock (a later workshop sells more steps). Neither the mouse, the keyboard nor LB and RB open it. A page with things that are only too dear stays open: the player sees for what he can save. The workshop starts on the first page with something to buy, and with nothing left on the colors. The page on which he buys the last thing stays open until he leaves it. To change what Seven uses, there is the gear.
- **The bubble says what a thing with steps does** (98.0; the user, 2026-12-22: "we are kind of missing the information what an already bought item does"): one short line over the steps (`itemBriefs` in `src/ui/texts.ts`), for the upgrades, the ways and the special weapons, in the workshop and in the gear. The first step of a special weapon has a value now ("3 s in the silk") in place of "plain strength".
- **The look of the bubble** (98.0; the user, 2026-12-22, about five lines in one column: "visually, I don't like it"): the name and the short line stand at the left, and the steps on a card at the right. Each step is a coin on a sewn thread: gold for a step that Seven has, green for the next one, pale for a later one (with a lock when this workshop does not sell it), and a star for the feature of a special weapon (`src/ui/step-ladder.tsx`). An upgrade of the basics shows "Now" and "Next step" on the card. Without a next step in this workshop, it shows "Now" and "Highest step" or "Comes later": before, the bubble still offered "15 % more shots" for a full magazine (the user, 2026-12-22).
- **The tabs are tongues of leather** (98.0; the user, 2026-12-22: "tabs are nice but could be visually better"): the weave and the seam of the mat, the open one higher and in one piece with its mat, the others lower and in the shade behind it. The button "Continue" stands in the middle of the screen, also over a page with a mat at the left (the user, the same day).
- **Each decision has its own mat** (97.2; the user, 2026-12-22: "Every decision should get its own leather patch"): the two ways of a fork lie together on one stitched mat, in each workshop and in the gear (`FORK_MATS` in `src/render/bench-places.ts`). The seam of the mat is the only frame of the pair (98.0): the two halves lie inside it with the same gap on all sides, and each way lies in the middle of its half (`src/ui/way-pairs.test.tsx`).
- **News at a look** (the user's wish, 2026-12-17, built in 83.0): a thing that no workshop before sold has a red sticker "Neu!" at its top, and a thing that Seven has, with more steps for sale than in each workshop before, has a gold sticker "Upgrade!" with an arrow up (first "Neue Stufe": the user found it odd). Both have a ring of light that pulses until the pointer was on the thing once. The sticker stays until the thing is bought. The game computes this from the plan of the campaign (`soldBefore()`, `newsOf()`). The talismans are random: since 84.0 (schema 17), the save knows the talismans that the workshops laid out for Seven (`seenTalismans`), and a talisman that he did not see yet is new. The first workshop that sells things (the fork of chapter 1) has no marks: all things there are new, and a mark on each thing does not help. At a fork, the two ways count as seen: the cards of the choice showed them. The spots are never news.
- **A purchase is a small show:** the thing flies in an arc to Seven and shrinks; golden sparks burst there (a spot: black paint), Seven bounces, the mechanic works, and the thing comes back to its place.
- **It fits each window:** no list and no scrolling. The jar of pollen and the hint are at the top left, "Continue" at the bottom.
- **Painted pictures later** (the user, 2026-12-10: "first good"): the user thinks that the workbench needs painted pictures later, in place of the 3D models of the things.
- **Still open:** the legs of the spider that screw the part on, a weapon that looks different after each upgrade, the pollen that runs from the jar into a funnel, and at a fork the other thing that rolls off the bench.

### The first workshop (built in version 48.0)

The level "Workshop" ("Werkstatt") of the tutorial, before the mini boss (`{ kind: "workshop" }` in `src/content/campaign.ts`). The user's idea:

- **A scene in the garden** (the user's ideas), seen from above as the whole garden: no enemies, and the player controls nothing. We fly to a tall tree: the flight gets fast and brakes (`VISIT.approach`), and all layers move with it, so the foot of the tree comes in with the lawn and nothing flies in by itself. The tree is a 3D model with a perspective (the user chose it in a prototype on the branch `prototype/tree-perspective`, 2026-12-04): a shader gives each point the view of a camera that looks straight down from a height (`CAMERA_HEIGHT` in `src/render/tree-perspective.ts`). At the ground, it is the flat view of the painted lawn; higher parts look larger and lean away from the middle of the view, more and more as we come near (as the houses of GTA 2). The trunk rises to the top right out of the field, with branches and clumps of painted leaves. Its roots grow out of its foot in 3D and go into the lawn, where their painted part goes on; its soft shadow lies on the lawn. The lower part of the tree gets the same haze as the lawn, less and less with the height: the foot has no edge to the ground (the user saw it as "under water"). The shop is like a tree house (the user's wish, 2026-12-04): a deck of planks around the front of the trunk, with a rail at its edge and a round mark where Seven lands, a lantern whose warm light flickers on the planks, the light of the shop that falls out of the entrance, a crate with a spool of silk on it and tools on the planks, a small entrance in the bark, a round knothole with a warm light in it (an arch with straight sides showed as a rectangle from above), and a shop sign over the door (a gear and a wrench, no words): a round board of wood, in the middle over the door, held by one nail at its top, as in a drawing of the user (2026-12-09). Its bottom stands a little off the bark (flat on the bark, it showed as a thin strip from above). It is high over the door: lower, it covered the door in the view. From above, what is higher on the trunk is nearer to the camera and lies further out in the view: thus the sign shows beside the entrance, to the outside. (The sign stood on the deck first, then on an arm with ropes; the user wanted it nailed over the door.) The sign faces the bottom of the view, where Seven comes from: from above, a sign that leans on the bark shows turned by a quarter (the user saw it). The mechanic looks at Seven all the time. The mechanic stands in the entrance and waves, and a "!" bobs over her. The tree comes from out of the field (it never pops up, also in the middle of a journey). Seven hovers in the middle. At 3 seconds, when her deck is in the field, he sees her (his motion "surprise", and a "?" over his head), at 3.6 seconds he turns to her (the scene gives him a heading), and at 4.3 seconds he flies to her in 1.8 seconds: straight to her, on a light S line that starts and ends in her direction, always with his head in his direction (so he does not lean to the side). He lands on the mark of the deck, in front of her (his motion "land"), turns to her, and she jumps for joy (her motion "jump") and sits (his motion "perch"). The "!" and the "?" have the look of the titles. They always stand over the figure and never cover it (the user's rule), and they go to the side with the head when the figure turns. There is no hint. The pictures are `src/render/shop-tree.ts`, `src/render/shop-front.ts` and `src/render/shop-view.ts`; the scene is `sceneInput()` in `src/sim/lesson.ts`. (First versions let the player fly to a shop, then showed a tree from the side, then a flat limb on the lawn: the user wanted a scene, the view from above, and the perspective.)
- **The workshop opens** half a second after he landed, with no cheer and no fanfare (the screen "workshop", `src/ui/workshop-screen.tsx`). Since 60.0, the workbench fills the field, as in each workshop (see "The workbench"). (Before, the menu was a board of dark wood at the left side of the field, and the scene at the shop stayed free at the right: the user saw a menu in the middle cover the mechanic and Seven.) She says: "My sisters and I are working on a few things. Come by soon, and I will show you what I mean." (the words of the user, 2026-12-14). Dark drawings of later things lie on her bench (`src/ui/bench-drawings.tsx`). The screen shows his pollen (the jar of pollen with the number: full when Seven can buy the dearest thing), and a hint asks: "Buy a spot". With too few pollen for each of them, the hint says so. "Continue" goes back to the map: the workshop counts as won. The music is the calm music of the map of the chapter (`MAP_MUSIC`).
- **No upgrades here** (the user, 2026-12-12): the workshop of the tutorial sells only spots. Until 65.0, it sold the first step of the strength and of the magazine for 20 pollen each.
- **The upgrades last** for the whole campaign: each game of the campaign starts with them. The free play has none.

### The workshops of the ant nest (built in version 54.0)

The workshops of chapter 1: "fork-workshop" (the fork, at the entrance), "nest-workshop" (after the bullet ant), "cracker-workshop" (after the seed cracker) and "queen-workshop" (just before the queen). The first two came in 54.0 (then after the nuptial flight and before the queen); the user's wish (2026-12-09): they work first, their 3D models come later. The fork workshop and the cracker workshop use the first mound, the queen workshop the second mound. The workshops of chapters 2 to 5 stand on a stump, a basket, a raft and a barrel (`SHOP_STANDS` in `src/content/campaign.ts`), with the same rules.

- **The first mound (built in 56.0):** a sister of the mechanic runs it, an ant-mimic jumping spider (as Myrmarachne: she looks like an ant and lives among the ants without harm; `src/models/antspider.ts`). She has the teal sleeves, the belt and the goggles of her family, a dark red-brown fur, a long, narrow back body, and a headband with false antennas: her disguise. The gallery shows her too. Her workshop is on the flat top of a high mound of earth, a 3D shape with the perspective of the tall tree (`src/render/mound-view.ts`, its pictures in `src/render/mound-painter.ts`): its top is as high as the deck of the tree, near the camera. Thus the workshop is as large as Seven, while the small ants walk on the floor far under it (the user, 2026-12-09: a first version lay flat on the floor, and its things were much too large next to the ants). On the top: the entrance down to her workshop, a hole with a rim of earth, warm light on its lower inner wall and the top of a small ladder in it (its first version had its brightest light in the middle: the user saw a lump), a bottle cap where Seven lands (with the mark of the first workshop), a lantern (a glass bead with a glowworm in it, its light flickers), the sign of the workshop (the round shop sign of the first workshop as a 3D model, a fifth of it stuck in a heap of lumps of earth and stones in the colors of the top, with loose rubble around it: the user's wish, 2026-12-09; a smooth half ball stood out too much), pins and a thimble. (A workbench of the shell of a sunflower seed was in the first version: from above, the user could not see what it was.) She stands on the top in front of the entrance, reared up to Seven by 45° (the camera sees her back and her face; the mechanic of the first workshop too, since 56.0: the user found them wrong from the front and fully from above, and wanted a middle). Her body faces the bottle cap, where Seven lands, and only her head follows him: her whole body turned after him on the spot, and the user found that it did not look good. A soft shade lies under her, and the warm light of the entrance falls on her and on Seven (a light of the scene, `WARMTH`): she belongs to the place (the user found that she and the place looked as from two games, and named Ori as a model). She waves, and a "!" bobs over her, as at the first workshop; Seven is surprised, flies his loops and lands on the cap, where a soft shade comes under him (on each shop; `PERCH_SHADE` in `src/render/player-view.ts`) (`SPOTS.mound` in `src/sim/lesson.ts`). The mound comes with the ground in the arrival.
- **The second mound (built in 56.0):** the same sister, on a second mound at the brood, just before the queen (`stand: "brood"`, `createMoundView("brood")`). She ran ahead of Seven. It has its own shape and its own things (the user's wish, 2026-12-09: the same mound in other colors was not enough): long, in the shape of a bean (`edgeOf()`), with a wide foot, a round belly and lumpy slopes (`PROFILES`, `lumpOf()`). The top is warmer and redder (`TINT`), and the light of the scene is orange (`WARMTHS`). In the place of the entrance lies an empty pupa case of silk with rings, open at its front: her workshop is in it, warm light shines through a curtain of silk (`PUPA`, `createPupa()` in `src/render/mound-view.ts`). On the top lie a pile of ant eggs, a spool of red thread with a loose end, a burnt match and glowing mushrooms with a pale green, flickering light (`GLOWS`); the sign in its heap stands at the left (`MOUND_SIGNS`). Only the bottle cap is as on the first mound: Seven lands on it (`SPOTS.brood`). A test checks that each thing lies inside the edge of the top (`THINGS_ON_TOP`).
- **The greetings:** each workshop has its own words (`greeting` of the level, `workshopGreetings` in `src/ui/texts.ts`): the mechanic of the garden "promise" (her sisters work on new things), in chapter 1 "fork" (the fork of the stones), "disguise" (her false antennas), "grains" (after the seed cracker) and "ahead" (she ran ahead: the queen is near). Each workshop of chapters 2 to 5 has its own words too (`WORKSHOP_GREETINGS` in `src/content/campaign.ts`).
- **A longer flight** (the user's wish of 2026-12-09: the flight to the spider was too short, except in the tutorial): to a mound, Seven flies 4 seconds in place of 1.8, on a wider S (`FLIGHTS` in `src/sim/lesson.ts`). The garden keeps its short flight.
- **One stunt for each workshop** (the user, 2026-12-09: a trick before the landing or loops, not both; `trick` of the `ShopPlace`, `STUNTS`): at the workshop after the bullet ant two loops on the first part of the S line, as a stunt pilot (`LOOPS`, `flightPlace()`: a circle on the line, slow at its start and end; his heading follows the line). After the seed cracker the trick "flip", before the queen the trick "twist", before he lands. The fork workshop has no stunt. The later chapters use the same stunts: a flip after the first mini boss, a twist after the second, and loops before the end boss (chapter 2: a flip). A first version had both at each mound. A `stand: "mark"` (no model) is still possible: Seven sees nobody, turns to the mark, flies to it and looks up after he lands.
- **A trick before he lands** (the user's wish: a variation, and a cool trick at each workshop): a somersault forward ("flip") or a somersault with a full twist ("twist"). It ends just before he lands (`trickStart()` in `src/sim/lesson.ts`): his landing does not cut it off. He gets larger in it: he is higher. The sound is a whoosh. The trick is a motion of Seven (`src/models/seven.ts`); the gallery shows it too.
- **The forms:** each workshop has the form of the level before it (in the journey, no passage): "burrow" after the bullet ant, "granary" after the seed cracker and "nursery" after the brood chambers. The fork workshop has the form "trails", as the entrance after it. The passage to the hill of the queen comes after the last workshop.
- **The upgrades and their prices:** see "The workshop and the mechanic". Until 65.0, the steps cost 45 to 110 pollen, and the levels gave pollen by chance.
- **The hint** "Buy an upgrade" shows until the player buys a step in this workshop: the steps of a workshop before do not count.
- **A saved game** from before 54.0 stays valid: the data file keeps the ids of the won levels as text. In 54.0, the next level of a player who had already won the cave-in was the new workshop.

## The mentor

An old scarab (the user's choice, see "The mentor" in DESIGN.md, topic 12).

- **He brings the gifts** (the user, 2026-12-23; built in 100.0): in the first workshops of chapters 3 and 6, he waits at the shop when Seven flies in (`mentor` of the shop, `src/render/shop-view.ts`), stands at the bench in the place of the mechanic and gives Seven the gift with his own words (`src/ui/gift-screen.tsx`). Then he leaves, and the mechanic sells her things as always.
- He sells nothing.

A plan of 2026-12-01, not built yet: he tells the story, in encounters between the levels (see "Terms"). He introduces the boss and gives tips.

## When Seven dies

When Seven loses all his spots:

- The end screen offers "Play again" (the level starts again) and "Map". This also holds for the boss fight. In the journey, "Play again" starts at the last checkpoint.
- The new try starts with the spots that Seven had at the start of the level: each level starts with at least 3 (`LEAST_SPOTS`). A player with few spots does not get stuck before a workshop.
- **The heart of an end boss** (the user, 2026-12-12; `heartOf()`): the end boss of a part (the big caterpillar, the queen of the ants, the stag beetle, the wasp queen, the giant mosquito, the Iron Woodlouse) drops a special heart a moment after it bursts (else the light of the blast hides it). It gives Seven all 7 spots back for the next chapter. It sinks to the lower half of the field and waits there: the level goes on only after Seven took it. The hint "Catch the heart!" shows. Skipping the tutorial gives all spots too.
- **The little heart of a mini boss** (the user, 2026-12-12: "that is fair"; `little-heart`): a mini boss in the middle of a chapter drops a little heart that gives one spot. It is a normal drop: it sinks in its bubble and leaves the field at the bottom. The level waits until Seven took it or it is gone.
- The upgrades that the player bought stay.
- The pollen from this level is gone. The pollen from the levels before stays: the game saved it.

## Saving

The campaign keeps its progress in the data file of Bugfight (`campaign` in `src/schema.ts`; a stateful app since 28.0, the campaign since 31.0). Today the schema version is 26. The data file is optional: without a data folder, the progress lasts until the page closes.

The game saves at the end of each won level (also of a hazard level and of the boss fight) and after each purchase in the workshop. When the player stops in the middle of a level, that level starts again at the next start. The next level is the first level of the list that the player has not won. An id that the list does not have does no harm: thus a removed level (for example the cave-in) breaks no file. A new level gets a new id (`LEVEL_IDS` in `src/content/campaign.ts`). The data file keeps:

| What                                                                                                     | Since            |
| -------------------------------------------------------------------------------------------------------- | ---------------- |
| The ids of the won levels (`cleared`) and the pollen of Seven                                            | 31.0, schema 3   |
| The steps of the upgrades (`upgrades`)                                                                   | 48.0, schema 5   |
| The flow of the campaign (`flow`, a setting)                                                             | 53.0, schema 7   |
| The spots of Seven (`spots`)                                                                             | 60.0, schema 9   |
| The ways of the forks (`forks`) and the pollen that each level gave (`earned`)                           | 65.0, schema 10  |
| The ways with their steps (`ways`), the special weapons, the talismans and the dealt talismans (`shelf`) | 66.0, schema 11  |
| The coating of the stones (`forks.coat`)                                                                 | 68.0, schema 12  |
| The attachment (`forks.top`) and the power of each special weapon (`powers`)                             | 69.0, schema 13  |
| The levels with each bonus, for the map (`bonuses`)                                                      | 71.0, schema 14  |
| The look of Seven (`sevenLook`, a setting)                                                               | 76.0, schema 15  |
| The aim of the barrels (`barrelAim`, a setting)                                                          | 90.0, schema 19  |
| The gifts of the mentor (`gifts`)                                                                        | 100.0, schema 23 |
| The trigger (`forks.trigger`)                                                                            | 101.0, schema 24 |
| The difficulty (`difficulty`, a setting)                                                                 | 105.0, schema 26 |

The best score of a level is not saved (later, maybe). The migrations are in `src/migrations/`.

## Address options for tests

`readOptions()` in `src/game/game.ts` reads them. A page with options in its address saves nothing, as in the free play, with one exception: with only `?log` and `?fps`, the game still saves (`savesWith()`). DESIGN.md ("How to run the game") lists the options of the free play.

- `?campaign=mini-boss` (or another id of a level, `LEVEL_IDS`) starts the campaign at that level: all levels before it count as won. Seven has all upgrades of the parts before, and the first way of each fork that he passed. `?campaign=all`: all levels are won (for tests of the whole map).
- `?owned=all` (98.0) with `?campaign=`: Seven owns all that the workshops sell, on its last step. For example `?campaign=mantis-workshop&owned=all`: a workshop with nothing left to buy.
- `?pollen=60` gives Seven that many pollen, for tests of the workshop (`?campaign=workshop&pollen=60`).
- With `?campaign=`: `?core=`, `?coat=`, `?barrel=`, `?drum=`, `?top=` and `?trigger=` give Seven this way of a fork, `?steps=2` its step (1 to 4), `?special=` a special weapon (`?steps=` is also its step) and `?talisman=` a talisman. For example `?campaign=fork-workshop&pollen=400`, `?campaign=leafcutter-workshop&core=pierce&steps=2&barrel=double&special=silk&talisman=amber&pollen=900`, `?campaign=dragonfly-workshop&coat=resin&pollen=900`, and `&top=fan` or `&top=sight` for the attachment, and `&trigger=rapid` or `&trigger=drawn` for the trigger.
- `?flow=journey` makes the campaign a journey (see "The journey").
- `?hazard=bottles` (or another name in `HAZARDS`, but not the rain) puts this hazard into the free play, for example `?hazard=bottles&scene=picnic`. `?form=hollow` gives the free play a form of its scene.
- `?fps` (or `?fps=true`, the user's wish, 2026-12-17, 84.2) shows the pictures per second at the top right of the field: green from 55, yellow from 30, red below (`src/ui/fps-counter.tsx`). During the game it stands in the corner, in the menus under the button of the full screen.
- `?log` writes a log of the play (the user's wish, 2026-12-12; `src/game/play-log.ts`): the spots, the pollen and the hits of each level, each wave, each purchase and each late picture. The lines go to the console of the browser, and the menus have a button that copies them.

## Pictures

Each chapter needs some painted pictures, made with the image model (see STYLE.md):

- the location at the start of the chapter
- the workshop with the sister of the mechanic
- the scene with the mentor
- the boss before the fight
- the end of the chapter

That is about 5 pictures for each chapter, and about 50 for the 10 chapters of the campaign.

## Open questions

- What the mentor says, and his name ("Scarab" and "Skarabäus" for now).
- The story of the campaign.
- If the death's-head hawkmoth is the final boss (see "The order of the chapters").
- The gift of chapter 9.
- The levels, the hazards, the prices and the steps of the upgrades in chapter 10.
- How the sisters of the mechanic differ from each other. (Only the sister of the ant nest has her own figure: the ant-mimic spider.)
- If the gas comes back into the campaign (it is off for now, see "Weapons").
- If the strength 2 to 3 is still enough for the queen of the ants for a player (see "Chapter 1").

Answered since the first plan:

- The levels of each chapter and their waves, the enemies, and the attacks and phases of the bosses of chapters 1 to 5: see the chapters, and the bosses in DESIGN.md.
- Does the free play stay? Yes: it has all enemies, bosses and locations (see "The frame of the campaign").
- Which special weapon does Seven get first? The silk bomb, from the start (2026-12-21; before, he tried both in the tutorial and took one; see "Weapons").
- Are extra lives for sale? Yes, spots, since 60.0 (see "The workshop and the mechanic").
- The journey: it stays a setting, with "Level by level" as the default (the user, 2026-12-15, see "The journey").
- The battle music for each boss: built (2026-12-13, see "The entrance of a boss").
- The changes to `DESIGN.md` that the campaign needed are made (2026-12-15).
