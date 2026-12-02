# Bugfight: campaign

This document describes the campaign of Bugfight: chapters, levels, the shop, the currency and what happens when Seven dies. The user decided the main points on 2026-12-01. Nothing of it is built yet.

The rest of the game (figures, weapons, enemies, scenes) is in [DESIGN.md](DESIGN.md). Its section "Terms" and its topic 8 explain the words of the game, for example spot, gas, "Kernspucker" and drum. The style of the painted pictures is in [prototypes/bugfight/art/STYLE.md](../../prototypes/bugfight/art/STYLE.md).

## Terms

- **Chapter:** one location with its levels and a boss at the end. German: "Kapitel".
- **Level:** one part of a chapter that the player plays in one go. German: "Level". There are three kinds: a level with waves, a hazard level and the boss fight. Encounters are not levels.
- **Wave:** one group of enemies in a level. A level with waves has one or more waves.
- **Hazard level:** a level without waves. Seven must dodge things that fall or attack, for example rain drops.
- **Boss fight:** the last level of a chapter.
- **Workshop:** the shop. A sister of the mechanic runs it. German: "Werkstatt".
- **Encounter:** a short scene with a character between two levels: a workshop, or the mentor. It shows a painted picture and a few lines of text. The player clicks to go on. A conversation has no choices.

## Build chapter 1 first

The full campaign is much work: 9 chapters, 9 bosses and a mini boss, workshops and hazard levels. The bosses cost the most. Each one needs its own model, its own attacks and several phases.

Thus we build **the tutorial and chapter 1 completely first**.

**The tutorial** is in the garden (the user decided this). It teaches the controls: move, the primary weapon, the gas, the special weapon, pollen and the drops. It ends with a **mini boss** (the user decided this on 2026-12-02): a first, easy boss fight that teaches how a boss works. Proposal: it is short (1 to 2 levels before the mini boss), and it has no workshop.

**Chapter 1** is the ant nest. Its boss is the queen of the ants (the user decided both). The scene of the ant nest is in the game since version 24.0. Chapter 1 has 5 levels and 2 encounters:

1. Level with waves
2. Level with waves
3. Hazard level
4. Level with waves
5. Encounter: the mentor introduces the boss
6. Encounter: the workshop
7. Boss fight: the queen of the ants

Then the user plays it and decides if the structure is fun. Only after that do we build chapters 2 to 9.

## Structure

- The campaign starts with the **tutorial in the garden**.
- After it come **9 chapters** (see "The order of the chapters"). Each chapter is one location. **Chapter 1 is the ant nest.** The last chapter is special: the night in the garden, where the campaign started.
- Each chapter has **4 to 6 levels**. One level takes 2 to 5 minutes.
- A **boss** ends each chapter.
- Each chapter has **1 to 2 encounters**. **A workshop always comes directly before the boss.**

An example of one chapter:

1. Level with waves
2. Level with waves
3. Encounter: workshop
4. Hazard level
5. Level with waves
6. Encounter: the mentor
7. Encounter: the workshop
8. Boss fight

This chapter has 5 levels and 3 encounters. A later chapter can have a second workshop in the middle, as here. Chapter 1 has only the workshop before the boss.

## The order of the chapters

The user decided the order on 2026-12-02. The proposals for the bosses are ideas that we keep: the user decides later if we use them. **The whole campaign takes place in summer.** Thus the autumn garden is not a chapter: it stays a location of the free game only. The same holds for a winter: in winter nearly all insects rest (ants deep in the nest, the queens of the wasps hidden, beetles and caterpillars in the soil).

The campaign goes from the earth up, and it ends at night in the garden, where it started. "Decided" marks what the user decided. "Proposal" marks the ideas that the user has not decided yet.

| Part      | Location (scene)               | Boss                                    | Status of the boss                       |
| --------- | ------------------------------ | --------------------------------------- | ---------------------------------------- |
| Tutorial  | Garden (`garden`)              | Mini boss: a large caterpillar          | Built in 29.0 (free game, tab "Bosses")  |
| Chapter 1 | Ant nest (`antnest`)           | The queen of the ants                   | Decided; a draft of her figure (gallery) |
| Chapter 2 | Forest floor (`forest`)        | A stag beetle                           | Proposal                                 |
| Chapter 3 | Picnic (`picnic`)              | The queen of the wasps, a giant wasp    | Decided                                  |
| Chapter 4 | Pond (`pond`)                  | A giant mosquito                        | Decided                                  |
| Chapter 5 | Vaulted cellar (`cellar`)      | A giant woodlouse                       | Proposal                                 |
| Chapter 6 | Greenhouse (`greenhouse`)      | A praying mantis                        | Proposal                                 |
| Chapter 7 | Sunflower field (`sunflowers`) | A grasshopper                           | Proposal                                 |
| Chapter 8 | Cave (`cave`)                  | A giant spider                          | Decided                                  |
| Chapter 9 | Garden at night (`night`)      | The final boss: a death's-head hawkmoth | Final boss decided, the moth a proposal  |

Ideas for each boss. Each boss fits its location and brings a mechanic of its own:

- **Mini boss of the tutorial: a large caterpillar** (decided on 2026-12-02). It is slow and eats a leaf. Its attacks are few and easy to see. It teaches what a boss is: a bar of its health, a weak spot, and phases. The caterpillars are enemies of the game already.
- **The queen of the ants** (chapter 1): see "Build chapter 1 first".
- **A stag beetle** (chapter 2, proposal): it lives in dead wood, as the fallen trunk of the forest floor. Its phases: first its large pincers, then its armor, then it is angry. (An idea of 2026-11-30.)
- **The queen of the wasps, a giant wasp** (chapter 3): the picnic attracts the wasps. The wasps and their nest are enemies of the game already.
- **A giant mosquito** (chapter 4): it lives at the water of the pond. The mosquitoes and the malaria mosquitoes are enemies of the game already.
- **A giant woodlouse** (chapter 5, proposal): it lives in the damp cellar (its German name is "Kellerassel", the woodlouse of the cellar). It rolls itself into a ball that cannot be hurt, rolls across the field, and opens again: then it is open to the shots.
- **A praying mantis** (chapter 6, proposal): it lives in the warm greenhouse. It hides as a stem among the plants and strikes fast. It never holds Seven: the user does not want a loss of control.
- **A grasshopper** (chapter 7, proposal): it jumps from flower to flower of the sunflower field and kicks.
- **A giant spider** (chapter 8): the cave is full of spiders. The cocoons of the cave (a shot cocoon releases spiderlings) and the spider mothers fit this chapter.
- **The final boss: a death's-head hawkmoth** (chapter 9, proposal): a very large moth that flies at night, with the picture of a skull on its back. It comes to the light of the lanterns in the garden at night. It is large and eerie: a boss for the end.

## The entrance of a boss

The user's idea (2026-12-02): each boss fight starts with an **entrance**, as in action games such as Silksong (the user's example). Bugfight has its own look for it. It applies to each boss, and to the mini boss of the tutorial too.

1. **The boss comes in** from its place in the scene, for example the queen of the ants out of a tunnel, the giant spider down on its thread, the moth out of the dark to the light of a lantern.
2. **The cry:** the boss rears up and cries out. The picture shakes (the screen shake of the effects), the scene gets dark and nearly gray, rings of light with sharp spikes grow out of its mouth (as in Silksong), and dust or pieces of its scene fly through the air. The particles are not golden: golden dots are the pollen.
3. **The name:** at the bottom right (the cockpit is at the bottom left), a small line over a large name, in the font of the title of Bugfight, for example "Chapter 1" over "The Queen of the Ants" (German "Kapitel 1" and "Die Ameisenkönigin"). The name shows for 2 to 3 seconds and fades out. The texts are in English and German.
4. **Then the fight starts.** During the entrance, nothing can hurt Seven, and the boss does not attack.

Notes for when we build it:

- The entrance is short: about 3 seconds. After Seven dies, the boss fight starts again (see "When Seven dies"): then the entrance is shorter, or a click skips it.
- The sound of the cry comes with the sound of the game (not built yet).

## Hazard levels

A hazard level makes the game less uniform. Seven dodges things, and sometimes he shoots at them. Each chapter gets a hazard that fits its location:

| Location        | Hazard                                      |
| --------------- | ------------------------------------------- |
| Garden          | A shower of rain: giant drops, a sprinkler  |
| Pond            | A frog snaps with its tongue                |
| Sunflower field | Falling seeds, a bird that pecks            |
| Garden at night | Moths around a lamp, a bat                  |
| Autumn garden   | Falling chestnuts and acorns                |
| Vaulted cellar  | Dripping water, a mousetrap                 |
| Greenhouse      | The gardener sprays poison: clouds to dodge |
| Ant nest        | A tunnel caves in: falling clods of earth   |

Start with **one kind** of hazard level: dodge things that fall. Only the look changes for each location. Other kinds come later, for example "protect a larva" or "survive for a time".

Rules of a hazard level:

- It ends after a fixed time.
- A hit costs one spot, as the hit of an enemy does.
- Some things break when Seven shoots them, for example a large drop. They can drop pollen.

## Numbers

All numbers go into `src/content/tuning.ts`, as today: pollen, the bonus, the drop rates, the time of a shield or a rush, the prices and the steps of the upgrades. We find them while we build chapter 1.

## Currency: pollen

- **Pollen is the only currency.** There is no second currency, for example nectar.
- Seven collects pollen in a level, as today.
- **Bonus:** a level without damage gives extra pollen.
- The player spends pollen in the workshop.
- **The score is separate.** It comes from the performance and shows at the end of a level: kills, hit rate, no damage. A purchase does not lower the score.

## Drops

The weapon capsules go. With the workshop, they would be a second way to get stronger, and the balance would break.

New drops:

- **A spot comes back:** one life.
- **A charge for the special weapon.**
- **A shield:** Seven cannot be hurt for some seconds.
- **A rush:** double rate of fire for some seconds. It keeps the good feeling of the capsule, but only for a short time.

No drops of ammunition for the primary weapon: the drum and the dandelion clock grow back by themselves.

## Weapons

Seven always carries three weapons:

| Slot      | Weapons                                                      | Change          |
| --------- | ------------------------------------------------------------ | --------------- |
| Primary   | One of: burning glass, "Kernspucker", dandelion (more later) | In the workshop |
| Secondary | The gas. Always.                                             | Never           |
| Special   | One of: chestnut rocket, silk bomb (more later)              | In the workshop |

The workshop also unlocks new weapons.

**The start** (the user decided this): 0 pollen, the "Kernspucker" and the chestnut rocket. These are the defaults of today. The player unlocks the burning glass, the dandelion and the silk bomb in the workshop.

## The workshop and the mechanic

- The mechanic (the jumping spider in the gallery) has **many sisters**. Thus a sister can run a workshop at each location. Spiders hatch from one egg sac in large numbers, so this fits.
- In the workshop, the player:
  - buys upgrades: **strength** (today the fire power from the capsules), **magazine size**, **reload speed**, **capacity of the special weapon**
  - unlocks weapons
  - changes the primary weapon and the special weapon
- **No extra lives for sale.** Seven has 7 spots, and they are his 7 lives. The name of the hero depends on it.
- Prices and the number of upgrade steps are open.

## The mentor

- The mentor (the old scarab in the gallery) tells the story.
- He introduces the boss and gives tips.
- He sells nothing.

## When Seven dies

When Seven loses all 7 spots:

- The level starts again. This also holds for the boss fight.
- The upgrades that the player bought stay.
- The pollen from this level is gone. The pollen from the levels before stays: the game saved it.

## Saving

The campaign keeps pollen, upgrades and progress. Thus Bugfight becomes a stateful app with a data file (today `"stateful": false`). The data file is new: it starts at schema version 1 and needs no migration.

The game saves at the end of each level (also of a hazard level and of the boss fight) and after each purchase in the workshop. When the player stops in the middle of a level, that level starts again at the next start. The data file keeps:

- chapter and level
- pollen
- the upgrades that the player bought, and the weapons that are unlocked
- the chosen primary and special weapon
- the best score

## Pictures

Each chapter needs some painted pictures, made with the image model (see STYLE.md):

- the location at the start of the chapter
- the workshop with the sister of the mechanic
- the scene with the mentor
- the boss before the fight
- the end of the chapter

That is about 5 pictures for each chapter, and about 45 for the 9 chapters of the campaign.

## Changes to DESIGN.md

These points in DESIGN.md do not agree with the campaign. Change them when we build it:

- "There is no story": the campaign has a story.
- "Structure: chapters of 10 waves": now chapters of levels, and a level has waves.
- "Weapon capsules and the fire power": the capsules go, and the fire power is an upgrade in the workshop.
- "13. Saving": the game saves after each level, not after each wave.
- "The special weapons": `refillCharges()` runs at the start of each level, not of each wave.
- "The mechanic" and "The mentor": they get their roles.

## Open questions

- The number of levels in each chapter, and the number of waves in each level.
- The enemies in the waves of chapter 1.
- What the mentor says.
- The attacks and phases of the queen of the ants.
- The story of the campaign.
- The bosses that are still proposals: the bosses of chapters 2, 5, 6, 7 and 9 (see "The order of the chapters").
- Prices and steps of the upgrades.
- How the sisters of the mechanic differ from each other.
- The name of the mentor.
- Does the game keep a free mode with the setup screen of today (choice of the enemies and the scene)?
