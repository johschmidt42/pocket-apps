# Bugfight: design

Bugfight is a shoot 'em up for the PC. A ladybug with the name Seven fights swarms of insects. There is no story: the user wants the game simple. The tone is that of an action film of the 1980s: much too cool, with a wink.

This document holds each design decision and its reason. We decide one topic after the other. We write code only for topics that have a decision.

- **Status:** version 27.0 of the app. It has a round of up to 5 waves that the player builds on the setup screen, each wave with up to 3 choices of the enemies (ants, carpenter ants, fire ants, leafcutter ants, mosquitoes, malaria mosquitoes, fireflies, glowworms with fireflies, caterpillars, peacock caterpillars, processionary caterpillars, earwigs, rhinoceros beetles, rose chafers, bombardier beetles, mortar beetles, stink bugs, wasps with their nest, hornets, orb weavers with their webs, wasp spiders, spider mothers with their egg sacs), four settings of the round (the amount and the toughness of the enemies, the pollen and the upgrades), random waves, a choice of three primary weapons with a fire power that grows (the burning glass, the "Kernspucker" and the dandelion) and the gas, two special weapons on the right mouse button (the chestnut rocket and the silk bomb), the effects, pollen with a score, a cockpit as the display, a title logo in the colors of Seven, a choice of eleven painted backgrounds (a garden, a pond, a sunflower field, an autumn garden, a greenhouse, a vaulted cellar, an ant nest, a picnic, a forest floor, a cave or the garden at night), lights of the figures that follow the scene, a gallery of the figures in 3D (with the mechanic, a jumping spider, and the mentor, an old scarab: both have no role in the game yet), and English and German texts. Sound and more waves wait: the user wants the demo and its feel complete first.
- **Repository:** pocket-apps is a monorepo of small web apps. Each app is in `apps/<name>` and builds into one HTML file. `AGENTS.md` in the repository root has the rules for apps. Two apps are examples in this document: `attraktor` (a 3D picture with three.js) and `trainingsbuch` (a workout log with animated figures).
- **Place:** the app is in `apps/bugfight/`. It began as a prototype in `prototypes/bugfight/` on the git branch `prototype/bugfight`. That branch is never merged into `main`. It keeps the tools that the app does not need: the model viewer, the frames tool and the balance tool (see topic 14). Use it as the workshop for new figures, then copy the files of a figure into the app.
- **Reference game:** the series Chicken Invaders gives the game feel. We use the rules of the genre (waves, free flight, growing fire power). We do not copy names, figures, pictures, sounds or wave layouts. All content of Bugfight is our own.

## Topics

| No. | Topic                 | Status                                    |
| --- | --------------------- | ----------------------------------------- |
| 1   | Scope                 | Decided                                   |
| 2   | Play field and camera | Decided                                   |
| 3   | Architecture          | Decided                                   |
| 4   | Look of the figures   | Accepted by the user in step P2           |
| 5   | Animation             | Accepted by the user in step P2           |
| 6   | Effects               | Built in step P5, accepted                |
| 7   | Controls              | Built in step P1, accepted                |
| 8   | Weapons and hits      | Built: two weapons, hits (step P4)        |
| 9   | Enemies and waves     | Built in step P4: the wave of ants        |
| 10  | Bosses                | Later, not in the prototype               |
| 11  | Progression           | Pollen, score, capsules built. Rest later |
| 12  | Displays and menus    | Built                                     |
| 13  | Saving                | Decided, not in the prototype             |
| 14  | Tests and tools       | Built, but no replays yet                 |

Parked: sound, phones, play with more than one player, a second ship.

## The concept in short

- **Hero:** Seven, a seven-spot ladybug. His 7 spots are his 7 lives.
- **Enemies:** ants, wasps, mosquitoes, spiders, dung beetles, fireflies, locusts. Bosses: the queens of the wasps and of the ants, a giant spider, a mantis.
- **Weapons:** the spray is one weapon of many (the user said this in step P3). The first ideas are four kinds of gas. Later weapons can work in another way. "Zitronella-Nebel" is a wide cloud. "Grill-Rauch" is a wall of smoke that makes enemies slow. "Pfefferspray" is a narrow hard jet. "Knoblauch-Gas" makes clouds that stay.
- **Special attack:** the first idea was "Sky Swat", a giant fly swatter that clears the screen. The game has two special weapons now: the chestnut rocket and the silk bomb (see "The special weapons" in section 8). The player has only a few charges.
- **Structure:** chapters of 10 waves. A boss ends each chapter.

## Terms

- **Field:** the area where the game happens. It has a fixed size in field units.
- **Field unit:** the unit of all positions and sizes in the game logic. The field is 1600 units wide.
- **Sim:** the game logic. It is plain TypeScript and knows nothing about the screen.
- **Tick:** one step of the sim. A tick is 1/120 second.
- **Puff:** one small cloud of gas. The weapons of Seven make puffs.
- **Figure:** Seven or an enemy, as a 3D object.
- **Spot:** one of the 7 black dots on the back of Seven. One spot is one life.
- **Score:** the number that grows when the player kills enemies.
- **Cosmetic:** something that changes only the picture, not the game, for example a spark.

## 1. Scope

The first version is a prototype with these parts:

- Seven follows the mouse.
- Seven sprays one weapon, the "Zitronella-Nebel".
- One wave of flying ants. The ants come in, make a formation and spit drops.
- Hits and the 7 spots of Seven. The player wins when all ants are dead. The player loses when Seven has no spot left.
- Three screens: a title, "won" and "lost" (see topic 12).
- The tools of topic 14.

The prototype has no sound, no saving, no boss, no loot, no levels of the weapon in normal play and no menus other than its screens.

This was the plan before the first line of code. Version 2.0 adds the pollen (see topic 11). In the steps P1 to P5, the user asked for more, and version 1.0 has it: a pause screen with a way back to the title, a second weapon (the "Kernspucker") and a button for the full screen.

**Why:** the prototype must answer four questions before we make content. Do the figures look good? Do they move well? Does the mouse control feel right? Does gas feel good as a weapon?

## 2. Play field and camera

We looked at nine screenshots of Chicken Invaders 3, 4 and 5 (1600 x 960 pixels). Results:

- The field is flat. There is no perspective: a figure has the same size at each place.
- The full screen is the field. The displays lie on top of it in the corners.
- The enemies show their face to the player. The ship of the player shows its back and its top.
- Sizes as a part of the screen width: ship 7 %, small enemy 5 %, normal enemy 9 %, boss 35 %.
- A formation uses the top half of the screen. About 14 small enemies fit side by side. The rows are 12 % of the screen height apart.

Decisions:

- The field is 1600 x 900 field units (16:9). The center is (0, 0). X goes to the right, y goes up.
- The camera is orthographic (no perspective) and looks straight at the field.
- The figures are 3D models. Each kind has a fixed turn to the camera: an enemy shows its face and looks a little down. Seven shows his back, so that the player sees the 7 spots.
- Sizes: Seven is 77 units wide (5 % of the width). The user saw him at 110 units (7 %, as the ship of the reference game) and asked for 70 % of that. An ant is 63 units wide: it is the smallest enemy, a little smaller than Seven, and 10 ants of this size fit in one row with space to spray between them.
- The picture keeps 16:9 in each window. A window of another shape gets dark bars.

**Why:** with an orthographic camera, the picture and the hit areas agree exactly. This is the view of the reference game, and it is the simplest one. The 3D figures give depth through light and through their motion.

## 3. Architecture

The pattern comes from the app `attraktor` (see "3D graphics with three.js" in `docs/decisions.md`): the logic is plain TypeScript, and three.js only draws.

```text
apps/bugfight/
  DESIGN.md        This file.
  src/
    app.tsx        The page: the header of the app and the game.
    sim/           The game logic. No three.js, no DOM, no time of the computer.
    content/       Data: numbers for the balance, weapons, kinds of enemies, waves.
    models/        Figures as data, and their motions as functions. No three.js.
    render/        The picture. Only this folder imports three.js.
    game/          The loop, the game flow, the input from mouse and keyboard.
    ui/            Displays, screens and the debug panel with React, on top of the picture.
```

Rules of the layers:

- `sim` imports only from `sim` and `content`. `models` imports nothing from `render`.
- `render` reads the state of the sim. It never changes it.
- Only `game` knows all layers.

### The sim

- The state of the game is one plain object, `GameState`: Seven, lists of enemies, puffs and enemy shots, the wave, the tick number and the state of the random numbers.
- One function moves the game: `step(state, input)`. It calculates one tick.
- `Input` is small: the move that the player wants for Seven in this tick (in field units), "fire" (use the weapon) and a change of the weapon. `game/` makes it from the mouse and the keys. The sim does not know which of the two the player uses.
- `step` returns events, for example `{ type: "enemy-died", x, y }`. The picture makes effects from them. Later, the sound uses the same events.
- Random numbers come from a seeded generator in the state. Thus the same seed and the same inputs always give the same game.
- A hit area is a circle. With fewer than 500 objects, the sim compares all pairs. A faster search comes only after a measurement.
- There is no entity component library. Typed lists of plain objects are sufficient.

### The loop

- The sim runs with a fixed tick of 1/120 second. The loop makes as many ticks as the passed time needs. Why 120: a monitor with 60 Hz gets exactly two ticks per picture, one with 120 Hz gets one, and the mouse has a delay of at most 8 milliseconds.
- The picture runs with the rate of the monitor. It shows each enemy and each shot between its last two positions (interpolation). Thus the motion is smooth at 60, 120 and 144 Hz.
- Seven is the exception: the picture shows him at his newest position. Interpolation would put him up to one tick behind the mouse, and the player feels each delay of the mouse.
- The loop has a time factor (slow motion) and a hit stop (the game stands still for some milliseconds after a big hit). Both are in the loop, not in the sim: they change when a tick happens, not what a tick does. During a hit stop, the loop collects the moves of the mouse and gives them to the next tick. Thus Seven stays under the hand of the player.

**Why a fixed tick:** the game is the same on each computer. Tests can replay a game exactly. Slow motion is one number.

### The game flow

The flow is a state machine in `game/flow.ts`: a string union of the screens, and one function that gives the next screen for an event.

- Version 1.0: `title → playing ⇄ paused → title`, `playing → won | lost`, and from `won` or `lost` to `playing` (the button "Nochmal") or to `title` (the button "Hauptmenü"). The user asked for the way back to the title.
- Version 11.0 (the menus): `title → setup → playing`, `title → settings → figures`, and the event `back` for one step back in the menus (`setup → title`, `settings → title`, `figures → settings`). See "The menus" in section 12.
- Full game, later: also `wave-intro`, `boss-intro` and `chapter-result`.

The sim runs only in `playing`. The sim state has no phase of the wave: each enemy has its own state (`waiting`, `entering`, `formation`, `spitting`), and `over` says if the game is won or lost. This was sufficient for one wave.

### Shared code with attraktor

The decision for three.js says: if a second app needs three.js, move shared code into a package. We checked this when Bugfight moved to `apps/`: the two apps share no three.js code, only the dependency. The full screen and the check for WebGL 2, which both apps need, are in `packages/core`. `docs/decisions.md` says to check it again when a third app uses three.js.

## 4. Look of the figures

Decision: the figures are made from simple shapes in code. There is no 3D program and there are no model files.

- A figure is data, a `ModelSpec`: a tree of parts with names. Each part has a joint (a place and a turn), a shape at the joint (ball, half ball, capsule, cone, cylinder, ring) and a color. Example parts of the ant: `thorax`, `head`, `eye-right`, `antenna-right`, `leg-front-right`, `wing-right`. The types are in `src/models/model.ts`.
- We write only the right side of a figure. The function `pair()` makes the left side as a mirror picture. A name with `right` gets `left`.
- We write each figure as the player sees it in the game: +x is to the right, +y is up on the screen, +z is to the camera. Thus Seven is written from above (his back is at +z), and the ant is written upright (its face is at +z). No figure needs a turn to the camera.
- `render/` builds the three.js objects from the spec.
- The style is a cartoon: toon shading with three steps of light, a dark outline around each figure (a second, larger copy of the shape that shows only its inner side), one light from the top left. At night, the lights are different: see "The lights of a scene".
- The outline is a shader (`src/render/outline.ts`). It makes the copy larger after the shape has its final size. Thus the outline has the same width on a ball and on a flat disc. The outline breaks at a sharp edge: a cone gets no outline.
- Each figure has big eyes. The pupils of the enemies look at Seven.
- Seven is a ladybug with pilot goggles. He flies with open wing covers: the two covers with the spots (red by default, see "The color of Seven" in topic 12) stand open to the sides, and the thin wings move fast below them. The user decided this.
- Seven leans into his flight: when he flies to the left, he leans to the left. The same applies to the right.
- Seven carries a yellow gas tank on his back and one spray nozzle under his head. They show where the gas comes from and what the tank pressure is.
- Six of the 7 spots are on the wing covers. The seventh is on a small red plate between the hinges. Seven loses the spots from the back to the front, and the spot in the middle last.
- The ant hangs upright in the air, with its head at the top and its face to the player. It has angry brows. An insect that flies with its face to the camera shows only its head. Upright, the player sees the head, the body and the legs.
- A figure is never disgusting: round shapes, no hair, no real mouth parts.

Art direction (the user's wish, with the game "Ori and the Will of the Wisps" as the example): the background looks like a painted 2D picture, and Seven and the enemies look like 3D objects with light and shade. The contrast makes the figures stand out. Our structure gives this: the figures are 3D objects, and the background is a flat picture in layers. The prototype started with a blurred garden. The user accepted it in step P1 with one condition for the later background: the player must see that the place is a garden or a lawn, for example by blades of grass, leaves or flowers that keep some shape. Version 4.0 has this painted garden in layers (see "The painted garden" in topic 6).

Rules for a clear picture:

- Enemy shots have a hot pink glow. Nothing else uses this color.
- The gas of Seven is partly transparent. Its colors are chosen for the painted garden: a pale lime body, which lets the golden pollen show in the cloud, and a cyan rim, which differs from the greens of the garden. (The user found that the first, cooler colors did not fit the blurred garden.) It is drawn behind the enemies and behind enemy shots. Many puffs on top of each other hide what is behind them, and the player must always see each enemy and each shot.
- Seven is always drawn on top of all other objects.

**Why:** Claude Code writes text. Shapes in code are text: we can read, change and compare them, and they fit into the one HTML file of an app. Insects consist of balls and tubes, so simple shapes are sufficient. A 3D program needs a person who models, and it makes files that we cannot read. Models from an AI service have no common style.

**Risk:** shapes in code can look like a toy from a construction kit. Step P2 proves the look with Seven and the ant before we build more.

## 5. Animation

Decision: motion comes from functions in code. There are no animation files and no skeleton.

- A **pose** says, for some parts of a figure, how they turn, move or grow: `{ "wing-left": { rot: [0, 0, 0.6] } }`.
- An **animator** is a function of one figure. It gets the time, the name of the motion that runs (for example `spit`), the time in this motion, the lean and the direction of the eyes. It returns a pose and the strength of the white flash of a hit.
- The base motion of a figure (the flight) always runs. Each other motion lies on top of it.
- Animators are plain math and return plain numbers. `render/` puts the numbers on the three.js objects. Thus tests can check an animator without a picture.
- Two tools make all motion:
  - **Cycles** for motion that repeats: wings, legs, antennas, hovering. They are waves with a different start time per part.
  - **Keys** for motion that happens once: a throw, a hit, a death. A key list has times and values, with a soft curve between them.
- A change of the state blends from the old pose to the new one in about 0.1 second.
- Rules that make motion alive, for each figure: lean into a turn, wind up before an attack, squash and stretch on a hit, go a little too far and come back, pop in on entry.
- Animation is cosmetic. The sim gives the state and the events. It does not know the poses.

Motions in the prototype:

| Figure | Motions                                                                                         |
| ------ | ----------------------------------------------------------------------------------------------- |
| Seven  | Hover, lean left and right, spray, hit (loses one spot, blinks), empty tank (shake), death, win |
| Ant    | Fly in, hover in the formation, spit (wind up, spit), hit, death                                |

**Why:** it fits topic 4: figures of named parts need no skeleton. We made the same decision for the exercise figures in `trainingsbuch`, where an own small engine was better than a library.

## 6. Effects

The effects live in `render/` and `game/`. All but two are cosmetic and use their own random numbers, so that they cannot change the game. The two others, hit stop and slow motion, change the time of the game. They belong to the loop (see topic 3).

| Effect            | How                                                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gas               | The sim has puffs (circles). The picture draws each puff as a soft cartoon cloud with a shader.                                                                                                                                          |
| Sparks, splinters | One particle system. All particles are drawn in one call. The computer moves them on the CPU.                                                                                                                                            |
| Glow              | Bloom after the render (`UnrealBloomPass`, as in `attraktor`), at half resolution.                                                                                                                                                       |
| Screen shake      | A "trauma" value from 0 to 1. Big events add to it. It falls with time. The camera moves by its square.                                                                                                                                  |
| Hit stop          | The loop holds the sim for 80 milliseconds after a hit of Seven, and for 160 milliseconds after his death.                                                                                                                               |
| Slow motion       | The time factor of the loop.                                                                                                                                                                                                             |
| Cinema bars, text | Later, with the bosses. They are HTML on top of the picture, not WebGL.                                                                                                                                                                  |
| Background        | A painted scene from above in four layers that move down at different speeds: a garden, a pond, a sunflower field, an autumn garden, a greenhouse, a vaulted cellar, an ant nest or the garden at night. See "The painted garden" below. |

How the effects are built (step P5):

- `src/render/effects.ts` turns the events of the sim into bursts of particles and into the trauma of the screen shake.
- The glow: the stage draws into a picture that keeps colors brighter than white. Only these colors glow. A color gets brighter than white with the factor `GLOW` of `src/render/stage.ts`. The sparks and the core of an enemy shot use it. The white flash of a hit adds white light to the color of the figure, which makes it brighter than white too. Thus the eyes of an ant and other white parts do not glow.
- The hit stop is only for a hit of Seven (0.08 second) and for his death (0.16 second). A stop for each dead ant would make the game jerk, because the gas kills many ants in a short time.
- Slow motion: after the last enemy, the game runs at about one eighth of its speed for 0.9 second and returns to the normal speed in 0.9 second more. The first version (a quarter of the speed, back to normal in one second) was nearly not visible for the user.

### The painted garden (built in version 4.0)

The first background was a garden out of focus (Gaussian blur). The user asked for a place that the player knows at once as a garden or a lawn, in the painted look of "Ori and the Will of the Wisps". A subagent painted it in its own worktree.

The layers, from far to near:

| Layer  | Speed (field units per second) | What it shows                                                                                                                  |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Ground | 30                             | The lawn as short brush strokes, a path of earth with flat stones, small pale flowers, shade, spots of sun                     |
| Plants | 50                             | Short grass, clover, flat stars of leaves, tufts of long grass, daisies and small pale blossoms. Each plant casts a soft shade |
| Near   | 85                             | Dark blades and leaves that come in from the left and the right edge, a little blurred                                         |
| Blur   | 190                            | Large blurred leaves at the edges                                                                                              |

- A near layer is faster than a far layer. This gives depth and a feeling of flight. The depths of the layers are in the table `LAYER` of `src/render/stage.ts`. The picture shows the garden 5 % larger than the field, so that the screen shake shows no edge. Thus the speeds on the screen are 5 % higher.
- `src/render/garden-painter.ts` paints each layer one time at the start into a canvas. A frame only moves the texture. `src/render/garden-shapes.ts` has the math (places, outlines, colors) with no canvas calls, so that unit tests can check it.
- Since version 10.0, the garden and the pond share their code. `src/render/paint-canvas.ts` has the brushes (canvases, outlines, fills, blur, shade). `src/render/paint-shapes.ts` has the shared math (blobs, blades, leaves, the seam). Since version 12.0, it also has the light of a place (`lightAt`) and the places at the sides of the field (`sideX`): two scenes use each of them. `src/render/background.ts` makes the layers, the haze and the dust for each scene. Each painter exports the data of its scene as one object of the type `SceneArt` (`src/render/scene-art.ts`), for example `GARDEN_ART`: the painters of the four layers, the speed of the ground, the color of the haze, the lights and the strength of the dust. Since 24.0, it also has the workers that walk on the ground: `null` in each scene but the ant nest (see "The painted ant nest"). The table `SCENE_ARTS` in `src/render/scenes.ts` has one entry for each scene.
- A layer repeats in the direction of the flight. A shape near the top or the bottom edge of the tile is painted a second time at the other edge, and the paths, the light and the brush direction are waves that close after one tile. Thus the layer has no seam.
- A still dark haze lies over the ground, the plants and the near blades, most at the top, where the enemies are. A dark frame moves the eye to the center. The top left and the bottom left corner are darker, because the displays lie on them. The large blurred leaves and the dots of dust pass in front of the haze. The dust has 26 faint dots: more dots, or brighter dots, look like things to collect.
- The flowers must not look like pollen. A daisy has a dull yellow center with white petals around it, and it does not glow. A grain of pollen is larger, bright and has no petals.
- All layers are behind the gas and the figures: the garden never hides the fight.
- The start: the painting needs about 170 milliseconds. The canvases paint on the CPU (`willReadFrequently`). Without this, Chrome paints a canvas with the graphics card: 30 milliseconds with a real card, but 1.2 seconds with WebGL in software. On the slow CI computer, this made the browser tests of bugfight so slow that one of them failed. The layers have no mipmaps, because the field shows them at about their own size.

Known limits of the first painted garden: the plants look more like a clean drawing than the ground does, and the near blades are faint, so that most depth comes from the speeds and the shade. The large blurred leaves are nearly black and reach far into the field: an ant at the edge has less contrast on such a leaf.

### The painted pond (built in version 10.0)

The user asked for a second scene: a garden pond, seen from above, with water lilies, algae, lily pads and more. It has the same painted look and the same layer structure as the garden. A subagent painted it in its own worktree.

The layers, from far to near:

| Layer   | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                            |
| ------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Water   | 24                             | Deep water: darker and bluer in the middle, greener at the edges, brown mud in shallow places, plants and threads of algae under the water, wide rays of light, pale reflections of the sky. The first version had a net of light on the bottom (caustics), drawn as many single rings: the user found them too many and unclear.                        |
| Surface | 50                             | Lily pads in groups with veins, a light rim and sometimes a red rim, water lilies (more pink ones than white ones, a clear soft pink, matte), drifts of duckweed. Each pad casts a soft shade on the water. The first version also had ripples and dents of water striders: their perfect round rings looked foreign, and the user asked to remove them. |
| Near    | 85                             | Reeds with long narrow blades and irises with broad leaves that come in from the left and the right edge, a little blurred                                                                                                                                                                                                                               |
| Blur    | 190                            | Large blurred lily pads and reed leaves at the edges                                                                                                                                                                                                                                                                                                     |

- The water is slower than the lawn of the garden (24 in place of 30). The bottom of a pond is farther from the surface than the lawn is from the plants.
- `src/render/pond-painter.ts` paints the layers. `src/render/pond-shapes.ts` has the math of the pond only: the depth of the water, the outline of a pad with its cut, the veins, the duckweed and the threads of algae. (The lit part of the rim of a pad moved to `paint-shapes.ts` in version 14.0: the night garden uses it too.) Its unit tests check the shapes and the seam.
- The rules of the garden hold here too. The centers of the water lilies are dull olive and ochre, not golden: they must not look like pollen. The blue tones of the water stay dark and dull, and nothing is a bright blue dot: only the weapon capsule is bright blue. The pads are a dull blue green, darker than the bright yellow green of a caterpillar. The dark enemies (beetles, earwigs, mosquitoes) stand out on the teal water.
- Most pads, flowers and drifts are at the sides of the field: the middle stays calm for the fight.
- The haze of the pond has a dark teal color in place of the dark green of the garden.
- Speed, measured on the computer of the user with the built file, the median of 3 to 5 starts of the title. With a graphics card (Metal): the Start button shows after 261 milliseconds with the pond and after 341 milliseconds with the garden. Both run at 60 pictures per second. The painting of the pond alone needs about 140 milliseconds, the garden about 200. With WebGL in software (SwiftShader, as on the CI computer): the Start button shows after 357 milliseconds with the pond and after 456 milliseconds with the garden. Both scenes have the same number of pictures per second. The pond is not slower than the garden.

### The painted sunflower field (built in version 12.0)

The third scene is a sunflower field, seen from above. It gives the game a new base color: a warm gold, next to the green of the garden and the teal of the pond. It also has a strong shape from above: at the scale of an insect, a sunflower head is a large island. The scene has the same painted look and the same layer structure as the garden and the pond.

The flight goes along the rows of the field: the field moves down on the screen. The rows of sunflowers are at the left and at the right edge of the field. Between them is a lane of dry earth, where the fight is. The light is the warm, low light of late summer, from the top left.

The layers, from far to near:

| Layer | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                   |
| ----- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Earth | 26                             | Dry earth as short brush strokes along the furrows (dark furrows, lighter ridges), cracks, clods, some fallen petals, the lowest leaves of the plants out of focus at the sides, long soft bands of shade from the plants at the left edge, and some large soft areas of warm light             |
| Heads | 50                             | One row of large sunflower heads at each side, with heart-shaped leaves under them. Nearer to the middle are young plants with a small head that starts to open, and some seedlings stand between the rows. The leaves cast a soft shade on the earth, and the heads cast a shade on the leaves |
| Near  | 85                             | Thick stalks with large heart-shaped leaves that lean in from the left and the right edge, dark and a little blurred                                                                                                                                                                            |
| Blur  | 190                            | Large blurred leaves at the edges                                                                                                                                                                                                                                                               |

- A head has its seeds as a real sunflower has them: each seed is one golden angle (about 137.5 degrees) after the seed before, and a little farther out. This gives the two sets of spirals: one set turns to the left, the other to the right. Around the disc are green leaves, a back ring of 17 darker petals and a front ring of 17 lighter petals. The disc is a low dome: it has a soft light at the top left and casts a shade on the petals. One head of each row is old: most petals fell off, the others are dry and brown, and the seeds are a dark gray brown.
- A leaf has the shape of a heart: a tip, two round parts at the sides of the stalk, veins and a dark rim. The half that faces away from the sun is darker, as if the leaf had a fold.
- The earth is slower than the lawn of the garden (26 in place of 30). The earth is far below the heads of the tall plants, thus it moves more slowly.
- `src/render/sunflower-painter.ts` paints the layers. `src/render/sunflower-shapes.ts` has the math of the field only: the spiral of the seeds, the furrows, the cracks and the places of the plants in a row. (The outline and the veins of a heart-shaped leaf moved to `paint-shapes.ts` in version 14.0: the moonflowers of the night garden have such leaves too.) Its unit tests check the shapes and the seam.
- The rules of the garden and the pond hold here too: the middle stays calm, and nothing looks like pollen or like a thing to collect. Pollen is golden, as the sunflowers are. Thus in this scene, the background can most easily look like loot:
  - The petals are an ochre: matte, with no glow. Measured in a screenshot of the game (HSL), a petal has a lightness of about 37 % and a saturation of about 60 %. A grain of pollen has about 72 % and 100 %, and it glows. A petal is also much larger than a grain and has a tip.
  - The seeds are small dark dots on a dark disc. The fallen petals are long, narrow and dull. Nothing in the field is a bright yellow dot.
  - Nothing in the field is blue: only the weapon capsule is bright blue.
  - The earth is dark and has less color than the red brown of an ant, the brown of an earwig and the golden brown of a rhinoceros beetle. The gold is in the heads, not in the earth.
  - The large heads are at the sides, their green leaves reach farther in, and the middle is the dark lane. A green leaf is a good background for a brown enemy.
- The haze of the field has a dark, warm brown color.
- Speed: measured with the built file in Chromium without a window, on the computer of the user. Each value is the median of 7 starts of the title screen. These times are shorter than the times in the section of the pond, because a browser without a window is faster.

  |                                                            | Sunflower field | Garden        | Pond     |
  | ---------------------------------------------------------- | --------------- | ------------- | -------- |
  | Start button shows, graphics card (Metal)                  | 290 ms          | 293 ms        | 222 ms   |
  | Start button shows, software WebGL (SwiftShader, as in CI) | 410 to 510 ms   | 410 to 510 ms | 340 ms   |
  | Painting of the layers alone                               | 105 ms          | 100 ms        | 50 ms    |
  | Frames per second, Metal                                   | 60              | 60            | 60       |
  | Frames per second, SwiftShader                             | about 15        | 15 to 18      | about 15 |

  The field is not slower than the garden: both paint on the CPU, and their layers have the same sizes.

Tried and dropped:

- The shade of each plant as the dark shape of a sunflower on the earth (stem, leaves, head with petals). The shapes were not clear: they looked like stains. Now the shade is wide, soft bands that all have the same direction.
- A blurred head with dark amber petals in the blur layer. In front of a sharp head, it was only a dark smudge. The blur layer has leaves only, as in the garden.
- A closed bud with petal tips that point to its center: it looked like a star. The young head now has short petals that point out.
- Earth with much more gold (a saturation of about 50 % in place of about 38 % now). It was beautiful, but the brown enemies had too little contrast.
- Earth in a dull brown with a haze in olive brown: the picture looked like mud. The haze is now a warm brown, and the petals are lighter than in that version.

Known limits of the first painted sunflower field: an earwig in front of the dark disc of a head has less contrast than on the earth or on a leaf. The stalks of the near layer pass in front of the heads and hide a head for a moment. The middle of the field shows only the earth and some seedlings, thus most of the depth is at the sides. We accept these limits for now.

### The painted night garden (built in version 14.0)

The fourth scene is a garden lawn at night, seen from above. The three other scenes are in daylight. The night gives the game a new mood, and the effects of the fight (the gas, the cherry stones, the sparks, the bursts, the enemy shots) show best against a dark background. The scene has the same painted look and the same layer structure as the three other scenes. As in each scene, the field moves down on the screen.

The light comes from two sources. The moon is at the top left, where the sun is in the other scenes: its light is a cool silver. A garden lantern stands near the right edge of the field: its light is warm. The main colors of the night are violet and silver, with a dull green where the moon lights the grass. The one strong warm color is the light of the lantern.

The layers, from far to near:

| Layer  | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                           |
| ------ | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lawn   | 30                             | The lawn as 4200 short brush strokes: violet in the shade, silver and a dull green in the moonlight. 9 stepping stones in a row in the right part of the field, each with a silver side and a shade. 6 groups of small pale flowers. Large areas of shade from trees at the sides, and pools of moonlight in the middle |
| Plants | 50                             | Dark tufts of short and long grass, 7 flat stars of leaves, 6 ferns, 6 groups of moonflowers with heart-shaped leaves, 5 groups of evening primroses, 9 groups of closed daisies, and the lantern with its pool of warm light. Each plant casts a soft shade to the bottom right, and has drops of dew on some leaves   |
| Near   | 85                             | 8 groups of long blades, broad leaves or fern fronds that come in from the left and the right edge, nearly black and a little blurred, with a thin silver rim                                                                                                                                                           |
| Blur   | 190                            | 5 large blurred leaves at the edges, violet black                                                                                                                                                                                                                                                                       |

- The lawn has the speed of the lawn of the garden (30): it is the same lawn at night.
- **The silver rim.** The plants layer and the near layer have it. In a tuft of grass and in a fern, each second blade or frond lies on top of the others: these are the front ones. Each front blade of grass, each small leaf of a front fern frond and each broad leaf has a narrow silver shape along the edge that faces the moon. The rim is wide on an edge that faces the moon fully. A blade that points at the moon or away from it has nearly no rim. `bladeRim` and `leafRim` in `src/render/night-shapes.ts` calculate the rim. A heart-shaped leaf has a silver line along the top left half of its outline (`litRim`).
- **The moonlight on the lawn.** `moonAt` gives each place a light from 0 to 1. The light has sharp borders: pools of light, and shade between them. The middle of the field has more and larger pools than the edges. The lawn has 9 tones, from a violet black to a silver green (the table `LAWN_TONES` in `src/render/night-painter.ts`). A brush stroke at a place with more light gets a lighter tone.
- **The moonflower** opens at night. From above, it is a pale flower of 5 petals that are one piece, with a star of 5 folds and a dark throat. Each group has 4 to 6 heart-shaped leaves, 1 to 3 flowers and sometimes a long closed bud.
- **The evening primrose** opens at night too: 4 broad petals with a small dent, and a cross in the middle. Its yellow is pale and dull.
- **The daisies** sleep: each is a small closed bud of 5 petals that end at one tip.
- **The fern** has 7 to 9 fronds that grow from one middle to all sides. Each frond has 13 pairs of small leaves. They are longest at about one third of the frond.
- **The lantern** is in the plants layer, at 83 % of the width of the field. It is drawn on top of the plants, so that no plant hides it. From above, the player sees its roof: a dark hexagon in two steps, with the side to the moon in silver. The roof hides the lamp. Around the roof is a ring of warm light, and around the ring is a soft pool of warm light with a radius of 350 field units (the field is 1600 units wide). The 6 posts of the lantern each cast a soft, narrow shade into the pool. In the pool, the lawn has warm olive strokes, and the plants are lighter and warm. The pool is in the plants layer too. Thus it moves a little faster than the lawn below it (50 against 30 field units per second), as the shades of the plants do in each scene.
- The lawn and the plants layer repeat after 1600 field units in the direction of the flight (the near layer after 3200, the blur layer after 4000). The field is 900 units high. Thus the roof of the lantern is on the screen for about 19 of each 32 seconds, and a part of its pool is on the screen nearly all the time.
- `src/render/night-painter.ts` paints the layers. `src/render/night-shapes.ts` has the math of the night only: the moonlight, the rims, the fern frond, the outline of a flower, the closed bud, the drops of dew on a leaf, the light and the roof of the lantern, and the row of stones. Its unit tests check the shapes and the seam.
- Two more scenes now use some helpers. Thus they moved to the shared modules. `src/render/paint-shapes.ts` now has the direction of the brush (`flowAt`, from the garden), the heart-shaped leaf with its veins (`heartLeaf`, `leafVeins`, from the sunflower field) and the lit part of an outline (`litRim`, from the pond). `src/render/paint-canvas.ts` now has the brush for a list of strokes (`fillStrokes`) and the painter of the large blurred leaves (`paintBlurLeaves`), which the garden uses by day and at night.
- The haze of the night has a dark violet color.

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing but the weapon capsule is bright blue, and no part of the background glows. The night makes each of these rules harder. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the game. A value of an area is the mean color of that area. "The middle" is the middle third of the width of the field, with its pools of light and the shade between them:

| What                                                          | Hue          | Lightness        | Saturation       |
| ------------------------------------------------------------- | ------------ | ---------------- | ---------------- |
| The lawn at the left edge of the field                        | 265          | 14 to 16 %       | 28 %             |
| The lawn in a pool of moonlight                               | 253          | 26 %             | 12 %             |
| A stepping stone                                              | 255          | 31 %             | 10 %             |
| The pool of the lantern, the mean of the pool                 | 9            | 26 %             | 24 %             |
| The ring of light at the lantern, its lightest pixels         | 30           | 43 to 48 %       | 33 to 56 %       |
| A moonflower in the moonlight, its lightest pixels            | 248          | 52 %             | 9 %              |
| A grain of pollen                                             | 48 to 59     | 67 to 74 %       | 99 %             |
| The weapon capsule                                            | 191          | 67 to 74 %       | 92 to 100 %      |
| The middle of the garden, of the sunflower field, of the pond | 104, 38, 148 | 28 %, 23 %, 25 % | 24 %, 42 %, 15 % |
| The middle of the night garden                                | 258          | 17 to 18 %       | 18 %             |

- **Blue.** The night is violet (a hue of 250 to 280), not blue, and it is dark and dull. The lightest part of the lawn has a saturation of 12 %. The capsule has a hue of 191, a lightness of about 70 % and a saturation above 90 %. In a screenshot with capsules on the field, the capsules stand out at once.
- **Pollen.** The night has no fireflies: a small bright dot that moves down the screen looks like loot that falls. A drop of dew has a radius of 1.7 to 3 field units (a grain of pollen has 9) and is matte. The lantern is a large soft pool, and its roof hides the lamp. Its lightest pixels have less than 50 % lightness and at most 56 % saturation: a grain of pollen has about 70 % and 99 %, and it glows. The evening primroses are a pale cream with 5 % saturation. The dots of dust (see "The painted garden") show at half strength at night (an opacity of 0.1 in place of 0.2): on a dark ground, a dot shows more.
- **Dark enemies.** The middle of the night garden has a lightness of 17 to 18 %. This is less than each scene of the day (23 to 28 %), and it has less color. The edges are darker (14 to 16 %). In a pool of moonlight, the lawn has 26 %: the dark body of a mosquito (18 %) and the black shield of a rhinoceros beetle (15 %) show as dark shapes on it. Between the pools, the lawn is as dark as these parts (see the known limits). The lights of the figures help too (see "The lights of a scene").
- **Glow.** The glow is the bloom effect of topic 6: it adds light around each color that is brighter than white (a value above 1). The background is painted on a canvas: no color of it is brighter than white. The lights of the night are weaker than the lights of the day (see "The lights of a scene").
- **Speed.** The background of the night adds no work to a frame. All layers are painted one time at the start, on the CPU, with the layer sizes of the garden (1024 x 1024, 2048 x 2048, 512 x 1024 and 256 x 512 pixels, from far to near). The figures have one more light at night: the table shows no difference in the frames per second. All values are from the computer of the user, in Chromium without a window. The painting was measured in the page of the development server, as the median of 7 runs. In this measurement, the test reads each layer back, thus its values are higher than the values in the section of the sunflower field. Compare the scenes only in one table. The start was measured with the built file, as the median of 7 starts of the title screen, from the start of the page load, in a window of 1280 x 720 pixels. The values with WebGL in software are from two measurements, and they change much from one measurement to the next. Their frames per second are lower than in the section of the sunflower field for all scenes, also for the scenes that did not change. Thus the reason is the measurement (possibly other work on the computer at that time), not the scene.

  |                                                                           | Night garden   | Garden         | Sunflower field | Pond          |
  | ------------------------------------------------------------------------- | -------------- | -------------- | --------------- | ------------- |
  | Painting of the four layers                                               | 163 ms         | 156 ms         | 152 ms          | 84 ms         |
  | Start button shows, graphics card (Metal)                                 | 302 ms         | 310 ms         | 292 ms          | 220 ms        |
  | Start button shows, software WebGL (SwiftShader, as in CI)                | 356 to 408 ms  | 354 to 410 ms  | 342 to 398 ms   | 325 to 429 ms |
  | Frames per second, Metal, at 1280 x 720                                   | 60             | 60             | 60              | 60            |
  | Frames per second, SwiftShader, at 1280 x 720                             | 10 to 15       | 8 to 11        | 11 to 16        | 10 to 11      |
  | The first change from the garden to this scene on the setup screen, Metal | 218 ms         | does not apply | 209 ms          | not measured  |
  | The same change, SwiftShader                                              | 780 to 1485 ms | does not apply | 772 to 1393 ms  | not measured  |

  The night garden paints about 4 % slower than the garden (the lantern is the difference) and starts as fast. The first change to the night needs one more shader program for the figures, because the night has one more light. With a graphics card, the first change to the night needs 9 milliseconds more than the change to the sunflower field. This value includes the longer painting. With WebGL in software, the difference to the sunflower field is smaller than the difference between two measurements.

Tried and dropped:

- The lantern in the lawn layer. The plants of the faster layer passed over it and hid the roof. Now the lantern and its pool are in the plants layer, on top of the plants.
- A roof with 12 sides: it looked like a dark ball. A hexagon with the feet of the 6 posts: it looked like an insect with 6 legs. A hexagon with one step: it looked like a cube. The roof now has two steps.
- Evening primroses with deep cuts between the petals and a deep dent in each petal: they looked like four-leaf clovers.
- Pools of moonlight that add up where two pools meet: the lawn reached a lightness of 36 %, which is as light as the wing cover of an earwig. Now all pools are one shape.
- A lawn with hues from 225 to 255: its mean hue was 254, near to blue. The tones of the shade are now violet (258 to 274).
- Stepping stones painted before the shade of the trees: they were dark blobs. They are now painted after the shade, with a dark line around each stone.
- Two orb webs of a garden spider with dew, one at each side. The user found that they did not fit the garden, and we removed them.
- The choice of the location (the name of the scene on the setup screen) in two rows of two: the panel got higher and hid the top of Seven (see "The choice of the scene").

Known limits of the first painted night garden: the body and the legs of a mosquito and the black shield of a rhinoceros beetle are dark. In the shade between the pools of moonlight and at the edges of the field, they have nearly the lightness of the lawn (15 to 18 % against 14 to 18 %). There, the player reads these enemies by their light parts: the wings, the stripes, the shell, the eyes. The warm rim from the lantern shows on light parts of a figure and nearly not on dark parts. The roof of the lantern is small, and from above it does not show at once that it is a lantern: the pool of light with the shades of the posts tells it. The pool of the lantern moves over the lawn, because the two are in different layers. The warm light on the figures has a fixed direction: it does not follow the painted lantern, and it stays when the lantern is not on the screen. We accept these limits for now.

### The painted autumn garden (built in version 21.0)

The fifth scene is a garden in autumn, seen from above: brown earth under fallen leaves, with mushrooms, chestnuts and acorns. It gives the game a warm palette of red, rust and brown, next to the green of the garden, the blue green of the pond, the yellow of the sunflower field and the dark blue of the night. The scene has the same painted look and the same layer structure as the other scenes. As in each scene, the field moves down on the screen. The light is the white sun of the day, from the top left.

The layers, from far to near:

| Layer          | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Earth          | 28                             | Brown earth as 3000 short brush strokes, patches of dull moss, 480 small fallen leaves out of focus (more at the sides), thin twigs, small stones, large areas of shade from the trees and some soft areas of warm light                                            |
| Leaves         | 50                             | A carpet of fallen leaves at each side (230 maple, oak and long leaves in all), 14 single leaves in the middle, dull grass, groups of boletes and small brown mushrooms, some fly agarics, open chestnut husks, loose chestnuts and acorns. Each casts a soft shade |
| Twigs          | 85                             | 7 bare dark twigs with some last leaves that come in from the left and the right edge, a little blurred                                                                                                                                                             |
| Falling leaves | 190                            | 9 large maple leaves far out of focus: the large ones nearly black at the edges, each third one smaller, a warm rust and a little farther in                                                                                                                        |

- The earth is a little slower than the lawn of the garden (28 in place of 30): it lies under a thin layer of leaves.
- **The maple leaf** is a hand-made outline (`MAPLE_HALF` in `src/render/autumn-shapes.ts`): five pointed lobes with a tooth at each side, and the stalk between the two low lobes. Each point moves a little at random. An outline from a formula (a circle with five pointed bumps) looked like a star or like a hemp leaf. The **oak leaf** has four round lobes at each side. The long leaf of a beech or a cherry is the `leaf` of `paint-shapes.ts`. Each fallen leaf is darker at its middle, lighter on the side of the sun, and has light veins and a dark rim.
- **A mushroom** is a cap with a short, wide stem under it, to the bottom of the picture: the mushroom leans a little to the top left. A cap alone (a brown disc with a light rim) looked like a coin or a button, and a group of small caps looked like a pile of coins: that is, like a thing to collect. A fly agaric has a dark red cap with cream flakes. Its red goes to orange at the rim, never to white: a red that gets lighter to white looks pink.
- **A chestnut husk** is round and brown, with 34 short spines, a pale inside, and the nut in it. It is not green: the chestnut rocket of the player is a green spiny ball. The first husk had four valves open like a star, with pale insides: it looked like a flower with a red center. The chestnut is a broad, shiny brown nut with a large pale base.
- `src/render/autumn-painter.ts` paints the layers. `src/render/autumn-shapes.ts` has the math of the autumn only: the colors of the leaves, the maple leaf, the oak leaf, the twig and the spines of a husk. Its unit tests check the shapes, and that no leaf color is pink or golden.
- The haze of the autumn garden has a dark red brown color.

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing but the weapon capsule is bright blue, and no part of the background glows. Autumn makes two rules harder: many enemies are red brown, as the leaves are, and the enemy shots are a hot pink (`#ff2e88`), near to a light red. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the title without the menus, after 2 seconds, in the same way for each scene:

| What                                              | Hue               | Lightness              | Saturation             |
| ------------------------------------------------- | ----------------- | ---------------------- | ---------------------- |
| The middle of the autumn garden                   | 22                | 19 %                   | 30 %                   |
| The left and the right edge of the autumn garden  | 20 to 21          | 20 to 21 %             | 38 %                   |
| The flying ant                                    | 14                | 43 %                   | 61 %                   |
| The middle of the garden, pond, sunflowers, night | 137, 181, 36, 258 | 21 %, 17 %, 17 %, 20 % | 30 %, 34 %, 45 %, 17 % |

- **Pink.** The colors of the leaves are in the table `LEAF_TONES` of `src/render/autumn-shapes.ts`: dark red, rust, a dull orange, brown and an olive brown. The reddest leaf has a hue of 4 and a lightness of 25 %. A unit test checks that no leaf color is pink (`looksPink`) or golden (`looksGolden`). Since 22.0, these two checks and the type `Tone` are in `paint-shapes.ts`: the cellar uses them too.
- **Pollen.** No leaf is yellow: a yellow leaf is golden. The warm light of the sun on the earth is a few large, faint areas (an opacity of 0.15), not spots. The acorns, the inside of a husk and the stems of the mushrooms have a saturation of at most 42 % and a lightness of at most 46 %. Only the flakes of a fly agaric are lighter (66 %), but they are a cream with 22 % saturation, small, and they lie on a dark red cap. A grain of pollen has about 70 % lightness and 99 % saturation, and it glows.
- **Red brown enemies.** The earth and the leaves are darker and duller than the figures: the lightest leaf color is 32 %. The painter makes a leaf in the sun up to 5 % lighter and its tips 3 % more: at most 40 %. A unit test checks that each leaf stays below the 43 % of the flying ant. Most leaves lie at the sides. In screenshots of fights with ants, carpenter ants, earwigs, beetles, fireflies and spider mothers, each enemy stands out by its dark outline, its light wings and its eyes.
- **Speed.** The autumn adds no work to a frame: all layers are painted one time at the start, on the CPU, with the layer sizes of the garden. Measured in Chromium without a window, on the computer of the user, in the page of the development server (painting: the median of 7 runs, with a read back of each layer). The frames per second of the title are three measurements of 4 seconds each, in a window of 1280 x 720 pixels. The first one is higher, because the resolution goes down only after some slow pictures (see topic 6).

  |                                             | Autumn garden | Garden   | Sunflower field | Night garden | Pond     |
  | ------------------------------------------- | ------------- | -------- | --------------- | ------------ | -------- |
  | Painting of the four layers                 | 130 ms        | 164 ms   | 164 ms          | 172 ms       | 87 ms    |
  | Frames per second of the title, Metal       | 60            | 60       | 60              | 60           | 60       |
  | Frames per second of the title, SwiftShader | 10 to 19      | 11 to 19 | 11 to 19        | 10 to 17     | 11 to 17 |

  The autumn garden paints faster than the garden and the night, and it has the same frames per second as the other scenes.

Tried and dropped:

- A maple leaf from a formula: a circle with five pointed bumps. It looked like a star.
- Mushroom caps without a stem, and groups of small caps: they looked like coins.
- A chestnut husk with four open valves: it looked like a flower.
- Thinly spread leaves on all of the field: the picture was flat and dark, and the middle had no calm lane. Now the leaves make a carpet at each side.
- Earth with a lightness of 12 to 15 %: the middle was darker than the night garden, and the black carpenter ants had little contrast. The earth is now lighter (19 % in the middle).

Known limits of the first painted autumn garden: an earwig on the carpet of leaves at the edge has less contrast than on the earth, because the two have about the same hue. The player reads it by its dark outline. The large falling leaves are far out of focus: they show as soft dark shapes, not as clear maple leaves. We accept these limits for now.

### The painted vaulted cellar (built in version 22.0)

The sixth scene is an old vaulted cellar, seen from above: a floor of stone slabs, and the stores of a house along its walls. The user chose it for the spiders: spiders and cellars belong together. It gives the game a cool gray palette with one warm patch: the dim pool of light of a lamp. The scene has the same painted look and the same layer structure as the other scenes. As in each scene, the field moves down on the screen. The light of the floor comes from the top left, as in the other scenes: from a cellar window.

The layers, from far to near:

| Layer            | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                             |
| ---------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floor            | 28                             | Old stone slabs in 9 rows, cool blue gray, with dark joints. Each slab has soft lighter and darker patches, the grain of the stone, a worn light edge at the top left and a dark edge at the bottom right. Some slabs have a crack or a damp stain. Moss grows in the joints, most at the walls. Grit, and darker damp areas at the walls |
| Things           | 50                             | Along the two walls: open wooden crates with potatoes or old straw, jute sacks with potatoes that rolled out, barrels, groups of preserving jars, a heap of coal. Some single pieces of coal nearer to the middle. The dim, warm pool of the lamp. Each thing casts a soft shade                                                          |
| Pillars, shelves | 85                             | The pillars of the vault at the two walls (square, of stone blocks), and dark shelves between them with jars and clay pots, a little blurred                                                                                                                                                                                              |
| Dust             | 190                            | Faint shafts of light from the top left with some grains of dust, and 4 soft webs in the corners of the vault at the two sides, far out of focus                                                                                                                                                                                          |

- The floor moves as fast as the earth of the autumn garden (28): it is far below the tops of the pillars and of the shelves.
- **The slabs.** `slabFloor` in `src/render/cellar-shapes.ts` lays the slabs in rows, as a mason does: each row has its own height, and the slabs of a row have different widths (120 to 340 field units), so that the joints of two rows do not meet. The rows fill the tile exactly: the floor has no seam. `slabOutline` makes the outline of a slab: the box made smaller by half of the joint, with points that move a little at random. A point moves less than half of the joint: two slabs never touch.
- **The things** stand in a row along each wall, from the top of the tile to its bottom, with a gap between them. The middle of the field stays calm for the fight. Each thing that reaches over the top or the bottom edge of the tile is painted two times, with the same random numbers (`drawTurned`, since 25.0 in `src/render/paint-canvas.ts` for all painters): the two copies at the seam are the same picture.
- **A preserving jar** from above: the rim of the glass, a thin orange rubber ring with its tab, the dark preserves under the glass lid (cherries, beans, gherkins, apricots, pears), two metal clips and a faint, cool gleam at the top left.
- **The lamp** is not in the picture: only its pool of light. The pool is in the layer of the things, as the pool of the lantern of the night is, and "screen" puts it on the things and on the floor. `lampLight` gives the light of the pool: full in the middle, then softly less to its edge (radius 400 field units).
- **The webs.** The orb weavers and the wasp spiders spin real webs that catch the stones of Seven. A painted web must never look like one of them. Thus there is no web on the floor, on the things or on the shelves. Only the dust layer has 4 old webs in the corners of the vault, at the very edges of the field: gray, faint (an opacity of 0.2) and blurred. They pass fast, at the speed of the nearest layer. A real web is a sharp, white net in the field (see the screenshot of the fight with the orb weavers).
- **Room for the cocoons.** Later, the game puts white silk cocoons into the corners of this scene. The corners have only the dark things at the walls and the dark haze: a white cocoon stands out on them.
- `src/render/cellar-painter.ts` paints the layers. `src/render/cellar-shapes.ts` has the math of the cellar only: the slabs and their outlines, the cracks, the pieces of coal, the outline of a sack, the pool of the lamp, the threads of a web in a corner, and the colors of the stone. Its unit tests check the shapes, the seam of the floor, and that no stone color is pink or golden.
- The haze of the cellar has a dark blue gray color.
- The cellar has its own lights for the figures: see "The lights of a scene".

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing but the weapon capsule is bright blue, and no part of the background glows. The spiders make the cellar hard: the orb weaver is brown (`#8a4b26`), the wasp spider yellow and black, the spider mother a gray brown (`#7a6a5a`), the spiderlings yellow. The gray brown spider mother on a gray stone is the hardest case. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the game at 1280 x 720 pixels:

| What                                                     | Hue      | Lightness  | Saturation   |
| -------------------------------------------------------- | -------- | ---------- | ------------ |
| The middle of the cellar, out of the pool of the lamp    | 215, 220 | 20 %       | 10 to 11 %   |
| The left and the right edge of the cellar                | 223, 226 | 18 to 19 % | 8 to 10 %    |
| The pool of the lamp, its mean                           | 20       | 25 %       | 16 %         |
| The pool of the lamp, its lightest pixels                | 20 to 30 | 26 to 40 % | at most 24 % |
| The body of the spider mother, in the pool and out of it | 25 to 29 | 35 to 47 % | 13 %         |

- **The spider mother.** The stone is blue gray (a hue of 200 to 228) and much darker than she is: about 20 % against 35 to 47 %. A unit test checks that each stone color is a cool blue gray, has at most 14 % saturation, and stays more than 10 % darker than she is. The first pool of the lamp was much stronger (a mean of 32 % lightness and 36 % saturation, hue 25): it made the stone a warm brown with nearly the color of the spider mother. Now the pool is dim and dull.
- **Pink.** No color of the cellar is pink or magenta. The cherries in the jars are a dark red (hue 354, 16 % lightness), and the rubber rings are a dull orange (hue 16, 32 % lightness).
- **Pollen.** The pool of the lamp is large and soft, and its lightest pixels have at most 40 % lightness and 24 % saturation: a grain of pollen has about 70 % and 99 %, and it glows. The potatoes, the straw and the jute have at most 30 % saturation. The grains of dust in the shafts of light are a cool gray and faint. The dots of dust (see "The painted garden") show at half of the strength of the day (0.1, as at night): on the gray stone, a white dot shows much.
- **Other enemies.** In screenshots of fights with the orb weavers, the wasp spiders, the spider mothers, the ants, the fireflies and the leafcutter ants, each enemy, each enemy shot, each green leaf of the leafcutter ants and each weapon capsule stands out on the stone.
- **Speed.** The cellar adds no work to a frame: all layers are painted one time at the start, on the CPU (`willReadFrequently`), with the layer sizes of the garden (the dust layer has 512 x 1024 pixels in place of 256 x 512). Measured in Chromium without a window, on the computer of the user, in the page of the development server, while other sessions used the computer (painting: the median of 7 runs, with a read back of each layer; frames per second of the title: three measurements of 4 seconds each, at 1280 x 720 pixels):

  |                                             | Cellar   | Autumn garden | Garden   | Sunflower field | Night garden | Pond         |
  | ------------------------------------------- | -------- | ------------- | -------- | --------------- | ------------ | ------------ |
  | Painting of the four layers                 | 136 ms   | 144 ms        | 159 ms   | 159 ms          | 166 ms       | 89 ms        |
  | Frames per second of the title, Metal       | 60       | 60            | 60       | not measured    | not measured | not measured |
  | Frames per second of the title, SwiftShader | 15 to 21 | 6 to 22       | 18 to 22 | not measured    | not measured | not measured |

  The cellar paints faster than the garden, and it has the same frames per second as the other scenes. The first measurement of a scene is lower, because the resolution goes down only after some slow pictures (see topic 6).

Tried and dropped:

- Slabs with 4 points on each edge: the corners were very round, and the slabs looked like cushions. Now each edge has 8 points.
- Sacks with folds that ran from the neck over all of the sack: from above, they looked like shells. Now the folds are short and near the neck.
- Jars with a thick orange rubber ring around a dark lid: they looked like rings, not like jars. Now the jar has a rim of glass around a thin ring.
- Webs in the dust layer with the strong blur of the shafts of light: they looked like smoke. Now the webs have their own, less strong blur: they read as webs, but no thread is sharp.

Known limits of the first painted vaulted cellar: the lamp is not in the picture, only its pool. The pool moves over the floor, because the two are in different layers (as the pool of the lantern of the night). The light of the lamp on the figures has a fixed direction. The dark joints of the floor are lines across the field: a dark enemy on a joint has less contrast for a moment. We accept these limits for now.

### The painted greenhouse (built in version 23.0)

The seventh scene is a greenhouse, seen from above through its glass roof: a path of wet boards between two beds of tomato plants, and wooden benches with clay pots along the walls. The user chose it for a new palette: warm terracotta and a humid green. Later it can be the place of the mechanic of Seven, the jumping spider of the gallery. The scene has the same painted look and the same layer structure as the other scenes. As in each scene, the field moves down on the screen. The light of the floor comes from the top left, as in the other scenes: the sun through the glass.

The layers, from far to near:

| Layer   | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                    |
| ------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floor   | 26                             | In the middle, a path of dark wet boards along the flight (5 lanes, with joints at different places, the grain of the wood, knots, nails and a soft sheen of the glass). At each side of it, a bed of dark soil with some old straw. Under the benches, gray gravel with moss and spilt soil. Soft areas of sun, and the faint shade of the bars of the roof     |
| Benches | 50                             | A row of tomato plants in each bed, with green and some ripe tomatoes. Along the walls, wooden benches with chili plants in clay pots, small pots with seedlings, seed trays and stacks of empty pots. In the gaps between the benches: cold frames with a lid of wet glass, watering cans, stacks of pots or a large chili plant. Each thing casts a soft shade |
| Roof    | 85                             | The wet panes of the roof at the two edges: a column of panes in dark bars, a milky mist that is thicker at the wall, drops with a small soft light, clear tracks of drops that ran down, and the tops of the tomato plants under the glass, a little blurred                                                                                                    |
| Steam   | 190                            | Faint, cool white steam at the edges, and 4 large dark tomato leaves far out of focus                                                                                                                                                                                                                                                                            |

- The floor is slower than the lawn of the garden (26 in place of 30): it is far below the tops of the tomato plants, as the earth of the sunflower field is below the heads.
- **The path is along the flight.** The boards and their gaps are lines along the flight: they do not move across the eye. Only the short joints of the boards go across, and they are at different places in each lane (`laneJoints` in `src/render/greenhouse-shapes.ts`). The joints of a lane fill the tile exactly: the floor has no seam. The benches and the tomato plants use the same function for their places along the wall.
- **The tomato plant** from above: 7 to 9 large leaves that grow out from the stake in its middle. Each leaf (`tomatoLeaf`) is a stalk with 3 pairs of small toothed leaves and one at its end. The leaves start at different places near the stake, and all stalks are painted before the small leaves, so that the leaves hide them. The first plants had all leaves from one point and their stalks on top: the plant looked like a spoked wheel or a web.
- **The chili plant** in its pot has 3 to 5 short branches, each with narrow, smooth leaves at its two sides, and some pods at the ends. The rim of the pot stays free at most places. The first chili plants had 12 to 18 leaves from the middle: they looked like stars.
- **The panes.** A cold frame has a lid of two panes (`paintWetGlass`): a milky mist, small drops, tracks of drops and one soft band of the light of the sky. Thus the glass is a clear shape in the sharp layer too, not only at the blurred edges. The panes of the roof have the same drops, larger, because the roof is near to the camera.
- `src/render/greenhouse-painter.ts` paints the layers. `src/render/greenhouse-shapes.ts` has the math of the greenhouse only: the joints of the boards, the toothed small leaf, the tomato leaf, the chili pod, the cells of a seed tray, the drops on a pane and their tracks, and the colors of the clay, the leaves and the ripe fruits. Its unit tests check the shapes and the colors.
- The haze of the greenhouse has a dark green color.
- The greenhouse has its own lights for the figures: see "The lights of a scene".

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing but the weapon capsule is bright blue, and no part of the background glows. The greenhouse makes three rules harder: many enemies are red brown, as the clay is, the ripe tomatoes are red, near to the enemy shots, and the green of the plants is near to the green leaves of the leafcutter ants. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in a screenshot of the title without the menus, after 2 seconds, at 1280 x 720 pixels:

| What                                                         | Hue      | Lightness  | Saturation   |
| ------------------------------------------------------------ | -------- | ---------- | ------------ |
| The middle of the greenhouse (the path)                      | 77 to 90 | 20 to 21 % | 8 to 9 %     |
| The beds with the tomato plants                              | 122, 125 | 16 to 17 % | 12 to 13 %   |
| The left and the right edge                                  | 124, 130 | 16 to 18 % | 10 %         |
| The lightest pixels at the edges (lights on the glass, pots) |          | 41 to 44 % | at most 57 % |
| The flying ant, the leaf of a leafcutter ant                 | 14, 97   | 43 %, 42 % | 61 %, 46 %   |

- **Red brown enemies.** The clay pots stand at the walls, and the middle is the gray path. The clay is a dull terracotta (`TERRACOTTA_TONES`): at most 42 % saturation and 36 % lightness, 40 % on the side of the sun. A unit test checks that each clay color is darker than the flying ant and has less color. From above, a pot shows only its rim: most of it is the dark soil and the plant. In screenshots of fights with ants, fire ants, leafcutter ants, spider mothers and fireflies, each enemy stands out on the boards and on the green leaves.
- **Pink.** The ripe tomatoes and chilis are a true red or an orange red (hue 3 to 14, at most 37 % lightness, 43 % on the side of the sun). A unit test checks that no ripe color is pink. Most fruits are green: about 7 of 10 tomatoes are green, 2 are orange red and 1 is red. The gleam on a fruit is small and faint.
- **The green leaves of the leafcutter ants.** The leaves of the greenhouse are a deep green with a little blue (hue 122 to 150, at most 21 % lightness, 26 % in the sun). A leaf of a leafcutter ant is a light yellow green (97, 42 %) with a light edge. A unit test checks that each leaf color is at least 14 % darker and 20 degrees bluer than the leaf of a leafcutter ant.
- **Pollen.** The lights on the glass are small and faint: the light in a drop has a radius of a quarter of the drop and an opacity of 0.55, and the band of the sky has at most 0.12. Their lightest pixels on the screen have at most 44 % lightness: a grain of pollen has about 70 % lightness and 99 % saturation, and it glows. The straw on the soil is a pale, dull line (16 % saturation). The dots of dust (see "The painted garden") show at 0.12 in place of 0.2: on the dark floor, a white dot shows much, and with the drops on the glass, they look like steam.
- **Webs.** The greenhouse has no painted web. The stalks of a tomato plant are under its leaves (see above).
- **Speed.** The greenhouse adds no work to a frame: all layers are painted one time at the start, on the CPU (`willReadFrequently`), with the layer sizes of the garden (the roof layer has 768 x 1536 pixels in place of 512 x 1024, so that the drops show, and the steam layer 512 x 1024). Measured in Chromium without a window, on the computer of the user, in the page of the development server (painting: the median of 7 runs, with a read back of each layer; frames per second of the title: three measurements of 4 seconds each, at 1280 x 720 pixels):

  |                                             | Greenhouse | Cellar       | Autumn garden | Garden   | Sunflower field | Night garden | Pond         |
  | ------------------------------------------- | ---------- | ------------ | ------------- | -------- | --------------- | ------------ | ------------ |
  | Painting of the four layers                 | 182 ms     | 122 ms       | 128 ms        | 150 ms   | 150 ms          | 158 ms       | 84 ms        |
  | Frames per second of the title, Metal       | 60         | not measured | not measured  | 60       | not measured    | not measured | not measured |
  | Frames per second of the title, SwiftShader | 19 to 23   | not measured | not measured  | 19 to 23 | not measured    | not measured | not measured |

  The greenhouse is the slowest scene to paint, about 25 milliseconds slower than the night garden: the floor has many small strokes (gravel, soil) and the boards have soft gradients, and the plants have many small leaves. The first version needed 340 milliseconds: 9000 stones of gravel, most of them under the benches. Now the gravel has 3500 stones. The greenhouse has the same frames per second as the garden (the frames per second were measured only for these two scenes).

Tried and dropped:

- A floor of gravel between the benches and the path: the gravel was a noise of light and dark dots over a large part of the field, and the scene had too little green. Now the beds with the tomato plants are there, and the gravel is only under the benches.
- Benches of 220 field units: the pots were at the very edge, under the dark frame and the mist, and the scene did not read as a greenhouse. Now the benches are 290 units deep, and the plants of the beds reach to the path.
- Light green unripe tomatoes (hue 80 to 96, 30 % lightness): on the screen, they were bright yellow green balls. Now they are a duller, darker green.
- Panes of the roof with a mist of up to 0.24: the edges were a gray veil, and the pots under it did not show. Now the mist is at most 0.1.

Known limits of the first painted greenhouse: the roof is only at the edges, under the dark frame and the haze: its panes show as a column of bars with mist, and the drops are small. The tomato plants in the beds reach into the outer lanes of the path: there, a dark enemy is on green leaves, not on the boards. The light of the sun through the glass is soft areas, not the sharp shade of each bar. We accept these limits for now.

### The painted ant nest (built in version 24.0)

The eighth scene is an ant nest under the earth, seen from above: the floor of a large chamber of packed loam, with tunnels and small side chambers in its walls. Small worker ants walk in lines on the floor. The user chose the scene for a new palette of warm earth, loam and sand, and as the place of the first boss: later, the ant queen fights here. Thus the middle of the chamber is calm and open: it is the arena. The scene has the same painted look and the same layer structure as the other scenes. As in each scene, the field moves down on the screen. A dim, warm light falls through holes in the roof, from the top left, as the sun does in the other scenes.

The layers, from far to near:

| Layer   | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floor   | 26                             | The floor of packed gray brown loam as 3400 short brush strokes, with 22 patches of dry sand, of damp loam and of cool gray loam, 36 small cracks, 18 larger stones that lie partly in the loam, and fine grains of sand. The worn paths of the workers. At each side, the face of a wall, 180 to 240 field units wide: rough lumps of sand and loam, darker near the roof, small stones and the cut ends of roots. In each wall, 4 tunnels and 4 side chambers. Soft areas of warm light from the holes above |
| Things  | 26                             | In the side chambers: piles of eggs, of larvae and of pupae, stores of seeds and a garden of fungus. At the walls: small stones, clods, thin roots on the floor and some lost seeds. Some single stones and seeds in the middle. Each thing casts a short shade that touches it                                                                                                                                                                                                                                |
| Workers | 26                             | About 260 small worker ants (476 on the full tile) that walk on trails, all in one mesh. They are not a painted layer: see "The workers" below                                                                                                                                                                                                                                                                                                                                                                 |
| Walls   | 85                             | The dark tops of the walls at the two edges, with lumps, and 12 roots at each side that come through the walls. Each fourth root hangs far into the picture. A little blurred                                                                                                                                                                                                                                                                                                                                  |
| Trickle | 190                            | 3 faint shafts of warm light from the top left with some dust, sand that trickles down near the walls, and some dark clods far out of focus                                                                                                                                                                                                                                                                                                                                                                    |

- The floor moves as fast as the floor of the greenhouse (26): it is deep below the roof. The things in the second layer lie on the floor: the brood, the seeds, the stones and the thin roots. They move at the speed of the floor, as the crates in the cellar and the leaves in the autumn garden do. Else they slide over the loam and seem to float. Their shades are short and touch them. The workers move with the floor too.
- **The plan of the nest.** `nestPlan` in `src/render/antnest-shapes.ts` puts 4 side chambers at each side, one in each quarter of the tile. The chambers of the right side start half a quarter later: the two sides are not side by side. Between each two chambers of a side is a tunnel. A chamber never touches a tunnel or another chamber, also at the seam of the tile. The floor and the things layer both need the plan: each of them makes it from the same fixed seed (`PLAN_SEED`). Thus each pile lies in its chamber.
- **A side chamber** is a hollow that the ants dug into a wall: dark at the back, lighter to its open side, where it meets the floor of the large chamber. Its cut edge in the wall is light at the bottom and dark at the top, and the dug-out sand lies in front of it.
- **A tunnel** (since the second round of 24.0) is the mouth of a hole that leads into the wall (`tunnelMouth`): an arch that opens to the floor at the foot of the wall and reaches into the wall. The mouth is about 95 to 125 field units high and 60 to 78 field units deep. Its rim is crumbly sand: lumps that are lit on the top half of the arch, where the light from the top left falls on them, and darker on its bottom half. In the mouth, the shade gets darker with the depth: a little lighter at the floor, nearly black in the throat, where the tunnel bends down into the earth. The packed track of the workers goes on into the mouth, and the dark takes it. The mouth reaches from about 120 to 255 field units from the edge of the field: the dark frame and the tops of the walls do not hide it.
- **The variety of the floor** (since the second round of 24.0): patches of dry sand (lighter and warmer), of damp loam (darker) and of cool gray loam (`PATCH_TONES`), most of them at the sides and fainter in the middle; small dark cracks that fork, most of them at the sides; larger stones that lie partly in the floor (a dent of shade around them, and loam over their bottom right part); and fine grains of sand on all the floor. In one side chamber, the ants grow a garden of fungus: a spongy mound of small dull gray lumps (`FUNGUS_TONES`) with fine pale threads that reach out of it over the floor.
- **The worn paths.** On the trails of the workers, the loam is packed by many feet: two soft bands, 24 and 12 field units wide, a little lighter and smoother than the floor around them. The floor and the workers make the trails from the same fixed seed (`TRAIL_SEED`): the workers walk on their paths. The trail across the middle has no path: the middle stays calm.
- **The brood and the stores.** An egg is a small oval with a radius of about 4 field units. A larva is a C of 9 rings (`larva`), with a small brown head. A pupa is a long cocoon with a darker end. A grain is an oval with two pointed ends and a groove (`grain`). The things of a pile are a heap (`heap`): more of them near the middle, painted from the top down. The top left of a pile is lighter and its edge is darker: the pile is a low mound.
- `src/render/antnest-painter.ts` paints the layers. `src/render/antnest-shapes.ts` has the math of the ant nest only: the plan, the foot of a wall (`wallFoot`), the mouth of a tunnel (`tunnelMouth`), the trails of the workers (`nestTrails`), the larva, the grain, the heap, the root, and the colors of the loam, the patches, the sand, the brood, the seeds and the fungus. Its unit tests check the shapes, the plan, the trails, the seam of the wall and the colors.
- The haze of the ant nest has a dark warm brown color.
- The ant nest has its own lights for the figures: see "The lights of a scene".

**The workers** (since the second round of 24.0). The user found the first ant nest a little uniform and asked for rows of ants that walk on the floor.

- A worker is a small ant from above: a dark brown that is nearly black and dull (`WORKER_TONE`: 20, 24 %, 8 %), with three parts (head, thorax, gaster), each with a dull light at its top left, six thin legs and two bent antennas, and a soft shade under it. Its body is about 8 field units long: about an eighth of an enemy ant (the user's wish: a first plan had a quarter). Thus a worker is never mistaken for an enemy: the enemy ants are much larger, red brown and have wings. At 1280 x 720 pixels, a worker is about 6 pixels long: the player sees thin lines of small dark ants. The three parts and the legs show on a screen with a pixel ratio of 2.
- The legs move in two steps: the front and the hind leg of one side go with the middle leg of the other side. The legs change after each 2.4 field units of the way. A worker sways a little from side to side as it walks.
- **The trails** (`nestTrails`). From each tunnel, one trail goes along the wall to the side chamber above it, and one to the side chamber below it: 16 trails. A trail is a loop of two lanes, 7 field units apart: the workers come out of the mouth of the tunnel on one lane, turn at the pile in the chamber, and walk back into the tunnel on the other lane. Where a worker goes into a hole or comes out of it, it gets smaller to nothing over 12 field units, in the dark of the mouth. The workers of a trail walk at the same speed (12 to 16 field units per second): they keep their distance, 11 to 30 field units. All of these trails are at the sides: in the outer 30 % of the width.
- **The loads.** On a trail to a store, 40 % of the workers carry a grain to it; on a trail to a brood chamber, brood (an egg or a larva). A worker puts its load down at the turn and walks back with no load. The loads are pale and dull (`LOAD_TONES`): a gray beige grain (32, 16 %, 40 %) and a dull cream brood (44, 14 %, 48 %), never golden and never as light as the seeds of Seven. The workers to the fungus carry nothing.
- **Across the middle**, one trail goes from a tunnel at the left to a tunnel at the right: few workers (150 to 320 field units apart) with an opacity of 0.45, and no worn path. Thus the middle stays calm.
- **The code.** `src/render/workers.ts` has the math: the lanes of a trail (`laneLoop`, `trailAlong`), the places of the workers (`placeWorkers`), a worker at a time (`workerAt`) and the place in the field of a place on the floor (`floorToField`). The trails are in the coordinates of the floor canvas, and `floorToField` moves them with the floor in the same way as the shader moves the painted layer: the workers stay on their worn paths. `src/render/workers-view.ts` draws all workers in one `InstancedMesh`: one draw call, no lights. Its picture is a small canvas of 8 pictures of 64 x 64 pixels (the two steps of the legs, each with no load, a grain and brood; two are empty) with smaller copies (mipmaps), because the worker is much smaller on the screen than its picture. A small shader takes the picture of each worker and its opacity. Each frame computes the place of each worker on the CPU and draws only the workers in the field.
- **Their place in the picture.** `SceneArt` has the field `workers`: a function that makes the trails and the workers of a scene, or `null`. The ant nest and, since 25.0, the picnic have workers. `src/render/background.ts` makes the mesh, adds it to the background and moves it with the floor. The mesh is at `LAYER.workers` (-420): in front of the floor and of the things on it, behind the tops of the walls, the haze, the gas, all figures and all shots. The workers are scenery: the sim does not know them. They cannot be hit and they never shoot.
- The unit tests check the lanes, the places, the walk at the speed of the trail, the load until the turn, the hole, the steps of the legs, the move with the floor, the trails of the nest and the colors (`workers.test.ts`, `antnest-shapes.test.ts`), and the mesh with a fake canvas (`workers-view.test.ts`, `view.test.ts`).

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing but the weapon capsule is bright blue, and no part of the background glows. The ant nest makes three rules harder: many enemies are rust red or brown, as the earth is; the brood is cream, as the seeds that Seven shoots are (`#f3d39a`); and the seeds in the stores can look golden. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in a screenshot of the title after 2 seconds, at 1280 x 720 pixels:

| What                                    | Hue    | Lightness  | Saturation   |
| --------------------------------------- | ------ | ---------- | ------------ |
| The middle of the ant nest              | 31, 33 | 19.5 %     | 11.5 to 12 % |
| The left and the right edge (the walls) | 29     | 16 to 18 % | 18 %         |
| A pile of brood, its lightest pixels    | 47     | 41 to 42 % | 13 %         |
| The flying ant, the seed of Seven       | 14, 38 | 43 %, 78 % | 61 %, 79 %   |

The values of the middle and of the walls were measured again after the second round of 24.0: they did not change.

- **Red brown enemies.** The loam is a dark gray brown (`LOAM_TONES`: hue 24 to 36, at most 12 % saturation, 19 to 23 % lightness). A unit test checks that each loam color is more than 14 % darker than the flying ant, also in the lightest strokes. The patches have at most 14 % saturation and 26 % lightness, and a unit test checks the same distance from the flying ant. The lighter sand is only in the walls at the edges, and it has at most 20 % saturation. In screenshots of fights with ants, fire ants, carpenter ants, leafcutter ants, spider mothers, earwigs and fireflies, each enemy stands out by its color, its wings and its dark outline. The falling green leaves of the leafcutter ants show well on the brown floor. The black carpenter ant has about the lightness of the loam: the player reads it by its light wings, its eyes and its outline. The workers are far smaller than each enemy and have no wings.
- **Pink.** No color of the ant nest is pink or magenta. A unit test checks the colors with `looksPink`.
- **Pollen and the seeds of Seven.** The seeds in the stores are dull browns and beiges (`SEED_TONES`: at most 32 % saturation). A unit test checks that a seed is not golden, also 7 % lighter. The brood is a dull cream (`BROOD_TONES`: at most 20 % saturation and 58 % lightness): on the screen, the lightest pixels of a pile have 42 % lightness and 13 % saturation. The brood is small, it lies in piles in the dark chambers at the walls, and it does not glow. The fungus is a dull gray (`FUNGUS_TONES`: at most 8 % saturation and 50 % lightness), and the loads of the workers are pale and dull: unit tests check that none of them is golden or as light as the seeds of Seven. The shafts of light are three soft shapes on top of each other, each with an opacity of 0.022: they have no bright spot. The dots of dust (see "The painted garden") show at 0.1, as in the cellar.
- **Webs.** The ant nest has no painted web.
- **Speed.** The painted layers add no work to a frame: they are painted one time at the start, on the CPU (`willReadFrequently`), with the layer sizes of the cellar. The workers add a little work to each frame: 0.09 milliseconds for the places of 476 workers (259 of them in the field), and one draw call. Measured in Chromium without a window, on the computer of the user, in the page of the development server, while other sessions used the computer. The painting is the median of 7 runs, without a read back of the layers: thus the values are lower than in the tables of the cellar and of the greenhouse. Compare the scenes only in one table. The frames per second of the title are three measurements of 4 seconds each, at 1280 x 720 pixels.

  |                                             | Ant nest     | Greenhouse   | Cellar       | Garden       |
  | ------------------------------------------- | ------------ | ------------ | ------------ | ------------ |
  | Painting of the four layers                 | 82 ms        | 133 ms       | 80 ms        | 94 ms        |
  | Frames per second of the title, Metal       | 60           | not measured | not measured | 60           |
  | Frames per second of the title, SwiftShader | not measured | not measured | not measured | not measured |

  The ant nest paints as fast as the cellar, and it has the same frames per second as the garden.

  The second round of 24.0 (the mouths, the variety of the floor, the fungus and the workers), measured before and after on the same computer, one run after the other, while other sessions used the computer (a load of 9 to 16). The painting includes the trails and the workers:

  |                                             | Before   | After         |
  | ------------------------------------------- | -------- | ------------- |
  | Painting of the four layers, ant nest       | 98 ms    | 100 to 105 ms |
  | Painting of the four layers, garden         | 113 ms   | 100 to 109 ms |
  | Frames per second of the title, Metal       | 60       | 60            |
  | Frames per second of the title, SwiftShader | 13 to 23 | 16 to 22      |

  The first measurement with SwiftShader after a start is lower (1 to 9), before and after: the resolution goes down only after some slow pictures (see topic 6). The workers cost no frames.

Tried and dropped:

- The layers of sand in a wall as long strokes along the wall: the wall looked like wooden boards. Now the wall is many small lumps of sand and loam, each with a light and a dark side.
- Walls and side chambers at 70 to 130 field units from the edge: they were under the dark frame, and the scene was only a flat brown floor. Now the foot of a wall is 180 to 240 field units from the edge.
- Side chambers with a closed ring of sand: they looked like dishes. Now a chamber is open to the floor of the large chamber.
- Loose heaps of brood: the eggs looked like scattered grains. Now the piles are dense, with the light of a mound.
- Shafts of light with an opacity of 0.07: a hard band of fog across the picture. Now they are three soft shapes.
- Tunnels as long dark mouths from the foot of the wall to the edge of the field, under the frame: from above, the user saw dark leaves. Now a tunnel is an arch with a lit rim at the foot of the wall.
- A first mouth of the new tunnels, about 90 to 115 field units high: next to the side chambers, it was too small to read as a hole. Now it is about 95 to 125 field units high, with more and larger lumps on its rim and a nearly black throat.
- Worn paths with an opacity of 0.16 and 0.2: under the haze, they did not show. Now they have 0.28 and 0.3.
- Dim workers across the middle as a darker color: on the dark floor, a darker worker does not look dim. Now they have a lower opacity.

Known limits of the painted ant nest: the tops of the walls in the near layer are thin dark bands under the frame. The soft light on the floor and the shafts in the trickle layer are in different layers: a shaft does not end on its area of light. At 1280 x 720 pixels with a pixel ratio of 1, a worker is a small dark mark: the player sees the lines and their motion more than the single ant. We accept these limits for now.

### The lights of a scene (built in version 14.0)

Until version 13.0, all scenes had the same two lights for the figures: one white light from the top left, and white light from all sides. At night, figures in this light look pasted on the dark picture. Since 14.0, each scene has its own lights. They are a part of the scene data, as the haze is: the `SceneArt` of each scene names them (see "The painted garden"). `src/render/lights.ts` holds the light of the day and makes the three.js lights. The lights of the night are in `src/render/night-painter.ts`.

| Scene                            | Light from one direction                                                                                                                                                                                                                                        | Light from all sides                           |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Garden, pond, sunflowers, autumn | The sun: white, strength 2.2, from the top left of the screen and from the side of the camera                                                                                                                                                                   | White, strength 0.9                            |
| Greenhouse                       | The sun through the glass: a little warm (`#fff8ee`), strength 1.9, from the place of the sun                                                                                                                                                                   | Warm, a little green (`#f0f6ea`), strength 1.1 |
| Vaulted cellar                   | The cool light of a cellar window (`#eef2ff`), strength 2.0, from the place of the sun. The warm light of the lamp (`#ffd2a0`), strength 0.55, from the front                                                                                                   | Cool gray (`#dde3ee`), strength 0.85           |
| Ant nest                         | The dim, warm light through the holes in the roof (`#fff6ea`), strength 2.0, from the place of the sun                                                                                                                                                          | Warm (`#f2ebe2`), strength 0.9                 |
| Night garden                     | The moon: a cool silver (`#dfe6ff`), strength 1.9, from the same place as the sun. The lantern: a warm orange (`#ffb066`), strength 1.0, from the right of the screen and a little from its bottom, and from behind the figures (the side away from the camera) | Violet (`#c9c2ff`), strength 0.85              |

- A strength is the `intensity` of a three.js light. Reference value: with the two lights of the day, a white surface that faces the sun has 99 % of white on the screen.
- The three scenes of the day have exactly the light that they had in version 12.0. The autumn garden (since 21.0) has this light too. A unit test checks this for each scene.
- The lights of the cellar are in `src/render/cellar-painter.ts`. They are a little weaker and cooler than the day: red has 93 %, green 90 % and blue 94 % of the light of the day (a unit test checks more than 85 % and less than 100 %). Thus the figures stay easy to read on the dark stone, and no figure glows.
- The lights of the greenhouse are in `src/render/greenhouse-painter.ts`. The glass scatters the sun: the sun is weaker than outside (1.9 in place of 2.2), and the light from all sides is stronger (1.1 in place of 0.9). Thus the figures have a little less shade, as under a sky with thin clouds. Red has 92 %, green 90 % and blue 82 % of the light of the day: the figures look a little warm (a unit test checks more than 80 % and less than 100 %).
- The lights of the ant nest are in `src/render/antnest-painter.ts`. The light falls dim and warm through the holes in the roof, from the place of the sun: a little weaker than the sun (2.0 in place of 2.2), and a warm light from all sides. Red has 90 %, green 84 % and blue 75 % of the light of the day: the figures look warm, and they stay easy to read on the dark loam (a unit test checks more than 70 % and less than 100 %).
- The lights light only the figures. The painted background has its light in the picture. The pollen, the weapon capsule, the gas, the sparks and the enemy shots have their own colors with no light: they look the same in each scene.
- A change of the scene changes the lights at once (`setScene` of `src/render/view.ts`). The title, the setup screen, the fight and the gallery of the figures are one picture with one set of lights: all of them show the lights of the chosen scene. A scene still changes only the picture, never the sim.
- **Why the night is not dark for the figures:** only the background is dark. The figures are the brightest things on the screen after the effects. A surface that faces the camera gets the full moon, the lowest step of the lantern (43 % of its strength, see the next item) and the light from all sides. As linear light, this is about 75 % of the red, 69 % of the green and 91 % of the blue of the day. On the screen, the difference is smaller, because the screen does not show light in a linear way. Example: the red of a wing cover of Seven has an HSL lightness of 36 % at night and 41 % by day (measured in the gallery).
- **The lantern is behind the figures.** The cartoon look has three steps of light: a surface gets 100 %, 75 % or 43 % of a light, and the surface that faces away from the light gets the 43 %. A light in front of the figures lights nearly all of a figure with the same step, and the player sees no rim. A light behind the figures lights only the edge that faces it: the right edge of each figure is warm.
- **No figure glows at night.** For each of red, green and blue, add the lights: the strength of each light times its color as a linear value (three.js converts a color code to linear values, for example `#dfe6ff` to 0.74, 0.79 and 1). The day has 3.1 for each of the three colors. The night has 2.90 for red, 2.39 for green and 2.88 for blue: less than the day, but more than two thirds of it. Thus no surface is brighter at night than by day, and the figures do not glow by day. A unit test checks the two values.

### The painted picnic (built in version 25.0)

The ninth scene is a picnic, seen from above: a meadow in a park with four picnic blankets, lawn between them, and the things of a picnic on them. The user chose it after the ant nest, as the second of three new locations (ant nest, picnic, winter): it brings things of people into the world of the insects, bright and cheerful. The painters (`src/render/picnic-painter.ts` and `src/render/picnic-things.ts`) were written in the main session, not by a subagent (the user's wish).

The layers, from far to near:

| Layer             | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                  |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lawn and blankets | 30                             | The lawn with the holes of three ant nests, and four blankets on it, each with its own size, turn and color                                                                                                                                                                    |
| Things            | 30                             | All over the blankets: baskets, plates with sandwiches, cake and grapes, food boxes, knocked-over cups with their puddles, beer bottles, napkins, apples, forks and knives, and crumbs. On the lawn: a crate of beer, crown caps, apple cores, a napkin, a bottle and an apple |
| Ants              | 30                             | Small ants that come out of the three holes, walk to the food and carry crumbs back (the workers of the ant nest)                                                                                                                                                              |
| Grass             | 85                             | Long dark blades of grass at the edges, a little blurred                                                                                                                                                                                                                       |
| Leaves            | 190                            | Large blurred leaves at the two edges (the same brush as the garden)                                                                                                                                                                                                           |

- **Blankets with ends.** The first version had one blanket from the top of the tile to its bottom: an endless blanket. The user asked: "Who has an endless picnic blanket?" Thus each blanket has four edges, and the tile is 4800 units long (three times the garden tile). It holds four blankets of about 940 to 1060 x 760 to 880 units (`BLANKETS` in `src/render/picnic-shapes.ts`). Strips of lawn of 280 to 330 units lie between them, and the seam of the tile is on the lawn: a blanket never crosses the seam. The field shows a blanket, its end, the lawn and the next blanket. The same blanket comes again only after 160 seconds. The things layer has 2048 x 6144 pixels (the same pixels per unit as the other scenes), the lawn 1024 x 3072.
- **Four colors.** The user asked for blankets of different colors. A picnic blanket is often red and white. But Seven is red, and many enemies are red brown (the flying ant, the fire ant, the carpenter ant): on red checks they are hard to see, and white checks are as light as the seeds of Seven. Thus the four blankets (`Plaid`) are: small dull blue and cream checks (`GINGHAM`), a gray brown wool with dark blue and teal stripes and a fringe (`TARTAN`), cream with broad sage stripes along it and a fringe (`STRIPES`, its stripes do not cross), and large slate blue checks (`BUFFALO`). Each base color has less than 20 % saturation and at most 43 % lightness: all blankets are darker than the figures, and their hues are far from theirs. The stripes are transparent: where two stripes cross, the square is darker (`bandStarts`).
- **The things lie on the blankets:** they move at the speed of the blankets (30), with short shades that touch them. The user asked for things all over the blankets, not only at their edges: `placeThings` puts them at random places on the whole blanket, away from the hem, with free room between them. The large things get their places first.
- **Things that take turns** (`nth`: the count of the things of one kind). The user asked for more variety:
  - Sandwiches: a triangle or a half slice, with cheese, salami or cucumber, and none, one or two bites. A leaf of lettuce with soft waves shows all around the bread, not only at one edge (the user asked why only one side was green): its outline is the outline of the bread, a little out, with round corners. The corners of the cheese and the slices of salami or cucumber stick out at some places. A bite shows the plate in its color, with the round marks of the teeth (`paintBite`).
  - Cakes: chocolate cake with cream, cheesecake, a blueberry tart, a slice of marble cake. Every second plate has a cake fork on its rim.
  - Cups: five dull colors (`CUP_TONES`). Food boxes: pasta salad, sticks of carrot and cucumber, or grapes, with a lid of four dull colors (`LID_TONES`) half under the box.
  - Knife and fork: each at its own place and turn, as someone put them down. Sometimes the fork points the other way.
  - Apples: green, red, yellow, and green with a red cheek ("only green apples is strange"). The colors are dull: the red apple (358, 36 %, 30 %) is darker than the red figures.
- **Beer and baskets.** The baskets of wicker lie on two blankets: one flap is open and shows a cloth and a loaf of bread, and a bent handle of wood goes over the basket. Before, one basket was in the near layer at the edge: dark, blurred and from high above, it did not show as a basket (the user asked what it was). Now the near layer has only grass. Beer: bottles of brown glass lie on the blankets. A bottle has a round bottom and a soft shoulder, and its label and the foil on its neck are clipped to the glass and get the round shade of the glass (the first label was a box over the bottle and looked angular). A light stripe of shine goes along the glass, and the crown cap has fine ribs. A green crate of beer with 20 places (some empty) stands on the lawn, and crown caps lie in the grass. The baguette in a basket has thin round ends, a crust that is light on its top and dark at its sides, open cuts with the pale crumb, and a little flour.
- **The colors of the food.** No pink and no gold, and all colors are dull: the first apple was too bright and stood out, so it is a dull green (76, 28 %, 34 %) with a soft light. The salami is a dark dull red (356, 34 %, 30 %), not pink. The bread, the cakes, the cups and the knife have round corners (`traceRounded`, with `arcTo`): the first version was too angular. The napkins are triangles (a folded paper napkin): round light napkins looked like empty plates.
- **A bunch of grapes** (`grapeBunch`): 22 grapes close together in a long shape that is wide at the stem and narrow at its end. A grape may hide a third of its neighbor. The list ends with the high grapes along the middle of the bunch: the painter paints them last, over the low grapes. Each grape is a little oval and has its own violet, a dark edge, a pale bloom and a small light. The stem and its side stems show between the grapes.
- **The ants** (`picnicTrails`): from each of the three holes in the lawn (`NEST_HOLES`), one trail goes up to the nearest food on the blanket above it, and one goes down to the nearest food on the blanket below it. The ants walk out with nothing and carry crumbs back: a trail has the field `carried` ("out" in the ant nest, "back" at the picnic). They are the workers of the ant nest (see "The workers"). They walk over the blanket and end on the food.
- **Speed.** The title runs at 22 frames per second on the picnic and at 20.6 on the ant nest. The start button shows after 5.2 seconds on the picnic and after 4.9 seconds on the ant nest: the larger layers take a little longer to paint. Measured on the computer of the user while other sessions used it, as in the tables above.
- **The location choice** had two rows of five from 25.0 to 26.0 (`"5-fit"`). Since 27.0, it is a row of icons (see "The choice of the scene").
- `src/render/picnic-shapes.ts` has the math of the picnic only: the blankets, their outlines and patterns, the places of the things, the grapes, the crumbs, the trails of the ants and the colors. Its unit tests check that the four blankets stay in the tile with lawn between them, that the things stay on their blanket and do not touch, the trails, the colors (no pink, no gold, blankets darker than the red figures and not red), and the shapes. `src/render/picnic-painter.ts` paints the layers, and `src/render/picnic-things.ts` paints each kind of thing.

### The painted cave (built in version 26.0)

The tenth scene is a cave on the ground, seen from above: a long cave under rocks and roots, where many spiders live. Daylight falls in through gaps in the roof. The user asked for it before the winter: "a location on the ground, a kind of cave, but light comes in from outside", with many spiders. It is the home of the cocoons that come later as a part of the game (a shot cocoon releases spiderlings, see the plan of the campaign). The painter (`src/render/cave-painter.ts`) was written in the main session.

The layers, from far to near:

| Layer                | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floor                | 24                             | Gravel and small pebbles, four soft pools of green daylight with moss and two puddles, cracks, and the rock walls at the two sides, dark to the edge                                                                                                                                                                                                                                                                         |
| Things               | 24                             | Roots that run over the floor from the walls, stones (most at the walls, with moss in the light), cushions of moss where light and damp meet, small mushrooms in the dark at the walls, young ferns and dry leaves in the light, funnel webs at the foot of the walls, untidy sheet webs on the gravel, and the remains of the prey (wrapped prey, wing cases of beetles, empty snail shells)                                |
| Spiders              | 24                             | Small spiders that run alone over the floor in short dashes and stand still between them (the walkers of `workers.ts`)                                                                                                                                                                                                                                                                                                       |
| Rock and roots       | 85                             | The broken edges of the rock at the two sides, two gaps in the left rock with the daylight of the outside in them and the shafts of daylight that fall in through them, roots that hang from the roof, threads of silk that hang down to the floor (seen from above, they point to the middle and get fainter; the cocoons will hang on such threads), and large round webs across the corners of the rock, a little blurred |
| Rock near the camera | 190                            | Dark shapes of rock at the edges, far out of focus                                                                                                                                                                                                                                                                                                                                                                           |

- **Not a second ant nest.** The ant nest is a cave too. The cave differs in each part: cool gray stone and gravel (not warm brown loam), wide pools and shafts of daylight (not small dim spots), rock walls with slabs (not layers of sand with tunnels), and the work of spiders (not worker ants in lines). It has no plan of rooms: it is wild.
- **Light and dark.** The flight goes from a pool of daylight to the dark and to the next pool (`OPENINGS`, `lightAt` in `src/render/cave-shapes.ts`): four pools in the tile of 3200 units, one about each 33 seconds. The gravel is lighter and greener in the light. The dark parts are dark gray, not black: in screenshots of fights with ants, carpenter ants, spider mothers and spiderlings, each enemy stands out (the black carpenter ant by its white wings and its outline).
- **The webs** (`webThreads`, `caveWebs`): a funnel web spreads as a fan of 140 degrees from a dark hole at the foot of a wall and opens to the middle. A sheet web on the gravel is an untidy sheet of silk (see below): the first sheet webs were round orb webs with rings, and they looked like webs from a comic on the ground. The round orb webs are only in the near layer, across the corners of the rock, where a web hangs in the air. The silk is gray and faint (opacity 0.1 to 0.3): never cream white like the seeds of Seven.
- **Volume** (`paintLump`): the user found the first stones "placed as in Photoshop", and a sheet web flat. A lump (a stone, a cap of a mushroom, a wing case, a snail shell) has no dark outline: an outline makes a shape look cut out. It has a soft dark shade on the ground around its foot, a broad soft light at its top left, a shade at its bottom right, and a thin light rim at its top edge. A stone also has specks and sometimes a vein, and grains of gravel lie over its foot: it sits in the floor. A root runs half in the gravel: grains lie over some parts of it.
- **The sheet webs** float a little over the gravel: a faint shade below, a sheet that is lighter at its edges (where it is tied up) than in its middle, a fine weave of three kinds of wavy threads, short bent threads, guy lines to anchors outside the sheet (some are small stones), and grains of dust that catch the light. Their outline is untidy, and their anchors are not in a ring.
- **More life in the cave** (on the user's question "would you add more elements?"): small mushrooms in groups in the dark at the walls, young ferns that grow toward the light (fronds of different lengths that arch out, with many small leaflets, one frond still rolled up; never in a puddle), roots over the floor, and the remains of the prey near the webs (they take turns: wrapped prey, wing cases of a beetle, an empty snail shell).
- **The small spiders** (`caveSpiders` in `src/render/cave-shapes.ts`): the user wanted to see small spiders move, of the size of the ants on the trails, and said: "spiders are mostly alone". Thus 14 spiders in the tile each walk alone on their own soft loop (`wanderLoop`), most of them near the walls and some over the open floor. They run in dashes: a short run at 45 to 80 field units per second, then they stand still for 1.2 to 4.5 seconds, and their legs stand still too (`Gait` and `wayAt` in `src/render/workers.ts`). They use the walkers of the ant nest and the picnic: a trail has a `walker` ("ant" or "spider") and a `gait` (`null` for the steady ants). The sheet of pictures in `src/render/workers-view.ts` has two pictures of the spider (its two steps): a front body and a round back body with a light at the top left and a shade at the bottom right, a pale pattern of arrows on the back body, legs with a thick upper part, a light line and a light knee, and small shining eyes. A spider is 30 field units wide (legs included), its body is about as long as an ant. Its gray brown (26, 20 %, 27 %) is lighter than the floor: the first spiders had the dark brown of the ants and did not show on the dark gravel.
- **No shed skins.** The first version had pale skins of spiders on the floor. The user found that they looked "as a child in a kindergarten drew them", like spiders in a group. The moving spiders replace them.
- **Moss** (`paintMossCushion`): the user asked whether moss makes sense at some places. Moss grows where light and damp meet: cushions with volume and many fine dots, and some thin stalks with a capsule, at the foot of the walls where the daylight falls, and at the edges of the puddles. Stones have moss on their top from a light of 0.15 (before 0.3).
- **Shafts of daylight with a source** (`gapsOf`, `paintShafts`, `paintGap`): the first shafts were in the nearest layer and started with an edge in the middle of the picture. The user found that they came "out of nothing", too often, and always of the same size. Now the near layer has two gaps in the left rock per tile of 3200 units (about one each 19 seconds, at irregular places): a large gap with a long, bright shaft, and a small gap with a short, faint shaft. A gap shows the pale green daylight of the outside, dark blades of grass and roots across it, and the lit lips of the rock. Its shaft starts at the gap as wide as the gap, gets wider to the bottom right (the light comes from the top left, as the light of the figures) and fades out. The gap and its shaft are in the same layer: they move together. The shafts are painted on their own small sheet and blurred a lot: they have no edge. The pools of light on the floor have four sizes (radius 170 to 320).
- **The puddles are flat:** they cast no shade (the first puddle had a shade and looked like a stone). The gravel around them is dark and wet, and the water shows the pale gap of the roof.
- **The moss** is low cushions of fine dots on a faint dark ground, with no hard edge: the first moss was flat green shapes and looked like the pads of water lilies.
- **The walls** are one outline from the edge of the field along the foot of the wall and back. `traceLine` starts a new part of the path at its first point: a `moveTo` before it does not join the outline.
- **Lessons of the other scenes** that the cave keeps: the things on the floor move at the speed of the floor; the middle of the field stays calm; the colors are dull and have no pink and no gold; the shapes are soft; the near layer shows only what reads from near (rock edges, roots, webs).
- `src/render/cave-shapes.ts` has the math of the cave only: the pools of daylight, the foot of the walls, the webs and the colors. Its unit tests check the colors (no pink, no gold, dark rock, gray silk), the light (bright in a pool, dark between the pools, long along the light, no seam), the walls (in their range, no seam) and the webs.

### The painted forest floor (built in version 27.0)

The eleventh scene is the floor of a pine forest, seen from above. The garden is only the tutorial: the user wanted one more location for the campaign. The first idea was a winter with hoarfrost. But in winter, nearly all insects rest (ants deep in the nest, queens of wasps hidden, beetles and caterpillars in the soil): the winter would leave out nearly all enemies of the game. Thus the winter waits for a chapter of its own with the animals of the winter (winter gnats, the winter moth as a boss, snow scorpionflies, snow fleas), and the user chose the forest floor: wood ants, beetles, caterpillars, spiders and wasps live there. The painter (`src/render/forest-painter.ts`) was written in the main session.

The layers, from far to near:

| Layer           | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Floor           | 28                             | Dark soil under a carpet of pine needles in all directions, cushions of moss in the shade, small twigs, and dappled flecks of sun                                                                                                                                                                                                                                                                                                  |
| Things          | 28                             | The green of the floor (ferns, wood sorrel, cushions of moss, tufts of grass, young pines); a fallen trunk with two ends (a broken top end with splinters, a sawn end with rings), its bark with furrows and moss, and a part where the bark fell off and the bark beetles left their galleries in the gray wood; the large mound of the wood ants; bilberry bushes with berries; pine cones; boletes; fallen beech leaves; sticks |
| Wood ants       | 28                             | Busy trails from holes at the foot of the mound to the trees out of the field and to the trunk, and ants that swarm over the mound from one entrance into another (the walkers of `workers.ts`)                                                                                                                                                                                                                                    |
| Spruce branches | 85                             | Branches of spruces that reach in from the two edges, dense with short dark needles                                                                                                                                                                                                                                                                                                                                                |
| Leaves          | 190                            | Large blurred leaves at the two edges (the same brush as the garden)                                                                                                                                                                                                                                                                                                                                                               |

- **Not a second cave.** The cave has cool gray stone, moss, ferns and mushrooms in the dark. The forest floor has warm red brown needles, sun and not daylight from gaps, and things of a pine forest: a trunk, cones, bilberries, the mound of the wood ants. It has no walls: the forest goes on at the sides.
- **Dappled sun** (`sunFlecks`, `sunAt` in `src/render/forest-shapes.ts`, `paintSunlight`): four groups of flecks of different sizes at their own places in the tile, with deep shade between them. A fleck is a group of small spots with a faint glow, not one soft cloud: sun through leaves is dappled. On the floor, the sun is laid over the needles with the blend `overlay`: the needles under it get lighter and warmer, as needles in the sun. The first flecks were a pale color over the needles and looked like gray fog or mold. On the things, the sun is a faint light on top of them (`source-atop`).
- **The colors.** The needles are a dull red brown (hue 22 to 34, at most 32 % saturation, 17 to 35 % lightness): darker than all figures. The sun is pale (42, 40 %, 70 %) and always faint: a bright, saturated yellow looks like pollen. In screenshots of fights with fire ants and carpenter ants, each enemy stands out (the red fire ants by their color, the black carpenter ants by their white wings).
- **Finite things.** The trunk lies inside the tile and has two ends. The mound has a shaggy edge of needles and twigs and a few small entrances.
- **Volume:** the mound, the cones and the boletes use `paintLump` (the lump with volume of the cave, since 27.0 in `src/render/paint-canvas.ts`). A cone has rows of scales (`coneScales`), each lit at its top left. A bilberry leaf is lit at its top, and a berry has the pale bloom of a bilberry.
- **The wood ants** (`forestTrails`): three busy trails from the mound: two out of the field at the right edge (to the aphids on the trees), one across the floor to the sawn end of the trunk. The ants carry their loads back to the mound (`carried: "back"`).
- **Green on the floor** (`src/render/plant-brushes.ts`): the user found that the first forest floor had too much brown, and asked for small plants, grass or ferns. Now ferns (larger than in the cave), groups of wood sorrel (three leaflets shaped as hearts, folded along their middle), cushions of moss with volume, tufts of thin grass (darker at the base, some dry tips) and young pines grow all over the floor, and the floor itself has more and larger patches of moss. The brushes of the fern and the moss of the cave moved to `plant-brushes.ts`: the cave and the forest floor share them.
- **The mound** (`domeLight`, `MOUND_HOLES`, `moundTrails`): the first mound was a flat disc with a texture and a hard edge, and the user did not know what it was. Its second form, with long needles, looked like a pom-pom. Now it is a dense dome of short needles: each needle gets the light of its place on a half ball (light at the top left, dark at the bottom right), the body under the needles is lit as a dome too, small twigs lie on it, it casts a wide shade to the bottom right, and a few needles spill over its edge. Ants swarm over it from one entrance into another: a mound of wood ants is known by its ants.
- **Boletes** stand a little from the side: the first boletes were caps straight from above, and the user saw only "circles". Now each one shows its thick pale stem, the olive yellow pores under the edge of the cap, and a brown cap with volume and specks.
- **The bare part of the trunk:** the first one was a flat pale oval with even lines, as a sticker. Now its edge is torn, the thick bark casts a shade on the wood at the top left and catches the light at the bottom right, the wood is weathered gray brown and round as the trunk, and the galleries of the bark beetles are grooves (a dark furrow with a light edge): one mother gallery along the grain, and the galleries of the larvae at their own places to its two sides, wavy, of their own lengths, wider to their ends, each ending in a small chamber.
- `src/render/forest-shapes.ts` has the math of the forest floor only: the flecks of sun, the trunk, the mound, the trails, the scales of a cone and the colors. Its unit tests check the colors (no pink, no gold, needles darker than the figures), the flecks (sizes, shade between the groups, soft edges, no seam), the trunk and the mound, the trails and the cone.

### The choice of the scene (built in version 10.0, on the setup screen since 11.0, three scenes since 12.0, four since 14.0, five since 21.0, six since 22.0, seven since 23.0, eight since 24.0, nine since 25.0, ten since 26.0, eleven since 27.0, a row of icons since 27.0)

- The setup screen has a choice of the location: "Garden", "Pond", since 12.0 "Sunflowers", since 21.0 "Autumn", since 23.0 "Greenhouse", since 22.0 "Cellar", since 24.0 "Ant Nest", since 25.0 "Picnic", since 27.0 "Forest Floor", since 26.0 "Cave" and since 14.0 "Night" (German "Ort": "Garten", "Teich", "Sonnenblumen", "Herbst", "Gewächshaus", "Keller", "Ameisenbau", "Picknick", "Waldboden", "Höhle" and "Nacht"). The night stays the last item: the scenes of the day come first, then the cellar and the ant nest, which are dark too, the picnic, the forest floor and the cave. In 10.0 it stood at the top right of the title, next to the language. Since 11.0 it is a part of the setup of the next game (the user's wish), with the choice of the enemies.
- A change of the scene paints the new background at once, frees the textures of the old one and changes the lights of the figures. Thus the background behind the panel is the preview. The scene changes only the picture, never the sim: the game does not start again.
- The choice stays for the next games until the player changes it. The address option `?scene=pond`, `?scene=sunflowers`, `?scene=autumn`, `?scene=greenhouse`, `?scene=cellar`, `?scene=antnest`, `?scene=picnic`, `?scene=forest`, `?scene=cave` or `?scene=night` sets it at the start. The garden is the default. The title and the menus show the chosen scene.
- A new scene touches these files: its name in `src/content/scenes.ts`, its painter (and its shapes) in `src/render/`, one entry in `SCENE_ARTS` of `src/render/scenes.ts`, its icon in `src/ui/scene-icons.tsx` and its name in `sceneNames` of `src/ui/texts.ts`. The compiler asks for each of them. Since 23.0, the location has two rows of 4 columns. Since 24.0, the eight scenes filled the two rows. Since 25.0, the location has two rows of 5 columns: room for ten scenes. Since 26.0, the ten scenes filled the two rows. Since 27.0, the location is a row of icons (see below).
- The choices of the setup use the component `src/ui/menu-choice.tsx`: a grid of 2, 3, 4, 5, 8 or 12 columns. In these grids, all items have the same width. Since 27.0, the location is a row of icons in 12 columns (see "A row of icons" below). The rest of this point and the points about five to ten names are the history of the layouts before 27.0. Before 27.0, the location had its own grid (since 14.0 `"4-fit"`, since 21.0 `"5-fit"`, since 22.0 `"6-fit"`, since 23.0 `"4-fit"` in two rows): until 22.0, all names were in one row. In this row, each item is as wide as its name, plus an equal part of the room that is left. With items of the same width, the German name "Sonnenblumen" does not fit. Two rows make the panel higher: it then hides the top of Seven, who waits below the panel. The items scale with the width of the field (`cqw`): a narrow field shows the same layout, only smaller. Checked at a width of 320 and of 1920 pixels, in English and in German.
- Five names in one row (since 21.0): the items of the location are smaller than before (`smallNames`): the name has 1.15 in place of 1.35 `cqw`, the icon 1.9 in place of 2.2 `cqw`, and the room at the sides of the name is smaller. The row is also a little lower, thus the panel did not get higher. Other layouts were too high: the icons over the names (as the weapons have them) or two rows. The panel already fills all of its room at 1280 x 720 pixels. Measured at 1280 x 720 pixels, the five German names need 529 of the 556 pixels of the row with the font Verdana. Verdana is wider than the font of the computer of the user, and about as wide as the font of the Linux computer of the CI. The browser test checks that the setup has no scrollbar, in English and in German.
- Six names in one row (since 22.0): the items of the location are smaller again. The name has 1.1 in place of 1.15 `cqw`, the icon 1.8 in place of 1.9 `cqw`, the room at the sides of the name is 0.4 in place of 0.6 `cqw`, the gap between the icon and the name 0.25 in place of 0.35 `cqw`, and the gap between the items 0.35 in place of 0.5 `cqw`. The panel did not get higher: the row is 32 pixels high (33 before). With the smaller sizes of 21.0, the German name "Sonnenblumen" did not fit with Verdana: it was 116 pixels wide in an item of 107. Measured at 1280 x 720 pixels with Verdana, the six German names now need 544 of the 556 pixels of the row. In a field of less than 600 pixels, the browser makes the names at least 6 pixels high, but the items get smaller: at 390 x 844 pixels, "Sonnenblumen" was 5 pixels wider than its item. There, the row shows only the icons (the controls line under the button hides at the same width). The names stay the names of the items for a screen reader. The browser test checks that each name fits in its item, in English and in German, at 1280 x 720 and 390 x 844 pixels. Icons only (as the enemies have them) would fit easily, but then the player sees only the name of the chosen location.
- Seven names in two rows (since 23.0): the names of the seven locations do not fit in one row. Measured at 1280 x 720 pixels, the seven German names side by side need 666 pixels with Verdana (650 with the font of the computer of the user), and the row has 556 pixels. The shorter German name "Glashaus" did not help enough (about 636). Icons only (as the enemies have them) fit, but then the player sees only the name of the chosen location. A wider panel hides the enemies at its sides. Thus the location has two rows of 4 columns (`"4-fit"`): each column is as wide as its longest name, plus an equal part of the room that is left. The rows are lower than one row before: the room above and below a name is 0.15 in place of 0.45 `cqw`, and the line is 1.2 times the size of the name. The two rows are 49 pixels high, one row was 32. To keep the height of the panel, three gaps got smaller: the gaps between the parts of the setup are 0.6 in place of 0.7 `cqw`, the controls line under the button has no extra line height, and the enemy items have 0.15 in place of 0.25 `cqw` of room above and below their icons (the icons keep their size). Measured with Verdana in German: the panel is 483 pixels high at 1280 x 720 (484 before), 747 at 1920 x 1080 (748 before) and 609 at 1512 x 982 (611 before). In a field of less than 600 pixels, the location shows only the icons, in one row of 7: at 390 x 844 pixels, two rows of icons made the setup scroll. The browser test checks that the setup has no scrollbar and that each name fits in its item, in English and in German, at 1280 x 720 and 390 x 844 pixels.
- **A row of icons (since 27.0, the user's choice):** for an eleventh scene, the two rows of five with names were full. The location is now a row of icons, as the choice of the enemies (`iconsOnly`, 12 columns: room for 12 scenes). The name of the chosen location shows next to the label "Location" ("Ort"), and the name of the location under the mouse while it is there. A screen reader reads the name of each item. The icons are smaller than the icons of the enemies (`smallNames` with `iconsOnly`: 2.4 in place of 3 `cqw`): with the large icons, the setup scrolled at 390 x 844 pixels. The other ways were two rows of six with names (long German names such as "Sonnenblumen" did not fit well) and three rows of four (the panel gets higher). The browser test checks the setup at 1280 x 720 and 390 x 844 pixels: no scrollbar, and no item is cut.
- Ten names in two rows of five (from 25.0 to 26.0, `"5-fit"`): the first row had "Garden", "Pond", "Sunflowers", "Autumn" and "Greenhouse", the second row the others. Each column was as wide as its longest name.
- Eight names in two rows (since 24.0): the ant nest is the seventh item. It is in the third column, under "Sunflowers" ("Sonnenblumen"), and the night moves to the fourth column, under "Autumn" ("Herbst"). The longest name of each column did not change: the rows have the same width and the same height as before. A narrow field shows the icons in one row of 8 (`grid-cols-8` in place of `grid-cols-7`). Checked at 1280 x 720 pixels, in English and in German, with the default font and with Verdana: the setup has no scrollbar, and each name fits in its item. The browser test checks this at 1280 x 720 and 390 x 844 pixels.

Measured on the computer of the user in step P4: 120 pictures per second with 40 ants, each ant drawn as its own group. Thus we do not need shared drawing (instancing) for the prototype.

Measured with WebGL in software (a computer with no graphics card, as the CI computer): the title has 30 to 40 pictures per second, but a fight with 40 ants has only 2 to 4. The glow effect is not the reason: without it, the number is the same. Each ant is about 60 objects to draw, thus the full wave is about 2400. The game needs a graphics card. The first browser test uses a wave of one row (`?rows=1`). If the game must run on weak computers, all ants must share their parts (instancing).

**The resolution follows the speed (built in version 11.0).** Without a graphics card, the number of pixels decides the time of a picture. When 10 pictures one after the other take more than 50 milliseconds (under 20 per second), the picture gets fewer pixels: the pixel ratio goes down by a factor of 0.75 per step, to at most half the pixels in each direction. After about 3 seconds of fast pictures (under 25 milliseconds each), it goes up again by one step. The gap between the two limits keeps it from jumping. The size on the page stays the same, and the HTML on top (menus, displays) stays sharp. A computer with a graphics card stays at the full resolution. Logic in `src/render/resolution.ts`, used by `src/render/stage.ts`. Measured with WebGL in software at 1280 x 720: the title has 19 instead of 8.6 pictures per second, and a click on the theme button needs 96 instead of 243 milliseconds. The reason: on the CI computer, three runs in a row failed, each time with another slow browser test.

Budget: 60 pictures per second at 1920 x 1080 on a laptop without a graphics card of its own, with 300 enemies and 2000 particles. The prototype wave has only 40 enemies. The 300 are for the swarms of the full game.

A figure of 15 parts needs 15 draw calls, and its outline needs 15 more. The prototype draws each figure as its own group and measures. If this is too slow, all figures of one kind share their parts (instancing): 15 calls for all ants.

## 7. Controls

- The mouse moves Seven directly: the move of the mouse is the move of Seven, with no delay and no top speed. The field stops him at its edges. This is the control of the reference game, and it makes dodging exact.
- During the game, the browser hides the mouse pointer and keeps it in the window (Pointer Lock API). Esc frees the pointer and pauses the game.
- Hold the left mouse button: spray. Right mouse button: one charge of the special weapon. Over the field, the right mouse button opens no menu of the browser.
- Keyboard as a second way: arrow keys or WASD move Seven with a fixed speed. Space sprays. The key F fires the special weapon.
- The hit area of Seven is a circle of 15 units radius. It is much smaller than his picture of 77 units. This is usual in the genre and feels fair: a shot that only touches a wing does not count.

## 8. Weapons and hits

Gas is different from a bullet. This makes Bugfight its own game:

- A nozzle makes puffs while the player sprays. A puff flies up, becomes slower, grows and goes away after about one second.
- "Zitronella-Nebel" reaches about 260 units, a little more than a quarter of the height of the field. The player must fly near to the enemies. The first reach was about 500 units. The user asked for a half of it, and for a gas that is a little stronger in return. The numbers of a weapon are in `src/content/weapons.ts`.
- A puff does not stop at an enemy. Gas is an area of damage: an enemy in a puff takes damage 10 times per second, and more puffs on it do not hurt more. The first plan was a wait time for each pair of puff and enemy. The area is simpler, and the damage does not depend on the number of puffs, which makes the balance easy.
- Thus gas is strong against a group and weak against one hard enemy.
- **The weapon shows on Seven** (the user's rule). Each weapon has its own part and its own color: the spray is the yellow tank on his back with the spray nozzle, the "Kernspucker" the drum on his back with its barrels, and the "Brennglas" (since 13.0) a lens in front of his head. The lens is in front, because the beam starts in the glass.
- **"Kernspucker"**, the second weapon: a revolver drum with 24 cherry stones on his back, and a long barrel. The first drum had 6 stones, and the user found that too few. The user tried 12 and then 24, and 24 feels good. Since 15.0, a curved feed tube joins the drum on his back to the breech of the barrel under his body (`FEED` in `src/models/seven.ts`, the user's wish): the stones go from the drum into the barrel. The drum on Seven shows 12 stones, and each one stands for two: 24 stones are too small to see. The display at the bottom left shows all 24. A stone is fast and hard, hits only the first enemy and is gone. It is the opposite of the gas: strong against one enemy, weak against a group. Each shot takes one stone, and the player sees the stones in the drum. An empty drum locks the weapon until it is full again (1.2 seconds), as the tank does. A drum that is not empty starts to fill again after 0.4 second without a shot. A higher level makes a stone stronger, and the levels 4, 7 and 10 add a stone that flies beside the others.
- The weapon that Seven does not carry fills again in the background.
- Seven started with the "Kernspucker" until version 11.0: the user asked that the gas is not the first weapon. Since version 13.0, the player chooses the primary weapon on the setup screen: the "Brennglas" or the "Kernspucker" (see "The choice of the primary weapon").
- Since version 8.0, the mouse wheel changes to the next weapon too (the user's wish): one notch, one change, in both directions. A touchpad sends many small turns for one swipe. Thus the wheel adds up the turn (one change per 50 pixels) and then does nothing for 0.25 second. Over the field, the wheel does not scroll the page.
- In version 2.0, the keys change the weapon. In the full game, capsules that enemies drop do this.
- More ideas for weapons, each with its own part on Seven: a dandelion (slow seeds that find their target), thorns (a wide fan with a short reach), a fizz bottle (a flash that jumps from enemy to enemy).
- **Tank pressure:** spraying uses pressure. Without spraying, the pressure comes back. A full tank lasts 4.5 seconds of spraying and fills again in 2.2 seconds (`src/content/tuning.ts`). At zero, the weapon is locked until the tank is full again. The first value was 30 %, and the user asked for a harder penalty. The lock is the penalty for an empty tank. Thus short bursts are better than a long one. This replaces the heat of the weapon in the reference game.
- Fire power has 10 levels. Seven has one nozzle under his head. Level 1 has one stream of puffs straight up: the user asked for one stream, not two. Each level adds one stream, makes the fan of the streams 6 degrees wider and makes the puffs a little larger and stronger. In the prototype, only the debug panel changes the level.
- The sim tells the picture when the tank becomes empty, with the event `tank-empty`. Then Seven shakes his tank.

### The weapons in the code

Each weapon has a gauge: the thing that limits its use and locks the weapon for a moment when it is used up. There are three kinds of gauge. `GAUGE_KINDS` in `src/content/weapons.ts` gives one kind to each weapon:

- **Tank** (the gas): spraying uses the pressure, and the pressure comes back.
- **Magazine** (the drum of the "Kernspucker", the clock of the "Pusteblume"): each use takes rounds, and the rounds grow back one by one. An empty magazine locks the weapon until it is full again. The two weapons share one logic (`src/sim/magazine.ts`). Their numbers are in `magazine` in `SEED_SHOOTER` and `DANDELION`.
- **Heat** (the burning glass): the heat grows while the lens burns and goes down again.

The state of all gauges is in `player.gauges` (`Gauges` in `src/sim/state.ts`), one entry for each weapon. The record in `src/sim/weapon-kinds.ts` connects the sim logic of each weapon: its fire, the move of its shots and its hits. `step()` runs them in two fixed orders: the weapons fire in the order gas, seeds, lens, dandelion, and the shots move and hit in the order gas, seeds, dandelion, lens. The cockpit gets one value for the gauge of the weapon that Seven carries (`HudGauge` in `src/game/game.ts`) and has one look for each kind of gauge. The record `WEAPON_UI` in `src/ui/weapon-ui.ts` has the parts of the displays that are different for each weapon: the words of a new level ("Double shot"), the levels with a tall stripe in the cockpit, and the look of a magazine (the drum or the clock).

The picture is a list of layers in `src/render/view.ts`: one entry for each view, with its object, its update, its reset and its disposal. Two lists give the order of the layers in the scene (`SCENE_ORDER`, the transparent things draw in this order) and the order of the updates (`UPDATE_ORDER`).

A new weapon needs:

- In `src/content/weapons.ts`: its name in `WeaponName` and `WEAPONS` (a primary weapon also in `PRIMARY_WEAPONS`), its kind of gauge in `GAUGE_KINDS`, and its numbers.
- In `src/sim/`: its own file (its fire and the move of its shots), its hits (`hits.ts`), its list of shots in `GameState`, its events, and its entry and its place in the two orders in `weapon-kinds.ts`.
- Its look: its part on Seven (`src/models/seven.ts`), its stand (`src/models/armory.ts`) and its effects (`src/render/effects.ts`). A weapon with shots in the air also needs a view of its shots (`src/render/`), with its layer and its place in the two orders in `view.ts`.
- Its displays: its texts (`weaponNames`, `weaponLabels` and the words of a new level in `src/ui/texts.ts`), its icon (`src/ui/weapon-icons.tsx`, for a primary weapon) and its entry in `WEAPON_UI`. A gauge of a known kind needs no other code in the cockpit. A magazine needs its look in `WEAPON_UI`.

The compiler shows each missing part.

The special weapons (the chestnut rocket and the silk bomb) have two records of their own. `SPECIAL_SIMS` in `src/sim/specials.ts` has the sim of each one: its speed at the start, its gain of speed, its radius, the end of its way and its burst. The fire, the flight and the hits of all special weapons use it. `SPECIAL_LOOKS` in `src/render/special-looks.ts` has the look of each one: its flight, its burst, its particles, the shake of the screen and the hold of the game. Each look has its own file, for example `src/render/rocket-look.ts`. The type of the event of a burst comes from the name of the weapon: `rocket-burst`, `silk-burst` (`burstTypeOf()` in `src/sim/events.ts`).

A new special weapon needs:

- In `src/content/weapons.ts`: its name in `SPECIAL_WEAPONS` and its numbers.
- In `src/sim/specials.ts`: its burst and its entry in `SPECIAL_SIMS`.
- Its figure in `SPECIAL_FIGURES` (`src/models/specials.ts`). The flight and the stand on the setup screen show it.
- Its look file in `src/render/` and its entry in `SPECIAL_LOOKS`.
- Its icon and its used icon in `src/ui/weapon-icons.tsx` (`SPECIAL_ICONS`, `USED_SPECIAL_ICONS`), and its name in `specialNames` in `src/ui/texts.ts`.

The compiler shows each missing part. Only the bot knows the chestnut rocket by name: it fires only rockets.

### The choice of the primary weapon (built in version 13.0)

The user asked to choose the primary weapon at the start, as the enemies: the burning glass or the "Kernspucker", with a turning picture of the weapon. Since 15.0, the dandelion is the third item.

- **The setup screen** has a row "Weapon" ("Waffe") between the location and the enemies: "Burning Glass" ("Brennglas"), "Seed Spitter" ("Kernspucker") and, since 15.0, "Dandelion" ("Pusteblume"). The "Kernspucker" is the default (the user's wish).
- **A real choice:** in the game, Seven carries two weapons: his primary weapon on the key 1, and the gas on the key 2. The mouse wheel changes between the two. The other primary weapon stays at home. The cockpit shows "1 Lens · 2 Gas" or "1 Seeds · 2 Gas". The controls say "Wheel, 1 or 2".
- **The weapon on a stand:** on the setup screen, the chosen weapon turns slowly under the panel, in the place of Seven: the glass in its brass ring on its arm, the revolver drum with its stones, its feed tube and its barrel, or the dandelion clock. They are the same parts as on Seven (`LENS` and `DRUM` in `src/models/seven.ts`, the figures in `src/models/armory.ts`). The view (`src/render/armory-view.ts`) puts the middle of the weapon in the middle of the turn, tilts it a little to the camera, and turns it once in about 7 seconds. A new choice pops in, as the enemies do.
- **The panel** is 50 units of the field width wide since 13.0, and the enemies have 4 columns: thus the panel has room for the new row, and the weapon has room under it.
- **The game** keeps the choice for the next games. Each game starts with the primary weapon. The address option `?weapon=lens` chooses the burning glass. With `?weapon=spray`, each game starts with the gas, and the primary weapon is the "Kernspucker".
- **The bot** takes the gas for an earwig with armor, its primary weapon for a beetle, a bombardier, a stink bug, a nest and an orb weaver, and else the weapon of the start. It wins each wave with each primary weapon.

### The dandelion (built in version 15.0)

The user chose the dandelion ("Pusteblume") as a third primary weapon from four ideas. A subagent began it and stopped on a refused tool call; the lead built it from its numbers.

- **The idea:** Seven blows a dandelion clock. Each seed is a small seed under a white parachute of fine hairs. It drifts and seeks its own target. One seed is weak, but there are many. Slow and soft, but it aims by itself: good against fast enemies (wasps) and enemies at the side, weak against armor.
- **The clock:** 30 seeds. A puff blows 3 of them in a fan (0.38 radians between two seeds), 3 puffs per second. An empty clock locks the weapon until it has grown back (2.4 seconds), as the drum does. A clock that is not empty grows again after 0.6 second without a puff.
- **The flight:** a seed starts fast (560 units per second) and slows to its seek speed (330) or, with no target, to a drift (120). It seeks the nearest enemy within 480 units roughly in front of it (at most 0.6 radian off its heading), and turns to it by at most 2.6 radians per second, but only in the first 1.2 seconds of its flight; then it only drifts. The first build saw 620 units and 1.9 radians and steered all its life: the user found that the seeds found each target from each place. Now the player must aim roughly, and the seeds only correct a small miss. A seed loses its target when the target leaves this reach (too far, or more than 0.6 radian to the side): it does not make a U-turn. It flutters to the side. It lives 3.2 seconds. Each seed finds its own target, so a puff often spreads over a group.
- **The damage:** 4 per seed. A try with 3 together with the narrow view was too weak: the bot lost against all enemies. The closed covers of an earwig take 2/3 of it (as for a stone), the plates of a rhino beetle take half of it. A seed goes through the web of an orb weaver: the fine fluff slips through the mesh, as the gas does.
- **The levels:** each level makes a seed 15 % stronger and turn 5 % faster. The levels 4, 7 and 10 add a seed to each puff, as they add a stone to a shot. The words of a new level are "More fluff" or "Stronger fluff" ("Mehr Flugsamen", "Stärkere Flugsamen"), and the stripes of these levels are taller.
- **On Seven:** a white ball on a green stalk in front of his head (`CLOCK_PART` in `src/models/seven.ts`). The ball gets smaller and loses its tufts while the clock loses its seeds. A bald clock shows only its green head. The stand of the setup screen shows the same clock.
- **The seeds in the air:** one instanced mesh with a shader (`src/render/fluff-view.ts`): a small brown seed, a thin stalk and a half circle of fine white hairs, turned along the flight. A hit and a bald clock throw soft white hairs (`src/render/effects.ts`).
- **The cockpit:** a round gauge with the green head and one hair with a white tuft for each seed (`src/ui/clock-gauge.tsx`). The key list says "1 Fluff · 2 Gas" ("1 Puste · 2 Gas").
- **The bot** wins each wave with the dandelion as its start weapon. The rocket play test runs without it: the seeds thin out the block of ants, and the bot meets fewer close groups.
- Logic: `src/sim/dandelion.ts` (`blow()`, `moveFluffs()`) and `fluffHits()` in `src/sim/hits.ts`. The clock is a magazine, as the drum is (`src/sim/magazine.ts`, see "The weapons in the code").

### The burning glass (built in version 13.0)

The user asked for a burning glass ("Brennglas") as the first weapon. It was on the list of ideas above.

- **Keys:** the burning glass is a primary weapon: the key 1, and the gas the key 2 (see "The choice of the primary weapon"). The first build of 13.0 had all three weapons on the keys 1 to 3; the user then asked for a choice.
- **The beam:** while the player fires, the lens focuses the sun into a beam straight up. The beam hits the first enemy in its line at once, at each distance, and stops at the near edge of its body. Without an enemy in its line, it goes to the top of the field. It is the third kind of weapon: not a cloud (the gas) and not a bullet (the stones), but a line that hits at once.
- **The focus:** while the beam stays on the same enemy, the spot gets hotter in 0.6 second. A cool spot does 35 % of the damage. A hot spot does 40 damage per second at level 1. A new target starts cool. Thus a calm aim pays: the beam is strong against one enemy at a long distance, and weak against a group and a fast target. The beam burns its target 10 times per second, as the gas does.
- **The hot glass** (the user's wish: the player must see the heat on Seven): from 35 % heat, the glass glows, first a dim orange, then red-hot and larger near full. A full lens pulses bright red 5 times per second and steams until it is cool. The glow is in front of Seven, so that his glass does not hide it (`src/render/beam-view.ts`, the steam in `src/render/effects.ts`).
- **The heat:** burning heats the lens. After 3.5 seconds of burning, the lens is full. Then it is locked until it is cool again (1.6 seconds), as the tank and the drum are. The weapon that Seven does not carry cools in the background. The event `lens-hot` makes a puff of steam at the glass.
- **Armor:** the closed wing covers of an earwig take most of the heat (1/3), as they take most of the force of a stone. The beam burns the plates of a rhino beetle, as a stone does. A beam on an open earwig kills it at once, as a stone does.
- **The width:** at level 1, the beam is a thin line (a hit area of 3 units at each side of its line). While it stays on one enemy, its picture gets wider with the focus, up to more than twice the width (the user's wish: thin at first, wider over time).
- **The level:** each level makes the beam 20 % stronger, 20 % wider and 4 % faster to focus. The glass on Seven gets a little larger. The words of a new level are "Hotter beam" ("Heißerer Strahl").
- **The look:** a round glass in a brass ring on a short brass arm in front of the head of Seven, with a white glint (`src/models/seven.ts`). The beam is a long square with a shader (`src/render/beam-view.ts`): a thin white-hot core and a wide orange glow, with waves of heat that run up. The colors are brighter than white, so the glow effect makes them shine. A glow flickers on the glass. On the target, a hot spot grows and gets white with the focus. It throws small embers that fall and thin dark smoke that rises (`src/render/effects.ts`). The burned enemy flashes with each burn, as if it glows.
- **The cockpit:** a thermometer in a round frame, in the look of the pressure gauge (`src/ui/heat-gauge.tsx`). The liquid goes up while the lens burns. Over 75 %, the scale is red and the bulb gets white-hot. A locked lens pulses red. The cockpit has no words for a locked weapon (the user's wish, since 13.0): the gauge pulses, and the keys of the weapons stay under it.
- Logic: `src/sim/lens.ts` (the heat gauge) and `beamHits()` in `src/sim/hits.ts` (the beam, the focus and the damage). The bot uses the burning glass as its primary weapon too (see "The choice of the primary weapon").

### The special weapons (built in version 15.0)

The user asked for special weapons on the right mouse button: a chestnut rocket and a silk bomb. The mechanic (the jumping spider) made the silk bomb for Seven.

- **The choice:** the player chooses one special weapon on the setup screen, in the row "Special" ("Spezial"): "Chestnut Rocket" ("Kastanien-Rakete") or "Silk Bomb" ("Seidenbombe"). The chestnut rocket is the default. The rows "Weapon" and "Special" share one row of the panel, so the panel does not get taller. The address option `?special=silk` chooses the silk bomb.
- **Fire:** the right mouse button or the key F. One press fires one charge. A key that the player holds fires only once. After a shot, the next one waits 0.45 second: a double click does not cost two charges. A press in the menus does not fire at the start of the game.
- **Charges:** Seven has 3 charges at the start of each game. The count is in the state (`player.charges`). `refillCharges()` in `src/sim/specials.ts` fills them again: the campaign will call it at the start of each wave. A press with no charge left fires nothing. The sim sends the event `special-empty`, and the cockpit jolts the empty icons.
- **The chestnut rocket:** a spiky green chestnut shell. It is open at the top, and the glossy brown nut shows. It flies straight up from the head of Seven and gets faster: from 380 to at most 1500 units per second. It bursts at the first enemy that it touches, or after 520 units. Smoke and sparks trail behind it, and a flame of fire glows at its back.
- **The burst of the rocket:** area damage in a circle of 150 units. The damage is 100 in the middle and falls in a straight line to 35 at the edge. It kills each small enemy in the circle. It is a blast, as the burst of a caterpillar: it hurts an earwig with armor fully, and it breaks the plates of a beetle (the plates take its damage first). The gas does not hurt a stink bug, but the rocket does. It also kills a caterpillar: the caterpillar bursts in the same tick, and a chain can follow. The enemy shots in the circle (drops and stink bombs) are gone, and the stink clouds in it fly away. The picture: a white-hot flash, a ring of fire that flies to the edge, 18 spines of the shell that fly out in all directions, hot sparks, pieces of the shell and of the nut, and dark smoke. The screen shakes strongly, and the game holds for 0.06 second.
- **The silk bomb:** a white ball of silk, wound with threads, with a teal band and a knot on top (teal is the color of the mechanic). Seven throws it forward. It flies 360 units in 0.55 second in a short arc: it is larger at the top of the arc, and its shadow stays on the ground. It bursts at the end of its way, or earlier at the first enemy that it touches.
- **Orb weavers are immune to the silk bomb** (the user asked, and the lead decided): silk is their own stuff, so they climb out of the net at once. Against them, the chestnut rocket is the better special weapon: it tears their webs.
- **The net:** the burst is a web of silk with a radius of 160 units: 12 spokes and 4 rings, as a real web. It opens fast, stays a moment and fades. Each enemy in the net is wrapped in a cocoon for 3 seconds. The net also catches the enemy shots in it. The silk does no damage.
- **A wrapped enemy** does not move and does not attack. Its times wait: its state, the fuse of a caterpillar, the rest of a stink bug. The attacks of its kind pass it by. Its body does not hurt Seven. It takes damage as usual. A new net on it makes its time full again. The picture: white threads in all directions around the enemy and a pale veil of silk. The threads close around the enemy when the net catches it. The enemy moves only a little in its silk. In the last 0.7 second, the threads shake and get loose: the player sees that the enemy gets free soon. Then the silk tears, and white bits fall off (the event `silk-torn`).
- **After the cocoon:** the place of an enemy often moves on while it is wrapped (an ant in the block). Thus the enemy glides back into its path in 0.5 second. It does not jump.
- **The setup screen:** the chosen special weapon turns on the stand under the panel too, smaller, at the right of the primary weapon (`src/render/armory-view.ts`, the figures in `src/models/specials.ts`).
- **The cockpit:** 3 small icons of the chosen special weapon between the gauge of the weapon and the level: a spiky chestnut or a ball of silk. A used charge is a pale outline. Under the icons is the key: a mouse icon with the right button marked, and "/ F". The first build showed "RMB" ("RMT" in German), and the user did not know the short form.
- **The bot** fires no special weapon in the play tests of the waves: a rocket changes the course of a game much, and the tests of each wave must stay stable. With `createBot({ rockets: true })` (and with `?bot` in the browser), it fires a chestnut rocket at a group of at least 5 enemies that are at their places, at most once in 6 seconds. A play test checks this in the first wave.
- **The debug panel** has the button "Refill specials".
- Logic: `src/sim/specials.ts` (the shots, the bursts, the charges) and `src/sim/cocoons.ts` (the cocoons). The numbers are in `SPECIAL`, `CHESTNUT_ROCKET` and `SILK_BOMB` in `src/content/weapons.ts`. The pictures: `src/render/rocket-look.ts` and `src/render/silk-look.ts` (the flight, the burst and the particles of each one), `src/render/specials-view.ts` and `src/render/special-bursts-view.ts` (the views that show them), `src/render/cocoons-view.ts` (the cocoons) and `src/render/effects.ts` (the particles).

## 9. Enemies and waves

- A kind of enemy is data in `content/`: figure, size, hit points, behavior, attack.
- A wave is data too (`src/content/waves.ts`): one optional group for each kind of enemy in the wave, for example the block of ants or the row of beetles (see topic 9). A new wave of the known kinds is a new data object. Each kind reads only its own group. The behavior of each kind (the entry, the attack) is code: since version 8.0, each kind has its own file in `src/sim/` (`ants.ts`, `mosquitoes.ts`, `fireflies.ts`, `caterpillars.ts`, `processionaries.ts`, `earwigs.ts`, `beetles.ts`, `bombardiers.ts`, `stinkbugs.ts`, `wasps.ts` for the wasps and their nests, `weavers.ts` for the orb weavers). One record in `enemy-kinds.ts` connects them to the shared parts of the sim: the start, the moves, the attacks in turns, the hits and the weapon of the bot. `enemies.ts` and `hits.ts` call the kinds only through this record. A new kind of enemy needs a new file there, its name in `ENEMY_KINDS`, the type of its group next to its numbers in `src/content/enemies.ts`, its group in `Wave` and in `GROUP_OF` in `src/content/waves.ts`, its type in the union `Enemy` and its entry in the record. The entry starts with the defaults `...PLAIN` and sets only the fields of its kind, for example `inLine` (the line of an attack in a straight line: the bot gets out of it, and the view turns the figure at once) or `botIgnores` (the bot does not follow it as a target then). Thus the bot and the view need no checks of the kind for these. The picture has the same pattern: one record in `src/render/enemy-looks.ts` gives the look of each kind (its figure, the motion for each state, the attack motions, the input of the animator, the turn of a kind seen from above, and the splinters). `enemies-view.ts`, `showcase-view.ts` and `effects.ts` call the kinds only through this record. Thus a new kind also needs its model file in `src/models/`, its figure in the gallery list `FIGURES` in `models/figures.ts` and its entry in `enemy-looks.ts`. The compiler shows each field of the two entries.
- The prototype wave: 40 flying ants in 4 rows of 10. They come in on two curves from the top corners, take their places, then move left and right as one block. Single ants spit a drop of acid straight down.
- On its way in, an ant dives deep into the field, down to the height where Seven flies. The player must get out of its way: the body of an ant hurts Seven too.
- An ant has 8 hit points: 1.3 seconds in the gas, or 1 cherry stone. The first numbers were 0.8 second and 2 stones. The user found the gas too strong and the "Kernspucker" much too weak. Each ant in the block spits one time in 30 seconds on average. Thus a full block spits more than a small rest.
- A hit costs Seven one spot. Then nothing can hurt him for 1.5 seconds, and he blinks. Without spots, the game is lost. The game is won when the last enemy is dead.

### The mosquito (built in version 6.0)

The user asked for a second enemy: mosquitoes that attack with their sting. Some mosquitoes aim at Seven, blink, and then fly with the sting first in a straight line at him.

- **Look:** a tiger mosquito with black and white stripes, long thin legs, two narrow wings and a light sting, as a needle. The stripes and the dark body differ clearly from the red ants. The sting is light, so that the player sees where it points.
- **Seen from above:** the ant hangs upright and shows its face. A mosquito that flies with its sting first must show the direction of the sting in the plane of the screen. Thus the figure is seen from above (`src/models/mosquito.ts`), and the view turns the whole figure to its target. No pose moves its top part.
- **Squads:** 4 mosquitoes form a squad. The squads float over the field and share its width. Each mosquito floats a little around its place, each in its own rhythm.
- **The attack:** one squad after the other, each 2.5 seconds, the first after 2.5 seconds. The whole squad attacks together. Each mosquito aims from its own place, so the paths cross near Seven, and he must get out of the cross.
  1. Aim, 0.9 second: the mosquito turns its sting to Seven and follows him. It pulls in its legs. While it only floats, its sting points down and swings a little: thus the player sees which squad aims.
  2. Warn, 0.5 second: it blinks white. Its direction is fixed now. This is the moment for the player to get out of the way. The blink and the sting have priority over the flash of a hit: in the gas, the blink stays visible.
  3. Sting: it flies straight in the fixed direction at 1150 units per second, until it is out of the field.
  4. Back: it comes in from the top edge to its place.
- **Numbers:** 12 hit points (2 cherry stones at level 1 and 2, one from level 3; about 1.8 seconds in the gas). The first try with 4 hit points was too easy: the bot shot all 16 mosquitoes in 8 seconds, before they could attack.
- **A squad that is not at its place** (on its way back) lets the next squad attack. After the end of a game, no new attack starts.
- The bot gets out of the way of each sting: it moves to the side of the path of the nearest mosquito that blinks or stings and flies at it. With it, a unit test proves that both new waves are possible. The bot needs about 11 seconds for the mosquitoes with the "Kernspucker" and 25 with the gas, and 19 to 38 seconds for both together.

### The caterpillar (built in version 7.0)

The user asked for an enemy that explodes, "a flying larva or similar". No larva can fly: it has no wings. But young caterpillars of some moths, for example the gypsy moth, let the wind carry them on a silk thread ("ballooning"). Thus the caterpillar on a silk thread is a real flying larva.

- **Look:** a fat green caterpillar with yellow spots, big eyes, mean brows and a wide grin. It hangs upright, as the ant, with its head at the top. A thread goes up from its head to a small tuft of silk (`src/models/caterpillar.ts`).
- **Its way:** one caterpillar after the other comes in from the top edge, the first after 2 seconds, then one each 1.6 seconds. The golden ratio spreads their places over the width of the field. Each drifts down at 75 units per second and swings 70 units to each side on its thread.
- **The fuse:** when Seven is nearer than 230 units, or when the caterpillar is lower than 260 units over the bottom edge, it holds still, swells and blinks faster and faster for 1 second. Then it bursts (radius 130 units). No circle shows the area before the burst: the user removed it in 7.0. The swell and the blink are the warning, and the player learns the reach from the bursts.
- **The burst:** a cloud of bright green acid, a bright ring that flies out to the edge of the area, and a shake of the screen. The burst costs Seven two spots if he is in its area: twice a normal hit (the user asked for this in 7.0). It gives 12 damage to each ant and mosquito in it: it kills them, and they drop their loot. Another caterpillar in the burst starts a short fuse (0.15 second): a chain, one burst after the other.
- **A hit** (one stone, or the gas) makes a caterpillar burst at once, where it is. Then it drops its loot. A caterpillar that bursts by itself drops nothing. A caterpillar in a chain also bursts by itself: it drops nothing too. Thus the player gains when he shoots a caterpillar early, or when he uses its burst against a group of enemies.
- The bot leaves the circle of each caterpillar that swells. It wins the wave of caterpillars with no hit.

### The earwig (built in version 8.0)

The user asked for flying earwigs. I proposed three ideas: an earwig with armor, a grabber that holds Seven, and a pair that snaps from both sides. The user took the armor. Real earwigs can fly, but they seldom do: they fold their large wings many times under very short, hard wing covers, and they open them like a fan. Mostly they crawl. Their pincers are at the end of the back part, and they curl it over the back to defend themselves.

- **Look:** a brown earwig, seen from above as the mosquito (`src/models/earwig.ts`): a dark head with big eyes, mean brows and long antennae, short orange-brown wing covers, a back part with dark rings, and red-brown pincers. The view turns the whole figure to its direction.
- **Its places:** the earwigs sit on stems at the left and the right edge, 70 units from the edge, with their heads up. They take turns at the edges, in rows 130 units apart. They crawl in from beside the field, at the height of their place.
- **The armor:** while the wing covers are closed, they take most of the force of a cherry stone, with white sparks: a stone does a third of its damage. With 18 hit points, that is about 7 stones at level 1, or 4 at level 4. The gas hurts it fully (about 2.8 seconds). Thus the gas is the better weapon against it, but the stones work too. In version 8.0, the stones bounced off and did no damage at all; the user wanted the stones to hurt it. The burst of a caterpillar also hurts an earwig with armor (12 damage): in "All", the player can use the bursts against the armor.
- **The attack:** one earwig after the other, each 2.2 seconds, the first after 3 seconds, at the left and the right edge in turn. The earwig at that edge that is nearest to the height of Seven attacks.
  1. Crawl: it runs along its edge to the height of Seven (450 units per second, at most 1.8 seconds). It follows him while it crawls. Its armor stays closed.
  2. Snap, 0.55 second: it opens its fans, curls its pincers over its back, so that they point forward, and blinks. Its height is fixed now: the player can get out of the line.
  3. Sweep: it flies straight across the field at that height, at 850 units per second, until it is out of the field at the other side. Then it crawls in again at its own edge.
- **Open wings:** while it snaps and sweeps, one cherry stone kills it. The open fans are a larger target for the weapons (radius 34 units in place of 18). Its touch hurts Seven only in the small radius of its body.
- **Why it crawls:** in the first version, it flew to the height of Seven with open wings. Then the bot waited under the edge and shot each earwig on its way: the armor had no effect. Crawling is also nearer to real earwigs.
- The bot takes the gas for an earwig with armor, and its own weapon for all other enemies. It gets out of the line of each sweep and leaves the stem of an earwig that crawls to it. With this, it wins the wave of earwigs with no hit in about 27 seconds. In version 8.0, with the stones alone, it killed no earwig in 150 seconds.

### The rhinoceros beetle (built in version 9.0)

The user asked for "a flying insect with an armor that the player must shoot off first". The earwig already has an armor, but its armor never breaks. Thus this enemy has an armor that breaks in pieces. The rhinoceros beetle fits: it is big, it flies, and its hard wing covers protect a soft back.

- **Look:** a big beetle with golden brown wing covers, a glossy black neck shield and head, seen from above as the mosquito (`src/models/beetle.ts`). It is 1.5 times the size of its parts: the biggest enemy. **The horn** is its sign: it grows from the neck shield, as with real rhinoceros beetles, and reaches far forward, glossy black, with a fork at its tip and a light shine line on top. A short second horn sits on the head. The user sent a photo, because the first horn (short, on the head, dark on dark) was hard to see. The horn stays when the armor breaks. Its armor is three plates: the two wing covers and the neck shield. Under the covers is the soft, light pink back. In flight, the covers lift only a little: with full armor, the pink back must not show.
- **The armor breaks:** stones and bursts break the plates one after the other: first the left cover, then the right cover, then the shield. Each plate takes 30 damage (4 stones at level 1) and breaks off with big red-brown splinters and a small shake of the screen. **The gas cannot crack a shell:** it hurts the beetle only when all plates are gone. This is the opposite of the earwig: there, the player needs the gas, here the stones. The body under the armor has 40 hit points (5 stones, or about 6 seconds in the gas).
- **The attack:** the beetles float in a row at the top (3 in their wave). One after the other, in the order of the row, each 3.2 seconds, the first after 3 seconds:
  1. Warn, 0.7 second: it holds still, lowers its horn to the place of Seven, blinks and shakes. Its target is fixed now.
  2. Ram: it flies straight to that place at 650 units per second: heavy, slower than the sting of a mosquito.
  3. Stuck, 0.9 second: it is dizzy at the target. This is the moment to shoot it.
  4. Climb: it flies back to its place at 260 units per second. Its horn stays on Seven.
- **Angry:** without its armor, it rams and climbs 1.4 times faster. Its attack changes too (the user asked for it): in place of one heavy ram, a burst of 3 short, fast thrusts, each at most 220 units far and aimed at Seven again, with a short blink of 0.11 second before each one, at 1800 units per second. After the burst, it is dizzy for only 0.45 second. (The first burst, with a blink of 0.22 second and the speed of a ram, took twice as long: too slow for the user.) To break the armor makes it weaker, but also more dangerous. The player sees it (the user's wish): its soft back glows red-hot and throbs, its head and eyes glow red, its brows are steep, its body trembles with rage, and two jets of bright steam rise at the left and the right of its head, six puffs per second. When its last plate breaks, a big burst of steam comes. The first signs (only brows, narrow eyes and small puffs on its face) were too small: the user did not see them. From above, the back is the biggest part of a beetle without armor: thus the red back is the main sign. The body has 40 hit points (with 24, the beetle died half a second after its last plate, and nobody saw it angry).
- The bot keeps 150 units away from a beetle that is stuck or climbs back. Without this rule, it flew into such a beetle again and again.
- **Numbers:** the first try with 12 damage per plate and 16 hit points was much too weak: the bot shot all 3 beetles in 5 seconds, while they flew in. With 30 and 24, the bot needs about 13 seconds with the stones and about 21 seconds with the gas, and the beetles hit it sometimes.
- The bot takes the stones for a beetle with armor, and the gas for an earwig with armor. It gets out of the way of a beetle that blinks or rams, as of a mosquito.
- In "All", one beetle floats under the block of ants. It catches the stones that fly to the ants: a shield.

### The bombardier beetle (built in version 9.0)

The user asked for an enemy with "a bigger shot, or a triple shot". I proposed the bombardier beetle, a spitting spider and a spittlebug. The user took the bombardier beetle (the spider comes later). A real bombardier beetle shoots a boiling spray from the tip of its back part, with a bang, and it can aim the tip.

- **Look:** a small ground beetle, seen from above, 1.5 times the size of its parts, with a hit radius of 20 (`src/models/bombardier.ts`; the user asked for 15 % more than the first 1.3 and 17): an orange-red head and neck shield, dark blue-black wing covers with light blue ribs, orange legs and long dark antennae. The tip of its back part is orange. The view turns the figure so that the tip points to the target. Thus in this figure, +y is the back, and the head is at -y. On the title, it looks at Seven with its head, and in the gallery, its head is at the top (the field `headTurn` of its figure). While it aims and after the bang, it floats on with its place: else it jumped back to its place after the shot.
- **The attack:** 4 bombardiers float in a row at the top. They shoot one after the other, the first after 1.6 seconds. Each bombardier shoots about once in 3.6 seconds: with 4, one shot each 0.9 second; with the 2 of "All", one each 1.8 seconds. (First, the rhythm was 0.9 second for any number: in "All", each bombardier then shot twice as often, and the bot lost with the gas.)
  1. Aim, 0.65 second: it turns its back to Seven and follows him. The tip swells, glows hot, and the figure blinks faster and faster.
  2. Bang: a fan of 3 hot drops, 0.32 radians apart, at 380 units per second (the drops of the ants: 300), radius 11 (the ants: 8). A puff of hot steam, and a small shake of the screen.
  3. Recoil, 0.4 second: the bang kicks it forward.
- **The fan turns:** from one shot to the next of the same beetle, the middle of the fan turns by 0.12 radians: to one side, in the middle, to the other side. Thus the gaps of the fan move, and the player cannot stay in one gap.
- **Drops in all directions:** since version 9.0, a drop has a speed to the side too. The drops of the ants still fall straight down. The picture turns each drop in its direction of flight. All enemy shots stay hot pink.
- **Numbers:** 48 hit points (6 stones at level 1, about 8 seconds in the gas). The first tries with 14 and 32 were too weak: the bot shot all 4 bombardiers in 4 and 5 seconds, after one shot at most. A bombardier is a gun turret: it must live long enough to be a danger.
- In "All", 2 bombardiers float high over the squads of mosquitoes. One bombardier alone floated in the middle, right over Seven at the start, and the bot shot it before its first shot.
- The bot takes the stones for a bombardier: it floats high, out of the reach of the gas. It gets out of the path of each drop that flies at it, in any direction.

### The stink bug

The user asked for a stink bug ("Stinkwanze") with an attack that makes zones. Up to here, each danger of the game flies past. The stink clouds stay at a place for some seconds. Thus the free space of the field gets smaller, and the player must fly around the clouds. A real stink bug lets out a bad smell from glands at the sides of its body when it is in danger.

- **Look:** a broad, flat bug with the shape of a shield, seen from above as the mosquito (`src/models/stinkbug.ts`). The first figure (round, marbled, with a cigar and white eyes) was far from a real stink bug. Thus it follows a photo of a stink bug from above (the user's wish): a small, narrow head with small dark red eyes and long dark antennae with light rings; a broad front shield with round shoulders and a light line in the middle; a big light triangle in the middle of the back with a pale tip; darker leathery wing covers that end in a grey-brown membrane at the back; the edge of the body with light and dark bands; ochre all over, with dark speckles; ochre legs with dark ends. It is 2.25 times the size of its parts, with a hit radius of 40: the user asked for 25 % more than the first 1.8 and 32. Its scent glands glow yellow-green when it pumps itself up.
- **Motions:** "Hover" (it bobs and rolls slowly, the wings flicker), "Pump up" (its body swells, the covers lift, the glands glow, it trembles and blinks faster and faster), "Stink bomb" (it gets flat at once and shakes), "Hit" and "Death" (it puffs up one last time and spins).
- **Its flight:** 4 stink bugs fly in from the top edge, one after the other. Each one cruises slowly (at most 140 units per second) after its own place. The place moves slowly to the sides and up and down. Every second stink bug has its place 110 units lower. Its head points in its direction of flight, a little down to the field.
- **The attack:** the first bomb comes after 2.5 seconds. Then the stink bugs drop in turn, one bomb each 1.5 seconds (each stink bug about once in 6 seconds). The stink bug that cruises nearest to Seven (to the side) attacks. After its bomb, a stink bug rests for at least 3.5 seconds.
  1. Pump up, 0.75 second: it holds still, turns its head to Seven and swells. Yellow-green puffs rise from its glands.
  2. Lob: a stink bomb leaves its belly and flies in an arc to the place where Seven is now. After 1 second, it bursts there into a cloud. The bomb bursts at least 120 units under the stink bug. A bomb that touches Seven on its way bursts at once.
  3. Shake, 0.45 second. Then it cruises again.
- **The bomb is no shot:** it does not hurt. Thus it is not hot pink: it is a wobbly glob in the color of the stink, with a trail of small puffs.
- **The clouds:** a cloud grows in 0.4 second from a third of its radius to its full radius. Over its life it swells by 15 %, and in its last 1.2 seconds it shrinks to nothing. Stink is heavier than air: a cloud sinks at 14 units per second and wanders a little to the sides. Three kinds:

  | Cloud                                        | Radius | Life        |
  | -------------------------------------------- | ------ | ----------- |
  | Of a bomb                                    | 95     | 7 seconds   |
  | A puff: a hit took a third of its hit points | 60     | 3.5 seconds |
  | Of a dead stink bug: even dead, it stinks    | 125    | 6.5 seconds |

- **The damage:** a cloud hurts only Seven. Seven is in a cloud when his hit circle touches its inner circle (80 % of its radius). After 0.45 second in the clouds, he loses one spot. Out of the clouds, this time goes back at half the speed. Thus the edge of a cloud on the way through costs nothing, but a stay in it costs a spot. A player who does nothing loses all spots in about 16 seconds. The cockpit shows nothing new: green bubbles rise from Seven while he is in the stink, more of them the longer he stays.
- **The gas of Seven blows the stink away:** each puff of the citronella in a cloud pushes the cloud in the direction of the puff (at most 300 units per second), and the cloud ages 3 times as fast. Thus the gas can clear a way through the stink. The stones fly through the clouds.
- **Numbers:** 96 hit points: 12 stones at level 1. With 64, the bot shot all 4 stink bugs in 9 to 27 seconds: they were not tough.
- **Immune to gas** (the user's wish, since 13.0): the citronella does not hurt a stink bug, because its own stink is stronger. The gas still blows its clouds away. Thus the player needs the stones or the burning glass for it.
- **The picture of the stink** (`src/render/stink-view.ts`): all clouds and bombs are one instanced mesh of squares with one shader, as the gas. A cloud has a lumpy edge that rolls slowly, a murky yellow-green body that gets darker to its edge, thin dark curls of olive and purple-gray, a small light spot at the top left and a dark olive rim. Three wavy stink lines rise over it. These colors differ from the pale lime and cyan gas of Seven. The stink is drawn in front of the gas of Seven, behind the enemies and the shots: it never hides them. Its body is partly transparent, and the rim is nearly solid: the rim shows where the cloud hurts. The debug overlay shows the inner circle of each cloud.
- **The bot** takes the stones for a stink bug: it flies high, and its puffs of stink sink down. It keeps 45 units away from each cloud and from the place where each bomb bursts. When the bot, the point that it wants, or the way to that point is in the stink, it looks at 48 points around itself. It takes the point with the least danger (stink, the edges of the field, the bodies of the enemies) that is nearest to the point that it wants. A simple flight straight out of the cloud put the bot into a corner of the field, where the next bombs hit it. With this, it wins the wave of stink bugs with no hit in 15 to 27 seconds.
- The stink bugs are not in "All" yet: the showcase of "All" has only 6 places.
- The code: `src/sim/stinkbugs.ts` (the flight and the attack) and `src/sim/stink.ts` (the bombs, the clouds, the push of the gas and the time of Seven in the stink).

### The wasp and the nest

The user asked for wasps with a wasp nest, and said: "Lass die Kreativität blühen". The nest is a small boss that makes new enemies. The wasp is the first enemy that follows Seven on a curve.

- **The nest, look:** a grey ball of paper that hangs from a twig with two leaves (`src/models/nest.ts`). The twig goes up out of the field. Scales of paper lie in rows on its front, in three paper colors: the nest shows stripes with wavy edges, as a real one does. At its bottom is the entrance hole with a light rim. The figure is 1.3 times the size of its parts, with a hit radius of 58: a big target.
- **The nest, motions:** it comes down from the top edge on its twig (1.2 seconds) and hangs at the top center. It sways a little and hums: the ball breathes, because it is full of wasps. A hit makes the ball swing on its twig, less and less, and throws scraps of grey paper. With fewer hit points, three cracks show one after the other (at 30 %, 50 % and 70 % of the damage), and the ball trembles more and more.
- **New wasps:** each 3 seconds, a wasp comes out. First, the warning (0.6 second): the ball swells and throbs, the hole opens, and two yellow eyes glow in the dark hole. Then the wasp crawls out of the hole, small at first, with a little dust of paper. While 6 of its wasps live, the nest waits. Thus the swarm does not grow without end.
- **The nest breaks:** a big burst of paper scraps that flutter down, and a shake of the screen. Its wasps go into a rage: red sparks fly from each of them. The idea: to break the nest stops new wasps, but makes the wasps that live more dangerous. The player decides: first the nest, or first the swarm.
- **The nest, numbers:** 400 hit points: 50 stones at level 1, or about 60 seconds in the gas. The gas is weak against one hard enemy: the stones are the weapon for the nest. With 200 and 320, the bot broke the nest after 9 seconds, when only 2 wasps had come out.
- **The wasp, look:** seen from above as the mosquito (`src/models/wasp.ts`). The first figure looked like a bee to the user. Thus it follows a photo of a common wasp from above: a short, wide back part that ends in a point, with black bands that have a black point in the middle; a black first part behind the thin waist; a black thorax with a yellow collar, a yellow line on each shoulder and two yellow spots at its back; a yellow face with dark eyes (a white glint, heavy black brows), brown jaws and elbowed antennae with a yellow-orange tip part; two pairs of narrow amber wings that lie folded along the body; long yellow legs that stand out to the sides. It is 1.4 times the size of its parts, with a hit radius of 19. Its back part pumps all the time, as with a real wasp.
- **The swarm:** the wasps fly around their nest on a flat ring (radius 190, a little under the nest). The ring turns slowly, and each wasp darts around its place in its own rhythm. Its eyes stay on Seven. 4 wasps fly in from the top edge at the start. The swarm is a group: the gas is good against it.
- **The attack:** the first after 2.5 seconds, then one each 2 seconds. The wasp that rested longest in the swarm (at least 1 second) attacks. At most 2 wasps attack at the same time.
  1. Buzz, 0.5 second: it holds still and turns to Seven. Its wings spread and buzz, its back part curls and pumps, the sting grows, a drop of venom glints at its tip, its jaws snap, and it blinks white, faster and faster.
  2. Hunt: it flies at 540 units per second and turns to Seven, but by at most 2.6 radians per second. Its curve has a radius of about 210 units: a hook to the side makes it fly past. The hunt ends when Seven is more than 100 degrees behind it, or after 1.8 seconds.
  3. Loop: at 460 units per second. While it flies down, it turns away from Seven: the loop goes around him, not through him. Then it flies on a curve back to its place in the swarm, and slows down there.
- **The edge is a wall** (the user's remark: wasps left the picture for too long): a wasp never flies more than 30 units out of the field. Near an edge on its way out, or out of the field, it turns back to its swarm 3.5 times as fast. A hunt over the edge ends at once, and the loop brings it back.
- **Angry:** when its nest breaks, the wasp flies and turns 1.25 times faster, buzzes only 0.32 second, and the wasps attack each 1.1 seconds, at most 3 at the same time. The player sees it: its eyes glow red and pulse, its brows are steep, it trembles, and it leaves a trail of hot red sparks.
- **The wasp, numbers:** 12 hit points: 2 stones at level 1, or about 1.8 seconds in the gas. Its body hurts Seven, as the bodies of all enemies do.
- **The bot:** it takes the stones for the nest. It keeps away from the swarm and the nest. A wasp hunts on a curve, so a straight step to the side is not always safe. Thus the bot plays the next 0.45 second in its head for 16 directions, with each hunting wasp that turns to it as a real wasp does, and takes a safe direction near its own plan (`src/sim/bot-wasps.ts`). The first bots (a step to the side of the flight of the wasp) were hit 2 to 7 times. Now it wins with no hit: in about 17 seconds with the stones, in 35 to 50 seconds with the gas. A player that does nothing loses in about 16 seconds.
- **In the gallery:** the wasp ("Hover", "Crawl out", "Buzz", "Hunt", "Rage", "Hit", "Death") and the nest ("Hang", "Hatch", "Cracks", "Hit", "Death"). The setup screen shows the wasp at the left and the nest at the right.
- The wave "Wasps" has one nest and 4 wasps. The wave "All" has no wasps yet: its showcase has only 6 places.

### The orb weaver (built in version 15.0)

The user asked for a spider that builds webs as cover. The name `spider` is the mechanic of the gallery (a jumping spider), thus the code calls the new kind `weaver`. Its names are "Orb Weaver" and "Kreuzspinne". It is the first enemy that changes the field for the weapons of Seven: its web is a wall for the stones and the beam.

- **Look:** a European garden spider (cross spider), seen from above as the mosquito (`src/models/weaver.ts`). A big, round back body in a warm rust brown, with a dark leaf band in the middle, the pale cross on it, pale dots along the band, two humps at the front corners and a small shine. A small dark front body with six small shiny eyes, two round jaws and two short feelers. Eight long legs with light and dark bands: the first two pairs are long and point forward. The leaf band is a copy of the back body that is narrower and higher: thus it follows the curve of the back body exactly. The figure is 1.65 times the size of its parts, with a hit radius of 26: bigger, browner and rounder than the black jumping spider.
- **Motions:** "Sit" (the back body breathes, the legs tremble a little, and now and then a front leg plucks a thread), "Descend" (it turns slowly on its thread), "Spin" (it runs, and its back body swings), "Threat" (it rears up, raises its front legs as a wide V, trembles and blinks faster and faster), "Bite" (legs forward, the jaws snap), "Climb", "Mend" (the front legs pull new threads), "Hit" and "Death" (it curls its legs in and spins).
- **The web:** an orb, 320 units wide (a fifth of the field width) and 184 units high, slanted by 0.22 radians. The outer end of each web is higher. Two anchor threads go up from its ends to over the top edge. The web has 16 radial threads, a frame at the edge, a spiral of 6 turns from the edge in, and a small dense hub. The shape is in `src/sim/webs.ts`: the sim and the picture use the same functions.
- **It spins:** the first weaver comes after 1.6 seconds, when the ants are on their way in, and the second 0.8 second later. It lowers itself on a thread from the top edge to the outer end of its web (0.7 second). Then it spins for 2.4 seconds: the bridge to the other end, back to the hub, the radial threads one at each side in turn, and the spiral from the edge in. A thread appears when the weaver passed it, and new silk shines for a moment. On a radial thread, the weaver runs only half the way out: the thread shoots on to the edge. Else it ran so fast that the player did not see it. A web catches nothing before it is finished: a fast player can hit the weaver while it spins.
- **Cover:** a finished web catches all stones from below: a stone sticks in it, and the web shakes. The beam stops at it. Enemy drops go through. The gas goes through the mesh too: it hurts the enemies behind the web, but it reaches only near enemies.
- **Holes:** the web has 8 cells across its width. Each cell is a strip from the bottom to the top of the web, because the stones and the beam go straight up. A cell takes 32 damage (4 stones at level 1). A stone tears its cell a little, and the picture shows fewer threads there. At 0, the cell is open: a hole. Shreds of silk flutter down, and its stones fall out. Later stones and the beam fly through the hole. The beam burns silk 1.5 times as fast as an enemy, with the focus: a held beam opens a hole fast, and the threads glow orange at the hot spot.
- **It mends:** when its web has a hole, it runs to the nearest hole (300 units per second) and mends it in 1.4 seconds, then the next hole, then it goes back to the hub. While it mends, the cell stays open until it is whole: the stones fly through the hole and hit the weaver. Thus a hole under the weaver is the way to it.
- **The bite:** it does not shoot. It sits head down in the hub and watches Seven. When Seven is under it (lower than the hub by 80 units, at most 200 units to the side), it can bite: the first bite after 5 seconds, then a bite at most each 1.6 seconds, and each weaver rests 3 seconds after its bite.
  1. Threat, 0.55 second: it raises its front legs and blinks. Its target is the place of Seven now.
  2. Drop: on its thread, straight to the target, at 1250 units per second. The thread goes from the hub to the weaver.
  3. Bite, 0.5 second: it bites at the target. Its body hurts Seven. If the player dodged, this is the gap to hit it.
  4. Climb: back to the hub at 420 units per second, head first.
- **Death:** a dead weaver leaves its web: the web tears loose, falls and fades, with its stones. The cover is gone.
- **Numbers:** 56 hit points (7 stones at level 1). With 40, the bot shot both weavers while they came down, before the first web.
- **The wave "Orb Weavers"** ("Kreuzspinnen"): two weavers with one web each, at the left and at the right of the middle, and a block of 12 ants (2 rows of 6) behind the webs, higher up. The block sways only 100 units to each side, so that the webs cover most of it. A narrow gap between the two webs lets a calm player shoot an ant that passes. The weavers are not in "All".
- **The picture** (`src/render/web-view.ts`): all threads of all webs are one mesh of thin strips, made new in each picture: about 500 pieces per web. Each thread is cut into pieces of at most 16 units, and each piece belongs to a cell. The silk is a pale silver and partly transparent, and glints of sun run over it. The stones that stick in a web are one instanced mesh. Thus the webs need two draw calls, also on a computer without a graphics card.
- **The bot** takes its primary weapon for a weaver. While a weaver lives, the weaver is its target: it shoots a hole into the web under the weaver and hits it through the hole, or while it climbs back. It keeps 110 units to the side of the target of each bite. It wins the wave with each primary weapon, with at most one hit, in about 11 to 20 seconds. A player that does nothing loses: the weavers bite him, and the ants spit.

### The round (built in version 24.0)

The user asked: "On the start menu, not only one enemy: choose the waves of a round, for example up to 5 waves, each with at most 3 enemies at the same time. Also 3 settings, so that you can test the amount or the toughness." Later: "The drop rate of the pollen and the upgrades should be a setting too", and "a wave should be able to be random (a dice)". It is for the demo: the player can try out much.

Decision (`content/rounds.ts`, `sim/round.ts`, `ui/round-choice.tsx`, `ui/round-settings.tsx`):

- **The round:** 5 waves, each a list of up to 3 choices of the enemies. An empty wave is not played, also in the middle of the round: then the numbers of the waves in the game are smaller than in the setup. A round has at least one wave with enemies: the last enemy of the last wave with enemies does not go out. "All" is no longer an item of the setup: the player builds a mixed wave himself. The wave "All" stays for the tests and for `?enemies=all`. The round starts as one wave of ants. It lasts until the page loads again, as the color of Seven.
- **The settings,** each with three steps: the amount (0.5, 1 or 1.5 times the enemies of each group), the toughness (0.5, 1 or 2 times the hit points: a hit takes `1 / toughness` of its damage, from the armor of a beetle too, so that the look of the wear of an enemy stays right; one stone still kills an earwig with open wings, and the leaves of the leafcutter ants are cover, not enemies, so they keep their strength), the pollen (0.5, 1 or 2 times the chance of pollen), and the upgrades (0.5, 1 or 2 times the chance of a weapon capsule; a sure capsule comes after about 9 / upgrades enemies with no capsule: 5 with "Often", 18 with "Rare"). First, one setting "Loot" changed the pollen and the capsules together; the user did not find the upgrades in it.
- **The dice:** the last item of the grid. It makes the wave a random wave: it replaces the choices of the wave, and a choice replaces the dice. At the start of each game (also after "Again"), the dice rolls 1 to 3 different choices for each random wave (`rollRound()`), with a generator from the number of the game: the same game rolls the same waves. The setup shows the roll at the sides of the panel.
- **A mixed wave** (`waveOfChoices()`): the groups of its choices come together (the glowworms bring their fireflies; the weavers come without their small block of ants). A group that two choices bring comes one time, with the counts of both (the fireflies, and the glowworms with their fireflies). Each choice brings fewer enemies: 0.7 times with 2 choices, 0.6 times with 3. The groups that fly in a band across the field (the rows of beetles, bombardiers, mortar beetles, chafers, stink bugs, hornets, the nests, the blocks, the fireflies and the squads) get one band each, from the top down: at 400 and 230 for two of them, at 420, 300 and 170 for three. A block in a band has at most 2 rows. The other groups keep their places (the earwigs at the edges, the weavers and the mothers on their threads, the glowworms low, the caterpillars one after the other). A wave of one choice is its wave of `WAVES`; only the amount changes it. A block of one choice alone keeps its patterns: the pattern goes on by one with each wave.
- **The sim:** `createState()` takes the first wave and the rules of the round (the next waves, the toughness, the loot). When the last enemy of a wave is dead and more waves come, the sim sends "wave-done" and waits 2.5 seconds (`WAVE_BREAK_SECONDS`): Seven cheers and can collect the pollen. Then the next wave comes, with new ids and with no chains of processionary caterpillars of the wave before (the picture must not take a new enemy for an old one; a wasp knows its nest by the new id), and the attacks start again from their first delays. The score, the level, the spots, the gauges and the charges of Seven stay. After the last wave, the game is won as before. A game that is lost in the pause gets no next wave.
- **The banner:** in a round of more waves, big words in the middle of the field show "Wave 2 / 5" in the second part of the pause and in the first 1.6 seconds of each wave, also of the first one. The sim says when (`hud.wave.banner`): no timer of the browser.
- **The setup screen:** the row "Waves" holds the 5 waves, each with the small icons of its enemies; the wave that is on shows its enemies at the sides of the panel. Under it, the grid of the 22 enemies and the dice in two rows of 12: a click puts an enemy into the wave or takes it out, and a full wave has its other enemies off (they look off, but they still show their names under the mouse). The name of the enemy under the mouse shows at the end of the row of the waves. Under the grid, the four settings side by side: only icons (one, two or three ants, shields, grains of pollen or blue drops of the capsule). Four labels with the names of their steps did not fit in one row: the name of a step shows as a tooltip under the mouse. The grid has no line of its own for its label, the enemy icons are a little smaller, and the gaps are smaller: the panel fits at 1280 × 720 with no scrollbar, in English and German.

### Formations and ways in of a block (built in version 24.0)

The user asked: "Enemies must not always fly in from the same place, but in different ways." Until 23.0, each block (flying ants, fire ants, carpenter ants, leafcutter ants) came from the two top corners on one curve into a rectangle. Each game looked the same.

Decision: the group of a block (`AntGroup`) has three fields more. They are pure functions in `src/sim/formations.ts`, and all four kinds of blocks use them through `moveInBlock()` and the carpenter ant.

- **The formation** (`formation`), the shape of the places:
  - `block`: the rectangle of before.
  - `wedge`: a V that points down at Seven. The middle columns hang lower.
  - `ring`: up to three rings around the middle of the block. They are ellipses, 1.6 times as wide as high: thus 40 ants fit in the field. The rings turn in turns to the left and to the right; an inner ring turns faster. A ring has as many places as its length allows, and the rings are as few as possible (`ringCounts()`). The user had agreed to a diamond; the ring replaced it, because it fits each number of members and it moves.
  - `wings`: two closer halves with a wide gap in the middle. The outer columns are a little higher.
  - Each formation sways to the sides as the block did.
- **The way in** (`entry`):
  - `corners`: the curve of before, from the two top corners.
  - `snake`: a flight comes from one side edge, all on one wavy line, one after the other as a chain. Each member leaves the line a little before the line is over its place; the members with the farthest places come first. The chain has 1.4 times the gap of the other ways.
  - `rain`: each member falls straight down from over its place, with a small swing, column by column from the side of its flight.
  - `loop`: each half of the block comes from its own top corner and flies a full loop low in the field at its side (the lowest point is 150 units under the middle, at least 150 units over the start place of Seven). The two loops are mirror pictures.
  - The snake and the loop go at one speed, so that a flight stays one line. The corners and the rain are fast at first and slow at the end.
  - The ways take 1, 1.7, 0.8 and 1.6 times `entrySeconds`. A member does not attack on its way, as before.
- **The flights** (`flights`): the block comes in one or more flights, each some rows from the top. A block has at most one flight per row. The patterns use 1 or 2 flights. A flight starts when the last member of the flight before it has done 70 % of its way in. With the snake and the rain, the flights come in turns from the left and from the right. With the corners and the loop, each flight comes from both corners.
- **Side and order from the place:** the side and the order of the start of a member come from its place in the formation at the start, not from its column. In a ring, the column says nothing about the place: a member from the left corner flies to a place at the left.
- **The order of the games:** `BLOCK_PATTERNS` in `content/waves.ts` holds 8 patterns. Each new game takes the next one, so that each game looks new: the classic block from the corners, the wedge as a snake in 2 flights, the ring with loops, the wings as rain in 2 flights, the block with loops in 2 flights, the wedge as rain, the ring as a snake in 2 flights, and the wings from the corners in 2 flights. Each formation and each way in comes two times, each time with another partner. A fixed order and not chance: each pattern is tested by eye, and no pattern comes two times in a row.
- **Only a block alone:** a mixed wave keeps its block (the webs of the weavers are in front of their small block, and "All" puts the other enemies around the block). The campaign can later give each level its own pattern.
- **Options:** `?formation=ring`, `?entry=loop` and `?flights=2` in the address fix the pattern for each game.

### Variants of a kind (built in version 16.0)

The user asked for one or two variants of the known kinds, for example black ants or hornets. A variant must differ in play, not only in color: another attack, more danger, or another armor. The player must know it at a glance: by its color, its size or its shape.

Decision: each variant is a kind of its own in the records (`ENEMY_KINDS`, `enemy-kinds.ts`, `enemy-looks.ts`), not a field `variant` in its model kind. A variant behaves differently, and a field would bring checks such as `if (variant === "black")` into the file of the model kind. As a kind of its own, the compiler asks for each part (the moves, the look, the bot, the texts, the icon), and the variant is one item of the enemy choice and one figure of the gallery.

The pattern for the reuse:

- **Sim:** the file of the model kind gives its shared steps as functions with numbers, and the variant calls them. Example: `formations.ts` gives `blockStarts()`, `placeOf()` and `entryOf()` (until version 24.0 they were in `ants.ts`), and `carpenters.ts` uses them for its own block. The variant adds only its own behavior.
- **Numbers:** the variant has its own constant in `content/enemies.ts`. Its wave group can use the type of the model kind (the carpenter ants use `AntGroup`).
- **Figure:** the variant takes the parts of the model figure with other colors (`recolorParts()` changes colors, `paintParts()` paints parts by name, `addParts()` adds parts of its own, all in `models/model.ts`). The names of the parts stay the same, so it can use the poses of the model figure (`antHover()`, `ant.pose`) and add its own motions. When the real animal has another shape, the variant has its own figure: the rose chafer.
- **Icon:** the icon of the model kind is a function of its colors (`antIcon()` in `ui/enemy-icons.tsx`).

### The carpenter ant (built in version 16.0)

The first variant: the carpenter ant ("Rossameise"), a variant of the flying ant.

- **The look:** black head and black back part, a dark red middle part, brown jaws, as the real carpenter ant. A quarter larger than the flying ant (radius 25 instead of 20). The black body shows on the dark garden by its pale wings and its white eyes. After the first test, the user wanted one more sign than the color: as a big worker of the real carpenter ant, it has a larger head with long, thin jaws, and three rings of golden hair on its back part.
- **The block:** its own block, as the flying ants fly it: in from the two top corners, then left and right. It does not take places in the block of the flying ants. The choice "Carpenter Ants" ("Rossameisen") has 16 of them in 2 rows of 8.
- **The spit:** it spits as the flying ant (`spitStep()` in `ants.ts`, shared by both), one time in 20 seconds on average (the flying ant: 30). The first build did not spit; the user wanted it.
- **The dive:** a hit wakes it, also in its spit: it opens its jaws, shakes and turns to Seven for 0.45 second ("rage"). Then it dives at him in a straight line (620 units per second, slower than a mosquito), leaves the field, and comes back from the top edge to its place in 1.4 seconds. A carpenter ant in the block also dives on its own, one time in 24 seconds on average. At most 3 rage or dive at the same time: a hit on a fourth one only hurts it. Thus shooting wakes them: a weapon that hits many at once, as the gas or the beam, sends more of them.
- **The toughness:** 24 hit points (the flying ant has 8). The first build had 16, and the user found it too weak. With 28, the bot needed up to 108 seconds with the burning glass; with 24, 63 to 96 seconds, and 20 to 26 seconds with the stones or the dandelion.
- **The bot** does not follow a carpenter ant that rages, dives or comes back: it only gets out of the line of a dive. While one rages, it still turns, so the bot waits for its dive. Without this, the bot with the gas flew up into the block after an ant that came back from the top edge. The drops of the spit can come with a dive: in 1 of 12 games, the bot lost 3 spots. The play test allows at most 3.

### The hornet (built in version 16.0)

The second variant: the hornet ("Hornisse"), a variant of the wasp.

- **The look:** the wasp figure in the colors of the European hornet, a third larger (radius 26 instead of 19): a golden back part with chestnut brown bands, a chestnut brown thorax, brown legs and wings. Real hornets fly at night too: it fits the garden at night.
- **Alone:** no nest and no swarm. The choice "Hornets" ("Hornissen") has 4 hornets. Each one flies in from the top edge to its own station and patrols around it on a figure of eight, with its eyes on Seven.
- **The attack:** a hornet buzzes (0.6 second), then hunts Seven on a curve, slower than a wasp (470 units per second, it is heavier) and with a slower turn. It does not give up after one pass: it brakes, turns back to Seven, fast, and hunts again. Two passes in one attack. The first build had three: one attack took 4 seconds on average, and the user found that it hunted 30 % too long. With two, it takes 2.8 seconds. Then it flies back to its station, around Seven, as a wasp flies its loop. At most 2 hornets attack at the same time.
- **The sting** costs Seven 2 spots, not one (`stingSpots` in `enemy-kinds.ts`, the first kind with a field there). A touch of its body costs the same, also on its patrol. When several enemies touch Seven at once, the most costly one counts.
- **The toughness:** 80 hit points. A hornet is one tough target: the primary weapon is the answer, and the bot takes it, as against a beetle. With 34 hit points, the bot shot all of them with the "Kernspucker" before their first attack. With 120, the user found that they took too long to kill. With 80, the bot needs 13 seconds with the stones and 19 seconds with the burning glass for the 4 hornets.
- **The reuse:** the flight of the wasp (`steer()`, `turn()`, `face()`, `fly()`, `leavesField()` in `wasps.ts`) works for any flier, and the hornet uses it. The look ahead of the bot (`bot-wasps.ts`) knows the passes and the turns of a hornet.

### The rose chafer (built in version 16.0)

The third variant: the rose chafer ("Rosenkäfer"), a variant of the rhinoceros beetle with another armor.

- **The look:** its own figure (`models/chafer.ts`), a fifth smaller than the beetle (radius 24 instead of 30). The first build took the parts of the beetle in green, with lifted covers and the pink back under them; the user found that it did not look like a real rose chafer, and asked where the shine was. Now it is broad and flat as the real one, with its covers closed in flight: its thin wings come out at the sides, under the covers. The large triangle between the covers (the scutellum), white flecks and short antennae with a fan. The metal is a row of color steps from the edge to the middle of each cover: deep green, green, light green and gold, then a white glint. Each step has the light steps of the toon look, so the covers stay round. The glints slide slowly along the covers, as light on metal that sways. The icon shows the same.
- **The mirror:** its shining shell stops the beam of the burning glass, but the beam glances off: no harm, no focus, no heat on the spot. The picture shows a short ray that glances off down to the side of the spot and jumps from side to side, and a cold green glint in place of the hot spot (`mirrorsBeam` in `enemy-kinds.ts`, `mirror` in the beam of the sim, the ricochet in `beam-view.ts`). Stones, the seeds of the dandelion and the gas hurt it. Thus a player with the burning glass must take the gas: the choice of the weapon matters.
- **The drop:** real rose chafers let themselves fall when something disturbs them. 7 chafers float in a loose row ("Rose Chafers", "Rosenkäfer"). When Seven is under one (at most 160 units to the side), it folds its wings and blinks (0.5 second), then drops straight down, faster and faster (gravity 1500 units per second squared). A hit of a stone, a seed or the gas disturbs it too: it drops at once. The beam does not: the light glances off. At most 2 drop at the same time. Under the field, it comes back from the top edge, as the carpenter ant after its dive (`backFromTop()` in `enemy-helpers.ts`, shared by both).
- **The toughness:** 34 hit points.
- **The bot** takes its own weapon, but the gas in place of the burning glass (`"notLens"`), and gets out of the line of a drop.

### The peacock caterpillar (built in version 19.0)

The second round of variants (the user's choice, in this order): the peacock caterpillar, the malaria mosquito and the wasp spider.

- **The real animal:** the caterpillar of the peacock butterfly ("Tagpfauenauge") is black, with small white dots and black branched spines.
- **The play:** it drifts down on its thread and lights its fuse as the caterpillar does (`moveCaterpillar()` takes both kinds, with the numbers of the caterpillar). Its burst is no cloud: it shoots its spines in two rings of 10. The fast ring has one spine that flies at Seven. The slow ring flies between the spines of the fast ring: it closes the gaps of the first ring. It also bursts when a weapon kills it, and when the burst of a caterpillar reaches it (a short fuse, as in a chain). Thus the player chooses where it bursts: high in the field, the rings are wide open when they reach Seven. It has 16 hit points (two stones): it does not burst at the first hit, as the caterpillar does.
- **The registry:** the end of a fuse is the field `fuseOver` in `enemy-kinds.ts`, and the chain of fuses is the field `lightFuse`: a burst lights the fuse of each kind that has one. `blastHits()` removes an enemy whose fuse is over, with no loot, and calls its `onDeath`: the caterpillar makes its burst there, the peacock caterpillar shoots its spines (`shootSpines()` in `sim/peacocks.ts`).
- **The look:** the figure of the caterpillar with other colors (`recolorParts()`), smaller dots, and two pairs of spines on each segment (`addParts()`, `models/peacock.ts`). The spines stand up in the fuse. The spines in the air are pink drops, as all enemy shots.
- **The first build** had one ring of 10 and 10 caterpillars. The bot lost no spot, and a player who stood still won. Now: 12 caterpillars, one each 1.6 seconds, and two rings. The bot needs 27 to 30 seconds and loses up to 3 spots. A player who stands still loses. The bot keeps 280 units away from each one.

### The malaria mosquito (built in version 19.0)

- **The real animal:** the malaria mosquito ("Anopheles") is brown, with dark spots on its wings. Its palps (two feelers beside its sting) are as long as the sting, and it holds its back part up at a slant.
- **The play:** its squads fly in, float, aim and blink as the mosquitoes do. Its sting has a kink: after a dive of 0.2 seconds (about 230 units), it holds still, turns to Seven once and blinks for 0.3 seconds. Then it dives on in the new line. A player who gets out of the first line must get out of the second one too. A first dive that leaves the field ends the sting with no kink.
- **The sim** (`sim/anopheles.ts`): `mosquitoes.ts` gives the shared steps of a squad mosquito: `addSquads()`, `moveInSquad()` (the entry, the float, the aim and the blink, then the attack as a function), `diveOn()` and `startSquadAttacks()`. The malaria mosquito has its own attack and its own countdown (`state.attacks.anopheles`). Both lines are `inLine` for the bot and the view.
- **The look:** the figure of the mosquito in brown (`recolorParts()`), with three dark spots on the front edge of each wing, two palps beside the sting (`addParts()`) and a shorter back part in the picture (`models/anopheles.ts`). The icon of the mosquito is a function of its colors (`mosquitoIcon()`).
- **The numbers:** 4 squads of 4, with 20 hit points (three stones; the mosquito has 12). One squad attacks each 2.5 seconds. The first build had 3 squads with 12 hit points, and the bot won in 10 seconds. Now the bot needs 13 seconds with the "Kernspucker" and the burning glass, 17 with the dandelion and 32 to 40 with the gas. The bot loses no spot: it knows each line at once. A human must react two times in one sting. A player who stands still loses.

### The wasp spider (built in version 19.0)

- **The real animal:** the wasp spider ("Wespenspinne", Argiope) has a long yellow back body with black bands, a silver front body and banded legs. It spins a white zigzag band (a stabilimentum) through the middle of its web, from the top to the bottom.
- **The play:** it lowers itself, spins, sits, bites and mends as the orb weaver does. The two middle cells of its web are the band. A stone that hits the band bounces back straight down as a drop, and stones do not tear the band. Thus the spider in its hub is safe from the stones. The player hits it while it spins, after a bite, or when it runs out to mend a hole: tear a hole beside the band to lure it out. The beam burns the band as it burns the other cells, and the seeds of the dandelion go through the web.
- **The sim** (`sim/argiopes.ts`): `weavers.ts` gives the shared steps of a spider in its web: `addWebSpiders()`, `moveWebSpider()` (with the half width of the band of its new web) and `startBites()`. `isWebSpider()` replaces the checks of the kind "weaver" in the bot, in the silk bomb (a spider climbs out of the silk) and in the thread of the view. Each web cell has the field `band`. `catchSeed()` in `webs.ts` lets a stone bounce off a band cell (event `web-bounce`, the sparks of an armor hit).
- **The look:** the figure of the orb weaver in other colors (`recolorParts()`), with a white band and five black bands across the back body (`addParts()`), no cross and no humps, and a longer back body (`models/argiope.ts`). The band in the web is a thick zigzag of silk (`webPieces()` in `render/web-view.ts`). The first build gave it the order of the end of the spinning: it shone as fresh silk for good and bloomed over the spider. Now it comes with the inner part of the spiral.
- **The numbers:** 96 hit points (the orb weaver has 56). With 72, the bot shot it while it spun its web, before the band was there. The bot needs about 18 seconds with the "Kernspucker", 16 with the dandelion, 40 with the burning glass and 43 with the gas. A test showed that the bot hits it mostly while it mends: only 8 stones bounced off in a game.

### Enemies that do not fly (decided in version 17.0)

The user asked how enemies that cannot fly come into a field in the air. The rule: **who does not fly needs a carrier.** The game already did so: the caterpillar hangs on a silk thread, the earwig crawls on a stem, the orb weaver sits in its web, the wasp nest hangs from a twig. A new kind that does not fly gets a carrier that the player sees. Drafts for later kinds: the millipede climbs a vine, woodlice ride falling leaves.

### The processionary caterpillars (built in version 17.0)

The user's idea: the oak processionary caterpillar ("Eichenprozessionsspinner"), as a wave enemy first. A boss comes later: the adult is a moth, and the caterpillars could protect it.

- **The chain:** the real caterpillars crawl nose to tail in a long line. In the game, a chain of 14 crawls on its own silk thread: the head spins it, and the others follow it on the thread (the carrier of the rule above). The choice "Processionaries" ("Prozessionsspinner") has 2 chains: the first comes in from the left edge in the top row, the second 5 seconds later from the right edge in the next row (in one row, the two chains crossed each other).
- **The way:** only the head picks it. It crawls in a zigzag from one side to the other, one row lower each time (two rows), then in a spiral around Seven that gets smaller in 5 seconds, then back to the top row. The head turns at most 3 radians per second at 150 units per second: the spiral cannot get much smaller than a radius of 100 to 150. Seven escapes through the gap between the head and the end of the chain, or he stops the chain (below). A touch of a caterpillar costs a spot.
- **The chain stays together.** First draft: a hit in the middle splits the chain into two chains. The user asked whether the chain could stay together, and it is better: the real caterpillars follow the thread of the one in front, and a shorter chain is clear at a glance. When a caterpillar dies, the ones behind it hurry (160 units per second faster) and close the gap.
- **The head:** only the head has a face, with angry eyes, and it is a little larger. It has 40 hit points, the others 16 (two stones). When the head dies, the next caterpillar is the new head, and the chain crawls on. The first build stopped the chain for 1 second, and the new head looked to both sides (motion "search"). The user did not want the stop: the chain stays a threat after the hit on the head.
- **The silk bomb:** a wrapped caterpillar stops its whole chain: the ones behind it cannot pass it on the thread, and the head does not leave them. The first build let the others slide on through a wrapped one.
- **The sim** (`sim/processionaries.ts`): each chain keeps the way of its head as a list of points (`Chain.trail` in `state.chains`). Each caterpillar has its way `behind` the head and reads its place from the trail. The head moves the chain in its own move: it crawls, adds a point, lets the others close their gaps and drops the points that no caterpillar needs. The chain is in the state, not in the wave group, because it changes in the game.
- **The look:** each caterpillar is a figure seen from above (`models/processionary.ts`): four grey round segments, each with a dark band, two orange warts and two white tufts (balls, not hairs: see the art direction). The segments move in a wave from the head to the back. A thin pale line along the trail of each chain, from the head to the last caterpillar, is the thread (`render/threads-view.ts`). It shows over a gap too.
- **The first build** came in from the top edge, straight down, at 115 units per second, with 8 hit points (one stone) and a radius of 15. All caterpillars came through the same column, and the bot shot both chains in 14 seconds without a lost spot. In the game, a caterpillar was only 22 pixels long. Now: in from the sides, faster, tougher, a radius of 20, and the spiral around Seven. The bot needs 24 to 28 seconds with each weapon and keeps all spots: it keeps 110 units away from each caterpillar (`botKeep` in `enemy-kinds.ts`).

### The fireflies (built in version 18.0)

The user agreed to a firefly as an enemy, with one firm rule: **no blinding effect.** On 2026-12-01, the user asked for it as the next enemy.

- **The swarm:** 16 fireflies in two loose rows ("Fireflies", "Glühwürmchen"). Each one flies in soft waves around its own place, with its head in the direction of its flight.
- **The rhythm:** each firefly blinks in its own rhythm: a flash of 1.2 seconds, then 2.4 seconds of dark. In the dark, only a faint glow shows. A dark firefly can be hit as a lit one: the dark is no shield. At the peak of each third flash, a firefly spits one slow drop (230 units per second) at Seven. The fireflies spit at different flashes: about 1.5 drops per second for the swarm, before it finds its rhythm.
- **The volley:** the rhythms drift together, as with real fireflies that flash in time. In the sim, each firefly has its `offset` to the rhythm of the swarm, and the offset gets smaller (to 37 % in 5.5 seconds). After about 18 seconds, the fireflies flash together. When two thirds of them are in the rhythm, these flash at once at the next peak and spit a volley: a row of drops that comes at Seven from all sides of the swarm. Then their rhythms spread out again, as at the start. A firefly in the rhythm does not spit alone: it waits for the volley. Thus the player sees the volley come: the blinking gets more and more even, most go dark together, and then they flash at once. At the start, each firefly is at least 0.08 of a cycle out of the rhythm: else one would wait for the volley from the start.
- **The draft and the gas:** the draft said that the gas is good against the swarm. It is not: the swarm flies high, out of the short reach of the gas. The gas is for the enemies that come near Seven. The dandelion and the rocket hit many fireflies.
- **The counter:** a hit throws a firefly out of the rhythm: its offset is at least 0.35 of a cycle again. A player who hits many fireflies (the gas, the dandelion, the rocket) stops the volley. Two thirds, not all: else a player could stop the volley with hits on one firefly only.
- **No new display:** the player reads the rhythm from the light of the swarm.
- **The look:** a figure seen from above (`models/firefly.ts`): a dark brown body, the round shield over the head (a yellow rim, pink inside, a long dark spot in the middle, as on a real firefly), dark wing covers with a pale rim, open in the flight, and the lantern at the end of the back part. A part `lantern-lit` grows over the pale lantern in the flash (input `light` of the animator, from `lightOf()` in `sim/fireflies.ts`). In the gallery, the motion "glow" ("Leuchten") shows the flash. The first draft had the spot as a round dot under the eyes: it looked like an open mouth.
- **The light** (`render/lanterns-view.ts`): a soft glow on each lantern with the glow texture of the drops, faint in the dark and larger and brighter than white in the flash (the glow effect of the stage makes it shine). Behind a lit firefly, a short ribbon of light fades in 0.5 seconds. No point lights: one light per firefly is too slow in software WebGL. The light never fills the screen.
- **Not loot:** the light is yellow-green and stays on its firefly. The pollen is golden and falls. The drops of the fireflies are hot pink as all enemy shots: only pink does harm. (The night scene has no fireflies in its painting for the same reason: see "The painted night garden".)
- **The registry:** the volley is a group attack in `startAttacks` (it needs no countdown in `state.attacks`). Since 18.0, `startAttacks` also gets the events of the tick: the volley adds the event `firefly-volley`.
- **The first build** had 14 fireflies with 12 hit points (two stones), and the volley only when all were in the rhythm. The bot won in 10 seconds with the "Kernspucker", before the first volley. Now: 16 fireflies with 32 hit points, more room for their waves, a faster rhythm and the volley at two thirds. The bot needs about 18 seconds with the "Kernspucker", 28 with the burning glass, 30 to 32 with the dandelion and 57 to 63 with the gas (the swarm is high, out of the short reach of the gas). It loses at most two spots. A player who stands still at the start place loses in about 17 seconds.

### The glowworms (built in version 20.0)

The user's idea (an option in the draft of the fireflies): females that glow in the grass and lure the males near Seven. The choice "Glowworms" ("Glühwürmchen-Weibchen") has 3 females and a swarm of 12 males.

- **The real animal:** the female of many fireflies cannot fly. She looks like a larva, sits on a blade of grass at night and glows, and the males fly down to her.
- **The carrier:** each female sits on the tip of a tall blade of grass that grows up from the bottom edge (the rule "who does not fly needs a carrier"). She climbs up it at the start. The tip of the blade is in her figure (`models/glowworm.ts`). The rest of the blade, down to the bottom edge, is its own layer (`render/blades-view.ts`): in the figure, a blade of 440 units made her tiny in the gallery, and on the setup screen the blade went across the whole screen.
- **The place:** the tips are at the height -60, just over the height where Seven flies (the bot flies at -140). Seven shoots her from below.
- **The lure:** in turn, one female flashes (every 4 seconds, the first after 6) and lures the 3 nearest males that circle no female yet. They leave the swarm in 1 second and circle around her for 7 seconds, on an oval of 240 by 168 units, low in the field: through the zone of Seven. Then they go back to the swarm. A dead female frees her males at once. The males blink, spit and find their rhythm as in the swarm. The female does not attack.
- **The sim** (`sim/glowworms.ts`, and `followLure()` and `lureFirefly()` in `sim/fireflies.ts`): each male has `lure`, `lureTicks`, the middle of its circle and `pull` (0 in the swarm, 1 on the circle). Its place is a smooth mix of its place in the swarm and its place on the circle. In the swarm, its head points as before. The bot keeps 90 units away from a male that is more than a third of its way to a female (`botKeep`).
- **The light:** the looks have a field `lantern` (the place and the light of a lantern on an enemy). `render/lanterns-view.ts` draws a glow for each enemy with a lantern: the males and the females. A female glows at about 0.55 all the time, and fully in her flash.
- **The numbers:** 32 hit points (four stones). The bot needs about 20 seconds with the "Kernspucker", 29 with the burning glass and the dandelion, and about 60 with the gas, and loses at most one spot. A player who stands still loses in about 16 seconds.

### The spider mother (built in version 20.0)

The user's idea (2026-11-30): a spider mother with an egg sac that bursts into a swarm of small, weak spiderlings. The user did not want a spider that holds Seven or keeps him on a thread: a loss of control. The choice "Spider Mothers" ("Spinnenmütter") has 3 mothers.

- **The real animal:** the female of the nursery web spider carries her egg sac in her jaws, and the young spiders come out of it together.
- **The carrier:** each mother hangs on a long thread (380 units) from a point over the top edge, and swings on it as a pendulum (0.55 radians to each side, one swing in 7 seconds). Her head points down along the thread. Her thread is her carrier: the field `carrier` of the looks gives it, and the web view draws it. The blades of the glowworms are the other carrier of this field.
- **The egg sac** (kind `eggsac`): she spins it 0.5 seconds after she is down. It hangs at her head, under her. It ripens in 6 seconds: it swells, and the eggs in it move. A ripe egg sac bursts (the registry field `fuseOver`): 10 spiderlings fly out to all sides. A player who shoots the egg sac before (24 hit points, three stones) stops the brood. As long as the mother lives, she spins a new egg sac 4 seconds after the old one is gone. When she dies, her egg sac falls slowly and ripens on.
- **The spiderlings** (kind `spiderling`): small, yellow, with a dark patch, as young garden spiders are. They spread out for 0.5 seconds, then they crawl at Seven and wobble to the sides. One stone kills one (6 hit points). A touch costs a spot. The gas is good against the swarm.
- **The sim** (`sim/mothers.ts`): the egg sacs and the spiderlings come during the game, with ids from `state.nextId`, as the wasps out of a nest. The three kinds share the wave group `mothers`.
- **The look:** the mother and the spiderling use the figure of the orb weaver in other colors (`models/mother.ts`, `models/spiderling.ts`; the spiderling at 0.42 of its size, with the fast legs of the run on the web). The egg sac is its own figure: a ball of white silk with loose threads and the shadows of the eggs (`models/eggsac.ts`, input `ripe`).
- **The numbers:** a mother has 160 hit points (20 stones). With 90 and 2 mothers, the bot shot them in 8 to 10 seconds, before the first egg sac was ripe. With 3 mothers of 160, the bot needs about 19 seconds with the "Kernspucker", 29 to 32 with the gas, 39 to 53 with the burning glass and 35 to 83 with the dandelion, and keeps all its spots. A player who stands still loses in about 22 seconds.

### The fire ant (built in version 21.0)

The user asked for stronger ants. Of three drafts (fire ants, leafcutter ants, army ants), the user took the fire ants first and the leafcutter ants next.

- **The real animal:** the fire ant is small and red, with a darker back part, and it stings. When one is hurt, it sends an alarm, and the others attack.
- **The play:** a block of 40, as the flying ants (`moveInBlock()` in `sim/ants.ts` takes the spit rate). Each one has 12 hit points (two stones; the flying ant has 8) and spits a little more often (one time in 24 seconds). When a fire ant dies, the fire ants within 150 units in the block (its neighbors) get angry for 4 seconds: they spit one time in 2.5 seconds, about ten times as often as a calm one. The draft said three times as often: in a test, that did not show in the block, so the anger is stronger. Ants on their way in do not get angry. A shot into the middle of the block makes a wave of anger. The player shoots the block from its edge. Each death makes the alarm, also a death in the gas: the gas kills many ants at once, but it makes a big wave.
- **The look:** the figure of the flying ant, smaller, bright orange-red, with a nearly black back part, two rings on it in the color of embers, and a stinger (`models/fireant.ts`). The first colors (a darker red, a dark brown back part) looked too much like the flying ant in the game. An angry fire ant trembles, its brows go down, its stinger comes out, and it blinks white (input `angry`). The player sees which ants spit fast now.
- **The numbers:** the bot needs 25 to 43 seconds (the flying ants: 18 to 31) and loses at most one spot. A player who stands still loses only after about 2.5 minutes: the calm ants spit seldom, and nobody makes them angry.

### The leafcutter ant (built in version 21.0)

- **The real animal:** the leafcutter ant cuts pieces of leaves and carries them high over its head.
- **The first build** gave each one a leaf in its jaws, in front of its body, as a shield. The user found that the shield was only more hit points, not a new kind of enemy, and the back part of the ant showed through the leaf. The user also wanted the leafcutter ant to look different from the flying ant at first sight.
- **The play now:** a block of 32 in 4 rows of 8, as the flying ants. One stone kills one (8 hit points), and each one spits as the flying ant. At its place, each one cuts a piece of a leaf about one time in 6 seconds and lets it fall. The leaves sail down in a zigzag (75 units per second, 55 to each side): a moving curtain between Seven and the block. A leaf catches the stones until it took 24 damage (three stones), and the beam stops at it and burns it twice as fast. The gas and the seeds of the dandelion go through the leaves, and a chestnut rocket tears all leaves in its circle. The leaves do Seven no harm. The player looks for the gaps or changes the weapon.
- **The sim** (`sim/leafcutters.ts`): the leaves are not enemies (they do not count for the win): they are in `state.leaves`, as the drops. `moveLeaves()` moves them in `step()`. `catchInLeaf()` takes a stone (after the webs, in `seedHits()`), `leafInBeam()` and `burnLeaf()` stop and burn the beam in `beamHits()`, and `tearLeaves()` tears them in the burst of a rocket.
- **The look:** golden brown (the flying ant is rust red), a wide head with two lobes and short spines, spines on the middle part, and a green leaf high over the head as a sail (`models/leafcutter.ts`). The falling leaves are one mesh of instances with a painted texture, in front of the figures and behind the enemy shots (`render/leaves-view.ts`). They turn and tip over as they fall, and a leaf that took hits is smaller. The first texture had no color space: the leaves looked pale.
- **The numbers:** the bot needs 14 to 15 seconds with the dandelion (its seeds go through the leaves), 17 to 22 with the "Kernspucker" and the burning glass, and about 29 with the gas, and loses no spot. A player who stands still does not lose in 2.5 minutes.

### The mortar beetle (built in version 22.0)

- **The play:** a row of 4, as the bombardiers: they float, turn their backs to Seven and aim in the same way (`moveRowBeetle()`, `addRowBeetles()` and `startRowShots()` in `sim/bombardiers.ts`). Its shot is a hot bubble that flies high, straight to the place where Seven was when it shot, in 1.4 seconds. It hurts nobody in its flight. A thin pink ring on the ground marks its target, and it gets stronger and smaller as the bubble comes down. There, the bubble bursts into a ring of 8 drops (250 units per second). The player gets out of the ring in time. Each beetle shoots about once in 4.4 seconds, in turn.
- **The sim** (`sim/mortars.ts`): the bubbles are in `state.shells`, as the drops: they are no enemies. `moveShells()` moves them in `step()`. The bot keeps out of the ring of each bubble, as out of a stink cloud.
- **The look:** the figure of the bombardier with olive covers, rust ribs and a dark red head, and a wide iron barrel at the tip of its back part that jumps back at the bang (`models/mortar.ts`). The bubbles and the rings are in `render/shells-view.ts`: the bubble is hot pink, as all enemy shots, and larger in the middle of its flight.
- **The numbers:** 56 hit points (the bombardier has 48). The bot needs 14 to 15 seconds (against the bombardiers: 7 to 12) and loses up to 2 spots. A player who stands still loses in about 17 seconds.

### The choice of the enemies (built in version 6.0, larger in 7.0, 8.0 and 9.0)

- For the demo, the setup screen has a choice: "Ants" (the block of 40), "Mosquitoes" (4 squads, 16 mosquitoes), "Caterpillars" (14, one after the other), "Earwigs" (6, 3 at each edge), "Rhino Beetles" (3 in a row; German "Nashornkäfer"), "Bombardiers" (4 in a row; German "Bombardierkäfer"), "Stink Bugs" (4; German "Stinkwanzen"), "Wasps" (one nest and 4 wasps; German "Wespen"), "Orb Weavers" (2 weavers with their webs and 12 ants behind them; German "Kreuzspinnen") and "All" (30 ants in 3 rows, 2 squads of mosquitoes over the block, 8 caterpillars, 2 earwigs and 1 beetle under the block, 2 bombardiers high over the squads). Version 6.0 had "Both" in place of "All". Since 16.0, each variant is an item next to its model kind: "Carpenter Ants" (16; "Rossameisen"), "Rose Chafers" (7; "Rosenkäfer") and "Hornets" (4; "Hornissen"). Since 17.0, "Processionaries" (2 chains of 14; "Prozessionsspinner") follows "Caterpillars". Since 18.0, "Fireflies" (16; "Glühwürmchen") follows "Mosquitoes": 15 items in 3 rows of 5. Since 19.0, "Malaria Mosquitoes" (16; "Malariamücken") follows "Mosquitoes", "Peacock Larvae" (12; "Pfauenraupen") follows "Caterpillars", and "Wasp Spiders" (2 spiders with 12 ants; "Wespenspinnen") follows "Orb Weavers": 18 items. With 4 rows of 5, the panel was 43 pixels too high for a window of 1280 × 720, and in 6 columns, some names were too long. Since 21.0, "Fire Ants" (40; "Feuerameisen") and "Leafcutter Ants" (32; "Blattschneiderameisen") follow "Carpenter Ants": 22 items. Since 22.0, "Mortar Beetles" (4; "Mörserkäfer") follows "Bombardiers": 23 items. Since 20.0, the enemies are a grid of icons only, 8 in a row (`iconsOnly` of `MenuChoice`): up to 24 items fit in 3 rows. The user wants the demo to show all enemies to try them out. The name of the chosen item shows next to the label, and the name of the item under the mouse or under the keyboard while it is there. The big figures at the sides of the panel show the chosen enemies. A screen reader reads the name of each item. The names have their full length again. "All" stays the known mix without the variants: the variants are for the harder waves of the campaign, and "All" keeps its balance and its speed in software WebGL.
- A wave is data (`src/content/waves.ts`): one optional group for each kind of enemy in it, for example `{ ants: { ...FIRST_ANTS, rows: 3 }, mosquitoes: { squads: 2, top: 395 }, beetles: { count: 1, top: 0 } }`. A kind that is not in the wave has no group. The ants have a block (columns, rows, distances, sway, entry times), the mosquitoes a number of squads and a height, the caterpillars a number. The other kinds have a number and a height. The nests and the wasps share one group (`wasps`), because a wasp needs its nest. The type of each group is next to the numbers of its kind in `src/content/enemies.ts`. `GROUP_OF` in `waves.ts` gives the group of each kind. Each kind reads only its own group: `enemies.ts` gives it to `add`, `move` and `startAttacks` of the kind, and calls them only when the wave has the group. Thus a wave with several kinds, as in the campaign, is short to write. `WAVES` has the wave for each choice. Up to version 15.0, a wave was one flat object with fields for all kinds, and a wave of one kind set the other kinds to 0.
- The setup screen shows the chosen enemies: one big figure at each side of its panel (2.5 times the size in the game). With "All", the figures are smaller (1.8 times the size), in rows at both sides: the ant, the caterpillar and the beetle at the left, the mosquito, the earwig and the bombardier at the right. The figures look at Seven. When the player chooses other enemies, the new figures pop in. The user asked to see the enemies already in the menu.
- The choice stays for the next games until the player changes it on the setup screen. The address option `?enemies=mosquitoes` sets it at the start. `?rows=1` makes only the block of ants smaller.
- Ants fly because winged ants are real. Their attack is formic acid, which is real too.

## 10. Bosses and 11. Progression

### Pollen (built in version 2.0)

The user asked for something that enemies drop and that the player collects: not each enemy, and the drops can hop.

- **What:** golden grains of pollen. All enemies of the game live in the same garden, and nearly all of them feed at flowers. A grain is a round golden ball, and an enemy shot is a long pink drop: the player does not confuse them. Gold shows well on the green garden.
- **How often:** about each fourth dead enemy drops pollen.
- **Clumps** (the user's wish): one grain is one point. Sometimes the pollen comes as a clump of 2, 3 or 4 grains. The shares are 60 %, 25 %, 10 % and 5 %.
- **Motion:** a clump pops up a little, falls, and hops at the bottom edge, each time less high. At the third contact it lies still, blinks for 1.2 seconds and goes away. Thus the player has a second chance, and must go down, away from the enemies, to get it.
- **Magnet:** nearer than 110 units to Seven, a clump flies to him. The player does not have to hit it exactly.
- **Score:** the display at the top left shows the grains that Seven collected. The screens "won" and "lost" show the score too.
- The numbers are in `LOOT` in `src/content/tuning.ts`, and the logic is in `src/sim/loot.ts`.
- **Rejected:** aphids (ladybugs eat them, and ants keep them, but they are green as the garden), and drops of honeydew (too similar to the drops that the ants spit).

### Weapon capsules and the fire power (built in version 3.0)

- **What:** a dead enemy sometimes drops a blue capsule that glows. Blue is the color of the capsule only. Seven collects it, and the fire power of both weapons goes up one level.
- **Look:** since version 9.0, the capsule is a blue dewdrop with a white arrow up in it, 1.5 times the size of its hit area. It fits the garden, and the arrow says "stronger". The user did not like the first look, a blue pill with a white band. A soft blue glow lies behind it and fades smoothly to its edge (the same glow texture as the enemy drops, `render/glow-texture.ts`). It pulses slowly, about once per second (the user's wish): the drop breathes by 3 %, the glow by 6 % in size and by 20 % in light. The first halos were four hard circles, too large and too bright, and their pulse was too aggressive for the user.
- **How often:** about each tenth dead enemy, and for sure after 9 dead enemies with no capsule. Thus one wave gives four to six capsules, and the player reaches the double shot of level 4 in the demo.
- **Motion:** a capsule sinks slowly straight down and does not hop. Thus it differs from pollen. The magnet of the pollen works for it too.
- **A hit** costs Seven one spot, but no level. From version 3.0 to 8.0, a hit also cost one level. The user did not want that: since version 9.0, Seven keeps his fire power for the whole game.
- **At level 10,** a capsule gives 5 points.
- A new game starts at level 1 again.
- **Changed from the first plan:** there, a capsule of another color changed the weapon. The user changes the weapon with the keys, thus a capsule only adds a level, and the level is the same for both weapons.

How the player sees the fire power (the user's questions):

- **On Seven:** the "Kernspucker" has one barrel for each stone of a shot: one at first, two from level 4, three from level 7, four at level 10. The spray head of the gas gets wider with each level.
- **In the cockpit:** the level as a big number, and one slanted stripe for each level.
- **At the moment of the new level:** big blue words in the middle of the field, "Stufe 4" and what the level gives ("Doppelschuss", "Dreifachschuss", "Vierfachschuss", "Stärkere Kerne" or the number of gas streams), and blue sparks around Seven.- **The stones** get 4 % larger with each level, in the picture and in the hit area: at level 10 they are a third larger. More would make four stones side by side look like a wall.

### Later

Not in the prototype. The rules follow the reference game. The numbers come when we build these parts:

- A boss has a bar for its hit points and attack patterns in several phases.
- A hit costs one spot and levels of the fire power.
- A capsule of another color changes the weapon. A capsule of the same color adds a level. (The first plan was that a grain of pollen adds a level too. Now pollen is the score.)
- Later, the pollen also fills the special attack.
- Ten waves make a chapter. A boss ends the chapter. Then a rating shows score, hit rate, loot and rank.
- All numbers of the balance are in one file, `content/tuning.ts`.

## 12. Displays and menus

- The displays during the game are HTML and SVG on top of the picture. They give sharp text and shapes at each size.
- **The cockpit** at the bottom left (the user asked for a display that is "much cooler", and gave the design to us). It has four instruments in place of bars and dots:
  - A small ladybug with pilot goggles, seen from above. Its spots are the lives: a lost spot is only a pale mark, in the same order as on the figure. With two spots or fewer, it pulses.
  - The gauge of the weapon that Seven carries. For the gas, a round pressure gauge with a needle and a red zone, as on a real gas bottle: red and pulsing while the tank is locked (until 11.0 also with the word "EMPTY"). For the "Kernspucker", the drum of a revolver from the front with one chamber per stone: it turns one chamber with each shot, and it spins while it fills again. Under the gauge are the weapons with their keys, the carried one bright.
  - The charges of the special weapon: 3 small icons (a chestnut or a ball of silk), a used charge is a pale outline, and the key: our own small mouse, with its right button lit in orange, and "/ F" (the first mouse icon of lucide was too thin to read) (the first build showed "RMB", and the user did not know it). See "The special weapons" in section 8.
  - The level of the fire power: a big number and ten slanted stripes, as on a uniform. With the "Kernspucker", the stripes of the levels 4, 7 and 10 are taller: these levels add a stone to each shot.
- **The score** at the top left: a golden grain and the number, which pops when it changes.
- The gauges are our own SVG pictures, as a chart is. `packages/ui` has a progress bar, but no gauge with a needle and no drum.
- React draws them. They change only when a value changes, not at each picture.
- The player also sees the spots on the back of Seven.
- Screens: the menus (see below), a pause, and "won" and "lost" with the buttons "Play again" and "Main menu". The Enter key does the same as the main button of a screen.
- One button in the top right corner of the field: the full screen. It is on all screens of the menus, not during the game, because the browser keeps the mouse pointer then.

### The menus (built in version 11.0)

The user asked for a clean title and for a setup before each game, with room for more kinds of enemies and a later choice of the difficulty.

- **Title:** only the name of the game in front of the scene, Seven at the bottom, and two buttons: "Start" and "Settings" ("Einstellungen"). The line "Seven spots. Zero mercy." and the choices are not on the title any more. Enter does the same as "Start".
- **Setup** ("Choose your fight", "Wähle deinen Kampf"), after "Start": one panel in the middle with the location (4 items), the primary weapon (2 items since 13.0, 3 since 15.0) and the special weapon (2 items) side by side in one row, the enemies (a grid of 4 columns since 13.0, of 5 columns since the icons in 15.0) and the big button "Fight!" ("Los!") with the controls under it. The chosen enemies stand at both sides of the panel, the chosen weapons turn under it, and the scene is behind it. A new kind of enemy adds one item to the grid, so the panel grows by a row, not in width. The difficulty will be one more choice in this panel. Enter does the same as "Fight!".
- **Mouse marks** (since 15.0, the user's wish): our own small mouse marks the fire key. On the setup screen, the label "Weapon" has a mouse with the left button lit, and "Special" one with the right button lit. A thin orange line between the two choices shows which items belong to which label (the user found the groups hard to tell apart). In the cockpit, a mouse with the left button lit stands before the keys of the weapons, and the right one by the charges of the special.
- **Icons on the setup screen** (since 15.0): each item has its own small icon, drawn by hand as SVG in the style of the cockpit icons (filled shapes, the dark outline `#1a0d10`, the colors of the figures, the head at the top). The locations are round badges (a daisy in the grass, a lily pad with a pink lily, a sunflower head, the moon with a firefly). The weapons show the burning glass, the drum with its cherry stones and the dandelion clock. The specials use the same pictures as the charges in the cockpit (`SPECIAL_ICONS` in `src/ui/weapon-icons.tsx`). "All" shows a small group of an ant, a wasp and a beetle. The icons are in `src/ui/scene-icons.tsx`, `weapon-icons.tsx` and `enemy-icons.tsx`, and `MenuChoice` shows them (prop `icons`). An icon is only a picture: the name stays the name of the item for a screen reader.
- **Layout with the icons:** the location icon is in the line, left of the name. The weapons, the specials and the enemies have the icon over a smaller name (`iconsAbove`). The enemies are a grid of 5 columns, so that "Bombardierkäfer" fits: 2 rows up to 15.0, 3 rows since the variants of 16.0 (14 items). For 3 rows, the enemy grid is compact (`compact` in `MenuChoice`): a smaller icon over a smaller name, with less room around it. The setup has smaller gaps than the other menus. Thus the panel fits without a scrollbar, also in German, at 1280×720 and in a narrow window. The line with the controls stays visible under "Fight!" from a field of 600 pixels on. In a narrower field, the browser makes its text at least 6 pixels high, it cannot be read, and the panel does not fit with it: there it is hidden (a container query on the field). The line must stay one line: Linux has no Impact and draws all menu text with a wider font. The first German line of 16.0 ("Mausrad, 1 oder 2") wrapped there, and the panel got a scrollbar in the CI. Thus the German line is short ("Rad, 1, 2"). To check this on a Mac, give all text the wide font Verdana in the browser.
- **Settings**, after "Settings": the language ("English" and "Deutsch", each name in its own language), the color of Seven (since 15.0, see below) and the extras: the button "Figures" to the gallery. Nothing is saved yet except the language, which the browser keeps.
- **The color of Seven** (built in version 15.0, the user's wish after a photo of ladybugs): "Ladybug" ("Marienkäfer") has 6 items in a grid of 3 columns. Red, yellow and orange have black spots. The other 3 are inverted: a black back with red, yellow or orange spots. Each item has a small ladybug as its icon (`src/ui/seven-color-icons.tsx`), with a light outline, so that the black ones show on the dark panel. The color changes only the wing covers, the plate between them and the spots (`SHELL_COLORS` in `src/content/seven-colors.ts`, `SEVEN_FIGURES` in `src/models/seven.ts`). The names of the parts stay the same: the motions and the lost spots work as before. Seven in the game, the small ladybug in the cockpit and Seven in the gallery all have the chosen color. A lost spot in the cockpit is a pale mark in the color of the back. The browser does not keep the color: `AGENTS.md` allows only the language and the AI settings in the browser. After a reload, Seven is red again. The color can go into the save file when the game saves (topic 13).
- **The logo on the title** (built in version 17.1): the user found the old title (Impact letters in the colors of fire) not fitting, and chose one of seven drafts. The name is "BUGFIGHT" as round letters with the glossy lacquer of a ladybug shell: black spots, a dark outline with a side below, a soft shadow, a white reflection at the top left of each letter, and two antennae on the "B". A light filter of SVG (`feSpecularLighting`) makes the letters round. The letters have the color of Seven: red, yellow or orange with black spots, or black with red, yellow or orange spots. Thus a change of the color in the settings changes the title too. The logo is one SVG (`src/ui/title-logo.tsx`), and the heading around it keeps "Bugfight" as text for screen readers. No font loads: the letter shapes come from the font Luckiest Guy (Astigmatic, Apache 2.0 licence) and are stored as SVG paths in `src/ui/title-letters.ts`, with the places of the spots. The spots were placed once by a script (random places inside the letter, with the full circle inside and not near another spot); do not edit this file by hand. Thus the logo looks the same on each computer. The other screens keep the Impact letters.
- Each menu screen has "← Back" at the top left, and the Esc key does the same. The panels share one look (`MENU_PANEL`, `MENU_LABEL` and `MENU_ITEM` in `src/ui/choice-style.ts`, the frame in `src/ui/menu-screen.tsx` and the choice in `src/ui/menu-choice.tsx`).

### Languages (built in version 5.0)

- The user asked for English and German, with a switch in the menu and English as the default. Since 11.0 the switch is in the settings.
- All texts of the game are in `src/ui/texts.ts`: one object for each language with the same keys. TypeScript makes sure that German has each text that English has. A text with a number is a function, for example `lives(spots, all)`.
- The components get the texts with `useTexts()` (a React context). A component alone, as in a unit test, gets English.
- `@pocket-apps/core/language` keeps the choice in the browser, as the theme. Thus the game starts in the language of the last game. Without storage, it starts in English.
- The game area has the attribute `lang` of the language. The header of the page around it ("Alle Apps", "Installieren", the theme switch) stays German, as in all apps. In full screen, the player sees only the game.
- The English words keep the tone of the game: "Seven spots. All gone.", "Victory", "Game Over" and "Fight!".
- Not translated: the name of the app in the launcher and its short text. They are German, as the launcher is.

### The gallery of the figures (built in version 11.0)

The user asked for a menu item that shows the models in 3D with their motions, "like the model viewer of the prototype, only fitting better". The prototype branch has a model viewer (`viewer.html`) for the work on the figures. The gallery brings this into the game, in its look.

- **The way in:** the button "Figures" ("Figuren") in the settings (on the title in the first build). The screen `figures` of the flow (`src/game/flow.ts`); "← Back" at the top left or the Esc key goes back to the settings.
- **The picture:** one figure stands big at the left of the field (it fills about 560 field units), in front of the moving scene. Seven and the enemies of the title are hidden. A motion repeats. A short motion (a shot, a hit, a death) plays again after a rest of 0.7 second in the base motion. The bombardier shows its head first, as on the title. A holder group around the figure has the place, the size and the turn of the gallery. Thus the motions keep the pose of the root part (the barrel roll of Seven, the spin of a death). `src/render/gallery-view.ts`.
- **The panel at the right:** the 12 figures (Seven, the mechanic and the 10 enemies), the name and one or two sentences about what the figure does, its motions as buttons, the speed (0.25×, 0.5×, 1×; 0.5× at the start, as in the prototype), and "Front view". The names of the figures and of the motions are in `src/ui/texts.ts`, in English and German.
- **Turn:** a drag with the mouse on the free area turns the figure: to the sides without a limit, up and down at most 1.3 radians, so that it never stands on its head. "Front view" turns it back. A new figure starts in the front view.
- **The state** is pure logic in `src/game/gallery.ts` (figure, motion, speed, turn). The sim does not run, and the gallery does not change the next game.

### The mechanic (built in version 11.1)

The user wants an iconic figure that repairs Seven and builds his weapons. After a talk about insects that fit a mechanic, the user chose a jumping spider: she makes silk, and silk becomes armor and binds weapons. She has no role in the game yet. Only the gallery shows her. Her role (for example a workshop between waves) is open.

- **Look:** a black, furry jumping spider with white spots on her back body, big front eyes with a ring of tan hair and white brows, and teal mouth parts with a metal shine. Teal is her color, against the red of Seven. `src/models/spider.ts`.
- **Her three marks**, so that the player knows her from her outline: welding goggles that are pushed up on her head, a sewing needle with a long eye and a thread, and a teal belt with four spools of silk (each color is another kind of silk) and a carabiner with a safety thread. Small details: teal rolled-up sleeves on the four front legs, orange work gloves on the feelers, and a pencil under the strap of the goggles.
- **The view:** she stands upright and shows her face, as the ant does: +y is up, +z is to the camera. All eight legs start under her front body, so that no leg goes through the head or the eyes. The user saw this in the first draft. Check it after a change of a leg.
- **Motions:** "Ready" (she breathes and moves her feelers), "Wave" (her greeting with the left front leg), "Sew" (the goggles come down, three stitches with the needle, the goggles go up), "Jump" (she crouches, jumps and lands soft).
- **Size:** the needle is about as long as she is. The first needle was twice as long, and the user found it much too big. The safety thread is short, because the gallery fits the whole figure into its picture.

### The mentor (built in version 20.1)

The user wants an iconic old and wise figure, a "graybeard". I proposed an old dragonfly ace. The user chose a scarab (a dung beetle): it finds its way by the Milky Way, and in old Egypt it was the sun god Khepri. The mantis, the stag beetle and the moth were not options: they are ideas for bosses. He has no role in the game yet. Only the gallery shows him. His name is open: "Scarab" and "Skarabäus" for now ("Khepri" and "Old Khep" are ideas).

- **Look:** an upright old beetle that stoops a little forward. His shell is a matte, worn black, with grooves on the wing covers and two crossed scars on the neck shield. Old gold is his color, against the red of Seven and the teal of the mechanic. `src/models/scarab.ts`.
- **His marks:** a crown of six gold teeth with a gold band (the shovel of the head of a real scarab, as the rays of the sun), a gold collar that dips at the front as a chain, a white beard with a drooping moustache, white bushy brows, and amber eyes under heavy lids. His front legs are free, as arms: broad, with rakes at the edge, as the digging legs of a dung beetle. At rest, his hands are folded in front of his belly.
- **The view:** as the mechanic: +y is up, +z is to the camera. The legs and the arms have no turn at rest: each segment points from its joint to the next one. Thus the feet stand exactly on the ground, and a pose turns a leg around the axes of the body.
- **Motions:** "Ready" (slow breath, slow blinks, the feelers twitch), "Read the stars" (he looks up, opens the clubs of his feelers and turns once on the spot with small steps, as a real dung beetle does), "Advise" (he raises a front leg as an old teacher and speaks), "Laugh" (his shoulders shake, his eyes close to slits).
- **No ball yet:** a real dung beetle rolls a ball. I proposed a ball of earth with stars carved in it. The user said: first without the ball.

## 13. Saving

Not in the prototype. For the app:

- An app of this repository keeps its data in one JSON file, the data file, in a folder that the user picks.
- The game saves after each wave: chapter, wave, score, spots, weapon, level, special attacks. The start screen then offers "Weiter". The user asked for this.
- The data file also keeps the best score and the best rank.
- A save runs beside the game. The game does not wait for it.

## 14. Tests and tools

A game is hard to test by hand, because each try is different. Thus the sim can replay a game exactly, and the tools use this.

Tests:

- **Unit tests** (Vitest) for the sim and the animators, from the first day. Example: "a puff that touches an ant hurts it".
- **Scenario tests:** the test runs the sim for some thousand ticks with a written input and checks the result. Examples: "a player that does nothing loses", "the same seed and input give the same state".
- **A bot:** a simple written player that avoids shots and aims (`src/sim/bot.ts`). Each wave must be possible for the bot, and impossible for a player that does nothing. The tests play the wave with 5 seeds. The address `?bot` lets the bot play in the browser, and the frames tool uses the bot for its pictures of a fight.
- **Replays:** the game can record the inputs of a game. A bug report is then a seed and an input list, and the bug shows again each time.

Tools:

- **Debug panel** (key F1 or #): no damage for Seven, show the hit areas, time factor from 0.1 to 4, single tick in the pause (the Esc key pauses), level of the weapon, refill the charges of the special weapon, counters for pictures per second and objects. The choice of a wave comes with the second wave.
- **Model viewer** (`viewer.html`): one figure, large, turnable, with a button for each motion. Here the user judges look and motion.
- **Frames tool** (`tools/frames.mjs`): opens the game or the viewer in a browser without a window at an exact tick and saves a picture. With it, Claude Code looks at its own work before it shows something.

## How to run the game

| Command                      | What it does                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------- |
| `pnpm --filter bugfight dev` | Start the game on the dev server.                                                |
| `pnpm check`                 | Typecheck, lint, format check and unit tests of the repository.                  |
| `pnpm e2e`                   | Build all apps and run the browser tests. `e2e/bugfight.spec.ts` tests the game. |

Options in the address: `?debug` opens the debug panel, `?hit` shows the hit areas, `?level=5` sets the level of the fire power, `?weapon=spray` (or `lens`, `seeds`, `dandelion`) starts with that weapon, `?spots=1` sets the spots of Seven, `?rows=1` makes the block of ants smaller, `?enemies=mosquitoes` (or `ants`, `caterpillars`, `earwigs`, `beetles`, `bombardiers`, `stinkbugs`, `wasps`, `weavers`, `all`) chooses the enemies, `?scene=pond` (or `garden`, `sunflowers`, `autumn`, `greenhouse`, `cellar`, `antnest`, `night`) chooses the scene, `?special=silk` (or `rocket`) chooses the special weapon, `?bot` lets the bot play. `?hide_ui=true` shows only the location: no screens, menus or cockpit on top, and no figures, shots or effects in the picture (for screenshots of a location, the user's idea; `hideFigures` in `src/render/view.ts`).

The model viewer, the frames tool (`tools/frames.mjs`) and the balance tool (`tools/balance.ts`) are on the branch `prototype/bugfight`, in `prototypes/bugfight/`. Its `DESIGN.md` says how to run them.

## Build order of the prototype

The user looks at the result after each step.

| Step | Result                                                                                                                                       |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| P1   | Done. The project, the loop, the field, the camera, the blurred garden. A simple ladybug follows the mouse and leans into his flight.        |
| P2   | Done. The model viewer with Seven and the ant, with all motions of the prototype. The game shows the real Seven.                             |
| P3   | Done. Seven sprays gas. The tank pressure works. The displays show the spots and the tank. The debug panel sets the level of the fire power. |
| P4   | Done. The wave: ants fly in, make a formation, spit. Hits, spots, "won" and "lost". Also the second weapon, the "Kernspucker".               |
| P5   | Done. Effects: particles, glow, screen shake, hit stop, slow motion after the last enemy.                                                    |

The debug panel and the frames tool grow with each step.

## Open questions

- The capsules come too often for a game with many waves. The rate of today (about each seventh dead enemy) is for the demo with one wave: the player must reach the double shot of level 4 in it. With many waves, the player would be at level 10 after two waves. Lower the two numbers in `CAPSULE` in `src/content/tuning.ts` when more waves come: about one capsule per wave.
