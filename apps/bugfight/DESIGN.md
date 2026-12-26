# Bugfight: design

Bugfight is a shoot 'em up for the PC. A ladybug with the name Seven fights swarms of insects. The free play has no story: the user wanted the game simple. The campaign (since 31.0, see `CAMPAIGN.md`) has chapters, and later a mentor tells a story. The tone is that of an action film of the 1980s: much too cool, with a wink.

This document holds each design decision and its reason. We decide one topic after the other. We write code only for topics that have a decision.

- **Status:** version 78.0 of the app (2026-12-17). Two modes: the campaign (a tutorial and 5 chapters, each with a boss at its end; the plan and the details are in `CAMPAIGN.md`) and the free play (the player builds a round of up to 5 waves, or one boss alone, on the setup screen). Seven has three primary weapons (the burning glass, the "Kernspucker" and the dandelion), the gas (only in the free play) and six special weapons (the chestnut rocket, the silk bomb, the snowberries, the touch-me-not, the champagne cork and, since 78.0, the bark doll). In the campaign, the workshops sell upgrades, the ways of five forks of the "Kernspucker", special weapons and 16 talismans. Seven wears one talisman at the start, two from chapter 3 on and three from chapter 6 on, and each talisman comes in a fixed chapter (see "The talismans" in `CAMPAIGN.md`). Since 78.0, the free play has up to 3 talismans too (on the setup screen). The game has 16 bosses, eleven painted places, a save game in the data folder (optional, since 28.0), a sound for each event, music for each place and each boss, and English and German texts. This document keeps each decision in the order in which we made it. An old section can tell an old state: then the code and `CAMPAIGN.md` are right.
- **Repository:** pocket-apps is a monorepo of small web apps. Each app is in `apps/<name>` and builds into one HTML file. `AGENTS.md` in the repository root has the rules for apps. Two apps are examples in this document: `attraktor` (a 3D picture with three.js) and `trainingsbuch` (a workout log with animated figures).
- **Place:** the app is in `apps/bugfight/`. It began as a prototype in `prototypes/bugfight/` on the git branch `prototype/bugfight`. That branch is never merged into `main`. It keeps the tools that the app does not need: the model viewer, the frames tool and the balance tool (see topic 14). Use it as the workshop for new figures, then copy the files of a figure into the app.
- **Reference game:** the series Chicken Invaders gives the game feel. We use the rules of the genre (waves, free flight, growing fire power). We do not copy names, figures, pictures, sounds or wave layouts. All content of Bugfight is our own.

## Topics

| No. | Topic                 | Status                                        |
| --- | --------------------- | --------------------------------------------- |
| 1   | Scope                 | Decided                                       |
| 2   | Play field and camera | Decided                                       |
| 3   | Architecture          | Decided                                       |
| 4   | Look of the figures   | Accepted by the user in step P2               |
| 5   | Animation             | Accepted by the user in step P2               |
| 6   | Effects               | Built in step P5, accepted                    |
| 7   | Controls              | Built in step P1, accepted                    |
| 8   | Weapons and hits      | Built                                         |
| 9   | Enemies and waves     | Built                                         |
| 10  | Bosses                | Built: 16 bosses                              |
| 11  | Progression           | Built: pollen, drops, workshops (CAMPAIGN.md) |
| 12  | Displays and menus    | Built                                         |
| 13  | Saving                | Built (28.0)                                  |
| 14  | Tests and tools       | Built, but no replays of a recorded game yet  |

Parked: phones, play with more than one player, a second ship.

## The concept in short

- **Hero:** Seven, a seven-spot ladybug. His 7 spots are his 7 lives.
- **Enemies:** ants, wasps, mosquitoes, spiders, dung beetles, fireflies, locusts. Bosses: the queens of the wasps and of the ants, a giant spider, a mantis.
- **Weapons:** the spray is one weapon of many (the user said this in step P3). The first ideas are four kinds of gas. Later weapons can work in another way. "Zitronella-Nebel" is a wide cloud. "Grill-Rauch" is a wall of smoke that makes enemies slow. "Pfefferspray" is a narrow hard jet. "Knoblauch-Gas" makes clouds that stay.
- **Special attack:** the first idea was "Sky Swat", a giant fly swatter that clears the screen. The game has two special weapons now: the chestnut rocket and the silk bomb (see "The special weapons" in section 8). The player has only a few charges.
- **Structure:** chapters of levels, and a level has waves (the first plan was chapters of 10 waves). A boss ends each chapter. See `CAMPAIGN.md`.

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
- The style is a cartoon: toon shading with three steps of light, a dark outline around each figure (a second, larger copy of the shape that shows only its inner side), one light from the top left. At night, the lights are different: see "The lights of a scene". Since version 40.0, the figures also have a glint, cool shade and brush strokes: see "The painted look of the figures".
- The outline is a shader (`src/render/outline.ts`). It makes the copy larger after the shape has its final size. Thus the outline has the same width on a ball and on a flat disc. The outline breaks at a sharp edge: a cone gets no outline.
- Since 86.6, the enemies and Seven are drawn in a few batches (`src/render/figure-batch.ts`): one draw call for many parts with one kind of material. A new kind of material for a figure part gets its own draw call until the batch knows it. Since 86.10, a small ball or capsule in a batch gets a shape with fewer segments (`src/render/part-detail.ts`). See `PERFORMANCE.md`.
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

### The painted look of the figures (built in version 40.0)

The user compared Seven in the game with his design sheet (`prototypes/bugfight/art/`) and wanted more: the look of Rayman and Ori. The toon material of all figures (`src/render/toon.ts`) changes the toon shader of three.js with `onBeforeCompile`. No library does this: we patch the shader parts of three.js directly.

- **Glint:** each light makes a hard, white glint where the surface mirrors it to the eye, as on a lacquered shell. The field `shine` of a part sets it: 0 is matte, 1 is a lacquered shell. A matte stuff has a smaller and weaker glint. Without its own value, a part gets the shine of its figure (`ModelSpec.shine`, the stuff of the figure), else 0.3. The figures by their stuff: the rose chafer 0.9 (metallic), the scarab 0.7, the rhinoceros beetle, the bombardier and the mortar beetle 0.6, the earwig 0.5, the stink bug 0.45, the caterpillars, the glowworm and the spiders 0.12 to 0.15 (soft or hairy). A small detail with no outline (a spot) and a leaf are matte. Give the value 0 to matte stuff (paper, silk, bark) and to wide, flat parts: on them, a glint covers the whole part (the honey of the queen did this).
- **Cool shade:** the darker a step of light, the cooler its color. A red gets a deep crimson in the shade, not a brown. The light from all sides keeps its color: with a cool color there, cream and beige got grey.
- **Brush strokes:** a noise in the form of short, slanted strokes (7 by 1.6 field units) lies on the surface of each part. It frays the edge between light and shade and makes the color a little uneven. The strokes stay on the part when it moves and turns. When a parent part grows (the squash and stretch of Seven), they shift a little on the surface: at the size of the game, at most 1 to 2 pixels. Up close the figures look painted. At the size of the game the strokes are only a fine texture: they do not make noise.
- **Below white:** the glow effect (bloom) shines around all that is brighter than white. A glint must not glow. Thus the light on a surface stays just below white. A color that is too bright gets darker as a whole and keeps its hue: gold stays gold. Only the glint goes up to the limit itself, as a white that does not glow. The flash of a hit is added after this limit and still glows.
- **Outline:** 1.8 field units, not 1.4. The silhouette is clearer at the size of the game.
- **Tested and removed:** a rim light on the edges that look to the light. At the size of the game nobody saw it, and on wide, flat parts it covered the whole part.

Seven got a new form for this look:

- The wing covers are high domes, as the shell of a real ladybug. Only on a dome do the glint and the shade show a round form.
- The cherry stones in the drum are darker: the red of the back draws the eye, not the drum.
- Squash and stretch: Seven gets longer in the direction of a fast flight and thinner across it (10 % each at full speed). Only a flight along x or y stretches him: a size along x and y cannot stretch on a slant, so a slanted flight keeps his form. A shot makes him short and wide for a moment. At rest, he breathes a little.

**Seven as on his design sheet (version 76.0, the user, 2026-12-15).** The user gave a new design sheet of Seven: a front, a side and a back view, with closed and with open wing covers. The model follows it now (`models/seven.ts`). The key: Seven on the sheet stands, and in the game he lies on his belly. Thus "up" on the sheet is the front of the figure (+y), and his face and his belly look down (-z). The camera sees his back: the back view of the sheet is the view of the game.

- One dome: each wing cover is one half of a dome, 48 units wide, 54 long and 36 deep: an oval, as on the sheet (the user: a dome as long as wide looked perfectly round). A cover is a flat shell, not a half ball (the user): a red cap from the seam down to his side (the shape "shell", a part of a "half"), on a flat lower side in a dark red, 3.5 units deep. A full half ball went down under his belly, and an open cover looked like a deep bowl from the side. A cap with an open lower edge showed its outline there as a loose dark bow. The seam is straight, with a thin dark line. The dome is longer than wide, wider than his body, and goes down to his feet. Before, two round covers made a deep groove at the seam.
- The spots are ovals, longer than wide, at the places of the back view of the sheet: a small spot at the front near the edge, a big one near the seam in the middle, and a big one at the back near the edge (the user: the spots were in the wrong places). A free space lies between each two spots and between a spot and the edge of the cover: spots that touched looked wrong to the user. The spot in the middle lies on the seam at the front of the dome: each cover has one half of it, and the two halves go away together. The small red plate between the covers is gone.
- The head is big and round (32 units wide, as wide as 4/5 of his body) and sits low and to the front, under the front of the dome. The thorax is a short neck in his body, behind his head and his belly, with no glint: a neck that came out under his chin looked like a ruff of light rolls (also to the reviewer).
- The goggles sit on a closed leather band around his head: high on his forehead at the front, low at the back of his head. The band holds them, and each goggle touches the band. A short brass bridge joins the two goggles. In the second try, the band was an arc from goggle to goggle, and the goggles hung free in the air: the user saw that they would not hold. Each goggle has a dark rim behind the brass ring in place of its own outline: in the hole of the ring, the inner side of the outline was in front of the glass and looked like a closed eye. The glass has one flat color and two white streaks of light.
- The cream cheeks with a lilac shade at their lower edge sit at the sides of his face, in the outline of the head (at its edge, they looked like ear muffs).
- The face is back: eyes under heavy lids, the pupils look to his left, his right brow is low and slants down to the middle, his left brow is up in a bow, a short furrow between them, and a wide, crooked smile with a dimple. The points of each line are measured on the sheet. A line is a chain of short tubes, each on the surface of the head at its own middle, with a dot at each joint: one long tube sank into the round head and looked broken. The lines have one flat color, as ink. The face is on the lower side of his head. Seen from above, the camera does not see it. Version 40.0 tested a face on the front of the head two times: from above it was upside down, and at the size of the game the eyes were white noise. On the lower side, neither happens. The gallery shows the face upright: a turn to the side by a half turn shows his front, as the front view of the sheet.
- Long, thin, bent antennas with no balls at their tips (three segments, 18 units). The tips bend out.
- Long, thin legs with a thigh and a shin. The front legs are arms akimbo: they come out under his head, the elbows stand out at his sides, and the fists are on his hips (the user: in the second try, the arms came out at the wrong place). The middle legs hang at his sides. The hind legs end in long, flat feet that point to the outside. From above, only the hind legs and their feet show behind the dome.
- Two leather straps with brass buckles make an X on his chest (the newer sheet of the user): each strap goes from a shoulder down to the other hip, and the two cross on his belly. Each strap is a ring of short tubes around his body. Its plane is nearly along the view of the front: thus the strap is a line from the front and goes around his side, under the covers. A small tilt makes it hang in a bow over his round belly. A ring through the middle of the belly showed loops at his sides. The straps stop at his sides: over his back, between the open covers, they made a brown cross that the camera saw.
- Seven is round and deep, as on the sheet: his belly is 41 units wide, 38 long and 32 deep: an oval too, not a ball. From above, this changes nothing; in the gallery and from the side, he is no longer thin.
- The belly is round and dark gray, with no plate. Three thin dark lines go across it in bows: the segments of his body (the user painted them on the sheet). Each line is a ring of short tubes on the belly, as the straps. Before, a lighter middle (a smaller egg in the belly) looked like a plate, and the user did not want it. Four thin dark rings are the segments of his back: they go over his back and down his sides (the user showed them on the sheet). A ring is a thin disc across the body that stands a little out of it. The camera sees them on his back between the open covers.
- Open wing covers open nearly flat, and only so far that the drum on his back is just free (lift 0.15, out 0.5 radians, no roll; the user). Covers far to the side were large in the game and got in the way. Covers that stood up showed their inner side to the camera. Steep covers in a V, as on a photo from the front, hid the drum. A flare of the covers (a trick, the win, the spray) lifts them more than it spreads them.
- Each cover is a hollow shell: a smaller half dome in it, 1.2 units smaller, shows only its inner side (`inside` of a part: three.js draws the back of the surface with the light of a hollow). Before, a flat disc in a darker red closed the half dome, and it looked like a dark stain (the user). Without both, an open cover showed the dark outline in it, as a hole. The inner halves of the spots are in the space between the two domes: from the hollow, they do not show.
- The thin wings are longer than his body (50 units), with five brown veins. In flight they come out low at his sides under the open covers and point back and out, behind the covers (1 radian), as on the picture of the user. Their tips are a little up: tips that hung down went through his fists. A root higher or nearer to the middle put the wing through the open cover. A closed wing has the size 0: a small wing at rest showed at his shoulders.
- `src/render/seven-shape.test.ts` measures in all open motions that no wing goes into an open cover and that no arm goes into a wing, and that the strap and the goggles stay out of his eyes. The user saw these faults in pictures; a picture shows them only from some sides.
- The colors of the sheet, measured on it: a deeper red (#c62a22, before #e0241b), a soft charcoal for the head, the neck and the legs (#3a3939, before the blue black #1b1b22), a dark gray belly (#383735) with darker lines (#222120), and a darker black for the spots (#1c1b1f). With a darker charcoal, the face was black on black. The red bits of a lost spot have the new colors too.
- No glint on the head, the neck, the belly, the legs and the antennas: on these round, dark parts, the glint looked like a white spot. The wing covers have a small, weak glint (shine 0.1): the full glint was a hard white spot, and on the sheet the light on the shell is soft.
- In flight, his head is a little higher than his feet (0.3 radians; the user's idea). The goggles sit high on the top of his head, and their glasses look to the front and up: with the tilt, the camera sees them. Sitting, he lies flat.
- The weapons in front of him (the barrel, the nozzle, the burning glass and the dandelion clock) start under his head, 5 units under its middle, and come out of the front of his head. The barrel ends where the shots start (`MUZZLE_Y`). On the bigger head, the barrel lay on top of his head, as a chimney.
- The gallery shows Seven with the weapon of a new game, the drum of the "Kernspucker", and with the tank in the motions of the gas. Before, it showed the burning glass (the user: not his weapon at the start).

**How the third try was made.** The second try was made by eye and the user rejected it. The third try compares each step with the sheet: a page renders Seven straight from the front, the side and the back, at the scale of the sheet, and puts his outline over the sheet. The parts were measured on a grid over the sheet, one part at a time: first the proportions, then the goggles, the legs, the belly, the face and the straps. The overlap of the outlines with the sheet went from 0.74 to 0.80 (front) and from 0.65 to 0.82 (side). Then a fresh reviewer with no context compared the pictures with the sheet.

**Two looks (76.0, the user, 2026-12-16).** The player chooses the look of Seven in the settings ("Seven's look", German "Aussehen von Seven"): "New" (the default) or "Classic", his look before 76.0 (`models/seven-classic.ts`, kept as it was). The save game keeps the choice (`sevenLook`, schema version 15). Only the picture changes: both looks fly, shoot and get hit in the same way. `sevenFigure(look, color)` in `models/seven-looks.ts` gives the figure. To keep the work small, both looks share the names of the parts that the game and the views use (the weapons, the tops of the barrel, the acorn cap) and the names of the motions: a new thing on Seven, for example an upgrade that shows on him, goes on both looks at the same name. Only its place differs. `models/seven-looks.test.ts` checks the names. The shape tests (`render/seven-shape.test.ts`) check only the new look. The classic look is the look of 40.0: round wing covers (12.5 by 19.5 units) with big spots, white patches at the front corners of the back plate, the hinges of the covers a little back, big goggles in front of a small head with no face, the feed tube from the drum to the barrel, and its own red (#e0241b) and black (#1b1b22) in each color.

**Measured:** in software WebGL (SwiftShader), the title and a fight have the same pictures per second as before.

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
| Hit stop          | The loop holds the sim for 80 milliseconds after a hit of Seven, for 160 milliseconds after his death, and for 250 milliseconds after the death of a boss.                                                                               |
| Slow motion       | The time factor of the loop.                                                                                                                                                                                                             |
| Cinema bars, text | Later, with the bosses. They are HTML on top of the picture, not WebGL.                                                                                                                                                                  |
| Background        | A painted scene from above in four layers that move down at different speeds: a garden, a pond, a sunflower field, an autumn garden, a greenhouse, a vaulted cellar, an ant nest or the garden at night. See "The painted garden" below. |

How the effects are built (step P5):

- `src/render/effects.ts` turns the events of the sim into bursts of particles and into the trauma of the screen shake. The events of a boss or of a hazard have their own file (`*-effects.ts`): add a new one to `GROUPS` in `src/render/group-effects.ts`.
- The glow: the stage draws into a picture that keeps colors brighter than white. Only these colors glow. A color gets brighter than white with the factor `GLOW` of `src/render/stage.ts`. The sparks and the core of an enemy shot use it. The white flash of a hit adds white light to the color of the figure, which makes it brighter than white too. Thus the eyes of an ant and other white parts do not glow.
- The hit stop is only for a hit of Seven (0.08 second), for his death (0.16 second) and for the death of a boss (0.25 second). A stop for each dead ant would make the game jerk, because the gas kills many ants in a short time.
- Slow motion: after the last enemy, the game runs at about one eighth of its speed for 0.9 second and returns to the normal speed in 0.9 second more. The first version (a quarter of the speed, back to normal in one second) was nearly not visible for the user. After the death of a boss, the slow motion starts at its blast.
- **Painted particles** (since version 41.3): the particles have the painted look of the figures (`ParticleLook` in `src/render/particles.ts`). A spark is a stroke of light, long in the direction of its flight, with a thick head and a thin tail. A chip (splinters, armor, leaves, paper, silk) is a solid piece with a ragged edge, two tones of light and a dark outline, and it turns as it flies. A puff (steam, smoke, stink, dust) is a soft cloud with a ragged edge that grows while it fades. A star with eight spikes pops up for a moment at the death of an enemy. Pollen stays a round dot. It jumps far at the death of an enemy: up at 360 to 720 units per second (each clump at its own speed), up to 340 to a side, off the top edge and the side edges, and it hops 4 times at the bottom edge (the user wanted it harder to collect, with more chance, 2026-12-10; first 220 up and 80 to a side, 3 hops). The chance of its jump comes from its own generator of random numbers (`lootDice`): the fights stay as they were. The bot does not chase the pollen: it collects about half of what it collected before. Also the pollen that an enemy always drops (the young queen, the honeypot ant) flies to a side. A burst can set its `look`. Without it, `particleLookOf()` chooses: what rises is a puff, what glows in all its colors is a spark, and all else is a chip. The star glows only a little (1.4 times white): with 3 times white, the glow effect made a blurred square of it.
- **The death of a boss** (`BOSS_DEATH` in `content/boss-death.ts`): the first death (a flash and a burst of pollen in half a second) was too weak for the user. Now it takes longer. The sim takes the boss out of the field at once, as any dead enemy. Its death is only in the picture and in the time of the game:
  - The hit that kills it holds the game for 0.25 second. All other enemies in the field burst at once with the boss (see the death of the queen of the ants).
  - Then the boss dies in its full rage, with its mad face, for 1.8 seconds. Its figure shakes harder and harder, swells and flashes white, faster and faster (`bossDeath()` in `models/boss-death.ts`). Small blasts pop on its body: 4 per second at first, 22 per second at the end. The screen shakes more and more.
  - Then it bursts: a core of fire and light, a fast ring of white light, a slower ring of gold, pollen and many splinters, and the strongest shake. The game runs in slow motion. Only now its pollen fall (the user, 2026-12-12): the sim plans the shower at the hit that kills and lets it fall at the blast (`moveShowers()` in `sim/loot.ts`). Before, the pollen came out of a boss that was still whole. The end screen waits for them, and after an end boss for the heart that Seven must take (`heartWaits()` in `sim/drops.ts`): a glossy red heart with the spots of a ladybug, larger than the other drops, with a golden halo. It beats.
  - If the boss was the last enemy, the end screen comes 2.2 seconds of game time after its blast. The game holds back the event `wave-cleared`: first the blast, then the victory (the user's wish). The cheer of Seven and the fanfare come 1.2 seconds of real time after the blast (`victorySeconds`), when its slow motion ends; first they came with the hit that kills, then with the blast itself.
- **Remains of hits** (built in version 70.0, the user's idea of 2026-12-10, a test with the enemies of the tutorial): a hit can tear a part off an enemy, and a dead enemy leaves a stain on the ground. Only the picture changes: the sim does not know the remains, and an enemy without a wing flies and fights as before. The rule is `remainsOf()` in `src/render/remains.ts`. Version 70.0 had only the enemies of the tutorial (the flying ant, the fire ant, the aphid, the caterpillars and the big caterpillar). Since version 73.0, all enemies leave remains (the user, 2026-12-15):
  - The wings and the legs come from the names of the parts of the figure: `wing-…` and `hindwing-…` (front, hind, small) and `leg-…-right/left`. A new kind thus gets its parts without a new table. A part that the figure hides at the moment (a wing under the wing covers) does not come off.
  - Things that are not insects leave nothing (`NO_REMAINS`): drops, grains, plants, eggs, the nest, the parts of a boss, and the doubles of the giant mosquito.
  - A boss leaves no parts: its death is the big blast. It leaves a large stain when it bursts (4.1 times its radius).
  - A larger enemy leaves a larger stain (the user, 2026-12-15: "größere Gegner sollten auch größere Flecken machen"): at its death, `enemies-view.ts` measures how large its figure looks (`FigureView.bodySize()`: the body and the wings, not the thin legs and feelers), and the stain is 1.1 times as wide. Thus a wasp with its wings open leaves a larger stain than a spiderling. A caterpillar bursts: 1.8 times. Without a figure, the stain is 3.2 times the radius of the body.
  - The remains belong to the kind, not to the scene: a kind leaves them in each chapter, also on the water of the pond.
  - A hit that the enemy lives through tears off a wing with a chance of 3 in 4, at most two wings. A leg is too thin to see at the size of the game: a hit takes only wings (`Remains.wings`). In the tutorial, only the fire ant lives through a stone. An enemy without a wing on one side flies a little crooked and wobbles (`tiltOf()`), on top of the turn of its pose.
  - The death tears off two more parts: wings or legs. A part flies away from the body, turns and tumbles, and gets smaller as it falls to the ground. There it lies a little darker and see-through, goes with the ground, and fades after 7 seconds. `enemies-view.ts` hides the part on the figure (`FigureView.lose()`) and gives its place to `remains-view.ts`.
  - The stain splashes on the ground when the body is down, 0.3 second after the death: a round middle with some long spikes and drops, a darker edge (it dries first) and a wet shine. The haze of the scene lies over it, as over the ground. Its color fits the enemy (`STAIN_COLORS`; the user, 2026-12-15: "die Farben sollen immer passend sein zu den Gegnern"): the color that the player sees on it, light enough to show on a dark ground. A black body takes its brightest color (the red chest of a carpenter ant). A mosquito and the horsefly leave dark red blood, a firefly its yellow light, a caterpillar the green of its leaves. The shader makes the edge darker. The color goes to the shader as one number in the free value of the mark (6 bits for each of red, green and blue, `stainCode()`), so each stain can have its own color. The burn of the big caterpillar is large, and it comes at the big blast of its death. A stain goes with the ground and fades after 9 seconds. One shader draws all stains in one call (`mark-instances.ts`). The user: "ja gefällt mir" (2026-12-15).

### The painted garden (built in version 4.0)

The first background was a garden out of focus (Gaussian blur). The user asked for a place that the player knows at once as a garden or a lawn, in the painted look of "Ori and the Will of the Wisps". A subagent painted it in its own worktree.

The layers, from far to near:

| Layer  | Speed (field units per second) | What it shows                                                                                                                                                                                                            |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Ground | 30                             | The lawn as short brush strokes, a path of earth with flat stones, small pale flowers, shade, spots of sun                                                                                                               |
| Plants | 30                             | Short grass, clover, flat stars of leaves, tufts of long grass, daisies and small pale blossoms, and the two entrances of the nest of the lawn ants. Each plant casts a soft shade. The same spots of sun as on the lawn |
| Ants   | 30                             | Lawn ants on two trails: along the edge of the path from one entrance to the other, and from the nest out of the field to a rose bush (the walkers of `workers.ts`)                                                      |
| Near   | 85                             | Dark blades and leaves that come in from the left and the right edge, a little blurred                                                                                                                                   |
| Blur   | 190                            | Large blurred leaves at the edges                                                                                                                                                                                        |

- A near layer is faster than a far layer. This gives depth and a feeling of flight. The depths of the layers are in the table `LAYER` of `src/render/stage.ts`. The picture shows the garden 5 % larger than the field, so that the screen shake shows no edge. Thus the speeds on the screen are 5 % higher.
- `src/render/garden-painter.ts` paints each layer one time at the start into a canvas. A frame only moves the texture. `src/render/garden-shapes.ts` has the math (places, outlines, colors) with no canvas calls, so that unit tests can check it.
- Since version 10.0, the garden and the pond share their code. `src/render/paint-canvas.ts` has the brushes (canvases, outlines, fills, blur, shade). `src/render/paint-shapes.ts` has the shared math (blobs, blades, leaves, the seam). Since version 12.0, it also has the light of a place (`lightAt`) and the places at the sides of the field (`sideX`): two scenes use each of them. `src/render/background.ts` makes the layers, the haze and the dust for each scene. Each painter exports the data of its scene as one object of the type `SceneArt` (`src/render/scene-art.ts`), for example `GARDEN_ART`: the painters of the four layers, the speed of the ground, the color of the haze, the lights and the strength of the dust. Since 24.0, it also has the workers that walk on the ground (see "The painted ant nest"). Since 39.0, each scene but the pond has them (see "The layers and the walkers of all places"). The table `SCENE_ARTS` in `src/render/scenes.ts` has one entry for each scene.
- A layer repeats in the direction of the flight. A shape near the top or the bottom edge of the tile is painted a second time at the other edge, and the paths, the light and the brush direction are waves that close after one tile. Thus the layer has no seam.
- A still dark haze lies over the ground, the plants and the near blades, most at the top, where the enemies are. A dark frame moves the eye to the center. The top left and the bottom left corner are darker, because the displays lie on them. The large blurred leaves and the dots of dust pass in front of the haze. The dust has 26 faint dots: more dots, or brighter dots, look like things to collect.
- The flowers must not look like pollen. A daisy has a dull yellow center with white petals around it, and it does not glow. A grain of pollen is larger, bright and has no petals.
- All layers are behind the gas and the figures: the garden never hides the fight.
- The start: the painting needs about 170 milliseconds. The canvases paint on the CPU (`willReadFrequently`). Without this, Chrome paints a canvas with the graphics card: 30 milliseconds with a real card, but 1.2 seconds with WebGL in software. On the slow CI computer, this made the browser tests of bugfight so slow that one of them failed. The layers have no mipmaps, because the field shows them at about their own size.

Known limits of the first painted garden: the plants look more like a clean drawing than the ground does, and the near blades are faint, so that most depth comes from the speeds and the shade. The large blurred leaves are nearly black and reach far into the field: an ant at the edge has less contrast on such a leaf.

### The painted pond (built in version 10.0)

The user asked for a second scene: a garden pond, seen from above, with water lilies, algae, lily pads and more. It has the same painted look and the same layer structure as the garden. A subagent painted it in its own worktree.

The layers, from far to near:

| Layer       | Speed (field units per second)                 | What it shows                                                                                                                                                                                                                                                                                                                                            |
| ----------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Water       | 24                                             | Deep water: darker and bluer in the middle, greener at the edges, brown mud in shallow places, plants and threads of algae under the water, wide rays of light, pale reflections of the sky. The first version had a net of light on the bottom (caustics), drawn as many single rings: the user found them too many and unclear.                        |
| Surface     | 50                                             | Lily pads in groups with veins, a light rim and sometimes a red rim, water lilies (more pink ones than white ones, a clear soft pink, matte), drifts of duckweed. Each pad casts a soft shade on the water. The first version also had ripples and dents of water striders: their perfect round rings looked foreign, and the user asked to remove them. |
| Dragonflies | 50 (their shadows), 53 to 56 (the dragonflies) | Three dragonflies that patrol over the surface at the sides, with soft shadows on the surface (see "The fliers")                                                                                                                                                                                                                                         |
| Near        | 85                                             | Reeds with long narrow blades and irises with broad leaves that come in from the left and the right edge, a little blurred                                                                                                                                                                                                                               |
| Blur        | 190                                            | Large blurred lily pads and reed leaves at the edges                                                                                                                                                                                                                                                                                                     |

- The water is slower than the lawn of the garden (24 in place of 30). The bottom of a pond is farther from the surface than the lawn is from the plants.
- `src/render/pond-painter.ts` paints the layers. `src/render/pond-shapes.ts` has the math of the pond only: the depth of the water, the outline of a pad with its cut, the veins, the duckweed and the threads of algae. (The lit part of the rim of a pad moved to `paint-shapes.ts` in version 14.0: the night garden uses it too.) Its unit tests check the shapes and the seam.
- The rules of the garden hold here too. The centers of the water lilies are dull olive and ochre, not golden: they must not look like pollen. The blue tones of the water stay dark and dull, and nothing is a bright blue dot: nothing is bright blue (the color of the weapon capsule until 49.0; the drops since then float in clear soap bubbles). The pads are a dull blue green, darker than the bright yellow green of a caterpillar. The dark enemies (beetles, earwigs, mosquitoes) stand out on the teal water.
- Most pads, flowers and drifts are at the sides of the field: the middle stays calm for the fight.
- The haze of the pond has a dark teal color in place of the dark green of the garden.
- Speed, measured on the computer of the user with the built file, the median of 3 to 5 starts of the title. With a graphics card (Metal): the Start button shows after 261 milliseconds with the pond and after 341 milliseconds with the garden. Both run at 60 pictures per second. The painting of the pond alone needs about 140 milliseconds, the garden about 200. With WebGL in software (SwiftShader, as on the CI computer): the Start button shows after 357 milliseconds with the pond and after 456 milliseconds with the garden. Both scenes have the same number of pictures per second. The pond is not slower than the garden.

### The painted sunflower field (built in version 12.0)

The third scene is a sunflower field, seen from above. It gives the game a new base color: a warm gold, next to the green of the garden and the teal of the pond. It also has a strong shape from above: at the scale of an insect, a sunflower head is a large island. The scene has the same painted look and the same layer structure as the garden and the pond.

The flight goes along the rows of the field: the field moves down on the screen. The rows of sunflowers are at the left and at the right edge of the field. Between them is a lane of dry earth, where the fight is. The light is the warm, low light of late summer, from the top left.

The layers, from far to near:

| Layer | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Earth | 26                             | Dry earth as short brush strokes along the furrows (dark furrows, lighter ridges), cracks, clods, some fallen petals, the lowest leaves of the plants out of focus at the sides, seedlings between the rows, the two entrances of a nest of ants in the furrow in the middle, long soft bands of shade from the plants at the left edge, and some large soft areas of warm light |
| Heads | 50                             | One row of large sunflower heads at each side, with heart-shaped leaves under them. Nearer to the middle are young plants with a small head that starts to open. No leaf reaches into the band in the middle (`OPEN_BAND`). The leaves cast a soft shade on the earth, and the heads cast a shade on the leaves                                                                  |
| Ants  | 26                             | Ants on a trail in the furrow in the middle of the field, from one entrance of their nest to the other (the walkers of `workers.ts`)                                                                                                                                                                                                                                             |
| Near  | 85                             | Thick stalks with large heart-shaped leaves that lean in from the left and the right edge, dark and a little blurred                                                                                                                                                                                                                                                             |
| Blur  | 190                            | Large blurred leaves at the edges                                                                                                                                                                                                                                                                                                                                                |

- A head has its seeds as a real sunflower has them: each seed is one golden angle (about 137.5 degrees) after the seed before, and a little farther out. This gives the two sets of spirals: one set turns to the left, the other to the right. Around the disc are green leaves, a back ring of 17 darker petals and a front ring of 17 lighter petals. The disc is a low dome: it has a soft light at the top left and casts a shade on the petals. One head of each row is old: most petals fell off, the others are dry and brown, and the seeds are a dark gray brown.
- A leaf has the shape of a heart: a tip, two round parts at the sides of the stalk, veins and a dark rim. The half that faces away from the sun is darker, as if the leaf had a fold.
- The earth is slower than the lawn of the garden (26 in place of 30). The earth is far below the heads of the tall plants, thus it moves more slowly.
- `src/render/sunflower-painter.ts` paints the layers. `src/render/sunflower-shapes.ts` has the math of the field only: the spiral of the seeds, the furrows, the cracks and the places of the plants in a row. (The outline and the veins of a heart-shaped leaf moved to `paint-shapes.ts` in version 14.0: the moonflowers of the night garden have such leaves too.) Its unit tests check the shapes and the seam.
- The rules of the garden and the pond hold here too: the middle stays calm, and nothing looks like pollen or like a thing to collect. Pollen is golden, as the sunflowers are. Thus in this scene, the background can most easily look like loot:
  - The petals are an ochre: matte, with no glow. Measured in a screenshot of the game (HSL), a petal has a lightness of about 37 % and a saturation of about 60 %. A grain of pollen has about 72 % and 100 %, and it glows. A petal is also much larger than a grain and has a tip.
  - The seeds are small dark dots on a dark disc. The fallen petals are long, narrow and dull. Nothing in the field is a bright yellow dot.
  - Nothing in the field is blue: nothing is bright blue (the color of the weapon capsule until 49.0; the drops since then float in clear soap bubbles).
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

| Layer   | Speed (field units per second)           | What it shows                                                                                                                                                                                                                                                                                                           |
| ------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lawn    | 30                                       | The lawn as 4200 short brush strokes: violet in the shade, silver and a dull green in the moonlight. 9 stepping stones in a row in the right part of the field, each with a silver side and a shade. 6 groups of small pale flowers. Large areas of shade from trees at the sides, and pools of moonlight in the middle |
| Plants  | 30                                       | Dark tufts of short and long grass, 7 flat stars of leaves, 6 ferns, 6 groups of moonflowers with heart-shaped leaves, 5 groups of evening primroses, 9 groups of closed daisies, and the lantern with its pool of warm light. Each plant casts a soft shade to the bottom right, and has drops of dew on some leaves   |
| Spiders | 30                                       | 6 wolf spiders that hunt alone on the lawn, in short dashes (the walkers of `workers.ts`)                                                                                                                                                                                                                               |
| Moths   | 30 (their shadows), about 32 (the moths) | Four moths that flutter around the lamp of the lantern, with soft shadows on the lawn (see "The fliers")                                                                                                                                                                                                                |
| Near    | 85                                       | 8 groups of long blades, broad leaves or fern fronds that come in from the left and the right edge, nearly black and a little blurred, with a thin silver rim                                                                                                                                                           |
| Blur    | 190                                      | 5 large blurred leaves at the edges, violet black                                                                                                                                                                                                                                                                       |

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

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing is bright blue (the color of the old weapon capsule), and no part of the background glows. The night makes each of these rules harder. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the game. A value of an area is the mean color of that area. "The middle" is the middle third of the width of the field, with its pools of light and the shade between them:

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
| Leaves         | 28                             | A carpet of fallen leaves at each side (230 maple, oak and long leaves in all), 14 single leaves in the middle, dull grass, groups of boletes and small brown mushrooms, some fly agarics, open chestnut husks, loose chestnuts and acorns. Each casts a soft shade |
| Spiders        | 28                             | 6 wolf spiders that hunt alone in the litter, in short dashes (the walkers of `workers.ts`)                                                                                                                                                                         |
| Twigs          | 85                             | 7 bare dark twigs with some last leaves that come in from the left and the right edge, a little blurred                                                                                                                                                             |
| Falling leaves | 190                            | 9 large maple leaves far out of focus: the large ones nearly black at the edges, each third one smaller, a warm rust and a little farther in                                                                                                                        |

- The earth is a little slower than the lawn of the garden (28 in place of 30): it lies under a thin layer of leaves.
- **The maple leaf** is a hand-made outline (`MAPLE_HALF` in `src/render/autumn-shapes.ts`): five pointed lobes with a tooth at each side, and the stalk between the two low lobes. Each point moves a little at random. An outline from a formula (a circle with five pointed bumps) looked like a star or like a hemp leaf. The **oak leaf** has four round lobes at each side. The long leaf of a beech or a cherry is the `leaf` of `paint-shapes.ts`. Each fallen leaf is darker at its middle, lighter on the side of the sun, and has light veins and a dark rim.
- **A mushroom** is a cap with a short, wide stem under it, to the bottom of the picture: the mushroom leans a little to the top left. A cap alone (a brown disc with a light rim) looked like a coin or a button, and a group of small caps looked like a pile of coins: that is, like a thing to collect. A fly agaric has a dark red cap with cream flakes. Its red goes to orange at the rim, never to white: a red that gets lighter to white looks pink.
- **A chestnut husk** is round and brown, with 34 short spines, a pale inside, and the nut in it. It is not green: the chestnut rocket of the player is a green spiny ball. The first husk had four valves open like a star, with pale insides: it looked like a flower with a red center. The chestnut is a broad, shiny brown nut with a large pale base.
- `src/render/autumn-painter.ts` paints the layers. `src/render/autumn-shapes.ts` has the math of the autumn only: the colors of the leaves, the maple leaf, the oak leaf, the twig and the spines of a husk. Its unit tests check the shapes, and that no leaf color is pink or golden.
- The haze of the autumn garden has a dark red brown color.

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing is bright blue (the color of the old weapon capsule), and no part of the background glows. Autumn makes two rules harder: many enemies are red brown, as the leaves are, and the enemy shots are a hot pink (`#ff2e88`), near to a light red. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the title without the menus, after 2 seconds, in the same way for each scene:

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
| Things           | 28                             | Along the two walls: open wooden crates with potatoes or old straw, jute sacks with potatoes that rolled out, barrels, groups of preserving jars, a heap of coal. Some single pieces of coal nearer to the middle. The dim, warm pool of the lamp. Each thing casts a soft shade                                                          |
| Spiders          | 28                             | 5 house spiders that run alone over the slabs, in short dashes (the walkers of `workers.ts`)                                                                                                                                                                                                                                              |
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

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing is bright blue (the color of the old weapon capsule), and no part of the background glows. The spiders make the cellar hard: the orb weaver is brown (`#8a4b26`), the wasp spider yellow and black, the spider mother a gray brown (`#7a6a5a`), the spiderlings yellow. The gray brown spider mother on a gray stone is the hardest case. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in screenshots of the game at 1280 x 720 pixels:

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

| Layer   | Speed (field units per second) | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Floor   | 26                             | In the middle, a path of dark wet boards along the flight (5 lanes, with joints at different places, the grain of the wood, knots, nails and a soft sheen of the glass). At each side of it, a bed of dark soil with some old straw. Under the benches, gray gravel with moss and spilt soil, and on it cold frames with a lid of wet glass, watering cans, stacks of pots and large chili plants, sharp. Soft areas of sun, and the faint shade of the bars of the roof |
| Benches | 50                             | A row of tomato plants in each bed, with green and some ripe tomatoes. Along the walls, wooden benches with chili plants in clay pots, small pots with seedlings, seed trays and stacks of empty pots. The benches pass over the things on the gravel. Each thing casts a soft shade                                                                                                                                                                                     |
| Ants    | 26                             | Ants on two trails along the gaps between the boards in the middle of the path (the walkers of `workers.ts`)                                                                                                                                                                                                                                                                                                                                                             |
| Roof    | 85                             | The wet panes of the roof at the two edges: a column of panes in dark bars, a milky mist that is thicker at the wall, drops with a small soft light, clear tracks of drops that ran down, and the tops of the tomato plants under the glass, a little blurred                                                                                                                                                                                                            |
| Steam   | 190                            | Faint, cool white steam at the edges, and 4 large dark tomato leaves far out of focus                                                                                                                                                                                                                                                                                                                                                                                    |

- The floor is slower than the lawn of the garden (26 in place of 30): it is far below the tops of the tomato plants, as the earth of the sunflower field is below the heads.
- **The path is along the flight.** The boards and their gaps are lines along the flight: they do not move across the eye. Only the short joints of the boards go across, and they are at different places in each lane (`laneJoints` in `src/render/greenhouse-shapes.ts`). The joints of a lane fill the tile exactly: the floor has no seam. The benches and the tomato plants use the same function for their places along the wall.
- **The tomato plant** from above: 7 to 9 large leaves that grow out from the stake in its middle. Each leaf (`tomatoLeaf`) is a stalk with 3 pairs of small toothed leaves and one at its end. The leaves start at different places near the stake, and all stalks are painted before the small leaves, so that the leaves hide them. The first plants had all leaves from one point and their stalks on top: the plant looked like a spoked wheel or a web.
- **The chili plant** in its pot has 3 to 5 short branches, each with narrow, smooth leaves at its two sides, and some pods at the ends. The rim of the pot stays free at most places. The first chili plants had 12 to 18 leaves from the middle: they looked like stars.
- **The panes.** A cold frame has a lid of two panes (`paintWetGlass`): a milky mist, small drops, tracks of drops and one soft band of the light of the sky. Thus the glass is a clear shape in the sharp layer too, not only at the blurred edges. The panes of the roof have the same drops, larger, because the roof is near to the camera.
- `src/render/greenhouse-painter.ts` paints the layers. `src/render/greenhouse-shapes.ts` has the math of the greenhouse only: the joints of the boards, the toothed small leaf, the tomato leaf, the chili pod, the cells of a seed tray, the drops on a pane and their tracks, and the colors of the clay, the leaves and the ripe fruits. Its unit tests check the shapes and the colors.
- The haze of the greenhouse has a dark green color.
- The greenhouse has its own lights for the figures: see "The lights of a scene".

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing is bright blue (the color of the old weapon capsule), and no part of the background glows. The greenhouse makes three rules harder: many enemies are red brown, as the clay is, the ripe tomatoes are red, near to the enemy shots, and the green of the plants is near to the green leaves of the leafcutter ants. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in a screenshot of the title without the menus, after 2 seconds, at 1280 x 720 pixels:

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
- **The forms of the nest**: in chapter 1 of the campaign, each level shows its own form of the nest. Since 75.0, the forms are on the ground over the nest, and each has its own painter (see "The forms of the ant nest" below). This painter (`src/render/antnest-painter.ts`) paints only the nest under the ground of the free play.
- **The plan of the nest.** `nestPlan` in `src/render/antnest-shapes.ts` puts 4 side chambers at each side, one in each quarter of the tile. The chambers of the right side start half a quarter later: the two sides are not side by side. Between each two chambers of a side is a tunnel. A chamber never touches a tunnel or another chamber, also at the seam of the tile. The floor and the things layer both need the plan: each of them makes it from the same fixed seed (`PLAN_SEED`). Thus each pile lies in its chamber.
- **A side chamber** is a hollow that the ants dug into a wall: dark at the back, lighter to its open side, where it meets the floor of the large chamber. Its cut edge in the wall is light at the bottom and dark at the top, and the dug-out sand lies in front of it.
- **A tunnel** (since the second round of 24.0) is a gap in the wall (`tunnelOpening`): the foot of the wall bends away, and the floor goes on out of the picture, into the dark. One corner of the gap is steep, the other one is long. The worn path of the workers goes into it. (Until 65.0, it was a half round arch with a rim of crumbs, with a straight edge at the floor. The user found it much too round: it did not fit into the wall, 2026-12-12.)
- **The variety of the floor** (since the second round of 24.0): patches of dry sand (lighter and warmer), of damp loam (darker) and of cool gray loam (`PATCH_TONES`), most of them at the sides and fainter in the middle; small dark cracks that fork, most of them at the sides; larger stones that lie partly in the floor (a dent of shade around them, and loam over their bottom right part); and fine grains of sand on all the floor. In one side chamber, the ants grow a garden of fungus: a spongy mound of small dull gray lumps (`FUNGUS_TONES`) with fine pale threads that reach out of it over the floor.
- **The worn paths.** On the trails of the workers, the loam is packed by many feet: two soft bands, 24 and 12 field units wide, a little lighter and smoother than the floor around them. The floor and the workers make the trails from the same fixed seed (`TRAIL_SEED`): the workers walk on their paths. The trail across the middle has no path: the middle stays calm.
- **The brood and the stores.** An egg is a small oval with a radius of about 4 field units. A larva is a C of 9 rings (`larva`), with a small brown head. A pupa is a long cocoon with a darker end. A grain is an oval with two pointed ends and a groove (`grain`). The things of a pile are a heap (`heap`): more of them near the middle, painted from the top down. The top left of a pile is lighter and its edge is darker: the pile is a low mound.
- `src/render/antnest-painter.ts` paints the layers. `src/render/antnest-shapes.ts` has the math of the ant nest only: the plan, the foot of a wall (`wallFoot`), the opening of a tunnel (`tunnelOpening`), the trails of the workers (`nestTrails`), the larva, the grain, the heap, the root, and the colors of the loam, the patches, the sand, the brood, the seeds and the fungus. Its unit tests check the shapes, the plan, the trails, the seam of the wall and the colors.
- The haze of the ant nest has a dark warm brown color.
- The ant nest has its own lights for the figures: see "The lights of a scene".

**The workers** (since the second round of 24.0). The user found the first ant nest a little uniform and asked for rows of ants that walk on the floor.

- A worker is a small ant from above: a dark brown that is nearly black and dull (`WORKER_TONE`: 20, 24 %, 8 %), with three parts (head, thorax, gaster), each with a dull light at its top left, six thin legs and two bent antennas, and a soft shade under it. Its body is about 8 field units long: about an eighth of an enemy ant (the user's wish: a first plan had a quarter). Thus a worker is never mistaken for an enemy: the enemy ants are much larger, red brown and have wings. At 1280 x 720 pixels, a worker is about 6 pixels long: the player sees thin lines of small dark ants. The three parts and the legs show on a screen with a pixel ratio of 2.
- The legs move in two steps: the front and the hind leg of one side go with the middle leg of the other side. The legs change after each 2.4 field units of the way. A worker sways a little from side to side as it walks.
- **The trails** (`nestTrails`). From each tunnel, one trail goes along the wall to the side chamber above it, and one to the side chamber below it: 16 trails. A trail is a loop of two lanes, 7 field units apart: the workers come out of the dark of the tunnel on one lane, turn at the pile in the chamber, and walk back into the tunnel on the other lane. Where a worker goes into a hole or comes out of it, it gets smaller to nothing over 12 field units, in the dark of the tunnel. The workers of a trail walk at the same speed (12 to 16 field units per second): they keep their distance, 11 to 30 field units. All of these trails are at the sides: in the outer 30 % of the width.
- **The loads.** On a trail to a store, 40 % of the workers carry a grain to it; on a trail to a brood chamber, brood (an egg or a larva). A worker puts its load down at the turn and walks back with no load. The loads are pale and dull (`LOAD_TONES`): a gray beige grain (32, 16 %, 40 %) and a dull cream brood (44, 14 %, 48 %), never golden and never as light as the seeds of Seven. The workers to the fungus carry nothing.
- **Across the middle**, one trail goes from a tunnel at the left to a tunnel at the right: few workers (150 to 320 field units apart) with an opacity of 0.45, and no worn path. Thus the middle stays calm.
- **The code.** `src/render/workers.ts` has the math: the lanes of a trail (`laneLoop`, `trailAlong`), the places of the workers (`placeWorkers`), a worker at a time (`workerAt`) and the place in the field of a place on the floor (`floorToField`). The trails are in the coordinates of the floor canvas, and `floorToField` moves them with the floor in the same way as the shader moves the painted layer: the workers stay on their worn paths. `src/render/workers-view.ts` draws all workers in one `InstancedMesh`: one draw call, no lights. Its picture is a small canvas of 8 pictures of 64 x 64 pixels (the two steps of the legs, each with no load, a grain and brood; two are empty) with smaller copies (mipmaps), because the worker is much smaller on the screen than its picture. A small shader takes the picture of each worker and its opacity. Each frame computes the place of each worker on the CPU and draws only the workers in the field.
- **Their place in the picture.** `SceneArt` has the field `workers`: a function that makes the trails and the workers of a scene, or `null`. The ant nest and, since 25.0, the picnic have workers. `src/render/background.ts` makes the mesh, adds it to the background and moves it with the floor. The mesh is at `LAYER.workers` (-420): in front of the floor and of the things on it, behind the tops of the walls, the haze, the gas, all figures and all shots. The workers are scenery: the sim does not know them. They cannot be hit and they never shoot.
- The unit tests check the lanes, the places, the walk at the speed of the trail, the load until the turn, the hole, the steps of the legs, the move with the floor, the trails of the nest and the colors (`workers.test.ts`, `antnest-shapes.test.ts`), and the mesh with a fake canvas (`workers-view.test.ts`, `view.test.ts`).

The rules of the other scenes hold here too: the middle stays calm, nothing looks like pollen or like a thing to collect, nothing is bright blue (the color of the old weapon capsule), and no part of the background glows. The ant nest makes three rules harder: many enemies are rust red or brown, as the earth is; the brood is cream, as the seeds that Seven shoots are (`#f3d39a`); and the seeds in the stores can look golden. All values below are HSL values (hue in degrees, lightness and saturation in percent), measured in a screenshot of the title after 2 seconds, at 1280 x 720 pixels:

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
- Tunnels as long dark mouths from the foot of the wall to the edge of the field, under the frame: from above, the user saw dark leaves. After them came an arch with a lit rim at the foot of the wall: first too small to read as a hole, then much too round for the wall (2026-12-12). Now a tunnel is a gap in the wall (see above).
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

### The forms of the ant nest (built in version 75.0)

Chapter 1 of the campaign is at the ant nest. Each level shows its own place of it. The places are the places of the painted map of chapter 1 (`src/ui/maps/chapter1.webp`). The user asked for new forms on 2026-12-15, with the quality of the forms of chapters 3 to 5. The list is `NEST_FORMS` in `src/content/scenes.ts`. The pictures are `NEST_ARTS` in `src/render/nest-forms.ts`. Each form has its own painter (`nest-<form>-painter.ts`; `granary` has a second file with its things). The tools that all of them use are in `nest-form-kit.ts`. The free play shows the nest under the ground with no form, as before. To see a form: `?scene=antnest&form=meadow&hide_ui=true`.

**The idea: one day on the ground over the nest.** The old forms were parts of the nest under the ground: the user found them too much the same. The new forms are seen from above, in the sun, as the map shows the nest. The light goes from the morning to the evening. All layers of a form go at one speed (30): the things lie on the ground.

| Form        | Levels                                | Time of the day | What it shows                                                                        |
| ----------- | ------------------------------------- | --------------- | ------------------------------------------------------------------------------------ |
| `trails`    | The fork, the entrance                | Morning         | Sand between two edges of grass, a wide road of the ants, craters of crumbs          |
| `brookside` | The tunnels, the flood                | Forenoon        | A clear brook over sand and pebbles, opened galleries of the nest in the wet sand    |
| `meadow`    | The nuptial flight                    | Noon            | Short grass and clover, bare patches of sand with holes and busy trails              |
| `burrow`    | The bullet ant, workshop 1            | Noon            | Gravel before a steep bank of earth with a large tunnel mouth, a calm sandy middle   |
| `stores`    | The storerooms, the honey chamber     | Afternoon       | Trodden brown earth with dug pits full of seeds, one pit of dull honey               |
| `hollow`    | The fungus garden, the crumbling roof | Afternoon       | A collapsed chamber: damp dark loam between crumbly walls, gardens of fungus         |
| `granary`   | The seed cracker, workshop 2          | Late afternoon  | Two packed floors of the harvester ants with heaps of seeds, husks and chaff         |
| `nursery`   | The brood chambers, workshop 3        | Early evening   | Dull red-brown clay with cracked plates, pits in the sun with cocoons, eggs, larvae  |
| `anthill`   | The queen                             | Evening         | A clearing of pale sand in front of the hill of the queen (her picture), worn trails |

- **Life on the ground.** Each form has its own workers on its own trails (`workers.ts`): ants that carry grains, seeds, leaf pieces or brood. Most forms have fliers that fit them: cabbage whites, bumblebees, speckled woods, darter dragonflies, house flies over the honey, gnats in the evening.
- **The arena of the queen.** `anthill` has an `arena`: in her fight, the place of her hill on the floor is in the field. The hill itself is a picture of the court view (see "Her hall, her court and the alarm").
- **The colors.** Nothing is pink (the enemy shots) and nothing is golden (the pollen). The honey of `stores` is a dull dark amber. The light is never brighter than the day, and each form has its own light and its own haze. `nest-forms.test.ts` checks all of this.
- **Still open:** the paint times are not measured yet.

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

### The forms of the picnic (built on 2026-12-14)

Chapter 3 of the campaign is at the picnic. Each level shows its own part of it, as the levels of the forest do. The list is `PICNIC_FORMS` in `src/content/scenes.ts`, the pictures are `PICNIC_ARTS` in `src/render/picnic-forms.ts`, and each form has its own file with a painter. The free play shows the picnic with no form, as before.

**The idea:** the day passes with the levels, from noon to the night. The insects are small, so the things of the people are giant: the field shows one cake, not a blanket with a cake on it. Thus each form has one large thing that the player remembers.

| Form      | Time and light                                        | What it shows                                                                                                                                                 | What lives there                    |
| --------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `lawn`    | Bright noon                                           | A lawn with mowing stripes, daisies, clover, dandelion clocks, flat stones, a ball, a frisbee, the edge of the first blanket and the shade of leaves          | Ants, butterflies, bumblebees       |
| `blanket` | Noon, a little warm                                   | Two giant cloths with lawn between them: a quilt of many pieces, and dark blue denim with stitches. Biscuits, a pretzel, plates, cutlery and crumbs           | Ants that carry crumbs, house flies |
| `cake`    | Cool shade on a violet gray tablecloth                | One cake on lace paper that is nearly as wide as the field, with cream, cherries, blueberries and chocolate shavings. A cake server and plates                | Ants, house flies                   |
| `melon`   | Warm afternoon, the sun is low                        | A dark wooden board and a blue cloth, a melon and its slices, grapes, cut oranges, an apple, cherries with their stones, juice                                | Ants, house flies                   |
| `grill`   | Dusk: cool from above, the embers are warm from below | A round grill with embers under the grate, sausages, corn cobs, skewers, a tray, the lid, tongs and scorched grass                                            | Sparks, house flies                 |
| `jars`    | Blue evening, three lanterns                          | A wet table of dark wood, jam jars with checked lids, open jars, bottles, glasses, spoons and jam                                                             | Ants, moths around the lanterns     |
| `paper`   | Dim light through the paper                           | The nest of the wasps: round shells of gray, beige and brown paper that lie over each other as tiles, and torn holes that show the combs with silk and larvae | Small wasps that mend their nest    |

- **The rules of the colors.** Nothing is pink (the enemy shots) and nothing is golden (the pollen). A unit test reads all colors that the painters use. Red and cream things are the risk here. Thus the cream, the red flesh of the melon and the cherries are at the sides, and they are darker and duller than in nature. The middle of each form is calm and dark: there, the light seeds of Seven and the red enemies are easy to see.
- **The light of the figures.** Each form has its own light (`SceneLights`). No channel is brighter than the day (3.1), and the brightest channel has at least two thirds of it. A unit test checks both.
- **The arena of a boss** (`arena` in `SceneArt`). The cake and the grill are also arenas. The floor flies on behind the map, so the fight was at any place of the tile. Now the view moves the floor at the first tick of a new boss fight (`aim` in `background.ts`): the flight of 1100 units always ends over the cake or the grill. The map closes in the same moment, so nobody sees a jump. After a death, the floor stays where it is. A workshop does not move the floor. In a journey, the floor moves while the passage to the fight is dark.
- **The sparks of the grill** (`sparks` in `SceneArt`, `src/render/sparks-view.ts`). 26 small dots rise and swirl behind all figures, in one mesh. They are deep orange and 5 to 11 units large: the pollen is larger and golden.
- **The paper of the wasps.** A wasp chews wood and pulls each ball out to one thin band. Each band has the color of its wood. `paperBands` gives each shell bands of 4 to 12 % of its radius, and two bands next to each other never have the same color. A row of shells lies over the row above it, and the rows go on over the edge of the tile: the skin has no seam.
- **The small wasps** (the walker "wasp" in `workers.ts`, `src/render/wasp-walker.ts`) walk alone on the paper, stop and work. They are dark and dull, 38 units large, and they have no outline: nobody takes them for enemies.
- **The basket** (the stand "basket" in `SHOP_STANDS`, the kind "basket" of `mound-painter.ts`, `src/render/basket-stand-painter.ts`) is the place of the workshops of this chapter. It is a picnic basket of wicker on a checked napkin, as high and as large as the stump. The entrance is an open hatch in its lid, with the cloth of the lining around it, a ladder and a warm light. A corkscrew, the lid of a jam jar with screws, two cubes of sugar and a lantern lie on the lid. The mechanic of the first workshop stands there. A turned over teacup was the other idea. From above, a cup is only a ring in a ring: the basket shows better what it is.
- **The cost.** The sheets have the same sizes as in the forest: 1024 x 2048 pixels for the floor, 2048 x 4096 for the things, 512 x 1024 and 256 x 512 for the two near layers. Thus each form needs the same memory. A form paints in 225 to 410 ms, once at the start of its level (jars 245, grill 235, melon 225, cake 275, blanket 320, paper 400, lawn 405; the forms of the forest need 190 to 365 ms, measured in the same run). In the flight, the levels have no frame over 28 ms that the levels of the forest do not have.

### The forms of the pond (built on 2026-12-14)

Chapter 4 of the campaign is at the pond. Each level shows its own part of it, as the levels of the picnic do. The list is `POND_FORMS` in `src/content/scenes.ts`. The pictures are `POND_ARTS` in `src/render/pond-forms.ts`. Each form has its own painter (`pond-<form>-painter.ts`). The free play shows the pond with no form, as before. To see a form: `?scene=pond&form=mist&hide_ui=true`.

**The idea: one day at the water.** The light changes from form to form. The player must know each place in one second. Thus the forms differ in five things: the floor, the things on it, the light, the haze and the way the water moves.

| Form     | Time of the day | What it shows                                                                      | How it moves                                                   |
| -------- | --------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `mist`   | Early morning   | The shore: wet stones, roots, webs with dew                                        | Banks of mist drift to the side                                |
| `reeds`  | Forenoon        | A channel: reeds and cattails at both sides, sand with ripples, snail shells       | A net of light on the sand, small fish, reeds in the wind      |
| `lilies` | Noon            | Large pads, white and pale violet flowers, deep turquoise water                    | A net of light, a large dull carp glides by                    |
| `storm`  | Thunderstorm    | Steel blue waves, torn leaves, broken cattails, foam                               | Rows of waves, dark squalls, rings of rain, leaves in the wind |
| `brook`  | After the rain  | A fast brook: amber gravel in the middle, green channels, round stones with foam   | Streaks, leaves, sticks and foam go down the field             |
| `dusk`   | Evening         | The sky in the water: bands of copper and violet, black reeds, leaves of the lotus | Slow ripples, gnats, fireflies far off                         |
| `swamp`  | Night           | Black water, carpets of duckweed, dead wood, mushrooms with a cold light           | Night mist, bubbles of gas at the sides                        |
| `mirror` | Night           | Still black water: a huge pale moon, a ring of black reeds and dead trees          | Stars and clouds drift through the mirror, nothing else moves  |

- **The three arenas.** `lilies` is the arena of the dragonfly: no pad lies in the middle there. `brook` is the arena of the caddisfly: a wide bed of fine gravel, and no stone is nearer to the middle than 300 units (a test checks it). `mirror` is the arena of the giant mosquito.
- **The moon** (`POND_MOON` in `src/content/scenes.ts`) lies at x 0, y -10 in the field and has a radius of 235. The boss flies through it. Thus the painter and the boss read the same numbers. All layers of `mirror` have one speed (30): else the ring would not stand around the moon when the flight ends. The moon is a dull blue gray, so that shots and figures show on it.
- **The colors.** Nothing is pink (the enemy shots) and nothing is golden (the pollen); tests check the painted colors and the colors of the films. Copper and violet mix to pink. Thus a band of slate blue lies between them in `dusk`. The hearts of the white flowers are dull ocher.
- **The dark forms** take their numbers from the night garden. In the picture of the game, the middle of `swamp` has a lightness of 18 to 20 % and a saturation of 15 to 16 %, and its edges have 14 to 15 %. The middle is the lightest part: dark enemies show on it.
- **The speed of the surface.** The ground under the water goes at 30, all that floats goes at 35. This is the factor of the perspective of the workshop (`MOUND_SCALE`, 1.17). Thus the raft floats together with the pads around it. In `brook`, the stones stand on the ground: both layers go at 30.

**The moving water.** A painted tile that only scrolls looks like a floor, not like water. Thus a scene can have `water` (`SceneWater` in `src/render/scene-art.ts`). Each part is optional, and the other scenes did not change:

- `ground`, `plants`, `near`: a **sway**. Two waves in the shader bend the picture of a layer a little, as moving water or wind does.
- `films`: a **film** is one small gray pattern on a plane (`water-patterns.ts`, `water-films-view.ts`). It shows the pattern two times, at two sizes and with two ways, and joins them. "least" makes a net of light that dances, "both" makes clouds that change. All films are behind the figures: the mist never hides an enemy or a shot.
- `marks`: the rings of the rain (21 units) and the bubbles of the swamp (13 units). They are small and faint, because large rings on the water are a warning (`water-view.ts`). The bubbles stay in the outer thirds of the field.
- `fish` and `drifters`: fish under the water, and leaves, sticks and foam on it. Each kind is one mesh with many copies.
- The fireflies of `dusk` are sparks with `flight: "wander"`: they light up, go out and stay dark for a while.

**The numbers.** Painting time of all layers at the start of a scene, the middle of three runs, on the computer of the user while other sessions used it: mist 162, reeds 161, lilies 175, storm 115, brook 195, dusk 123, swamp 240 and mirror 184 ms. The forms of the picnic in the same run: jars 182, paper 338 and lawn 342 ms. The first carpet of duckweed took 580 ms: one path had all plants, and a canvas is slow with many shapes in one path. Now a path has 40 plants (190 ms). In a game of 9 seconds with the bot, the mean picture took 4 to 11 ms, as in the garden and at the picnic (4 to 9 ms). Most runs had no picture or one or two pictures over 28 ms, and the garden had up to three. One of six runs of `reeds` had eight (28 to 31 ms), while other programs used the computer. The landing on the raft has the same long pictures as the landing on the basket.

**The raft** (the stand "raft" in `SHOP_STANDS`, the kind "raft" of `mound-painter.ts`, `src/render/raft-stand-painter.ts`) is the place of the workshops of this chapter: nine sticks with their bark, tied to two cross sticks with blades of grass, with a piece of birch bark as the deck.

- **Her workshop** is the empty shell of a pond snail, with the warm light in its opening. Half a mussel with nuts, a coil of grass rope, a paddle (the stick of an ice cream) and the lantern lie on the raft. The mechanic of the first workshop stands there.
- **It floats.** The other stands are high things on the floor. The raft has the same height for Seven, but no sides down to the floor: its lily pads lie 25 units under its top, with the same perspective. Two dark pictures under the top are the wet lower side of the sticks.
- **It rocks** (`ROCK` in `mound-view.ts`): at most 1.9 units to the sides, 0.014 in its turn and 0.045 in its lean. The pads go the other way and farther. The mechanic rocks with the raft. It must stay little, because Seven stands still on it.

### The forms of the cellar (built on 2026-12-14)

Chapter 5 of the campaign is in the vaulted cellar. Each level shows its own room of it. The list is `CELLAR_FORMS` in `src/content/scenes.ts`. The pictures are in `src/render/cellar-forms.ts`. Each form has its own painter (`cellar-<form>-painter.ts`), and most have a second file with their things (`cellar-<form>-things.ts`). The tools that all of them use are in `cellar-form-kit.ts`. The free play shows the old cellar with no form, as before. To see a form: `?scene=cellar&form=wine&hide_ui=true`.

**The idea: the way down into the house.** Seven comes in through the door, flies through the rooms and ends at the well. All is seen straight from above: no wall, no shelf and no barrel shows its side. The player must know each room in one second. Thus the rooms differ in four things: the floor, the things on it, the color of the light, and what moves.

| Form     | The floor                                          | The things on it                                                               | Lamp, color of its light   | What moves                                           |
| -------- | -------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------- | ---------------------------------------------------- |
| `stairs` | Worn steps of gray stone, right across the field   | A doormat, a broom, clay pots, boots, dead leaves, moss                        | Bulb, warm                 | Spiders. Cool daylight from the open door behind us  |
| `pantry` | Cream and clay tiles, laid at 45 degrees           | Flour with the prints of mice, sacks, cheese, jars, onions, grain              | Bulb, warm                 | Ants and flies                                       |
| `wine`   | Cobbles in bows                                    | A row of barrels at each side, racks with bottles, taps with bowls, red stains | Lantern, orange            | Flies                                                |
| `coal`   | Trodden coal dust with clods, a rut and prints     | Black heaps with flat, shiny faces, shovels, a sieve, a wheelbarrow, planks    | Lamp of a miner, white     | The coal glitters                                    |
| `boiler` | Steel plates with rivets and a tread               | Gratings with fire under them, pipes of iron and copper, valves, gauges        | Stove, red                 | Steam, and 16 sparks                                 |
| `drain`  | A channel with green water between ledges of brick | Gutters with pipes, lids, moss                                                 | Lamp of a ship, pale green | Light and clouds go through the water, 12 pipes drip |
| `vault`  | Large old flagstones with carved signs and letters | The feet of columns, bones, chains, a chest, candles                           | Candle, pale yellow        | Nearly nothing: webs out of focus go by              |
| `well`   | Rings of wedge stones around the well              | The cover of the well: stone with iron, four chains, a cold glow at its edge   | Brazier, orange            | Cold, slow sparks                                    |

- **The story in the stones.** The letters in `vault` tell of the boss before he comes: "HIC DORMIT ASELLUS MAGNUS" (here sleeps the great woodlouse) and "NOLI EXCITARE" (do not wake him). One of the signs is a rolled up woodlouse. The letters are Latin, so that the game needs no second picture for German.
- **The daylight in `stairs`** comes from the bottom of the field and fades to the top. The plan was the other way around. But we fly down the steps: the door is behind us, and it gets darker in front of us.
- **The arenas.** `wine` and `boiler` have a calm middle for a boss. In `well`, the cover lies in the middle of the field when the flight ends. Its place is `WELL_COVER` in `src/content/scenes.ts` (x 0, y 0, radius 315): the painter and the boss read the same numbers.
- **The speed.** The ground and the things go at 28 in all rooms, because the things lie on the floor, and the lamps go with the floor too (`LAMPS.groundSpeed`).
- **The colors.** Nothing is pink (the enemy shots) and nothing is golden (the pollen). Tests check the painted colors and the colors of the films. The stones of `vault` and `well` have a hue of 219 to 240. The first stones were more violet, and the warm light of a candle made them pink.
- **The floors are lighter than in the old cellar.** The dark cover (`dark-view.ts`) lies over them, and it takes light away outside the pools. A dark floor under it was only black. Now the things can still be seen in the dark, and the pools show their colors.

**The lamps** (`src/content/lamps.ts`, `lamp-painter.ts`, `dark-view.ts`). There are seven kinds in place of three: the lantern, the lamp of a miner, the lamp of a ship and the brazier are new. Each room has its own kind and its own darkness (`CELLAR_LAMPS`), from 0.3 on the stairs to 0.54 in the vault. Each kind has its own color of the light. A bulb and the lamp of a ship shine steadily, a flame flickers.

- **The halo** is a soft light around the lamp. It is small in the calm light and large in a flare, and it shows that the lamp burns, not the floor.
- **No burned out pictures.** A flare made light floors white at first. Now the light multiplies the floor by 2.8 at most (`WARM`, 2.5 in the calm light), and the lamp itself never gets brighter than its picture: it is darker in its rest and in the calm light.
- **The lamps in an arena** (`ARENA_LAMPS`): the upper lamp stands at y 368, not 330. Thus it does not stand on the cover of the well.

**The barrel** (the stand "barrel" in `SHOP_STANDS`, the kind "barrel" of `mound-painter.ts`, `src/render/barrel-stand-painter.ts`) is the place of the workshops of this chapter. It is a wine barrel that stands upright, with 27 staves, a belly and iron hoops. On its head there are a bench with a vice, a hammer, a nut and a drawing, a green tin lamp that hangs over it, a can with tools, corks and a candle. Crates and small kegs stand at its foot. The spider is the mechanic of the first workshop there.

**The numbers.** Painting time of all layers at the start of a scene, on the computer of the user while other sessions used it: stairs 149, pantry 144, wine 109, coal 105, boiler 66, drain 65, vault 83 and well 107 ms. The pond in the same run: lilies 171 and brook 176 ms. In a game of 9 seconds with the bot, the mean picture took 5 to 9 ms (the pond 4 to 8 ms, the picnic 9 ms). Most runs had no picture or one picture over 28 ms, and the brook of the pond had 5 to 16. One run of `wine` and one of `coal` had many (28 to 38 ms) while other programs used the computer. Three more runs of each had none or one.

### The forms of the greenhouse (built on 2026-12-21)

Chapter 6 of the campaign is in the greenhouse. Each level shows its own house of it. The list is `GREENHOUSE_FORMS` in `src/content/scenes.ts`. The pictures are in `src/render/greenhouse-forms.ts`. Each form has its own painter (`greenhouse-<form>-painter.ts`), and some have a second file with their things (`greenhouse-<form>-things.ts`). The tools that all of them use are in `greenhouse-form-kit.ts`, and the math of the shapes (ribs of a cactus, rosettes, long leaves, palm fronds, the mouth of a pitcher) is in `greenhouse-form-shapes.ts`. The free play shows the old greenhouse with no form, as before. To see a form: `?scene=greenhouse&form=potting&hide_ui=true`. Claude's choice, 2026-12-21: the user asked for the chapter and checks the result later.

**The idea: from the cool morning to the hot middle.** Seven comes in at the potting bench in the cool morning and flies to the glass dome in the middle of the greenhouse. All is seen straight from above. The houses differ in the floor, the things on it, the light and the weather of the glass, and what moves.

| Form         | The floor                                            | The things on it                                                                     | The light and the glass                         | What moves                         |
| ------------ | ---------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------- | ---------------------------------- |
| `potting`    | Wet boards of a bench, crumbs of soil, rings of pots | Seed trays, clay pots with seedlings, stacks of pots, a bag of soil, a trowel, a can | Cool morning light, misty glass with drops      | Gnats, ants between two boards     |
| `tomatoes`   | A path of boards between two beds, hoses, straw      | Two rows of tall tomato plants (ripe and green), crates of tomatoes                  | Warm light                                      | Bumblebees, ants on the path       |
| `orchids`    | Wet gravel in the middle, benches of slats           | Orchids in pots and baskets, slabs of cork bark and baskets that hang from the roof  | Pale light through glass with lime, warm mist   | Mist, gnats, spiders in the middle |
| `cacti`      | Warm sand, a path of fine gravel with stones         | Barrel cacti, agaves, prickly pears, small pincushions, flat stones                  | Hard sun, clear shades of the bars, dry glass   | Ants on the path                   |
| `palmhouse`  | Wet tiles at 45 degrees, two pools with stones       | Very large leaves of palms and banana plants at the two sides                        | Warm green light, steam                         | Butterflies, ants in the middle    |
| `carnivores` | Sphagnum moss, a band of black peat                  | Clumps of pitcher plants, sundews with drops, small fly traps, a tray of water       | Bright, damp light                              | House flies at the pitchers, ants  |
| `dome`       | Gravel, a round bed with an edge of stones           | The crown of a giant bromeliad, small bromeliads and ferns at the sides              | Even light from high, shades of the dome's ribs | Nothing: the arena of the mantis   |

- **One greenhouse.** All forms have the same glass roof at the two edges (`paintGlassRoof`): panes with bars, mist, drops and the tracks of drops. Only its weather changes: misty in `potting`, white with lime in `orchids`, dry in `cacti`, warm in `dome`. Under the glass, dark leaves or air plants show out of focus.
- **The daylight** (`daylightOf`): soft areas of sun and the soft shades of the bars of the roof lie on the floor and on the things with the same seed: they move together. In `dome`, the shades of the ribs go out from the middle of the dome and start far from it: the arena stays calm.
- **The speed.** The floor and the things that lie or stand on it go at 28 (`GREENHOUSE_FORM_SPEED`). Only high leaves move faster: the tomato plants and the leaves of the palm house at 50 (`PLANTS_SPEED`), the hanging orchids at 46. The ants walk only where no high leaf hangs over them: on the path of the tomatoes (`OPEN_BAND`) and in the middle of the palm house (`PALM_OPEN_BAND`). Tests check this.
- **The arena.** In `dome`, the middle of the crown of the giant bromeliad is in the middle of the field when the flight ends (`arena` is half of the tile). Its inner leaves are a dark, dull wine red, and its cup of dark water is in the middle. Thus the large green mantis stands out. Nothing flies and nothing walks there.
- **The colors.** Nothing is pink (the enemy shots), nothing is bright blue, and nothing is golden (the pollen). The flowers of the orchids are dull rose, cream and violet. The ripe tomatoes and the flowers of the cacti are a dull orange red. Tests check that no painted color and no mist is pink or golden.
- **No hover fly in the scenery.** The hover fly is an enemy. The fliers of the scenery are gnats, bumblebees, house flies and brown butterflies.
- **What failed.** Gloves on the potting bench looked bad: they are not there now. Stone flags in the orchid house looked like a wall of bricks and took long to paint: now it is gravel. Square tiles in the palm house looked like paper with squares: now they lie at 45 degrees. Small flowers in a row on an orchid looked like a caterpillar: now the flowers are fewer, larger and far apart. Many thin roots looked like the legs of spiders.

**The numbers.** Painting time of all four layers, the median of five runs on the computer of the user: potting 176, tomatoes 262, orchids 275, cacti 244, palmhouse 236, carnivores 189 and dome 282 ms. In the same run: the free play greenhouse 250 ms, the stairs of the cellar 183 ms.

### The forms of the sunflower field (built on 2026-12-22)

Chapter 7 of the campaign is in the sunflower field. Each level shows its own part of it. The list is `SUNFLOWER_FORMS` in `src/content/scenes.ts`. The pictures are `SUNFLOWER_ARTS` in `src/render/sunflower-forms.ts`. Each form has its own painter (`sunflower-<form>-painter.ts`). The scarecrow has a second file with its things (`sunflower-scarecrow-things.ts`). The tools that all of them use (the head of a sunflower, its leaves, the long shades, the stamps) are in `sunflower-form-kit.ts`. The math of the shapes (rings of petals, straight rows, the waves of the wind, the winding of a bale, torn cloth) is in `sunflower-form-shapes.ts`. The free play shows the old field with no form, as before. To see a form: `?scene=sunflowers&form=edge&hide_ui=true`. Claude's choice, 2026-12-22.

**The idea: one day in the field.** Seven comes to the edge of the field in the morning dew. He is on the largest flower in the last light of the evening. All is seen straight from above.

| Form          | The ground                                         | The things on it                                                       | The light                      | What moves                        |
| ------------- | -------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------ | --------------------------------- |
| `edge`        | Wet grass, a band of earth at the right            | Webs and threads with dew, clover, young plants, the first tall row    | Cool morning, mist             | Ants                              |
| `rows`        | Dry brown earth in straight ridges, cracks         | Two double rows of tall sunflowers, fallen petals, dry leaves          | Warm forenoon, shade of leaves | Ants in the middle, bumblebees    |
| `blossoms`    | Large leaves deep below                            | Very large open heads: petals with folds, discs with spirals of seeds  | Golden, soft                   | Bumblebees, butterflies           |
| `gale`        | Wheat that the wind presses into waves, wild grass | Ears of wheat, bent sunflowers, stones                                 | Pale, gray gold                | Gusts, dust, straw, fallen petals |
| `wildflowers` | Short green grass, clover                          | Poppies, cornflowers, camomile, tufts, the edge of the field           | Bright noon                    | Ants, bumblebees, butterflies     |
| `stubble`     | Dry earth with cracks, two tracks of a machine     | Rows of short stalks, straw, round bales at the sides                  | Hot afternoon                  | Ants, butterflies                 |
| `scarecrow`   | Trampled red brown earth, footprints of crows      | The scarecrow with its shade, broken stalks, feathers, old heads       | Low sun, first long shades     | Ants, butterflies                 |
| `sunset`      | Leaves in violet shade                             | The largest flower: its disc is the floor of the arena, petals outside | Deep orange, violet shade      | Nothing: the arena of the boss    |

- **One field.** The heads in all forms come from one function (`paintHead`): two or three rings of petals, a dome with seeds at the golden angle, a soft shade on the leaves. Only the look changes: in flower (`BLOOM`), ripe (`RIPE`) or in the light of the evening.
- **The speed.** The ground and the things on it go at 28 (`FIELD_FORM_SPEED`). Only the tall flowers move faster: 50 in `rows` (`PLANTS_SPEED`), 44 in `blossoms`. In `rows`, the ants walk only in the open band in the middle (`ROWS_OPEN_BAND`).
- **The storm is for the turned camera.** The levels in `gale` play from the side: down in the painting is left on the screen. Thus the light in the painting comes from the bottom left (`SIDE_LIGHT`): after the turn, it is at the top left. A test checks this. The wind blows down the painting. The turned field shows only the middle 900 of the 1600 units of the width: the strips of grass and the sunflowers are in it. No insect flies or walks in the storm.
- **The scarecrow** passes by one time in each tile of 3200 units (`SCARECROW`). It lies in the layer of the plants, at the speed of the ground. Its long shade shows the coat, the arms with their rags and the hat.
- **The arena.** In `sunset`, the disc of the great flower (`GREAT_FLOWER`) is in the middle of the field when the flight ends. It is a dark, dull violet brown: a green boss stands out. Nothing flies and nothing walks there.
- **The colors.** Nothing is pink, golden or bright blue. Tests check the painted colors, the films and the things in the wind.

**Contrast.** Measured in screenshots of the game (HSL, the median of the area). "Middle" is the middle third of the field. A grain of pollen has about 72 % lightness and 100 % saturation, and it glows.

| Form          | Hue of the middle | Lightness of the middle | Saturation of the middle | Lightness of the petals and the straw |
| ------------- | ----------------- | ----------------------- | ------------------------ | ------------------------------------- |
| `edge`        | 162               | 19 %                    | 24 %                     | (under the mist)                      |
| `rows`        | 32                | 21 %                    | 34 %                     | 23 %, at most 32 %                    |
| `blossoms`    | 93                | 16 %                    | 24 %                     | 22 %, at most 32 %                    |
| `gale`        | 36                | 20 %                    | 27 %                     | 25 %, at most 33 %                    |
| `wildflowers` | 94                | 24 %                    | 27 %                     | 23 %, at most 28 %                    |
| `stubble`     | 34                | 21 %                    | 33 %                     | 20 %, at most 21 %                    |
| `scarecrow`   | 24                | 21 %                    | 35 %                     | 21 %, at most 24 %                    |
| `sunset`      | 0                 | 18 %                    | 22 %                     | 25 %                                  |

- **What failed.** Strong shafts of light and mist (the painting alone looked good): in the game they were stains with ends, and they hid the paint. They now have less than half of the strength, and `sunset` has none. A hard ring of shade around each disc. A green heart with a clear edge in the disc: now the seeds change their color in ten steps. Many leaves on the stem of a bent sunflower: it looked like a caterpillar. The shade of the scarecrow as one dark stain.

**The numbers.** Painting time of all four layers, the median of five runs on the computer of the user: edge 297, rows 331, blossoms 393, gale 372, wildflowers 281, stubble 281, scarecrow 310 and sunset 360 ms. In the same run: the free play field 178, the orchid house 288 and the potting bench 183 ms. `rows` and `gale` paint their plants and ears as stamps (`stampFor`): a thing is painted one time and copied. Before, they took 466 ms each.

### The forms of the cave (built on 2026-12-23)

Chapter 8 of the campaign is in the cave. Each level shows its own part of it (Claude's choice, 2026-12-23). The list is `CAVE_FORMS` in `src/content/scenes.ts`. The pictures are `CAVE_ARTS` in `src/render/cave-forms.ts`. Each form has its own painter (`cave-<form>-painter.ts`). The tools that all of them use (the ground, silk, funnel webs, ropes, wrapped prey, stones, dripstones, the rock near the camera) are in `cave-form-kit.ts`. The math of the shapes is in `cave-form-shapes.ts`. The free play shows the old cave with no form, as before. To look at a form: `?scene=cave&form=lake&hide_ui=true`.

**The idea: the way down.** Seven comes in from the daylight. With each level, he is deeper in the cave and nearer to the giant spider. All is seen straight from above.

| Form          | The ground                                      | The things on it                                                | The light                     | What moves                                            |
| ------------- | ----------------------------------------------- | --------------------------------------------------------------- | ----------------------------- | ----------------------------------------------------- |
| `mouth`       | Trodden earth, moss and short grass             | Roots, ferns, tufts, stones, heaps of dry leaves                | Daylight in warm pools        | Ants, spiders, butterflies, gnats, leaves in the wind |
| `dripstones`  | Pale wet stone in terraces with low rims, water | Groups of dripstones, pools with cave pearls                    | The last daylight, pale       | Rings of drops, light on the water, some spiders      |
| `crystals`    | Flat broken faces of dark stone                 | Clusters of crystals: dull violet, smoky, brown rose, clear     | Cool, a colored light at each | Small glints. Nothing lives here                      |
| `silk`        | Dark rock under old dust                        | Gray sheets of silk, funnel webs, wrapped prey, long threads    | Flat and cold                 | Many small spiders, the silk moves in the air         |
| `glowthreads` | Wet black rock                                  | Some hundred lights of glowworms with threads, round stones     | Nearly dark, green teal       | The lights get weaker and stronger                    |
| `burrows`     | Warm sand in ripples, banks of red clay         | Round lids of trapdoor spiders with threads as rays, dry roots  | Warm                          | Ants, spiders                                         |
| `roost`       | Guano in heaps                                  | Small mushrooms, thin bones, stones, sleeping bats at the edges | Moonlight from two shafts     | Beetles, the shades of bats                           |
| `lake`        | Black still water, green near the banks         | Pale banks in low steps, dripstones, skins of lime on the water | Faint, as in a mirror         | Blind fish, shrimps, rare rings of drops              |
| `larder`      | A brown carpet of silk in soft folds            | Large cocoons, ropes, old webs, wing cases of beetles           | Dim and warm, from nowhere    | Small spiders                                         |
| `lair`        | A black shaft with ledges, rock around it       | Ropes that hold on to the rock and get lost in the dark         | Daylight from far above       | Nothing: the arena of the boss                        |

- **The ground is a relief.** A painter gives a height for each place (`reliefSheet`). The kit computes the light of each pixel from the slope: the light comes from the top left. A ramp of colors for each material goes from the shade to the light. Thus rock, sand and earth have real volume, with no outlines. The picture has 640 x 1280 pixels. The stones, the grit and the grass on it are strokes in full size.
- **The arena.** The flight stops when the shaft of `lair` is in the middle. `CAVE_SHAFT` in `src/content/scenes.ts` gives its place and its radius in units of the field (640 around the middle). A test compares it with the painting. The painting has no web over the shaft: the web is a part of the fight.
- **Two new walkers:** `beetle` and `shrimp` (`src/render/cave-walkers.ts`). They are in the one mesh of the walkers.
- **The shades of the bats** are "fish" with `wings: true` (`Fish` in `scene-art.ts`): their wings beat, and they lie over the things on the ground.
- **The colors.** Nothing is pink, golden or bright blue. The silk is gray, never the cream white of the stones of Seven. Tests check the painted colors.
- **What failed.** Dripstones with small round cups and even rings: they looked like something else. Now they have a broad top with folds. Sheets of silk with six corners: they looked like stars from a comic. Now they have about ten corners and nearly straight edges. Even terraces with high rims: they looked like the lines of a map. Soft mist over a very dark ground: its edge shows as rings, thus `glowthreads`, `lake` and `lair` have none. A shaft of light over the black shaft: the same rings.

**The numbers.** Painting time of all four layers, the median of five runs in a headless browser, while other work ran on the computer: mouth 414, dripstones 420, crystals 326, silk 453, glowthreads 219, burrows 338, roost 371, lake 460, larder 388 and lair 444 ms. In the same runs: `blossoms` of the sunflower field 296 and `rows` 339 ms.

### The forms of the autumn garden (built on 2026-12-23)

Chapter 9 of the campaign is in the autumn garden. Each level shows its own part of it. The list is `AUTUMN_FORMS` in `src/content/scenes.ts`. The pictures are `AUTUMN_ARTS` in `src/render/autumn-forms.ts`. Each form has its own painter (`autumn-<form>-painter.ts`). The things are in files of their own: `autumn-fruit-things.ts` (fruit, ladder, basket), `autumn-wood-things.ts` (logs, split wood, axe), `autumn-pumpkin-things.ts`, `autumn-compost-things.ts`, `autumn-garden-things.ts` (cabbage, feather, stake, rake) and `autumn-puddle.ts`. The tools that all of them use (fallen leaves as stamps, twigs, chestnuts, webs) are in `autumn-form-kit.ts`. The math of the shapes is in `autumn-form-shapes.ts`. The free play shows the old garden with no form, as before. To see a form: `?scene=autumn&form=orchard&hide_ui=true`. Claude's choice, 2026-12-23.

**The idea: the autumn passes.** The way begins in the golden afternoon under the apple trees. It goes through storm, fog and the first frost. It ends on the great heap of leaves in the last red light. Only `leafpile` has a carpet of leaves in the middle: each other form has its own ground. All is seen straight from above.

| Form        | The ground                                | The things on it                                                   | The light                     | What moves                            |
| ----------- | ----------------------------------------- | ------------------------------------------------------------------ | ----------------------------- | ------------------------------------- |
| `orchard`   | Long dry grass                            | Apples, pears and plums (some bitten or with mold), ladder, basket | Golden afternoon              | Wasps at the fruit, flies             |
| `oak`       | Green moss                                | Great roots with moss, acorns, empty cups, ferns                   | Green shade, spots of sun     | Ants on two roots                     |
| `chestnuts` | A way of raked gravel, grass at the sides | Leaves like hands, open husks, nuts, a bench                       | Pale gray day                 | Wolf spiders                          |
| `ivy`       | The garden, deep below and slower         | Large stones of the wall, lichen, ivy with its green flowers       | Honey                         | Bumblebees                            |
| `woodpile`  | A yard with sawdust                       | The pile of long logs, split wood, the block with its axe          | Dull brown day                | Nothing: the arena of the Drillmaster |
| `pumpkins`  | Wet dark earth, puddles, straw            | Big dull orange pumpkins, leaves, vines with tendrils              | Weak sun after the rain       | Wolf spiders, gnats                   |
| `meadow`    | Mown grass in stripes                     | Rows of hay, molehills, puddles                                    | Gray storm                    | Waves, shade of clouds, flying leaves |
| `fog`       | Bare gray earth in low ridges             | Cabbages, stakes, webs with dew, feathers of a crow                | Gray morning from all sides   | Banks of fog: the arena of the crow   |
| `frost`     | Hard dark earth with rime, frozen puddles | Leaves and twigs with a crust of rime, stiff grass                 | Dull moon                     | A few spiders                         |
| `feast`     | Dark mull between two old boards          | Carved pumpkins, peels, shells, cobs, old fruit, mushrooms         | Dusk, a dim light in the face | Steam, flies, ants                    |
| `leafpile`  | Evening lawn                              | The heap of leaves (about 1540 wide), rake, basket                 | Last red light from the left  | Nothing: the arena of the end boss    |

- **The arenas.** `woodpile`, `fog` and `leafpile` have an `arena` in the middle of the tile: the flight stops there. Nothing flies and nothing walks there. The middle is calm: the logs are dark there and have no moss and no holes, and a soft shade lies on the top of the heap.
- **The wall is high.** In `ivy`, the garden below moves at 17, and the wall at 28 (`AUTUMN_FORM_SPEED`). All other forms have one speed for the ground and the things.
- **The leaves.** All fallen leaves come from one function (`paintAutumnLeaf`): maple, oak, apple, heart, horse chestnut and ivy. One half of a leaf is always in the shade. The option `frost` puts the rime on its edge. The rime is a gray green, not white and not blue.
- **The fog is thin.** The two films have at most 28 % and 20 %. They lie under the enemies.
- **The colors.** Nothing is pink, golden or bright blue. Tests check the painted colors, the films and the flying leaves. The red brown enemies show on moss, gravel, stone, gray earth and dark mull. Leaves lie mostly at the sides.
- **No side view.** No form is painted for the turned camera: the light would come from the wrong side.

**Contrast.** Measured in screenshots of the game (HSL, the median of the middle third of the field). "Lightest" is the value that only 2 % of the area pass (dust included).

| Form        | Hue | Lightness | Saturation | Lightest | Painting time |
| ----------- | --- | --------- | ---------- | -------- | ------------- |
| `orchard`   | 48  | 20 %      | 36 %       | 35 %     | 419 ms        |
| `oak`       | 91  | 17 %      | 22 %       | 27 %     | 415 ms        |
| `chestnuts` | 35  | 26 %      | 11 %       | 34 %     | 446 ms        |
| `ivy`       | 37  | 28 %      | 20 %       | 38 %     | 375 ms        |
| `woodpile`  | 29  | 21 %      | 27 %       | 33 %     | 304 ms        |
| `pumpkins`  | 27  | 14 %      | 26 %       | 24 %     | 339 ms        |
| `meadow`    | 96  | 20 %      | 13 %       | 28 %     | 236 ms        |
| `fog`       | 42  | 25 %      | 6 %        | 31 %     | 223 ms        |
| `frost`     | 180 | 13 %      | 8 %        | 28 %     | 264 ms        |
| `feast`     | 20  | 13 %      | 18 %       | 25 %     | 237 ms        |
| `leafpile`  | 19  | 11 %      | 29 %       | -        | 464 ms        |

The painting time is all four layers, the median of three runs on the computer of the user. In an earlier run on the same day, the forms of the sunflower field took 282 ms (`stubble`) to 379 ms (`blossoms`). The values of `leafpile` are from the middle of its arena, in a fight.

- **What failed.** Puddles from several round bays with a shade at each edge: they looked like stones. Now one outline goes around the whole puddle. Thin curled peels: they looked like worms. The lines of the rake on the gravel and the ridges in the fog as dark strokes: they looked like corrugated iron. Haze that looked good in the painting alone: in the game it made the ivy brown and hid the heap. Regular dots of mold: the apple looked like a strawberry. Red leaves on the meadow: they looked like enemies.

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

### The layers and the walkers of all places (built in version 39.0)

The later places (the ant nest, the picnic, the cave, the forest floor) are better than the first places. The user asked to bring their lessons back to the first places. Most of all: the layers, the things that move on the ground, and things that seem to float.

- **The rule of the layers.** A thing that stands or lies on the ground moves at the speed of the ground. Else it slides over the ground and seems to float. In the garden and in the garden at night, all plants grow in the lawn. Thus since 39.0, their layer moves at 30, as the lawn does. Before, it moved at 50, and the clover and the flat stars of leaves slid over the lawn. The depth comes from the near layer (85) and the blur layer (190), as in the forest floor. The picture of the floor is 5 % larger than the field (`SCENE_SCALE`), so that its edges never show. Thus on the screen, the floor goes 5 % farther than the speed of its painting. Since 76.1, `groundSpeed` of the background is the speed on the screen. The things of an arena (the hill of the queen, the cake, the stump) come in the arrival and go after the fight with that speed. Before, they went 5 % slower than the floor and slid on it: the user saw the hill of the queen move away from its base.
- **Tall things.** A layer can be faster than the ground only if all of its things are high above the ground. Examples: the heads of the sunflowers, the tops of the benches and of the tomato plants in the greenhouse, the surface of the pond. The things on the ground under them are in the layer of the ground: the seedlings of the sunflower field, and the cold frames, watering cans, stacks of pots and chili plants on the gravel of the greenhouse. `paintFloorThings` paints them sharp over the soft floor, in a canvas of the size of the plants layer. The sun and the shade of the roof bars of the floor fall on them too. Thus the benches pass over the things on the gravel.
- **The same light on layers that move together.** The ground and the plants of the garden get their spots of sun from the same seed (`LIGHT_SEED`). The night gets its moonlight from `MOON_SEED`, and the autumn garden its shade and light from `LIGHT_SEED`. Before, the plants of the garden and of the night had their own light, moved by 900 units. The forest floor does the same with its flecks of sun.
- **Free places.** When a plant and a stone move together, a plant that grows out of the stone is a clear mistake. The plants of the garden keep the path, its stones, the entrances of the nest and the trails of the ants free (`leavesFree` in `garden-shapes.ts`). The plants of the night keep the stones and the foot of the lantern free. The stones come from their own seeds: thus the lawn and the plants know the same places. The shared check is `clearOf` with the round `Spot` in `paint-shapes.ts`.
- **The walkers.** Each place has walkers now (the pond since 46.0, see below):
  - the garden: lawn ants from two entrances at the edge of the path (`gardenTrails`)
  - the sunflower field: ants in the furrow in the middle (`fieldTrails`)
  - the greenhouse: ants along the gaps between the boards of the path (`greenhouseTrails`)
  - the night and the autumn garden: wolf spiders that hunt alone (`loneSpiders` in `workers.ts`)
  - the cellar: house spiders on the slabs (`loneSpiders`)
- **The entrance of a nest** is a loose ring of crumbs around a dark hole, with no hard edge (`paintNestHole` in `paint-canvas.ts`). The first one was a round disc and looked like a button.
- **Walkers under tall things.** The walkers are in front of the plants layer (`LAYER.workers`). Where the plants layer is faster than the ground, an ant at the side can walk over a leaf. Thus in the sunflower field and in the greenhouse, the ants walk only in a band in the middle that no leaf reaches (`OPEN_BAND` in `sunflower-shapes.ts` and in `greenhouse-shapes.ts`). Unit tests check that the trails stay in the band. In the cellar, the spiders keep away from the crates at the walls for the same reason.
- **No outlines.** The stepping stones of the night lost their dark outline (the lesson of the cave).
- **The arena of a boss** (since 40.1). From the start of the entrance of a boss until the boss is gone, the flight stops: the player stands in the place of the boss. All layers brake softly to a stop in about 2 to 3 seconds (`paceToward` in `background.ts`, `inArena` in `view.ts`), and start softly again after the boss. The walkers walk on: the background keeps the time of the walkers (`time`) apart from the way of the floor (`travel`). The dust drifts on at a quarter of its speed. The user played it and liked it. It costs nothing in a frame.
- **The pond** keeps its layers: the lily pads float on the surface, and the surface is above the bottom. Since 41.0, dragonflies fly over it (see "The fliers").
- **The water striders** (since 46.0, `pondStriders` in `pond-shapes.ts`). Six water striders row on the open water of the pond. They walk on the surface, not on the bottom: the surface is the plants layer of the pond, so they move with it (`layer: "plants"` in `Workers`; the background then moves them at the speed of the plants layer). Their loops keep the drifts of duckweed and the groups of lily pads free (`surfacePlan` with a fixed seed: the surface and the striders know the same places). They move as the spiders do, in dashes (`loneWalkers` with `STRIDER_LOOK`), but faster and shorter: a stroke of 0.12 to 0.25 seconds, then they stand for 0.4 to 1.8 seconds. In a stroke, their middle legs sweep back (`runsAt` gives the step). Their picture: a long thin gray brown body that is lighter than the water, short front legs, very long middle and hind legs, and at each long foot a small soft light, where the foot presses a dent into the water. They have no rings of ripples: round rings looked foreign on the pond. A water strider is 46 field units wide, legs included: smaller than a real one, as the fliers are.

### The fliers: dragonflies, moths, butterflies, bumblebees and flies (built in version 41.0, more kinds in 43.0)

The user asked for more moving insects in the backgrounds, as the ants and the spiders: "dragonflies or flies". The pond was the only place with no moving life. Now three dragonflies patrol over the pond, and at night four moths flutter around the lamp of the lantern. The user liked them and asked for more in the other places ("mehr davon bitte, für die anderen level"). Since 43.0, each place above the ground has its fliers (see "The kinds of each place"). The ant nest and the cave are under the ground: they have none.

- **The big risk.** Bugfight is a shooter against flying insects. A flier in the background can look like an enemy. Then the player shoots at the scenery, or misses a real enemy. Thus each flier is clearly scenery:
  - It is soft: its picture is painted with a blur. It is flat (a picture, not a 3D figure) and has no dark outline: the light is at its top left, the shade at its bottom right.
  - Its colors are dull and pale: at most 25 % saturation, no pink (the enemy shots), no gold (the pollen), no bright blue (the weapon capsule). The unit tests check the colors. It is a little transparent (an opacity of 0.9 for a dragonfly, 0.85 for a moth).
  - It is under the haze and under the near layer (`LAYER.fliers`, between the walkers and the near layer). The reeds of the pond pass over the dragonflies.
  - There are few fliers. Each dragonfly patrols at a side of the field, and it flies out of the field and back now and then: the middle stays calm. The moths are only where the lantern is. Often, no flier is in the field.
  - The sim does not know them: they cannot be hit and they never shoot.
- **Height and shadow** (`flierInField` in `src/render/fliers.ts`). Each flier casts a soft shadow on its floor. The shadow moves with the floor. The flier is higher, nearer to the camera. Thus it is higher in the field than the place under it: by `lift` times its height (0 to 1) times the distance of that place from the bottom edge of the field. The flier moves faster down the screen than its shadow. At the bottom edge, the flier is over its shadow. Higher in the field, the flier is farther from its shadow. The eye reads the height.
  - The first version moved the flier away from the middle of the field, as a camera with perspective does. Then, in the bottom third of the field, the shadow was above the flier. The sun at the top left never casts a shadow up. The code review found this.
  - The pond: the shadows fall on the surface (50 field units per second), as the shade of the lily pads does. With a lift of 0.12, the dragonflies move at 53 to 56: faster than the surface and slower than the reeds (85). The sun casts the shadows to the bottom right (the direction of the shade of the pads), farther from a higher flier. A larger lift puts the flier too far from its shadow at the top of the field.
  - The night: the shadows fall on the lawn (30). In the pool of the lantern, the lamp is much brighter than the moon. Thus the lamp casts the shadows of the moths: they fall away from the lamp (`LAMP_SPREAD`). The lamp is higher than most moths. In the light of the moon only, a shadow does not show on the dark lawn. The moths have a lift of only 0.05: the roof of the lantern is in the plants layer and moves with the lawn. With a lift of 0.3, the moths left the lamp behind by up to 60 units at the top of the field.
- **The dragonflies** (`dragonflyFlight`, and `stopsFlight` and `flightAt` in `src/render/flight-paths.ts`): each one flies a closed round through 8 or 9 places of its patrol. It hovers at a place for 0.6 to 2.8 seconds with a small drift, turns sharply on the spot in 0.14 seconds, and darts straight to the next place (520 to 760 field units per second, with a soft start and end). Three of ten times, it glides in a curve (150 to 220 units per second, the head along the curve). Two places in a row are at least 70 units apart. The wings are a pale blur that shimmers a little: they beat too fast to see. Two looks: a darter (a dull olive brown) and a chaser (the dull blue gray of the powder on a male). A dragonfly is 60 field units wide.
- **The moths** (`mothAt`): each one flutters on a ring around the lamp that grows and shrinks. Its pace hurries and hesitates, it makes small loops, and it shakes fast and erratically. Some go around the other way. Their wings beat fast: the shader makes the wings narrower (`flap`, from above a wing that beats up or down looks shorter), and the body keeps its width. Two looks: a pale moth and a brown moth. A moth is 40 field units wide.
- **The code.** `src/render/flight-paths.ts` has the ways of flight, with no knowledge of the kinds: a round of stops and moves (`stopsFlight`: a hover or a landing at each stop; a dart, a glide, a bumble or loops between the stops), a wander along a loop in a zig-zag with a partner that chases (`wanderAt`, `chaseAt`), a circuit of straight lines with sharp corners (`circuitAt`), and a dance on the spot (`danceAt`). `src/render/fliers.ts` has the kinds: their looks, their colors, their plans of flight, the shadows and the place in the field. Neither has three.js calls. `src/render/fliers-view.ts` draws all fliers of a scene in one mesh (one draw call, no lights): first all shadows, then all fliers. Its sheet has 14 pictures of 128 pixels (ten looks and four shadows) with mipmaps. The table `LOOKS` gives the size, the opacity and the shadow of each look. Each picture has its own width of the body (`BODIES`): only the wings get narrower when they beat. A scene gives its fliers in `SceneArt.fliers`, or `null`.
- **A flier that sits** (`"land"` in `flightAt`) is at the height 0, exactly at its place on its floor. Thus it moves exactly with its floor, and it is on its shadow. Its wings lie folded (`flap` 0.45). At the end of its stop, it turns its head to its next way. A unit test checks that a fly on a pile moves exactly with the floor.
- **The sizes.** A worker ant is 16 field units, about 5 mm: 1 field unit is about 0.3 mm. The things on the ground have their real sizes (see the dung below). The fliers are smaller than their real sizes: a real cabbage white (5 cm) is about 160 units wide, and that is larger than an enemy. The span of a butterfly is 55 to 66 units. The bodies of the small fliers have about their real sizes: a bumblebee is about 33 units long (real: about 15 mm), a house fly about 20 (7 mm), a gnat about 11 (3 mm). The size of a look in `LOOKS` is the side of its picture, and the body fills only a part of it. The round shadow of a small flier is smaller than its picture (`spread`).

#### The kinds of each place (built in version 42.0)

- **The garden:** cabbage whites (`butterflies`), a pale gray white with gray tips on the forewings, not the cream white of the seeds of Seven. Each one wanders on a loop at a side of the field in a zig-zag, bobs up and down with each beat of its wings, and glides for a moment now and then. At one home, a second butterfly chases the first: it follows 0.6 to 1 seconds behind and circles it. Their wings beat (`flap` from 0.18 to 1), and the body keeps its width.
- **Dung with flies** (the user's idea, `src/render/dung-shapes.ts`, `src/render/dung-painter.ts`): at most one small pile in a tile, 200 to 360 units from an edge of the field (the dark leaves of the near layer pass over the outer part), on the layer of the things on the ground: it moves with the ground. The garden has the dropping of a hedgehog: a short, bent, dark brown piece of 100 units (about 3 cm) with two soft creases and a few dull glints of the shells of eaten beetles. It is a little funny, as in a cartoon. It has volume (`paintLump`: a light at the top left, a shade at the bottom right, a short soft shade on the ground) and no dark outline. The plants keep it free. Three house flies sit on it (`dungFlies`, along the dropping), take off now and then, buzz in short, tight loops close over it (`"loop"`), and land on it again. The forest floor has a small heap of 4 to 6 round pellets of a deer or a rabbit (each 25 to 40 units, about 8 to 12 mm), each a little glossy at its top left, with two house flies. A fox dropping (8 to 10 cm) would be 250 to 300 units: a boulder next to the ants. Thus there is none.
- **The sunflower field:** two bumblebees (`BUMBLEBEE_PLAN`, `flowerRoute`). Each one flies a round over the heads near its home, at one side of the field: it lands on a head for 1 to 3.5 seconds, and bumbles to the next head with a swing from side to side and a hop of height. The heads are in the layer of the heads (50 field units per second), not on the earth (26). Thus the floor of a bumblebee is the layer of the heads: its shadow falls on the heads and their leaves, as the shadows of the dragonflies fall on the surface of the pond. A bumblebee that sits on a head moves with the head. The painter and the bumblebees know the same heads: `sunflowerHeads` in `src/render/sunflower-shapes.ts` gives them from a fixed seed, as the garden does with its stones. A bumblebee is round, fuzzy and dark brown black, with one muted ochre band on its thorax and one on its abdomen, and a buff tail. It is not black and bright yellow, and it is not slim: in a screenshot of a fight with wasps and hornets, the long, sharp, orange yellow hornets look nothing like it.
- **The greenhouse:** two bumblebees pollinate the tomatoes, as bumblebees do in a real greenhouse. Each one flies a round over the tomato plants of one bed and lands near the middle of each plant, where its flowers are. The tops of the plants are in the layer of the benches and the plants (50): it is the floor of the bumblebees. The painter and the bumblebees know the same plants (`tomatoPlants` in `src/render/greenhouse-shapes.ts`, a fixed seed).
- **The picnic:** three house flies on the food at the sides of the blankets (`FOOD_FLY_PLAN`, `flowerRoute` over the things that are food). Each one sits on a cake, an apple, grapes or a sandwich for 1.5 to 5 seconds, then darts to the next food (or buzzes there in loops), and lands again. A fly that sits moves with its blanket (the floor, 30). On the lawn far from the blankets (at least 160 units from each blanket, away from the things on the lawn and the trails of the ants) lies a small heap of rabbit pellets, with three more flies. The house flies are dull gray, with dull red brown eyes and pale wings: compact, not long and thin as a mosquito.
- **The vaulted cellar:** two house flies circle under the lamp (`lampFlies`, `circuitAt`), as flies do under a lamp at a ceiling: on straight lines from corner to corner of their own circuit of 5 to 7 corners, 50 to 130 units around the lamp, at 70 to 110 units per second, with a sharp turn of the head at each corner (within 6 units before and after it). The lamp casts their shadows away from it, on the floor in its pool of light. The lamp is near the middle of the field (at 42 % of its width): the flies are the only fliers that come near the middle. They are small (about 20 units long) and dull gray, and there are only two.
- **The autumn garden:** two red admirals, one at each side (330 units from the edge: nearer to the edge, the dark frame hid their dark wings). They fly strong and straight with a small zig-zag, and glide for 1.6 seconds in each 4 seconds. Their wings are a brown black with a muted rust band (hue 14, 34 % saturation, 42 % lightness: no bright red, nothing pink) and pale gray spots at the tips. The bands and the spots make them readable on the dark brown earth.
- **The forest floor:** speckled woods: a dull dark brown with pale spots and a small eye near the tip of each forewing. They fly lower than the cabbage whites and glide more often, in and out of the dappled sun. In the fleck of sun nearest to a side, a loose column of 14 gnats dances (`gnatColumn`, `danceAt`): each gnat stays near the middle, darts a little to and fro, and bobs up and down (its height changes, and with it its place and its shadow). A gnat is a dark speck of 12 units with very faint wings: a pale speck looks like a dot of dust or a grain of pollen. The heap of pellets is at the left side, away from the trunk, the mound and the trails of the wood ants. The things on the floor keep it free.
- **Speed.** The math of the 7 fliers needs 2.7 microseconds per frame. With WebGL in software (SwiftShader, a window of 1600 x 900), the pond and the night run at 23.6 to 24.0 frames per second with the fliers and at 22.1 to 23.8 without them: no difference. With a graphics card (Metal), both run at 60. Since 43.0, the forest floor has the most fliers: 20 (four speckled woods, 14 gnats and two flies, 40 pictures with their shadows). Their math needs 6.9 microseconds per frame, and they are still one draw call. The forest runs at 60 frames per second in Chromium without a window, also with the flag for WebGL in software (the picture gets fewer pixels on a slow computer, see `resolution.ts`).

Tried and dropped:

- Dragonflies of 46 units with an opacity of 0.8, and patrols 150 units from the edge. In a screenshot of the full field, they were nearly invisible: the dark frame of the haze hid them. Now they are 60 units, and the patrols are 250 units from the edge.
- Shadows with a blur of 5 pixels and an opacity of 0.42: they did not show on the dark water.
- Moths of 28 units with a lightness of 54 %: small pale dots in the pool of the lantern, as small cream flowers. Now they are 40 units, with a lightness of 46 %.
- A lift of 0.3 for the moths (see above).
- A pile of dung 60 units from the edge: the dark leaves of the near layer hid it nearly all the time.
- A dropping of a hedgehog with a flat end and a lightness of 15 %: it looked like a dark slot in the lawn. Now it has a round, thin front end, a lighter brown (24 %) and two creases.
- Flies that sat at random places around the middle of a dropping: most of them sat on the lawn next to it. Now they sit along it.
- Gnats with pale wings of 0.3 opacity: a column of them looked like pale dots of dust. Now the wings have 0.16, and the body is thicker and dark.
- A heap of pellets that grew only with each new pellet: it stayed at one pellet. Now each try is a little farther from the middle.
- Red admirals with a lightness of 16 % and a rust band of 36 %, 230 units from the edge: on the dark earth and under the dark frame, they were nearly invisible.
- A bumblebee of 34 units and a house fly of 22 units (the side of their pictures): their bodies were only 8 and 3 units wide, a speck. The size of a look is the side of its picture, not the length of its body.

Known limits: a dragonfly is about as large as a mosquito, and it also has a thin body and four wings. In a screenshot of a fight with mosquitoes, it is clearly different: soft, pale, flat, no outline, no white wings. But a player who looks at the edge only for a moment can take it for an enemy. If the user sees this, make the dragonflies smaller or fainter. The shadow of a dragonfly shows well on open water, and little on duckweed. The round of a dragonfly repeats after about 15 to 25 seconds.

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

**The smoothing of the edges follows the screen (built in version 54.2).** In full screen, the game did not reach 120 frames per second on a screen of 120 Hz (the user, 2026-12-09). Measured on the computer of the user (Apple M3 Pro, Metal, without a limit of the frame rate, full screen of a 14-inch laptop: 3024 x 1700 pixels): 73 frames per second in a game. The time of a frame grew with the number of pixels. The smoothing of the edges (MSAA, 4 samples in a target of half floats) cost the most, because many layers cover the whole picture: without it, 155. The smoothing of the canvas did nothing (only a full rectangle comes to it) and cost about 10 %: without both, 175. The bloom: 121 without it, the bloom stays. Now the canvas has no smoothing, and a screen with a pixel ratio of 2 or more has no MSAA (`edgeSamples()` in `src/render/resolution.ts`): its pixels are so small that the steps at the edges are hard to see (the user compared both and agreed). A screen with a pixel ratio of 1 keeps 4 samples. Without MSAA, the edges of the 3D shapes (the trunk of the tree, the deck, the sign) showed steps (the user, 2026-12-09): since 56.0, a cheap smoothing of the finished picture (FXAA, `FXAAPass` after the output) takes the place of MSAA on a sharp screen. In full screen, a game then runs at 147 frames per second on the 14-inch screen and at 133 on the 16-inch one (163 and 154 without it).

**The limit of the frame rate (built in version 55.0).** A setting (the user's wish, 2026-12-09): "60" (the default, the user's choice: at most 60 pictures per second, which saves the battery of a laptop) or "Maximum" (a picture for each frame of the screen, 120 on a screen of 120 Hz). A browser shows a picture only with a frame of the screen: on a screen of 120 Hz, only 120, 60 or 40 pictures per second are smooth. A limit of 90 (the first idea of the user) would show the pictures after one frame and after two frames in turn: it jerks. Thus there is no 90. The frame loop skips a frame of the screen when less than 80 % of 1/60 second is over since the last picture (`drawsNow()` in `src/content/frame-limits.ts`); the sim goes on with the real time. The save game keeps the setting (schema version 8); without a data folder, it lasts until the tab closes, as the volume. Since 87.0, it is on the page "Graphics".

**The settings of the graphics (built in version 87.0).** The user's wish (2026-12-18): the test options of the address also in the settings. "Settings" → "Graphics" (`src/ui/graphics-screen.tsx`) has the frame rate, the resolution, the glow and "Show FPS" (`src/content/graphics.ts`). "Resolution": "Auto" lowers the pixels when the frames are slow (`src/render/resolution.ts`), "Full" always draws all pixels, "Half" draws half the pixels in each direction. "Glow" turns the bloom on or off. "Show FPS" shows the counter at the top right: the pictures per second, the time of the JavaScript of one picture, and the part of the pixels that the picture draws (under 100 %, the auto resolution made the picture less sharp). The picture changes at once (`Stage.setPicture`). The save game keeps the settings (schema version 18). The test options of the address (`?pixels`, `?bloom=0`, `?fps`) come before the settings. `?effects=0` and `?hide=` stay only in the address: they are tests that turn off parts of the game.

Budget: 60 pictures per second at 1920 x 1080 on a laptop without a graphics card of its own, with 300 enemies and 2000 particles. The prototype wave has only 40 enemies. The 300 are for the swarms of the full game.

A figure of 15 parts needs 15 draw calls, and its outline needs 15 more. The prototype draws each figure as its own group and measures. If this is too slow, all figures of one kind share their parts (instancing): 15 calls for all ants.

## 7. Controls

- The mouse moves Seven directly: the move of the mouse is the move of Seven, with no delay and no top speed. The field stops him at its edges. This is the control of the reference game, and it makes dodging exact.
- During the game, the browser hides the mouse pointer and keeps it in the window (Pointer Lock API). Esc frees the pointer and pauses the game.
- Hold the left mouse button: spray. Right mouse button: one charge of the special weapon. Over the field, the right mouse button opens no menu of the browser.
- Keyboard as a second way: arrow keys or WASD move Seven with a fixed speed. Space sprays. The key F fires the special weapon.
- **A gamepad** as a third way (since 77.0, the user's wish: "Steuerung mit einem Gamepad", with an Xbox controller). Chrome gives a known controller the "standard" mapping of the Gamepad API. The browser shows a gamepad to the page only after the player pressed one of its buttons. `src/game/gamepad.ts` reads it.
  - In the game (`src/game/controls.ts`): the left stick moves Seven, as fast as the keys at its edge and slower near its middle. A round dead zone of 0.22 removes the drift of a stick at rest. The cross moves Seven as the keys do. Hold RT or A: fire. LT or X: one charge of the special weapon. RB, LB or Y: the next weapon (as the key E). Start: pause.
  - A button that is still held from the menu (Start, A) is no new press in the game, and a held A fires only after a new press. Else Start in the pause menu goes on and pauses again at once, and A on "Fight" fires at once.
  - In the menus (`src/ui/gamepad-menu.ts`): the cross or the stick moves the focus to the next button in its direction. The first press gives the focus to the main button of the screen (`data-main` of `ActionButton`). A presses the button with the focus. With no focus, A presses the main button of the screen, or else gives the focus to the first button (in the workshop). Start does the same as the Enter key. B does the same as the Esc key, and in the pause B goes on. A held direction moves the focus again after 0.42 second, then every 0.15 second. The menus work on the keys that already exist, so a new screen needs nothing for the gamepad. The focus does not go to the small buttons at the top right (the log, the music, the sounds, the full screen): they are for the mouse (96.0; the user, 2026-12-22). It also does not go to a button that has its own button on the gamepad (`data-pad-key`, 97.0; the user, 2026-12-22): Back (B) and the arrows of the map (LB and RB, as for tabs). These buttons show their button of the gamepad. "Gear" is a choice as the others and shows no button (97.1; the user, 2026-12-22).
  - View (the small button at the left of the middle) opens the gear on the map, in a workshop, in the pause and in a game of the campaign, and closes it again (97.0; the user, 2026-12-22). In a game, the fight stands still and the player only looks at the gear.
  - The device that the player used last (`device` in `GameInfo`, also in a menu) changes the hints of the lessons: they show RT, LT, RB or the stick (`src/ui/pad-button.tsx`) and name the buttons of the gamepad. The line of the controls on the setup screen changes too. A move of the mouse or a key of the game makes the device the mouse again.
  - A hit on Seven shakes the gamepad a little (0.14 second), and his death strongly (0.42 second), if the gamepad has a motor. Only a gamepad in use shakes.
  - A press on a gamepad is no user activation for the browser (the HTML standard counts only keys, the mouse and touch). Thus the pointer lock fails after a press of A on "Fight": the pointer stays free, and the stick still flies. Chrome can also hold the music and the sounds back until the first click or key in the page.
- **Touch** as a fourth way (a plan, not built yet): the left half of the screen moves Seven, the right half fires while the player holds it. The plan and a sketch are in `TOUCH-CONTROLS.md`.
- The hit area of Seven is a circle of 15 units radius. It is much smaller than his picture of 77 units. This is usual in the genre and feels fair: a shot that only touches a wing does not count.

## 8. Weapons and hits

Gas is different from a bullet. This makes Bugfight its own game:

- A nozzle makes puffs while the player sprays. A puff flies up, becomes slower, grows and goes away after about one second.
- "Zitronella-Nebel" reaches about 260 units, a little more than a quarter of the height of the field. The player must fly near to the enemies. The first reach was about 500 units. The user asked for a half of it, and for a gas that is a little stronger in return. The numbers of a weapon are in `src/content/weapons.ts`.
- A puff does not stop at an enemy. Gas is an area of damage: an enemy in a puff takes damage 10 times per second, and more puffs on it do not hurt more. The first plan was a wait time for each pair of puff and enemy. The area is simpler, and the damage does not depend on the number of puffs, which makes the balance easy.
- Thus gas is strong against a group and weak against one hard enemy.
- **The weapon shows on Seven** (the user's rule). Each weapon has its own part and its own color: the spray is the yellow tank on his back with the spray nozzle, the "Kernspucker" the drum on his back with its barrels, and the "Brennglas" (since 13.0) a lens in front of his head. The lens is in front, because the beam starts in the glass.
- **"Kernspucker"**, the second weapon: a revolver drum with 24 cherry stones on his back, and a long barrel. The first drum had 6 stones, and the user found that too few. The user tried 12 and then 24, and 24 feels good. From 15.0 to 75.0, a curved feed tube joined the drum on his back to the breech of the barrel (the user's wish then). In the new look of 76.0, the drum has no tube, as on a picture of the user: a revolver drum with a thick brass rim and a face of dark bronze. The drum on Seven shows 19 stones in three rings (12, 6 and 1), and a stone stands for one or two: 24 stones are too small to see. The display at the bottom left shows all 24. A stone is fast and hard, hits only the first enemy and is gone. It is the opposite of the gas: strong against one enemy, weak against a group. Each shot takes one stone, and the player sees the stones in the drum. An empty drum locks the weapon until it is full again (1.2 seconds), as the tank does. A drum that is not empty starts to fill again after 0.4 second without a shot. Each level makes a stone a quarter stronger than the level before, and a little larger. No level adds a stone (until 2026-12-13, the levels 4, 7 and 10 did: with the double barrel, the level 4 gave four barrels, and the user did not want that). Only the double barrel gives a second stone.
- The weapon that Seven does not carry fills again in the background.
- Seven started with the "Kernspucker" until version 11.0: the user asked that the gas is not the first weapon. Since version 13.0, the player chooses the primary weapon on the setup screen: the "Brennglas" or the "Kernspucker" (see "The choice of the primary weapon").
- Since version 66.0, the key E does the same as the mouse wheel. In the campaign, where Seven has no gas, both change the special weapon.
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

The state of all gauges is in `player.gauges` (`Gauges` in `src/sim/state-player.ts`), one entry for each weapon. The record in `src/sim/weapon-kinds.ts` connects the sim logic of each weapon: its fire, the move of its shots and its hits. `step()` runs them in two fixed orders: the weapons fire in the order gas, seeds, lens, dandelion, and the shots move and hit in the order gas, seeds, dandelion, lens. The cockpit gets one value for the gauge of the weapon that Seven carries (`HudGauge` in `src/game/game.ts`), only for a screen reader: the eye sees the gauge on Seven (see section 12). The record `WEAPON_UI` in `src/ui/weapon-ui.ts` has the parts of the displays that are different for each weapon: the words of a new level ("Double shot").

The picture is a list of layers in `src/render/view.ts`: one entry for each view, with its object, its update, its reset and its disposal. Two lists give the order of the layers in the scene (`SCENE_ORDER`, the transparent things draw in this order) and the order of the updates (`UPDATE_ORDER`).

A new weapon needs:

- In `src/content/weapons.ts`: its name in `WeaponName` and `WEAPONS` (a primary weapon also in `PRIMARY_WEAPONS`), its kind of gauge in `GAUGE_KINDS`, and its numbers.
- In `src/sim/`: its own file (its fire and the move of its shots), its hits (`hits.ts`), its list of shots in `GameState`, its events, and its entry and its place in the two orders in `weapon-kinds.ts`.
- Its look: its part on Seven (`src/models/seven.ts`), its stand (`src/models/armory.ts`) and its effects (`src/render/effects.ts`). A weapon with shots in the air also needs a view of its shots (`src/render/`), with its layer and its place in the two orders in `view.ts`.
- Its displays: its texts (`weaponNames` and the words of a new level in `src/ui/texts.ts`), its icon (`src/ui/weapon-icons.tsx`, for a primary weapon), its entry in `WEAPON_UI`, and its gauge on Seven (`gear()` in `src/models/seven.ts`).

The compiler shows each missing part.

The special weapons (the chestnut rocket, the silk bomb, the snowberries and the touch-me-not) have two records of their own. `SPECIAL_SIMS` in `src/sim/specials.ts` has the sim of each one: its speed at the start, its gain of speed, its radius, the end of its way and its burst. The fire, the flight and the hits of all special weapons use it. `SPECIAL_LOOKS` in `src/render/special-looks.ts` has the look of each one: its flight, its burst, its particles, the shake of the screen and the hold of the game. Each look has its own file, for example `src/render/rocket-look.ts`. The type of the event of a burst comes from the name of the weapon: `rocket-burst`, `silk-burst`, `berries-burst` (`burstTypeOf()` in `src/sim/events.ts`).

A new special weapon needs:

- In `src/content/weapons.ts`: its name in `SPECIAL_WEAPONS` and its numbers.
- In `src/sim/specials.ts`: its burst and its entry in `SPECIAL_SIMS`.
- Its figure in `SPECIAL_FIGURES` (`src/models/specials.ts`). The flight and the stand on the setup screen show it.
- Its look file in `src/render/` and its entry in `SPECIAL_LOOKS`.
- Its icon and its used icon in `src/ui/weapon-icons.tsx` (`SPECIAL_ICONS`, `USED_SPECIAL_ICONS`), and its name in `specialNames` in `src/ui/texts.ts`.
- For the campaign: its price in `SPECIAL_PRICES` and its place in the stock of the workshops (`src/content/workshop.ts`, `src/content/campaign.ts`), its thing in `WORKSHOP_ITEMS`, and its text in `itemTexts`.

The compiler shows each missing part. Only the bot knows the silk bomb by name: it fires each special weapon but this one.

### The choice of the primary weapon (built in version 13.0)

The user asked to choose the primary weapon at the start, as the enemies: the burning glass or the "Kernspucker", with a turning picture of the weapon. Since 15.0, the dandelion is the third item.

- **The setup screen** has a row "Weapon" ("Waffe") between the location and the enemies: "Burning Glass" ("Brennglas"), "Seed Spitter" ("Kernspucker") and, since 15.0, "Dandelion" ("Pusteblume"). The "Kernspucker" is the default (the user's wish).
- **A real choice:** in the game, Seven carries two weapons: his primary weapon on the key 1, and the gas on the key 2. The mouse wheel changes between the two. The other primary weapon stays at home. Until 51.0, the cockpit showed "1 Lens · 2 Gas" or "1 Seeds · 2 Gas"; since 52.0, the weapon pops up on Seven. The controls say "Wheel, 1 or 2".
- **The weapon on a stand:** on the setup screen, the chosen weapon turns slowly under the panel, in the place of Seven: the glass in its brass ring on its arm, the revolver drum with its stones, or the dandelion clock. They are the same parts as on Seven (`LENS` and `DRUM` in `src/models/seven.ts`, the figures in `src/models/armory.ts`). The view (`src/render/armory-view.ts`) puts the middle of the weapon in the middle of the turn, tilts it a little to the camera, and turns it once in about 7 seconds. A new choice pops in, as the enemies do.
- **The panel** is 50 units of the field width wide since 13.0, and the enemies have 4 columns: thus the panel has room for the new row, and the weapon has room under it.
- **The game** keeps the choice for the next games. Each game starts with the primary weapon. The address option `?weapon=lens` chooses the burning glass. With `?weapon=spray`, each game starts with the gas, and the primary weapon is the "Kernspucker".
- **The bot** takes the gas for an earwig with armor, its primary weapon for a beetle, a bombardier, a stink bug, a nest and an orb weaver, and else the weapon of the start. It wins each wave with each primary weapon.

### The parts of the "Kernspucker" in the free play (built in version 90.0)

The user wanted to test the ways of the forks without the campaign (2026-12-21: "I want to be able to test things").

- **The button** "Seed Spitter parts" ("Kernspucker-Teile") is in the row "Gear" of the setup screen (see "The gear of the free play" below). It opens the screen "parts" (`src/ui/parts-screen.tsx`). Esc and "Back" go back to the setup.
- **The parts screen** has one row for each part with a fork: the stones, the coating, the barrel, the drum and the attachment. Each row has the way of the part (the plain way before the fork, then the two ways of its fork) and its step (1 to 3). Each way has an icon (`src/ui/way-icons.tsx`) and a tip with what it does. The tip of a step tells its values. The drums "big" and "fast" of the address options are not in it: no fork sells them.
- **The setup keeps them** for the next games of the free play (`setup.gear`, schema version 19, `freeGearSchema` in `src/content/forks.ts`). The campaign keeps the parts that Seven won. The self-test uses no parts. The address options (`?core=`, `?steps=`, and so on) go on top.

### The gear of the free play (built in version 90.0)

The user found the setup screen hard to use (2026-12-21): too many small rows, and then no clear order. Now the setup has three parts, each with an orange heading (`SECTION_LABEL` in `src/ui/choice-style.ts`): "Location" ("Ort"), "Gear" ("Ausrüstung") and "Enemies" ("Gegner"). The labels of the groups in a part stay small and cream.

- **"Enemies"** holds the tabs "Waves" and "Bosses" with the waves, the families and the grid of the enemies, and under them the three settings of the round (amount, toughness, pollen) with "Fight!" at their right. "Fight!" is lower there than on the other screens (`flat` of `ActionButton`): the panel still fits without a scrollbar, at 1280 × 720 and on a phone (390 × 844). The line of the controls is under the row.
- **Nothing moves while the player chooses** (the user, 2026-12-21: "uneasy when selecting because it moves things"): the families keep the room of their yellow dots, the bosses (one row) take the room of the families and the enemies, the first row of the enemies keeps the height of the buttons of the waves, and the hint "Choose at least one enemy." has the room of the line of the controls. The three icons of a full wave overlap a little, and the name of the enemy under the mouse shows next to the families: the waves need the whole row. A browser test checks it at 1280 × 720 (`e2e/bugfight.spec.ts`). On a phone, the browser makes the small texts larger: there the panel can still move by a few pixels.
- **Back to the setup from the pause** (the user, 2026-12-21: Esc in the free play led only to the title): the pause of the free play has "Resume", "Choose fight" ("Kampf wählen") and "Main menu". "Choose fight" ends the game and shows the setup with its choices. The pause of the campaign keeps "Resume" and "To the map".
- **No setting "Drops"** any more (the user, 2026-12-21): the talismans (the lucky clover) do this now. The free play has the normal drops. An old save game keeps its field: the schema drops it.
- **The last enemy goes out too** (the user, 2026-12-21: before, the player could not take it out). Then the round has no enemy: "Fight!" is off, and a line says "Choose at least one enemy." (`canFight()` in `src/content/rounds.ts`). A boss fight needs no enemy in the waves. The game does not start such a round either.
- **The basics of the workshop** (the user, 2026-12-21: "we actually need the firepower and magazine level from the workshop"), under the buttons of the gear (`src/ui/basics-choice.tsx`): three steppers with stripes, as many steps as the workshops sell. The fire power at the start (1 to 7: the strength of the workshop), the magazine of the "Kernspucker" (0 to 4 steps, each 15 % more shots; the value shows the shots) and the charges of each special weapon (0 to 2 steps, one more charge each). The save game keeps the magazine and the charges in `setup.upgrades` (schema version 19). The self-test uses none.

- **The row "Gear"** has three big buttons (`src/ui/loadout-buttons.tsx`): the special weapon (its icon and its name), the talismans (their icons, and "Talismans 2/3") and the parts of the "Kernspucker" (the icons of its five parts). Each one opens its own screen: "specials", "talismans" or "parts". Esc and "Back" go back to the setup.
- **The screens of the special weapon and of the talismans** (`specials-screen.tsx`, `talismans-screen.tsx`) show big items with the picture over the name (`pick-board.tsx`). A board under the grid tells what the item under the mouse or the keyboard does, else the item that is on.
- **Only the "Kernspucker":** the free play has no choice of the primary weapon for now (the user, 2026-12-21). An old choice of the save game does not count. `?weapon=lens` (or `dandelion`) still gives another one, for tests.

### The swivel barrels (built in version 90.0)

The user wanted a second way for the attachment fork of chapter 5 in the place of the crank (2026-12-21): the fire rate comes only from the sugar rush. A prototype of the swivel barrel (branch `proto/bugfight-swivel`) did not convince the user as a way of a fork. Thus it is a setting: the user wants to play a chapter with it first.

- **The setting** "Barrels" ("Rohre") in the settings: "Straight" ("Gerade", the default) or "Swivel" ("Schwenkend"). The save game keeps it (`barrelAim`, schema version 19). It works at once, also in a running game, in the campaign and in the free play.
- **The swivel:** the barrels of the "Kernspucker" turn to the side to which Seven flies. At the speed of the keys (900 units per second), they reach 20° (`SWIVEL_DEGREES` in `src/content/barrel-aims.ts`). They follow the flight with a short delay (0.12 s), so that a jump of the mouse does not flick them. When Seven stops, they turn back to straight up. Each stone flies in the direction of the barrels (`src/sim/swivel.ts`, `src/sim/seeds.ts`).
- **The picture:** the barrels turn on Seven, in both looks. The attachment does not turn.
- **The other weapons** shoot straight up, as before.

### The dandelion (built in version 15.0)

The user chose the dandelion ("Pusteblume") as a third primary weapon from four ideas. A subagent began it and stopped on a refused tool call; the lead built it from its numbers.

- **The idea:** Seven blows a dandelion clock. Each seed is a small seed under a white parachute of fine hairs. It drifts and seeks its own target. One seed is weak, but there are many. Slow and soft, but it aims by itself: good against fast enemies (wasps) and enemies at the side, weak against armor.
- **The clock:** 30 seeds. A puff blows 3 of them in a fan (0.38 radians between two seeds), 3 puffs per second. An empty clock locks the weapon until it has grown back (2.4 seconds), as the drum does. A clock that is not empty grows again after 0.6 second without a puff.
- **The flight:** a seed starts fast (560 units per second) and slows to its seek speed (330) or, with no target, to a drift (120). It seeks the nearest enemy within 480 units roughly in front of it (at most 0.6 radian off its heading), and turns to it by at most 2.6 radians per second, but only in the first 1.2 seconds of its flight; then it only drifts. The first build saw 620 units and 1.9 radians and steered all its life: the user found that the seeds found each target from each place. Now the player must aim roughly, and the seeds only correct a small miss. A seed loses its target when the target leaves this reach (too far, or more than 0.6 radian to the side): it does not make a U-turn. It flutters to the side. It lives 3.2 seconds. Each seed finds its own target, so a puff often spreads over a group.
- **The damage:** 4 per seed. A try with 3 together with the narrow view was too weak: the bot lost against all enemies. The closed covers of an earwig take 2/3 of it (as for a stone), the plates of a rhino beetle take half of it. A seed goes through the web of an orb weaver: the fine fluff slips through the mesh, as the gas does.
- **The levels:** each level makes a seed 15 % stronger and turn 5 % faster. The levels 4, 7 and 10 add a seed to each puff. The words of a new level are "More fluff" or "Stronger fluff" ("Mehr Flugsamen", "Stärkere Flugsamen"), and the stripes of these levels are taller.
- **On Seven:** a white ball on a green stalk in front of his head (`CLOCK_PART` in `src/models/seven.ts`). The ball gets smaller and loses its tufts while the clock loses its seeds. A bald clock shows only its green head. The stand of the setup screen shows the same clock.
- **The seeds in the air:** one instanced mesh with a shader (`src/render/fluff-view.ts`): a small brown seed, a thin stalk and a half circle of fine white hairs, turned along the flight. A hit and a bald clock throw soft white hairs (`src/render/effects.ts`).
- **The cockpit:** until 51.0, a round gauge with the green head and one hair with a white tuft for each seed. Since 52.0, only the clock on Seven shows the seeds.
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
- **The cockpit:** until 51.0, a thermometer in a round frame, in the look of the pressure gauge (`src/ui/heat-gauge.tsx`). The liquid goes up while the lens burns. Over 75 %, the scale is red and the bulb gets white-hot. A locked lens pulses red. The cockpit has no words for a locked weapon (the user's wish, since 13.0): the gauge pulses, and the keys of the weapons stay under it. Since 52.0, only the glow of the glass on Seven shows the heat (see section 12).
- Logic: `src/sim/lens.ts` (the heat gauge) and `beamHits()` in `src/sim/hits.ts` (the beam, the focus and the damage). The bot uses the burning glass as its primary weapon too (see "The choice of the primary weapon").

### The special weapons (built in version 15.0)

The user asked for special weapons on the right mouse button: a chestnut rocket and a silk bomb. The mechanic (the jumping spider) made the silk bomb for Seven.

- **The choice:** the player chooses one special weapon on the setup screen, in the row "Special" ("Spezial"): "Chestnut Rocket" ("Kastanien-Rakete") or "Silk Bomb" ("Seidenbombe"). The chestnut rocket is the default. The rows "Weapon" and "Special" share one row of the panel, so the panel does not get taller. The address option `?special=silk` chooses the silk bomb.
- **Fire:** the right mouse button or the key F. One press fires one charge. A key that the player holds fires only once. After a shot, the next one waits 0.45 second: a double click does not cost two charges. A press in the menus does not fire at the start of the game.
- **Charges:** Seven has 3 charges at the start of each game. The count is in the state (`player.charges`). Each new game fills them. `refillCharges()` in `src/sim/specials.ts` fills them too: for the step "rocket" of a lesson and in the debug panel. A press with no charge left fires nothing. The sim sends the event `special-empty`, and the cockpit jolts the empty icons.
- **The chestnut rocket:** a spiky green chestnut shell. It is open at the top, and the glossy brown nut shows. It flies straight up from the head of Seven and gets faster: from 380 to at most 1500 units per second. It bursts at the first enemy that it touches, or after 520 units. Smoke and sparks trail behind it, and a flame of fire glows at its back.
- **The burst of the rocket:** area damage in a circle of 150 units. The damage is 100 in the middle and falls in a straight line to 35 at the edge. It kills each small enemy in the circle. It is a blast, as the burst of a caterpillar: it hurts an earwig with armor fully, and it breaks the plates of a beetle (the plates take its damage first). The gas does not hurt a stink bug, but the rocket does. It also kills a caterpillar: the caterpillar bursts in the same tick, and a chain can follow. The enemy shots in the circle (drops and stink bombs) are gone, and the stink clouds in it fly away. The picture: a white-hot flash, a ring of fire that flies to the edge, 18 spines of the shell that fly out in all directions, hot sparks, pieces of the shell and of the nut, and dark smoke. The screen shakes strongly, and the game holds for 0.06 second.
- **The silk bomb:** a white ball of silk, wound with threads, with a teal band and a knot on top (teal is the color of the mechanic). Seven throws it forward. It flies 360 units in 0.55 second in a short arc: it is larger at the top of the arc, and its shadow stays on the ground. It bursts at the end of its way, or earlier at the first enemy that it touches.
- **Orb weavers are immune to the silk bomb** (the user asked, and the lead decided): silk is their own stuff, so they climb out of the net at once. Against them, the chestnut rocket is the better special weapon: it tears their webs.
- **The net:** the burst is a web of silk with a radius of 160 units: 12 spokes and 4 rings, as a real web. It opens fast, stays a moment and fades. Each enemy in the net is wrapped in a cocoon for 3 seconds, a boss for 1.2 seconds (`bossPart`; the user, 2026-12-14). The net also catches the enemy shots in it. The silk does no damage.
- **A wrapped enemy** does not move and does not attack. Its times wait: its state, the fuse of a caterpillar, the rest of a stink bug. The attacks of its kind pass it by. Its body does not hurt Seven. It takes damage as usual. A new net on it makes its time full again. The picture: white threads in all directions around the enemy and a pale veil of silk. The threads close around the enemy when the net catches it. The enemy moves only a little in its silk. In the last 0.7 second, the threads shake and get loose: the player sees that the enemy gets free soon. Then the silk tears, and white bits fall off (the event `silk-torn`).
- **After the cocoon:** the place of an enemy often moves on while it is wrapped (an ant in the block). Thus the enemy glides back into its path in 0.5 second. It does not jump.
- **The setup screen:** the chosen special weapon turns on the stand under the panel too, smaller, at the right of the primary weapon (`src/render/armory-view.ts`, the figures in `src/models/specials.ts`).
- **The cockpit:** 3 small icons of the chosen special weapon on a small board: a spiky chestnut or a ball of silk. A used charge is a pale outline. Until 51.0, the board also showed the key under the icons (a mouse icon with the right button marked, and "/ F"); the first build showed "RMB", and the user did not know the short form.
- **The bot** fires no special weapon in the play tests of the waves: a rocket changes the course of a game much, and the tests of each wave must stay stable. With `createBot({ rockets: true })` (and with `?bot` in the browser), it fires a chestnut rocket at a group of at least 5 enemies that are at their places, at most once in 6 seconds. A play test checks this in the first wave.
- **The debug panel** has the button "Refill specials".
- Logic: `src/sim/specials.ts` (the shots, the bursts, the charges) and `src/sim/cocoons.ts` (the cocoons). The numbers are in `SPECIAL`, `CHESTNUT_ROCKET` and `SILK_BOMB` in `src/content/weapons.ts`. The pictures: `src/render/rocket-look.ts` and `src/render/silk-look.ts` (the flight, the burst and the particles of each one), `src/render/specials-view.ts` and `src/render/special-bursts-view.ts` (the views that show them), `src/render/cocoons-view.ts` (the cocoons) and `src/render/effects.ts` (the particles).

### The things of the workshops of chapter 3 (2026-12-14)

The workshops of chapter 3 sell a third special weapon, two new talismans and a third place for a talisman. `STOCK_OF_CHAPTER_3` in `src/content/campaign.ts` has the steps that they sell. `src/content/workshop.ts` has the prices.

**The fork of the drum** (`DRUM_FORK`; since 100.0 in the workshops of chapter 7, no longer in chapter 3). The balance notes of the enemies and bosses of chapters 3 to 7 before 2026-12-23 still use a gun with the refill drum. Without it, the bosses of chapter 6 took 20 to 30 % longer. Thus they have fewer hit points since 100.0 (the Walking Leaf 10,000, the Atlas Moth 12,500, the praying mantis 23,000), and so has the Diva of chapter 7 (16,000). The bot (12 games each, with the firefly): 99, 87, 122 and 85 seconds. The first way is free at the fork. The step 2 costs 200 pollen, the step 3 costs 300. The player can buy the other way later, as at the other forks.

- **The refill drum:** a kill gives back the stones that Seven shot at the enemy, at most 3. A boss gives back one stone for every second shot that hits it. From the step 2 on, a stone that came back is fresh: it glows light blue and does 130 % of the damage (step 3: 160 %). The first idea was more stones for each kill. It did nothing, because an enemy that a stone kills gives back all its stones already.
- **The finale drum:** the last stone of the drum is a blast stone. It does 4 times the damage in a circle of 120 units. The steps 2 and 3 give 2 and 3 blast stones. The stones before them glow more and more, and the clicks of the drum get higher.
- **The balance:** the refill drum is the better one against swarms and blocks, the finale drum against tough enemies and bosses. The bot measured it with the double barrel at fire power 4 (8 games, seconds until the win):

| Enemies         | Plain drum | Refill, steps 1 / 2 / 3 | Finale, steps 1 / 2 / 3 |
| --------------- | ---------- | ----------------------- | ----------------------- |
| Army ants       | 17.0       | 14.4 / 14.1 / 14.0      | 15.9 / 15.5 / 15.8      |
| A block of ants | 29.3       | 28.0 / 23.2 / 23.0      | 27.6 / 27.0 / 26.7      |
| Beetles         | 59.5       | 46.7 / 46.0 / 37.3      | 57.6 / 41.3 / 30.6      |
| Seed cracker    | 95.6       | 84.6 / 79.3 / 73.5      | 81.0 / 74.8 / 70.2      |
| Bullet ant      | 87.0       | 76.6 / 74.9 / 74.2      | 75.4 / 70.1 / 64.0      |

**The snowberries** ("Knallerbsen", 120 pollen). The white berries of the snowberry bush pop when somebody steps on them.

- One charge throws 9 berries in a wide fan. A berry pops at the first enemy that it touches, or at the end of its way. A pop has a radius of 82 units and the damage 22. It destroys the enemy shots in its circle.
- One handful hurts each enemy only one time. Thus the berries are strong against a cloud of small enemies and weak against one strong enemy.
- Against army ants, mosquitoes and ants, one charge kills 7 to 10 enemies. A rocket kills about 4. The berries kill no wood ant and no carpenter ant, but the rocket does. With the damage 45, the berries were better than the rocket everywhere.
- Its power (a step in the workshop) makes each pop larger and stronger. With one step, the berries kill wood ants too. "Extra charge" gives one more handful.

**The two new talismans** (`src/content/talismans.ts`):

- **The maple seed** (200 pollen) flies in circles around Seven. It catches an enemy shot or hits an enemy with the force of 3 stones. Then it spins away and comes back after 1.6 seconds. It helps a player who stays near the enemies.
- **The nettle leaf** (140 pollen) stings back. When something hits Seven, a burst with the force of 8 stones hurts all enemies in a circle of 270 units. It destroys the enemy shots in a circle of 420 units. It also works when the acorn cap takes the hit. It helps a player who gets many hits.

**The third place for a talisman** ("Extra loop", "Extra-Schlaufe" since 102.0: the second loop in chapter 3 had the name of the third one; 250 pollen) is one more loop on the belt of Seven. The workshop sells it one time. The gear and the gauges then show three sockets.

**The bench.** All things of chapter 3 do not fit on the old bench. Thus the bench has pages with tabs as soon as its things have no room on one bench (`shopLayoutOf()` in `src/render/bench-places.ts`; since 96.0, see "Pages from chapter 3 on" in CAMPAIGN.md). The strength and the magazine have their own mat. The benches of the chapters 1 and 2 stay as they were.

**The data file.** The new things are only new names in lists that schema version 11 has. The third place is the number 3 in the field `places`. Thus there is no migration. An app before this version cannot read a file with a new name: it shows an error and does not change the file. The scenes, the enemies and the levels came into the file in the same way.

**Logic:** `src/sim/seeds.ts` (the drums), `src/sim/specials.ts` (the berries), `src/sim/blast-circle.ts` (what each blast of Seven does in its circle), `src/sim/maple.ts` and `src/sim/nettle.ts`. Pictures: `src/render/berries-look.ts`, `src/render/talismans-view.ts`, `src/render/refills-view.ts` and `src/render/finale-view.ts`. The new events play existing sounds (`src/audio/event-sounds.ts`). To test a drum, use `?campaign=<level>&drum=refill&steps=3`.

### The things of the workshops of chapter 4 (2026-12-14)

**Since 102.0 (the user, 2026-12-24), the coating comes in chapter 5 and the attachment in chapter 4.** The two sections "The things of the workshops" keep their old place in this file. The balance tables of both are from before the swap.

The workshops of chapter 4 sold a coating for the stones, one more step of the strength and of the magazine, a fourth special weapon and the talismans. Two talismans are new: each workshop of the game can deal them. `STOCK_OF_CHAPTER_4` in `src/content/campaign.ts` has the steps that they sell. The ways of the first two forks stay on the bench: a player who has the step 1 of his piercing stones can still improve them.

**The coating of the stones** (`COATING_FORK`). Seven dips his stones into something: chili oil or the resin of a pine. The coating goes on top of the stones that he uses (the user, 2026-12-14: an addition to the choice that he made, not a new one). At first, the new way replaced the piercing or the splitting stones. Then a player gave up a way with three steps for a way with one step.

- **Two layers.** `forks.core` is the kind of the stones ("plain", "pierce" or "split"), and `forks.coat` is their coating ("none", "chili" or "resin"). For the player, the weapon still has three parts: stones, barrel and drum. The coating is the second layer of the stones. A later chapter can add a second layer to the barrel or the drum in the same way: a fork with its own field, and `underOf()` in `src/content/forks.ts` says what is under it. The attachment does this for the barrel.
- **The steps.** Each coating has its own four steps (280, 400 and 500 pollen). The second coating costs 250 pollen, as each second way. The player keeps both, and changes on the map for free. The fork counts as passed when he owns one of the coatings.
- **Two answers (103.0, the user, 2026-12-24).** The chili only hurts, the resin only slows ("harz sollte gar keinen schaden machen, sondern nur verlangsamen"). Until 102.2, both did too much damage: the chili 120, 155 or 190 % of the damage of the stone for each hit, with a fire that jumped to other enemies, and the resin made the stones 30, 90 or 180 % stronger.
- **The chili** sets each enemy on fire that a stone hits. The fire burns for 3 seconds: 6 pulses, one each half second, also through armor. Each pulse does 15, 20 or 25 % of the damage of a plain stone at the strength of Seven. The barrel does not count: else the double barrel would light a weaker fire than the long one.
  - An enemy burns only once. A new hit starts the 3 seconds again, but the fire gets no stronger. The next pulse still comes at its time.
  - A fire never goes over to another enemy (the user). Thus a burning woodlouse gives no fire to the next one either.
  - Step 4, the flare ("Stichflamme"): a fire that burns out with no new hit does 100 % in its last pulse. So the player lights an enemy and shoots at the next one.
- **The fires of others** follow the same rule: the snowberries with their last step share their damage over the 6 pulses, and a burning spot of the midday heat gives a fire with 24 damage in each pulse. Of two fires on one enemy, the stronger one burns on.
- **The resin** sticks each enemy that a stone hits, and the enemies in 80 units, for 2, 3 or 4 seconds. They move and attack with 50 % of their speed. A stone hurts them no more than others.
  - Step 4, the hard resin ("Erstarrt"): at the fourth stone on an enemy that sticks, it stands still for 1 second. It works once on each enemy: else a strong one would stand still all the time. The splash does not count as a hit.
- **The four pairs.** Piercing stones with chili set a whole row on fire. Piercing stones with resin stick a row. With splitting stones, only the stone carries the coating: the splinters have none (the user, 2026-12-16: until 77.0, they spread the fire or the resin, and splitting stones were much too strong). A coating works on plain stones too (the options of the address).
- **A boss** does not burn and does not stick (the user's wish). Thus a coating gives no gain against a boss, only against its helpers.
- **The look.** The shape shows the kind of the stone, and the color shows the coating (`src/render/seeds-view.ts`). A plain stone is an egg, a piercing stone a long spike, a splitting stone two halves with a gap, a splinter one slim half. The chili makes it red-hot, with a trail of flame: a splitting stone pulls two trails. The resin makes it a golden drop with a bright shine and a short tail.
- **The balance (103.0).** The bot played the seven levels with waves of chapter 5, 6 games each, with the two guns that the user had at the start of chapter 5: gun A with splitting stones 3, the double barrel 3 and the fan 1, gun B with splitting stones 2, the long barrel 4 and the sight 2 (the fire power 5). The table has the mean seconds and the mean spots at the end of a level:

| Coating       | Gun A       | Gun B       | Until 102.2: A | Until 102.2: B |
| ------------- | ----------- | ----------- | -------------- | -------------- |
| None          | 131.8 / 3.1 | 129.0 / 2.9 |                |                |
| Chili, step 1 | 120.5 / 3.9 | 121.5 / 3.8 | 107.6 / 4.4    | 107.8 / 4.2    |
| Chili, step 2 | 120.6 / 3.8 | 117.3 / 3.8 |                |                |
| Chili, step 3 | 120.8 / 4.0 | 119.4 / 4.0 | 90.0 / 4.8     | 85.9 / 4.8     |
| Chili, step 4 | 118.0 / 4.4 | 118.4 / 4.3 |                |                |
| Resin, step 1 | 125.3 / 3.9 | 122.2 / 4.1 | 110.4 / 3.8    | 112.3 / 4.5    |
| Resin, step 2 | 122.8 / 4.1 | 118.6 / 3.7 |                |                |
| Resin, step 3 | 124.4 / 3.4 | 120.6 / 3.9 | 75.8 / 5.9     | 83.1 / 5.5     |
| Resin, step 4 | 125.6 / 3.2 | 123.6 / 4.1 |                |                |

The chili makes the bot about 8 % faster and the resin about 6 %, and each saves nearly one spot. The steps differ by less than the noise: the bot stays on one enemy and does not light one after the other.

- **The balance until 102.2 (history).** The bot played the seven levels with waves of chapter 3 with the toughness 1.4 and the fire power 5 (4 games of each level). The stones under the coating have all three steps. The table has the sum of the seconds, the sum of the lost spots, and how much faster the bot is than with the same stones without a coating:

| Stones                    | Double barrel      | Long barrel        |
| ------------------------- | ------------------ | ------------------ |
| Piercing                  | 1513 / 20.0        | 1585 / 18.3        |
| Piercing + chili, step 1  | 1286 / 12.3 (15 %) | 1389 / 15.0 (12 %) |
| Piercing + chili, step 2  | 1109 / 9.8 (27 %)  | 1182 / 9.8 (25 %)  |
| Piercing + chili, step 3  | 1010 / 6.5 (33 %)  | 1088 / 8.0 (31 %)  |
| Piercing + resin, step 1  | 1247 / 13.5 (18 %) | 1389 / 17.0 (13 %) |
| Piercing + resin, step 2  | 1082 / 9.3 (29 %)  | 1200 / 12.5 (24 %) |
| Piercing + resin, step 3  | 1039 / 7.8 (31 %)  | 1117 / 9.5 (30 %)  |
| Splitting                 | 1345 / 10.3        | 1361 / 12.0        |
| Splitting + chili, step 1 | 1059 / 7.8 (21 %)  | 1113 / 7.0 (18 %)  |
| Splitting + chili, step 2 | 1002 / 8.3 (26 %)  | 984 / 4.3 (28 %)   |
| Splitting + chili, step 3 | 929 / 6.3 (31 %)   | 928 / 9.0 (32 %)   |
| Splitting + resin, step 1 | 1094 / 9.0 (19 %)  | 1167 / 9.3 (16 %)  |
| Splitting + resin, step 2 | 1036 / 6.8 (23 %)  | 1081 / 10.0 (22 %) |
| Splitting + resin, step 3 | 956 / 6.3 (29 %)   | 1008 / 5.0 (27 %)  |

The splitting stones were already 11 % to 14 % faster than the piercing stones before the coating. The coating makes this difference smaller, but not zero.

**The bench.** A workshop that sells a coating has its own layout ("coated" in `src/render/bench-places.ts`). The stones and their coatings lie in one row, each pair on its own tray with a name ("Stones" and "Coating"). The fork screen says on which stones the coating goes. The names are short there, as in the gear.

**The steps of the upgrades.** The step 5 of the strength costs 500 pollen, the step 4 of the magazine costs 450.

**The touch-me-not** ("Springkraut", 120 pollen). The ripe pods of this plant burst at the lightest touch and fling their seeds several meters.

- One charge throws a big pod 330 units forward. It opens into 5 ripe pods that hang in the field in a bow, 660 units wide (since 90.0; before 380). They stay for 7 seconds. In the last 0.9 second, they tremble.
- A pod bursts when an enemy touches it. Its seeds do 40 damage in a circle of 95 units (since 90.0; before 112) and destroy the enemy shots there.
- **No chain since 90.0** (the user, 2026-12-21: the touch-me-not and the snowberries were too similar). Until then, the seeds of a pod set off the next pods after 0.11 second. The pods hung so near that one touch burst all five in less than half a second: one wide burst, as the snowberries. Now each pod is a mine of its own, and the five mines close a zone for 7 seconds. The snowberries hit a swarm that is there at once; the touch-me-not catches the enemies that come.
- Its own use: the player throws it before the enemies come, into the way of a dive or a flyby. The other special weapons work at once.
- **The balance.** The average kills of one charge with no shot of Seven (30 throws, toughness 1.4):

| Enemies         | Rocket | Snowberries | Touch-me-not |
| --------------- | ------ | ----------- | ------------ |
| A block of ants | 2.7    | 6.4         | 6.1          |
| Army ants       | 1.6    | 0           | 5.1          |
| Wood ants       | 3.0    | 0           | 5.0          |
| Mosquitoes      | 2.9    | 1.0         | 1.8          |
| Kamikaze ants   | 2.6    | 0.8         | 3.8          |
| Fruit flies     | 14.4   | 16.4        | 33.8         |

In whole levels, the bot is as fast with the pods (1406 seconds) as with the berries (1400) and a little faster than with the rocket (1446). It loses more spots with the pods (16.8) than with the berries (9.8): the pods do not help at once when an enemy is already near Seven.

**The two new talismans:**

- **The river pearl** (180 pollen). Still water lies around Seven, in a circle of 120 units: the enemy shots in it fly at half their speed (`src/sim/pearl-ring.ts`). (150 units was a little too large: the user, 2026-12-15.) It hurts nobody and stops no shot. No circle shows: each slow shot gets a shell of water that wobbles. A ring around Seven was in the way (the user, 2026-12-15). The first pearl (each 8th shot 2.5 times the damage) felt the same as the finale drum. The second one (2026-12-14) also destroyed the enemy shots on its way: too strong (the user, 2026-12-15). The bot cannot measure it: it plans its way with the full speed of the shots.
- **The diving bell** (140 pollen) is the bubble of air of a water spider. After a hit, a bubble protects Seven for 2.5 times the usual time. Then it bursts, destroys the enemy shots in 286 units and does 12 damage to each enemy in the wave. Until 2026-12-14, it was 2 times, 260 units and no damage: the user did not find it useful, because each hit protects him for a moment anyway.
- The bot played the same levels with the toughness 1.1 (5 games of each level). Without a talisman, it loses 10.0 spots in 1388 seconds. With the acorn cap: 4.8 spots. With the pearl: 1282 seconds. With the diving bell: 9.8 spots; the bot gets few hits, and the bell helps a player who gets many.
- **The balance of 2026-12-21 (the user, 90.0).** The numbers above are older; `TALISMAN` in `src/content/talismans.ts` has the numbers of now:
  - The dragonfly wing fills the magazine 25 % faster (first 30 %).
  - The amber pulls only the pollen, from 3.6 times as far (first 4.8 times, and the bubbles too).
  - The royal jelly and the lucky clover give 30 % (first 40 % and 50 %). The beetle horn gives 30 % (first 40 %).
  - The maple seed comes back after 5 seconds (first 1.6 seconds).
  - The river pearl has 108 units (first 120). The burst of the diving bell has 143 units (first 286).
  - The rubber ring sends a stone back on a random way: straight back as from a mirror, or 0.6 radians to the left or to the right of it.
  - The stag beetle tooth: 15 % more damage to the bosses, but 20 % less to all other enemies (first 10 % less).
  - The classic look of Seven is the default. A save game with a look keeps it.
  - The percentages in the texts of the things have their own color (`ui/percent-text.tsx`).
- A third one, the lotus leaf, is gone: a shot rolled off it, again after each 20 seconds (then 45). The user found it too strong next to the acorn cap, which helps only once in a level (2026-12-14).

**The gear** has a place for the two kinds of stones and the two coatings, four special weapons and all eleven talismans. The stones and the coatings share one row, as on the bench. The places are in `src/render/bench-places.ts`.

**The data file.** The coating is a new field, `forks.coat`. Thus the data file has the schema version 12, with a migration (`src/migrations/to-v12.ts`): an old file gets the coating "none". A file of version 11 could contain the chili or the resin as the kind of the stones, but no workshop sold them. The migration makes such a way the coating of the piercing or the splitting stones that the player owns. The other new things are only new names in lists.

**Logic:** `src/sim/core-effects.ts` (the fire and the resin), `src/sim/pods.ts`, `src/sim/airbell.ts` and `src/sim/seeds.ts` (the pearls). Pictures: `src/render/balsam-look.ts`, `src/render/pods-view.ts`, `src/render/resin-view.ts`, `src/render/talismans-view.ts` and `src/render/shop-effects.ts`. The new events have their own sounds. To test a way, use `?campaign=<level>&core=pierce&coat=chili&steps=3`. The old address `?core=chili` gives plain stones with this coating. To test the pods, add `&special=balsam`.

### The things of the workshops of chapter 5 (2026-12-14)

The workshops of chapter 5 sold an attachment for the barrel (since 102.0, chapter 4 sells it, and chapter 5 the coating), a fifth special weapon and two new talismans. `STOCKS_OF_CHAPTER_5` in `src/content/campaign.ts` has one stock for each of the four workshops. Each one has something new. There is no new step of the strength and the magazine: the player has the fire power 6 in the whole chapter.

**The attachment** (`TOP_FORK`, the field `forks.top`). It goes on top of the barrel and replaces nothing. The steps 2, 3 and 4 cost 200, 300 and 500 pollen. The step 4 (102.0): the side stones of the fan bounce off the edge once, and the stones bend a little to an enemy with three marks of the sight. Until 102.0, they cost 280 and 400: now the coating costs that, in chapter 5.

- **The fan** ("Fächer-Aufsatz"). Each shot also throws one small stone to each side, 17 degrees from straight up, with 15 %, 20 % or 25 % of the damage of a stone (step 1, 2 or 3). Until 89.1: 30 %, 40 % and 50 %.
  - The side stones come once for each shot, not for each stone: a double barrel has two of them, not four.
  - They are always plain stones: no coating and no kind (no piercing, no splinters). Until 77.0, they had the coating and the kind of the stones. With splitting stones and resin, chapter 5 was then much too easy (the user, 2026-12-16). Damage in 6 seconds on a block of ants that cannot die, with splitting 3, resin 2 and the fan 1: 8380 before, 6981 after; without the fan 6319.
  - They cost no round. Thus the refill drum gives none of them back. They are never the blast stone of the finale drum and never a pearl.
- **The sight** ("Visier-Aufsatz", 93.0, the user, 2026-12-22). It takes the place of the crank: the fire rate comes only from the rush of sugar. Each stone that hits the same enemy makes the next stones on it 1 % stronger (step 2: 1.5 %, step 3: 2 %), up to 10 hits (10, 15 or 20 %; the user, 2026-12-24; 102.0 and 102.1: 15, 20 or 25 %; until 101.1: 20, 30 or 40 %). After 1 second with no hit, the marks are gone. It works on bosses too. The silverfish, the meal moth and the firefly slip out of it. A warm light behind the enemy shows the marks: larger and hotter with each hit (the user chose it out of four looks). Logic: `src/sim/sight.ts`, picture: `src/render/sight-view.ts`. A save game with the crank gets the sight with the same steps (`to-v20.ts`). Measured with the bot (2026-12-22, fire power 6, chapters 5 and 6): it changes nothing in most levels, also with 12 % for each hit, because the enemies die after a few stones. Bosses fall faster with it (measured with the old 20, 30 and 40 %): 93, 91 and 89 % of the time with the steps 1 to 3 (10 bosses, 3 games each); the fan: 96 and 95 % with the steps 1 and 3. Thus the fan is for swarms, the sight for bosses. A stone that does no damage gives no mark. The text and the tables about the crank below are history.
- **The crank** ("Kurbel-Aufsatz"). While Seven holds the fire, the wheel at the gun turns faster and faster. After 2.5 seconds, the gun fires 14 %, 20 % or 26 % more shots per second. Until 89.1: 20 %, 28 % and 36 % after 2 seconds. The wheel is a flywheel: in a pause, it needs 1.5 seconds to stop. The rush of sugar and the crank do not multiply: the faster one counts. The sound of the shot gets up to three half tones higher.
- **Why a flywheel:** the first plan was that a pause or a reload stops the crank at once. Then the reload took the gain away after each drum, and the bot was faster with the fan in all levels and against all bosses. With the flywheel, the crank keeps a part of its speed after a reload.
- **The balance.** The bot with the fire power 6, piercing stones (step 3) with chili (step 2), and splitting stones with resin, with both barrels (step 3) and two drums (step 2). Waves: the 7 levels with waves of chapter 4 (84 games). Bosses: the dragonfly, the Master Builder, the giant mosquito, the queen of the wasps, the stag beetle and the Lord of the Flies (120 games). The table shows the time as a part of the time without an attachment:

| Attachment    | Waves | Bosses | Sum |
| ------------- | ----- | ------ | --- |
| Fan, step 1   | 88 %  | 92 %   | 180 |
| Fan, step 2   | 87 %  | 90 %   | 177 |
| Fan, step 3   | 84 %  | 88 %   | 172 |
| Crank, step 1 | 93 %  | 89 %   | 182 |
| Crank, step 2 | 91 %  | 85 %   | 176 |
| Crank, step 3 | 92 %  | 79 %   | 171 |

- **The crank is weaker now** (2026-12-14). The table shows its first values: 30 %, 45 % and 60 %, full after 1.5 seconds, 3 seconds to stop. The user found it much too strong: it was nearly always at full speed, and with a rush of sugar he fired twice as fast as without both. The bot wins the levels of chapter 5 with the fan and the new crank in about the same time, and loses 2 of 78 games with each.

With the first values, both were equal in all. The fan is better against waves, the crank against bosses. With 14 degrees, the two side stones hit a big boss nearly always: the fan needs its 17 degrees.

- **Both are weaker in 89.2** (the user, 2026-12-21: "deutlich zu stark"). Claude's goal: each step gives about half of what it gave before. Measured with the bot and the end gear of chapter 5 (the fire power 6, piercing 3 with chili 1, the double barrel 3, the refill drum 2): the 7 levels with waves of chapter 5 (168 games each), and the Iron Woodlouse, the Cockroach King, the Deathwatch, the stag beetle, the wasp queen and the giant mosquito (96 games each). The time as a part of the time without an attachment:

  | Attachment    | Waves, before | Waves, 89.2 | Bosses, before | Bosses, 89.2 |
  | ------------- | ------------- | ----------- | -------------- | ------------ |
  | Fan, step 1   |               | 98 %        | 91 %           | 96 %         |
  | Fan, step 3   | 94 %          | 97 %        | 89 %           | 92 %         |
  | Crank, step 1 |               | 97 %        | 93 %           | 96 %         |
  | Crank, step 3 |               | 98 %        | 90 %           | 94 %         |

  The waves of chapter 5 are tough: there, the bot gains only a little from each attachment. A first try (the fan 20, 27 and 33 %, the crank 12, 17 and 22 % after 3 seconds) left the fan nearly as strong against bosses as before (91 % at step 3), and made the crank much weaker than the fan (96 %). The noise of the values is about 1 %.

**The champagne cork** ("Sektkorken", 130 pollen, `CHAMPAGNE_CORK`). It pops out of a bottle with a bang and foam, and then it is a pinball.

- It does 18 damage at each hit, up to 8 hits in 3.6 seconds. Armor does not stop it. It bounces off each enemy and off the edges of the field. After a bounce, it flies to the nearest enemy in 620 units. An enemy nearer than 130 units counts only when there is no other one: long lines look better, and the eye can follow them.
- It does not hit the same enemy two times in a row. A single enemy gets a hit, then the cork comes back from an edge.
- The foam of a hit destroys the enemy shots in 70 units. At the end, the cork bursts in a circle of 120 units with 22 damage.
- Its power makes the damage and the foam larger. The lamps of the cellar flare when the cork flies past them.
- Its own use: single enemies all over the field. It needs no aim. The rocket does up to 100 damage to each enemy of a dense group at once: there it is better.
- **The balance.** The bot played the 7 levels with waves of chapter 4 with each special weapon (21 games each). It fires 3 to 4 charges in a level. The average time of a level without an upgrade: rocket 229 seconds, snowberries 229, touch-me-not 223, cork 224. With three steps of power: rocket 231, touch-me-not 220, snowberries 218, cork 210. With the first value (34 damage at a hit), the cork was the best one everywhere: 215 seconds without an upgrade. One charge of the cork still does more damage than one of the others, because it needs no aim. But it needs time for it, and many of its hits kill an enemy that is weak already.

**The two new talismans:**

- (The old key made everything in the workshops 10 % cheaper. It is gone since 98.0: Seven wore it in each workshop and never else.)
- **The rubber ring** (160 pollen). Every third stone that hit nothing and leaves the field at the top or at the sides bounces back once, with half of its damage (`src/sim/rubber.ts`). It turns a little to the nearest enemy. A stone that hit an enemy does not bounce. Splinters do not bounce. A stone that comes back can refill the drum as each other stone. It is smaller, with a light blue glow and no flame: a red stone that comes down looks as a danger.
- No new talisman protects Seven: the lotus leaf of chapter 4 was too strong.

**The bench.** A workshop that sells an attachment has it on the page of the "Kernspucker" (`src/render/bench-places.ts`): the coating lies under the stones, and the attachment under the barrel. The two ways of a fork lie on one tray with a golden "or".

- **The basics** (the user, 2026-12-14: the strength and the magazine have to stand apart from the other upgrades). The strength, the magazine and the charges lie on their own mat "Basics", in all workshops. They always work, whatever way Seven took.
- **The gear** has a place for the attachment, the fifth special weapon and all thirteen talismans.

**The data file.** The attachment is a new field, `forks.top`. Thus the data file has the schema version 13, with a migration (`src/migrations/to-v13.ts`): an old file gets no attachment ("none").

**Logic:** `src/sim/attachment.ts` (the fan and the crank), `src/sim/cork.ts`, `src/sim/rubber.ts` and `src/sim/seeds.ts`. Pictures: `src/models/attachments.ts`, `src/render/cork-look.ts`, `src/render/player-view.ts` (the wheel of the crank) and `src/render/shop-effects.ts`. The new events play existing sounds until they have their own ones. To test a way, use `?campaign=<level>&barrel=double&top=crank&steps=3`. To test the cork, add `&special=cork`.

### The trigger, the fork of chapter 8 (Claude's choice, 2026-12-23)

The trigger ("Abzug", `TRIGGER_FORK`, the field `forks.trigger`) decides how Seven fires. It replaces no other part and works with all of them. It has three steps, as the drum. The steps 2 and 3 cost 280 and 400 pollen.

- **The rapid fire** ("Dauerfeuer", `rapid`). While Seven fires without a pause, the gun gets warm. After 2 seconds, it fires 18 %, 26 % or 34 % more shots per second. Without a shot, it is cold after 0.6 seconds. A reload is a pause too.
  - The rush of sugar and the warm gun do not multiply: the faster one counts.
  - The player sees a steady amber glow at the muzzle that grows, amber tails behind plain stones, and a brass wheel on Seven that turns and gets red-hot. The shot gets up to two half tones higher. The glow does not beat: only the finale drum beats.
- **The drawn shot** ("Spannschuss", `drawn`). After 1.1 seconds without a shot, the next stone is a big one: 4, 6 or 8 times the damage, 1.9 times as large. An empty drum that is full again gives a big stone too, also when the dragonfly wing fills it faster.
  - The big stone flies on through each enemy that it kills. At the first enemy that stands, it works as each other stone: it pierces, splits or stops.
  - A double barrel fires two big stones. The small stones of the fan and the stones of the whirl spring stay plain. A big stone is never a power shot, and the count of the power shots waits. A blast stone of the finale drum stays a blast stone; the big stone waits for the next shot.
  - The player sees a pale glow that comes together, then a star of light at the muzzle, with a quiet click. On Seven, a brass hammer goes back. At the shot, the picture of Seven jumps back by 13 units. Seven does not move in the sim.
- **Known risk:** both ways are near to things that the user removed. The crank also made the fire faster ("deutlich zu stark", 2026-12-21), and the rest pulse also gave strong shots after a pause ("dull", 2026-12-10). Thus the rapid fire is cold at once in a pause, and the drawn shot is one big stone with its own look and its own use.
- **The balance.** Measured with the bot (Seven cannot die, the strength 7, the magazine 5). The gun A has the double barrel, piercing stones, chili, the refill drum and the fan. The gun B has the long barrel, splitting stones, resin, the finale drum and the sight. The time as a part of the time without a trigger, for the steps 1, 2 and 3:

  | Test                              | Rapid fire   | Drawn shot   |
  | --------------------------------- | ------------ | ------------ |
  | 7 levels of chapter 7, 2 games, A | 96, 95, 95 % | 91, 90, 93 % |
  | 7 levels of chapter 7, 2 games, B | 96, 97, 95 % | 97, 94, 96 % |
  | 5 bosses, 1 game, A               | 94, 90, 86 % | 91, 87, 85 % |
  | 5 bosses, 1 game, B               | 94, 90, 89 % | 93, 88, 87 % |

  The bosses are the diva, the black biker, the Green Knight, the mantis and the atlas moth. A game stops after 300 seconds: with the gun A, the Green Knight reached that limit. The noise is 2 to 3 %. The damage on one enemy that stands still, with the gun A: the rapid fire 109, 115 and 116 %, the drawn shot 106, 110 and 115 % when Seven holds the button, and 108, 119 and 131 % when he rests after a half drum. With the finale drum, a player must not rest: that drum wants to be empty (81 to 96 %).

**The data file.** The trigger is a new field in `campaign.forks`, `setup.gear.forks` and `setup.gear.steps`. Thus the data file has the schema version 24 (`src/migrations/to-v24.ts`): an old file gets the plain trigger.

**Logic:** `src/sim/trigger.ts`, `src/sim/seeds.ts` and `flyOn()` in `src/sim/hits.ts`. The numbers are in `triggers` of `SEED_SHOOTER`. The bot: `src/sim/bot-trigger.ts`. Pictures: `src/models/triggers.ts`, `src/render/trigger-view.ts` and `src/render/player-view.ts` (the recoil). To test a way in the free play, use `?trigger=drawn&steps=3&level=7`. With `?campaign=<level>`, `&trigger=rapid` gives Seven this way.

### The clay pot of the workshops of chapter 6 (2026-12-21)

The workshops of the greenhouse stand on a large clay pot: the stand "pot" in `SHOP_STANDS`, the kind "pot" of `mound-painter.ts`, and the pictures in `src/render/pot-stand-painter.ts`. CAMPAIGN.md ("Chapter 6") asks for it. The look is Claude's choice, 2026-12-21. It has the same shape as the barrel of chapter 5: a 3D shape with the perspective of the tall tree, a painted top, painted sides and a painted foot. The spider is the mechanic.

- **Seen from above.** The camera sees the thick round rim of terracotta and the soil in it, never the pot from the side. The rim is light at the top left and darker at the bottom right. Under the rim, a band of the inner wall is in shade at the top left and lit at the bottom right. The edge is nearly a circle, a little uneven, as a pot made by hand (`potEdge()`).
- **The soil.** Dark, moist potting soil, lower than the rim: the rim throws its shade on it from the top left. It has wet patches, crumbs, fibers of peat, bits of bark and small white grains of perlite.
- **The things.** The bench of the mechanic stands on the soil (the same bench as on the barrel). Around it: a seed packet with a tomato on it and some seeds that fell out, a plant label of wood that leans in the soil, a small trowel with soil on its blade, a ring of moss with a seedling in it, and a drop of water on the rim. Moss grows in five clumps along the rim on the side away from the sun. Old pots have a dull crust of salt on the rim. The sign of the workshop stands in a heap of soil, perlite and chips of clay. A test checks that all things lie on the soil, inside the rim, and that only the drop lies on the rim.
- **The sun in place of the lamp.** No lamp hangs over the bench. The sun comes through the glass roof from the top left: a warm light over all of the top, and the faint shade of a bar of the roof across the pot (the bars of the greenhouse floor go across too). The light of the shop (`WARMTHS.pot`) is pale and warm, high at the top left, and it reaches far. The soft spot of light on the top (`GLOWS.pot`) is larger than a lantern and does not flicker: it changes only slowly, as thin clouds go by (`SUN` in `mound-view.ts`).
- **The sides and the foot.** The pot is narrower at its foot, with a thick rim that stands out at its top (`PROFILES.pot` in `mound-view.ts`). From above, the sides show only a little. The pot stands in a wide saucer of clay with a film of water in it. A stack of two small empty pots, a fallen leaf of a tomato plant and some spilt soil lie on the floor next to it.
- **The colors.** A dull terracotta, a little lighter than the pots of the greenhouse, as the pot is near the camera. The soil is nearly black brown, the moss a deep dull green. A test checks that no color looks like an enemy shot (pink) or like pollen (golden). No outlines: the edges are soft changes of light and shade.
- **The speed.** All is painted one time, when the stand is made: no filter, and no painting in a frame.
- **To see it** before the levels of chapter 6 exist: the main session puts `stand: "pot"` in the `shop` of a workshop level of chapter 6, then `?campaign=<id of that level>`. The test `view.test.ts` ("shows a clay pot in the greenhouse") builds it in the greenhouse.

### The sunflower stand of the workshops of chapter 7 (Claude's choice, 2026-12-22)

The workshops of the sunflower field stand on a giant sunflower that is open to the sky: the stand "flower" in `SHOP_STANDS`, the kind "flower" of `mound-painter.ts`, and the pictures in `src/render/flower-stand-painter.ts`. It has the same shape as the clay pot of chapter 6: a 3D shape with the perspective of the tall tree. The spider is the mechanic.

- **The disc** is the floor of the workshop: dark brown seeds in the spirals of a real sunflower. The bench of the spider stands on it. A small linen sack of seeds, a drop of honey and a feather lie next to it. A patch of empty cells shows where the seeds of the sack came from.
- **The petals** lie in two rings around the disc, one a little lower than the other. They reach far over the disc, so that the stand reads as a flower from above. Green leaves and the thick stalk are below them.
- **It sways a little,** as the raft of the pond rocks: a flower is on a stalk, not on the ground.
- **The colors** are dull, so that the petals do not look like pollen or like an enemy. A unit test checks that no color is the pink of the shots or the gold of the pollen.
- **To see it:** `?campaign=field-workshop`. The test `view.test.ts` ("shows a giant sunflower in the field") builds it.

### The geode and the pumpkin: the stands of chapters 8 and 9 (Claude's choice, 2026-12-23)

Both are stands in `SHOP_STANDS` and kinds of `mound-painter.ts`, with the same shape as the clay pot: painted top, painted sides and a painted foot. Seven lands at the same place. The spider is the mechanic.

- **"geode"** (the cave, `src/render/geode-stand-painter.ts`): a round stone, broken open. A crown of dull violet, smoky and gray crystals points to the middle, with some large groups, so that the row is not even. The crystals are short at the bottle cap. The floor is dark polished agate with rings. The light is a glass with glowing fungi behind the bench: pale green, weak, and it breathes slowly. It shines on the crystals near it. The shell is lighter than the floor of the cave, so that the stand is clear to see. A tray of sorted stones, a pick and loose crystals are on the floor, and two shards of the shell lie on the ground.
- **"pumpkin"** (the autumn garden, `src/render/pumpkin-stand-painter.ts`): a giant dull orange pumpkin with twelve deep ribs. The ribs are in the 3D shape (`pumpkinLump()`), and the painted grooves fit to them. In the cut opening lies a floor of boards. The warm light from inside shines through the gaps. Straw, a heap of seeds, a small saw, half a hazelnut with nails and red-brown leaves are on it. The lid with its stem lies on the ground at the left.
- **The foot over the plants.** The lid and the shards are large. Thus their picture is drawn over the plants of the ground (`WIDE_FEET` in `mound-view.ts`). three.js sorts clear shapes by the middle of their sphere: the foot has its own sphere for this.
- **Not used:** open pockets with crystals in the side of the stone. They looked like a mouth with teeth.
- **To see them:** put the `stand` into the `shop` of a workshop level, then `?campaign=<id of that level>`. The test `view.test.ts` ("shows the stand geode in its scene") builds both.

## 9. Enemies and waves

- A kind of enemy is data in `content/`: figure, size, hit points, behavior, attack.
- A wave is data too (`src/content/waves.ts`): one optional group for each kind of enemy in the wave, for example the block of ants or the row of beetles (see topic 9). A new wave of the known kinds is a new data object. Each kind reads only its own group. The behavior of each kind (the entry, the attack) is code: since version 8.0, each kind has its own file in `src/sim/` (`ants.ts`, `mosquitoes.ts`, `fireflies.ts`, `caterpillars.ts`, `processionaries.ts`, `earwigs.ts`, `beetles.ts`, `bombardiers.ts`, `stinkbugs.ts`, `wasps.ts` for the wasps and their nests, `weavers.ts` for the orb weavers). One record in `enemy-kinds.ts` connects them to the shared parts of the sim: the start, the moves, the attacks in turns, the hits and the weapon of the bot. `enemies.ts` and `hits.ts` call the kinds only through this record. A new kind of enemy needs a new file there, its name in `ENEMY_KINDS`, the type of its group next to its numbers in `src/content/enemies.ts`, its group in `Wave` and in `GROUP_OF` in `src/content/waves.ts`, its type in a file `src/sim/state-*.ts` (a kind of the free play in `state-wave-kinds.ts`, a kind of one chapter in the file of its chapter, for example `state-pond.ts`, and a boss in its own file `state-boss-<kind>.ts`; since 2026-12-15), its type in the union `Enemy` in `src/sim/state.ts`, and its entry in the record. The entry starts with the defaults `...PLAIN` and sets only the fields of its kind, for example `inLine` (the line of an attack in a straight line: the bot gets out of it, and the view turns the figure at once) or `botIgnores` (the bot does not follow it as a target then). Thus the bot and the view need no checks of the kind for these. The picture has the same pattern: one record in `src/render/enemy-looks.ts` gives the look of each kind (its figure, the motion for each state, the attack motions, the input of the animator, the turn of a kind seen from above, and the splinters). `enemies-view.ts`, `showcase-view.ts` and `effects.ts` call the kinds only through this record. Thus a new kind also needs its model file in `src/models/`, its figure in the gallery list `FIGURES` in `models/figures.ts` and its entry in `enemy-looks.ts`. The compiler shows each field of the two entries.
- The prototype wave: 40 flying ants in 4 rows of 10. They come in on two curves from the top corners, take their places, then move left and right as one block. Single ants spit a drop of acid straight down.
- On its way in, an ant dives deep into the field, down to the height where Seven flies. The player must get out of its way: the body of an ant hurts Seven too.
- An ant has 8 hit points: 1.3 seconds in the gas, or 1 cherry stone. The first numbers were 0.8 second and 2 stones. The user found the gas too strong and the "Kernspucker" much too weak. Each ant in the block spits one time in 20 seconds on average (30 seconds were too few spits for the user, 2026-12-08). Thus a full block spits more than a small rest.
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
- **Numbers:** 50 hit points (48 until 102.0; 7 stones at level 1, about 8 seconds in the gas). The first tries with 14 and 32 were too weak: the bot shot all 4 bombardiers in 4 and 5 seconds, after one shot at most. A bombardier is a gun turret: it must live long enough to be a danger.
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
- **Numbers:** 100 hit points (96 until 102.0): 13 stones at level 1. With 64, the bot shot all 4 stink bugs in 9 to 27 seconds: they were not tough.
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
- **The nest, numbers:** 800 hit points: 100 stones at level 1 (the user, 2026-12-14: twice as many as the 400 before). The gas is weak against one hard enemy: the stones are the weapon for the nest. With 200 and 320, the bot broke the nest after 9 seconds, when only 2 wasps had come out.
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

- **The round:** 5 waves, each a list of up to 3 choices of the enemies. An empty wave is not played, also in the middle of the round: then the numbers of the waves in the game are smaller than in the setup. A round has at least one wave with enemies: the last enemy of the last wave with enemies does not go out. (Since 90.0, the last enemy goes out too, and "Fight!" is off: see "The gear of the free play".) "All" is no longer an item of the setup: the player builds a mixed wave himself. The wave "All" stays for the tests and for `?enemies=all`. The round starts as one wave of ants. It lasts until the page loads again, as the color of Seven.
- **The settings,** each with three steps: the amount (0.5, 1 or 1.5 times the enemies of each group), the toughness (0.5, 1 or 2 times the hit points: a hit takes `1 / toughness` of its damage, from the armor of a beetle too, so that the look of the wear of an enemy stays right; one stone still kills an earwig with open wings, and the leaves of the leafcutter ants are cover, not enemies, so they keep their strength), the pollen (0.5, 1 or 2 times the chance of pollen), and the upgrades (0.5, 1 or 2 times the chance of a weapon capsule; a sure capsule comes after about 9 / upgrades enemies with no capsule: 5 with "Often", 18 with "Rare"). First, one setting "Loot" changed the pollen and the capsules together; the user did not find the upgrades in it.
- **The dice:** the last item of the grid. It makes the wave a random wave: it replaces the choices of the wave, and a choice replaces the dice. At the start of each game (also after "Again"), the dice rolls 1 to 3 different choices for each random wave (`rollRound()`), with a generator from the number of the game: the same game rolls the same waves. The setup shows the roll at the sides of the panel.
- **A mixed wave** (`waveOfChoices()`): the groups of its choices come together (the glowworms bring their fireflies; the weavers come without their small block of ants). A group that two choices bring comes one time, with the counts of both (the fireflies, and the glowworms with their fireflies). Each choice brings fewer enemies: 0.7 times with 2 choices, 0.6 times with 3. The groups that fly in a band across the field (the rows of beetles, bombardiers, mortar beetles, chafers, stink bugs, hornets, the nests, the blocks, the fireflies and the squads) get one band each, from the top down: at 400 and 230 for two of them, at 420, 300 and 170 for three. A block in a band has at most 2 rows. The other groups keep their places (the earwigs at the edges, the weavers and the mothers on their threads, the glowworms low, the caterpillars one after the other). A wave of one choice is its wave of `WAVES`; only the amount changes it. A block of one choice alone keeps its patterns: the pattern goes on by one with each wave.
- **The sim:** `createState()` takes the first wave and the rules of the round (the next waves, the toughness, the loot). When the last enemy of a wave is dead and more waves come, the sim sends "wave-done" and waits 2.5 seconds (`WAVE_BREAK_SECONDS`): Seven cheers and can collect the pollen. Then the next wave comes, with new ids and with no chains of processionary caterpillars of the wave before (the picture must not take a new enemy for an old one; a wasp knows its nest by the new id), and the attacks start again from their first delays. The score, the level, the spots, the gauges and the charges of Seven stay. After the last wave, the game is won as before. A game that is lost in the pause gets no next wave.
- **No damage after a beaten wave** (the user, 2026-12-26): in the pause after a wave, nothing hurts Seven, for example a shot that still flies (`isWaveBeaten()` in `src/sim/hits.ts`). After the last wave and after the boss, nothing hurts him either. While an enemy stays for the next wave, the fight goes on.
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
  - `loop`: each half of the block comes from its own top corner and flies a full loop low in the field at its side, down to the bottom edge (`BOTTOM_PASS`, since 51.0; before, the lowest point was 150 units under the middle, and Seven was safe at the bottom edge). The two loops are mirror pictures.
  - The long ways in (50.0, the user's wish: the ants fly complex paths first and take their places very late): each member follows one long path through the field (`PATH_POINTS` in `src/sim/formations.ts`, a smooth curve that it flies at one speed), one behind the other as a long chain, and leaves the path for its place only at its end. They take about 3.2 to 3.8 times `entrySeconds`. `swoop`: from the top corner down to the bottom edge, along it past Seven, and in a wide curve back up; the two halves of the block fly mirror pictures and cross in the middle. `spiral`: from over the middle around the middle of the field in a spiral that gets smaller; the two halves close a large ring. `zigzag`: each flight from one side, across the field and back, lower each time, the last time along the bottom edge, then up through the middle. (Since 51.0, the swoop, the zigzag and the loop go along the bottom edge: the user found Seven safe there from all ways in, 2026-12-08. The bot keeps out of the places where the ants of the ways that go low will be in the next 0.16 seconds: `entryZones` in `src/sim/bot.ts`.) In the campaign, a level names the way in of each wave (since 2026-12-10 with the motion and the formation: `moves` in `src/content/campaign.ts`): also in a mixed wave, because the way in does not change the places (`withMoves` in `src/content/waves.ts`). The free play keeps its patterns; the address option `?entry=swoop` shows a long way.
  - The snake and the loop go at one speed, so that a flight stays one line. The corners and the rain are fast at first and slow at the end.
  - The ways take 1, 1.7, 0.8 and 1.6 times `entrySeconds`. A member does not attack on its way, as before.
- **The flights** (`flights`): the block comes in one or more flights, each some rows from the top. A block has at most one flight per row. The patterns use 1 or 2 flights. A flight starts when the last member of the flight before it has done 70 % of its way in. With the snake and the rain, the flights come in turns from the left and from the right. With the corners and the loop, each flight comes from both corners.
- **Side and order from the place:** the side and the order of the start of a member come from its place in the formation at the start, not from its column. In a ring, the column says nothing about the place: a member from the left corner flies to a place at the left.
- **The order of the games:** `BLOCK_PATTERNS` in `content/waves.ts` held 8 patterns (20 since 2026-12-10, 36 since 2026-12-11, 46 since 2026-12-12, 59 since 2026-12-13, see "Motions, more formations and more ways in" and "A larger palette of formations" below). Each new game takes the next one, so that each game looks new: the classic block from the corners, the wedge as a snake in 2 flights, the ring with loops, the wings as rain in 2 flights, the block with loops in 2 flights, the wedge as rain, the ring as a snake in 2 flights, and the wings from the corners in 2 flights. Each formation and each way in comes two times, each time with another partner. A fixed order and not chance: each pattern is tested by eye, and no pattern comes two times in a row.
- **Only a block alone:** a mixed wave keeps its block (the webs of the weavers are in front of their small block, and "All" puts the other enemies around the block). The campaign can later give each level its own pattern.
- **Options:** `?formation=ring`, `?entry=loop` and `?flights=2` in the address fix the pattern for each game.

### Motions, more formations and more ways in (built on 2026-12-10)

The user asked: "The flight formations of the waves are nearly always the same. We need much, much more variety. Chicken Invaders has many creative ones: sometimes the enemies come from below, from the side (they shoot briefly and go away again), or they circle all the time and move as a whole from left to right." And: "The ants are sometimes much too close to each other."

Decision: a block has a fourth field, `motion`: how the block moves at its places. The formation gives the shape, the way in gives the flight to the places, and the motion moves the shape as a whole (`src/sim/motions.ts`, pure functions of the time since the start of the wave). All six kinds of blocks use them (`BLOCK_KINDS`: flying ants, carpenter ants, fire ants, leafcutter ants, wood ants, kamikaze ants). No motion moves a block higher than its shape, and the side motions keep each body in the field.

- **The motions** (`BLOCK_MOTIONS`, the address option `?motion=`):
  - `sway`: to the left and to the right, as before.
  - `orbit`: the whole block flies in a circle (7 seconds), again and again. Each member circles in step with the others.
  - `figure8`: the whole block flies a figure eight (10 seconds).
  - `pendulum`: the block swings as on a long rope from a point high over the field. It is lowest in the middle of the swing, and it tilts with the swing (a wide block tilts less: its ends stay under the top edge).
  - `dive`: the block sways. Every 7 seconds, the whole block dives 150 units down toward Seven in 2.6 seconds and climbs back. A V (`wedge`) dives with its point first.
  - `split`: the two halves of the block move apart to the side edges and come back. While they are apart, the left half bobs up when the right half bobs down. A formation that turns (ring, wheels, squads) does not bob.
  - `flyby`: the block comes in from a side edge, holds over the field for 3.6 seconds, flies out at the other side edge and stays away for 2.2 seconds. Then it comes back from that side, at another height. While it is over the field, its members spit three times as often: a short volley. Out of the field, a member does not attack, and the bot does not aim at it. The flyby has no way in: the motion brings the block into the field, and all members start at once. Its moves and its patterns have no `entry` (`BlockMoves` in `src/content/waves.ts`).
- **Two more formations** (`?formation=`), both turn all the time:
  - `wheels`: up to 3 large wheels side by side, each with 1 or 2 circles of members. A wheel turns as one; the next wheel turns the other way. With `sway`, it is the carousel of the user's example: the wheels turn, and the whole group moves from left to right and back.
  - `squads`: many small squads of 5 in rows of up to 4. Each squad turns in its own small circle.
- **Two more ways in** (`?entry=`):
  - `rise`: from under the bottom edge, column by column. The head of a column shows over the bottom edge first (the first half of its way in: the warning; a third of it was too short, the review of 2026-12-10), then the column rises past Seven as one train, each row the room of a row behind the row over it. It is slow near the edge and fast in the middle of the field. The bot keeps to the side of the lane of a rising column (`outOfRisingLanes()` in `src/sim/bot.ts`); it does not flee up in front of it.
  - `sides`: each half of the block from its own side edge, nearly level, each row at its height, the inner member first.
- **The rule of the room** (the user's second wish): no two members of a formation come closer than their bodies and a gap of 40 units (`BODY_GAP` and `roomOf()` in `src/content/enemies.ts`), at each time, for each formation, each motion and each kind. The figures are wider than their hit areas: with a gap of 30, the wings nearly touched. The causes of the close ants were:
  - The spacing of a block did not know the size of its kind: a big ant (carpenter, wood ant) had the room of a small one. Now each shape grows to the room of its kind.
  - The places of a ring were even in angle, not in length: at the sides of an ellipse, two neighbors were only about 63 units apart. Now the places are even along the length, and a ring has only as many places as keep the room where it bends most.
  - In a mixed wave with three groups, the bands were fixed (420, 300 and 170): the second row of a block touched the next band. Now a band is lower when the band over it needs the room (`inBands()` in `src/content/rounds.ts`). The wood ants have the highest band of the blocks (from high up, the gaps of their fans are wide), and the row of the trap-jaw ants is over the blocks: a block that dives or circles down does not meet it.
  - In a mixed wave, all blocks started their way in at the same time. On the same way (for example "swoop"), a member of each block flew exactly on top of a member of the other block. Now the blocks of a mixed wave come one after the other (`queueBlocks()` in `src/sim/enemies.ts`).
  - On the ways on which the members fly one after the other on one line (`snake`, `loop` and the long ways), the time between two members was too short for a big kind. Now it is at least the time in which a member flies its room where the line is slowest (`chainGap()`).
  - A unit test (`src/sim/formation-room.test.ts`) checks the rule for each formation, motion and kind over 20 seconds, for each pattern of the free play with few and with many members, for each wave of the campaign and for three blocks in bands with each motion of the bands.
- **The free play** rotates through 20 patterns (`BLOCK_PATTERNS`): the classic block from the corners first. Each formation, each way in and each motion comes at least two times, and two patterns in a row have other motions.
- **The campaign** names the moves of each wave (`moves` in `src/content/campaign.ts`, see CAMPAIGN.md). A block alone gets a formation, a way in and a motion. A mixed wave keeps the blocks in their bands and gets a way in and one motion for all bands: only a motion that moves all bands in step (`BAND_MOTIONS`: all but the pendulum, which tilts each block around its own middle). The free play patterns do not apply in the campaign: the levels play the same each time.
- **Fairness:** a way in from below warns with the head at the edge; a flyby comes in from a side edge high over Seven; a dive is slow and stops 150 units lower; no motion brings a body under 160 units over the bottom edge.

### A larger palette of formations (built on 2026-12-11, version 64.0)

The user asked: "Shall we add more formations? We need a much larger palette." A research agent looked at the waves of Chicken Invaders 3, 4 and 5 (the fandom wiki refused the fetch; the facts come from search excerpts). The new patterns take the ideas, not the waves: the travelling wave ("the wave"), the traffic lanes ("Invader Crossing"), the snake sweep ("Squawk Block"), the spiral ("Spiral of Doom", here the formation `coil`) and the gravity columns (here the formation `pillars`). Each one keeps the rule of the room, and the tests check it for each formation, each motion and each kind.

- **Three more formations:**
  - `checker`: each second row is half a place to the right. A member has the neighbors of the next row at a slant.
  - `pillars`: the columns in pairs, with a wide gap between two pairs. The block is not wider than a block.
  - `coil`: one line of members winds out from a middle, as a snail shell, and turns (11 seconds per turn). Its name is not "spiral": that is the name of a way in. A coil needs much height: a large block makes up to 3 coils side by side (about 12 members each), and neighbors turn in opposite ways. The coils are high in the field, so that the motions that go down have room under them. (With one coil of 26 wood ants, the radius was 305 units: too high for the field.)
- **Five more motions:**
  - `ripple`: the block sways, and a wave runs through its columns: each column rises and sinks by 44 units a little after its neighbor. Two neighbors are at most 13 units apart in height. A formation that turns bobs as a whole.
  - `lanes`: the rows slide through the field at 210 units per second and come back in at the other side, as cars in their lanes. In the formations in straight rows (`ROW_FORMATIONS`: block, checker, pillars), the rows go in turns to the left and to the right. At the start, all members wait out of the field: the lanes have no way in, as the flyby (`ENTERING_MOTIONS`). A member out of the field does not attack, and the bot does not aim at it. (At 150 units per second, the bot needed twice as long for the wave.)
  - `bounce`: the block flies at a slant and bounces back from the side edges, and up and down by 140 units, as a ball in a box.
  - `sweep`: the block flies from one side edge to the other in 3.6 seconds and turns. At each turn it comes 45 units lower, 3 times, then it climbs back by the same steps.
  - `breathe`: the block sways and gets up to 35 % larger and smaller again in 5 seconds. It grows from its top row down: a tall or wide block grows less, so that it stays in the field and over the part where Seven flies. A larger block only has more room between its members.
  - The lanes, the bounce and the sweep move all bands of a mixed wave in step (`BAND_MOTIONS`). The ripple and the breathe change the shape of the block: they are only for a block alone.
- **One more way in:** `fountain`: the members of each half drop in on one line, 60 units from the middle of the top edge, straight down, then each one bends out and up to its place. The farthest place comes first. The curve starts at the speed of the line: else the members bunched up where the line ends.
- **The free play** rotates through 36 patterns: the 20 from before, then 16 with the new parts. The old patterns come in the same order, so the games with them play as before.
- **Fixes of the review** (2026-12-11):
  - With many enemies (the free play setting "many", 1.5 times the members), a squad with the bounce fell to 38 units under the bottom edge. Now each motion that goes down (dive, orbit, figure eight, bounce, sweep, breathe) goes down only as far as the lowest body stays over the part of Seven (`downRoom()` in `src/sim/motions.ts`). With the usual number of members, nothing changes.
  - Fixed in 64.1 (2026-12-12): with many members, each block now stays in the field with each formation and each motion. A test checks this for all three amounts (`formation-room.test.ts`). With the usual number of members, the campaign, the patterns and the bands do not change.
    - The squads come in at most 2 rows. With more than 8 squads, a row holds more. In 3 rows, the lowest row was in the part of Seven.
    - A wheel of more than 18 members has its outer circle as small as it can be, in steps of a tenth of a room. With whole rooms, a wheel of 20 members had 3 circles with 2 members on the outer one, and the 3 wheels were 80 units wider than the field.
    - The outer columns of the wings are higher only as in a block of 10 columns. With 12 columns, the split took them over the top edge.
    - The split, the ripple and the low passes of the flyby go down only as far as `downRoom()` lets them. The drift of the flyby stays in the field (`sideRoom()`).
    - A checker of one row (with few members) is a plain row. Else it was not in the middle, and the bounce took it out of the field at one side.
  - A carpenter ant in the lanes started its rage near the side edge, followed its place out of the field and dived from there. Now a member of the lanes starts an attack only 150 units inside the side edges (`ATTACK_INSET` in `mayAttack()`). The flyby keeps its attacks: with the same rule, only the members over Seven attacked, and the bot lost 2 to 6 spots in the flyby of the brood chambers, not 0 to 2.
- **The campaign** shows each new part in chapter 1 (CAMPAIGN.md). The first level stays as it was. Measured with the bot (8 games for each level): no level is lost. The fungus garden is a little harder (4.4 spots left, not 5.9: the kamikaze ants drop in as a fountain and dive early). The lanes are in the crumbling roof, with the flying ants and the leafcutter ants: with the carpenter ants that dive, they were too hard (in the storerooms and in the brood chambers, the bot lost a game). Since 100.1, no level uses the lanes: in the crumbling roof, half of the ants was out of the field and did not shoot (the user, 2026-12-23).

### Five more ways in (built on 2026-12-12, version 65.0)

The user missed variety in the ways in of chapter 1. The paths are in `PATH_POINTS` in `src/sim/formations.ts`. Each block has 15 ways now:

- `helix`: the two halves come down the middle as two strands that wind around each other, then each one bends out and up.
- `heart`: the two halves draw a heart, from its notch at the top down to its tip near Seven.
- `eight`: the two halves fly a large lying eight, in opposite ways. In `helix` and `eight`, the right half comes half a step later and flies through the gaps of the left one.
- `pincer`: the halves come down along the side edges and close along the bottom edge, as the jaws of an ant. Between them stays a gap in the middle: there, Seven is safe.
- `burst`: the block comes as one ball that turns, pulls itself together in the middle of the field (the warning), and bursts: each member flies out to its place. Only one block of a wave can have it (`LONE_ENTRIES`).
- In a mixed wave of the campaign, each kind can have its own way in and its own rows (`own` of `WaveMoves`, `BAND_FORMATIONS`).
- The free play rotates through 46 patterns: 10 new ones at the end.

### New choreography for chapter 3 (built on 2026-12-13)

The user wished for other attack formations in chapter 3 too. A block has 4 more formations, 4 more ways in and 4 more motions. Each kind of block can use them. The shapes are in `src/sim/formation-shapes.ts`, the time plans of the motions in `src/sim/block-steps.ts`, the paths in `src/sim/formations.ts`.

- **Formations:**
  - `windmill`: up to 3 mills side by side, with 4 to 6 straight arms. One turn takes 12 seconds. Two neighbors turn in opposite ways, and the arms of one go through the gaps of the other.
  - `daisy`: 1 to 3 flowers that turn. The petals turn one way, the heart turns faster. A flower has 5 petals, not 6: six pointed petals are a star that means something else.
  - `chevrons`: squadrons of 5, each one a V with its point down at Seven. Big ants have fewer squadrons side by side and more rows.
  - `hourglass`: 3, 5 or 7 rows, wide, narrow in the middle, wide again.
- **Ways in:**
  - `cascade`: both halves come down large steps from the top corners, as water.
  - `carousel`: the whole block turns in one flat ring around the field. Then each member leaves the ring under its own place. Only one block of a wave can have it (`LONE_ENTRIES`).
  - `braid`: two strings come low from the sides and weave through each other. Both fly at the same speed.
  - `curls`: one chain draws three curls next to each other, as a lasso.
- **Motions:**
  - `dart`: the block stands still for 1.15 seconds, pulls back a little (the warning), and darts to its next place in 0.3 seconds.
  - `swap`: the rows open, and the two halves fly through each other to the other side. A formation without straight rows flies to the other side as a whole, on a bow.
  - `march`: the steps of Space Invaders. The block hops to the edge, makes a step down and hops back, the bottom row first. After 4 steps down, it climbs back up. With fewer members, its clock runs faster (up to 2.6 times). Its lowest body stays over `LOWEST_BODY`.
  - `scatter`: the block bursts apart into a loose cloud, hangs there for 2.2 seconds and comes together again in mirrored places.
- **In a band of a mixed wave:** the ways in `cascade`, `braid` and `curls`, and the motions `dart` and `march` work. The carousel, `swap` and `scatter` are only for a block alone. The four formations are too high for a band.
- **The rule of the room** stays: no two members come nearer than their bodies and the gap, for each kind, each formation and each motion (`formation-room.test.ts`). One exception: on the two short flights of `scatter` (0.8 and 1.3 seconds), the members cross each other, as a swarm does.
- **The old motions got two small rules:** a formation that is not in the middle stays in the field at both sides, and the upper half of the chevrons and of the hourglass stays under the top edge in `split`. A comparison of 78 waves of chapters 1 and 2 before and after shows the same moves; only the wheels of one wave sway a little less.
- The free play rotates through 59 patterns: 13 new ones at the end.

### The moves of the pond for a block (built on 2026-12-14)

Chapter 4 plays on the water, so its blocks of ants and hover flies move as water and as the things on it. A block has 3 more formations, 3 more ways in and 3 more motions. Each kind of block can use them. The shapes are in `src/sim/formation-pond-shapes.ts`, the ways in in `src/sim/pond-ways.ts`, the motions in `src/sim/pond-motions.ts`.

- **Formations:**
  - `lily`: the round leaf of a water lily with its notch, as arcs around a middle. The notch points down at Seven. A large block has a small leaf at each side. The leaves rock on the water, to and fro in 7 seconds.
  - `fish`: a fish that swims to the right, in 5 to 14 columns. Its body swings, and its tail swings the most.
  - `paperboat`: a boat of folded paper, as children let it swim on a pond: a pointed sail over a wide hull. It tilts and bobs on the waves.
- **Ways in:**
  - `surface`: each member comes up out of the water at its own place. First two rings and a dark shade show the place (the warning), then it breaks the surface with a splash. The block comes as a wave from its middle. A member under the water hurts nobody, and no weapon reaches it.
  - `whirlpool`: three arms wind around the middle of the field in an ever narrower funnel. At the eye, each member is thrown out to its place. The eye stays empty: there, Seven is safe, as in the eye of a storm. Only one block of a wave can have it (`LONE_ENTRIES`).
  - `skipping`: flat stones that a child throws over the pond. Five members fly as one stone, from the left and from the right in turns. The stone makes four hops, each one shorter, and each touch makes rings. Then it breaks apart.
- **Motions:**
  - `ringwave`: a stone fell into the water. Each 2.1 seconds, a ring runs from the middle of the block to its edge, and each member steps outward and back when the ring passes it.
  - `tide`: the block flows to one side, piles up there down to Seven, and flows back. The members at the front leave first and arrive first.
  - `current`: the block streams along a lying S and back, as reeds in a brook. The lowest row goes first, and the block bends.
- **Where:** `surface` and `skipping` need water (`WATER_ENTRIES`). In the free play they come only on the pond: there, 9 patterns of the pond come first (`POND_PATTERNS`, `patternsOn()`). All other scenes get 3 new patterns with the moves that need no water. The three motions are only for a block alone.
- **The rule of the room** stays: no two members come nearer than their bodies and the gap (`formation-room.test.ts`). Now one test checks the room and the edges of the field at the same time. Thus it takes less time than before, with 46 % more pairs of a formation and a motion.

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
- **The spit:** it spits as the flying ant (`spitStep()` in `ants.ts`, shared by both), one time in 20 seconds on average (the flying ant too, since 51.0; before, 30). The first build did not spit; the user wanted it.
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

### The guard ant (built in version 30.0)

The guard ant (`guard`) is the armored carrier of the queen of the ants (see her section below) as a kind of enemy of its own: the user wanted it in the waves too, with an attack that no other ant has. The user chose the armored ball of four ideas (an armored ball, a shield wall, a shield for the block, a pebble). The numbers are in `GUARD` in `src/content/enemies.ts`, the logic in `src/sim/guards.ts`, the figure in `src/models/guard.ts`.

- **The look:** the carrier of the queen: the flying ant in pale sand, a little bigger, with steel armor (a helmet, a plate on the chest, bands around the back part). The icon has the same helmet, plate and bands. In the setup it is with the other ants ("Guard Ants", "Wächterameisen").
- **The row:** 6 guard ants float in a loose row, as the rose chafers. Their armor lets 0.35 of the damage through, with sparks: with 40 hit points, a guard takes about 15 cherry stones at level 1 (a stone does 8 damage there).
- **The armored ball:** each 2.6 seconds, the floating guard nearest over Seven curls up (0.8 seconds): the ant shrinks and a ball of steel plates grows, and it glints white, faster and faster (the warning). Then it rolls at Seven (520 units per second) and bounces off the edges of the field as a pinball, for 3 seconds. As a ball nothing hurts it: no damage, no gas, no silk. At most 2 guards are balls at the same time; the others float at their places. The ball has seams of the pale body between its plates: a plain gray ball got lost on the gray stones of the garden.
- **Dazed:** after its roll it uncurls where it is and wobbles (1.3 seconds). Its armor is open: a hit does its full damage, and its body does not hurt Seven. Then it flies back to its place in 2.4 seconds, slow at first and at the end. After 0.4 seconds of this way, its body hurts Seven again: a guard that is dazed on top of Seven does not hurt him at once, but its way back is a danger. (Until 50.0 it flew back in 1.2 seconds, and harmless: the user found it too fast and with no danger.)
- **The bot** does not aim at a ball, and keeps away from it (its radius and 140 units).

### The aphid (built in version 35.0)

The aphid (`aphid`, "Blattlaus") is the target of the first lesson of the tutorial (see "The lesson" in CAMPAIGN.md): ladybugs eat aphids. It is no choice of the setup. The numbers are in `APHID` in `src/content/enemies.ts`, the logic in `src/sim/aphids.ts`, the figure in `src/models/aphid.ts`.

- **The look:** a winged aphid (the winged form exists in nature, so the rule "who does not fly needs a carrier" holds): a round, soft green back part with a pale belly, two small tubes at its back end, long thin feelers, clear wings, and big worried eyes. It is prey, not an enemy that attacks. The gallery shows it ("Aphid", "Blattlaus").
- **The play:** the aphids fly in from the top edge and float in a loose row, as the guard ants. A narrow row (`width` in `AphidGroup`) is a swarm for the gas; with `gasOnly`, only the gas hurts it (a stone or a rocket glances off, with sparks). They do nothing: no attack, and their bodies do not hurt Seven. One cherry stone kills one (6 hit points). Each one drops a grain of pollen until the fixed sum of its group fell, so that the next step of the lesson ("Collect the pollen") has pollen.
- **Calm ants:** a block of flying ants can be calm (`calm` in `AntGroup`): then its ants never spit. The first lesson ends with a small block of calm ants.

### The raindrop (built in version 42.0)

The big raindrop (`raindrop`, "Regentropfen") falls in the shower of rain, the hazard level of the tutorial (see "Hazard levels" in CAMPAIGN.md). It is no choice of the setup. The numbers are in `RAINDROP` in `src/content/enemies.ts`, the logic in `src/sim/rain.ts`, the figure in `src/models/raindrop.ts`.

- **The look:** a glossy drop of water as a child draws it: a round bottom and a pointed top (a cone that touches the ball all around, so the drop has no edge), a long white shine at the top left and a pale glow at the bottom. It has no face: it is weather, not an enemy. It is as large as Seven. In its fall, the water wobbles. When it bursts, it gets wide and flat, and a splash of blue splinters flies out.
- **The play:** it falls slowly from the top edge (170 units per second) and sways a little. Its body costs Seven a spot. It has 20 hit points (three stones) and drops 2 grains of pollen that come down near it. The rain itself is the attack of the kind (`startAttacks`): each tick, new small and big drops can fall.
- **The rule "who does not fly needs a carrier"** does not apply to it: it falls.

### The winged male and the young queen (built in version 57.0)

The members of the swarms of the nuptial flight, the hazard level of the ant nest (see "The nuptial flight" in CAMPAIGN.md). They are no choice of the setup. The numbers are in `NUPTIAL`, `DRONE` and `PRINCESS` in `src/content/enemies.ts`, the logic in `src/sim/nuptial.ts`, the figures in `src/models/drone.ts` and `src/models/princess.ts`.

- **The look:** the figure and the motions of the flying ant with other colors (`recolorParts()`). The male (`drone`) is almost black, with smoky wings, and a little smaller (0.85). The young queen (`princess`) is warm gold, with wings that shine golden, and 1.45 times as large. Both always show the fast flight ("enter"). Each dies with its own sound (`deathDrone`, `deathPrincess`): each kind of ant has its own death (the user, 2026-12-09).
- **The play:** they fly the path of their swarm and leave the field at its end. They do not attack. Their bodies cost Seven a spot. A male has 8 hit points (one stone), a young queen 24 (three stones). They drop their own pollen and no drop (`lootless`). The swarms come in the `startAttacks` of the kind "drone".

### The raft of fire ants (built on 2026-12-13)

The enemy of the flood, a hazard level of the ant nest (see "The flood" in CAMPAIGN.md). It is no choice of the setup. The numbers are in `FLOOD` and `RAFT` in `src/content/flood.ts`, the figure is in `src/models/raft.ts`.

- **The look:** a round, flat carpet of red fire ants that hold on to each other, with pale brood in the middle and bubbles of foam at its edge. A few ants look up with bright eyes. From above, it turns slowly on the water.
- **The warning:** before it spits, the ants rear up and the raft swells a little.

### The puffball (built on 2026-12-13)

The balls of the puffballs, a hazard level of the forest floor (see "The puffballs" in CAMPAIGN.md). They are no choice of the setup. The numbers are in `PUFFBALLS` in `src/content/puffballs.ts`, the figure is in `src/models/puffball.ts`.

- **The look:** a ball with a thin brown skin. The white outer skin flakes off it. At its top, it has a torn, dark hole for the spores. It has no face: it is a mushroom, not an enemy. It rolls in the direction of its flight (the inputs `rollX` and `rollY`). The three sizes are the same figure.
- **The burst:** white scraps and a cloud of brown spores, larger for a larger ball.

### The golden ground beetle (built on 2026-12-13)

The thief of the egg thieves, a hazard level of the forest floor (see "The egg thieves" in CAMPAIGN.md). It is no choice of the setup. The numbers are in `EGG_THIEVES` and `THIEF` in `src/content/egg-thieves.ts`, the figure is in `src/models/thief.ts`.

- **The real animal:** the golden ground beetle (Carabus auratus) hunts on the ground by day. It is fast and cannot fly. It squirts a burning acid.
- **The look:** seen from above: long green covers with a copper rim and three ribs each (nothing on it is gold: gold is for pollen and eggs), a copper neck shield, long red brown legs, long feelers and big curved jaws. It is the only enemy that runs over the ground with no wings. The legs move in two groups of three, as those of a real beetle.
- **The warning:** before it squirts, it trembles, opens its jaws and blinks. Before it takes an egg, it stands still.

### The ball roller and its ball (built on 2026-12-13)

The enemies of the ball rollers, a hazard level of the forest floor (see "The ball rollers" in CAMPAIGN.md). They are no choice of the setup. The numbers are in `ROLLERS` and `ROLLER` in `src/content/rollers.ts`, the figures are in `src/models/roller.ts` and `src/models/rollball.ts`.

- **The look of the beetle:** seen from above: a short slate-blue back with a strong shine, a round neck shield, a flat shovel with two teeth at the head, big eyes, and very long bent hind legs. The legs are lighter than the body, and a little pale light lies on the floor around it: else a black beetle does not show on the dark leaves.
- **Its motions:** it rolls the ball backwards. Its head is away from the ball, the front legs walk on the ground, and the hind legs walk on the ball by turns (`push`). It looks back over its shoulder. Without its ball it hops and looks around (`startled`), then it runs (`run`).
- **Its death:** a ball throws it up: it spins, flies in the direction of the ball (`push` of the event `enemy-died`) and bounces on its back with its legs in the air.
- **The look of the ball:** lumps of earth with old leaves, roots and pebbles. The skin is a painted picture around a sphere (the new shape `globe`, `src/render/roll-ball-painter.ts`), in three kinds. Some leaves and twigs and a snail shell stick out of it. A thin pale rim around it makes it easy to see.
- **How it rolls:** the sim keeps the real turn of each ball as a quaternion (`src/sim/roll-turn.ts`). Thus the picture on the ball moves just as far as the ball, in each direction, also after a knock. On a hit, it dents a little and earth flies.
- **On the floor** (`src/render/rollers-view.ts`): a soft shade under each ball and a track in the leaves that fades in 5 seconds.

### The bottle run: the bottles and the racing wasp (built on 2026-12-14)

The things and the wasps of "Der Flaschenslalom", a hazard level of the picnic (see "The bottle run" in CAMPAIGN.md for the play and the balance). The numbers are in `BOTTLES` in `src/content/bottles.ts`.

- **The parts:** `src/sim/bottle-course.ts` lays the course (which thing stands where), `src/sim/bottles.ts` does the run, `src/sim/bottle-way.ts` searches a free way. The bot uses the same search as the test of the fair courses.
- **Why the ground moves:** in all other levels, the enemies move and the floor is slow. Here all things stand on the table, and the table moves at one speed (`rushSpeed()`). In each picture, the background goes as far as the things (`Rush` in `background.ts`). Thus no thing slides over the floor. The large blurred leaves go away in a rush. The dust gets long thin lines, only at the two sides: the middle stays calm for the eyes.
- **Real height** (`bottle-shapes.ts`, `bottle-material.ts`): the camera looks straight down from 1500 units, with a perspective. Seven flies at 150 units, at the shoulder of a bottle. There, a thing is in the picture exactly where the sim has it: the circle that hurts is the circle that the player sees, with a fine bright line. The foot is nearer to the middle of the picture, the neck leans outward over Seven. While he flies past, the bottle turns its side to him.
- **The glass:** each thing is a profile that turns around its axis (`bottle-geometry.ts`), in one shader. Dark wine stands in the bottle, and the edge of the glass shines in its own color. A long light of the sky, a hard spot of the moon and a small warm spot of the lanterns slide over it. The wind lights have a flame, a warm pool of light on the table, and they warm the glass around them. The bottles are green, brown and blue, the jars have jam in three colors and a cloth with checks.
- **Its motions:** a hit thing swings and stops, a touched one falls over, a rolling one turns as far as it rolls, and foam drives a popped one.
- **The cost:** all things of one shape are one draw call and one more for the outline. The run holds 60 pictures per second at 1600 x 900, as a level with wasps.
- **The racing wasp** (the kind `chaser`, 14 hit points, two stones): the wasp with flying goggles and a blue-green scarf that flutters, so that the player knows it from the wasp of the nest. The real animal: in late summer, the workers of the common wasp (Vespula vulgaris) have few larvae left that give them sweet drops. Thus they look for sugar, and they come to each picnic.
- **The kind `bottle`** has a simple figure for the gallery (`src/models/bottle.ts`). In the game, `bottles-view.ts` draws all things of the run (`ownView` in `enemy-looks.ts`).
- **The sounds** are its own (`sound-library/README.md`). The wind of the storm blows as fast as Seven flies.
- **The sign for the map** is `BottleRunSign` in `src/ui/bottle-run-sign.tsx`.

### The honeypot ant (built in version 58.0)

The enemy of the honey chamber, the second hazard level of the ant nest (see "The honey chamber" in CAMPAIGN.md). It is no choice of the setup. The numbers are in `HONEY` and `HONEYPOT` in `src/content/enemies.ts`, the logic in `src/sim/honey.ts`, the figure in `src/models/honeypot.ts`.

- **The real animal:** the honeypot ants (Myrmecocystus) keep honey in living pots: workers that fill their back body until it is a clear ball of honey. The skin between their dark plates stretches so far that the plates are only small islands on the ball.
- **The look:** the figure and the motions of the flying ant, in a sandy brown, with a big golden ball of honey in the place of its back body (`HONEY_BALL`). It shines as a lacquered shell (`shine: 1`), with a bright spot of light. The dark plates are small islands in two rows. (First they were bands across the ball: the ant looked like a bee.) It is 1.7 times as large as a flying ant and always shows the fast flight ("enter"). When it dies, golden splinters of honey fly.
- **The play:** it flies the path of its pass at its speed and leaves the field at its end. In the field, it lays clutches of drops of honey, and it warns before each one: its ball swells, trembles and blinks, and a drop grows under it (the input `ripe`; see CAMPAIGN.md). Its body costs Seven a spot. It has 100 hit points and drops 2 grains of pollen, and no drop (`lootless`). A hit sounds sticky (`hitHoney`), and it dies with its own burst (`deathHoneypot`). The passes come in the `startAttacks` of the kind "honeypot".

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
- **The head:** only the head has a face, with angry eyes, and it is a little larger. It has 40 hit points, the others 20 (16 before 2026-12-13). When the head dies, the next caterpillar is the new head, and the chain crawls on. The first build stopped the chain for 1 second, and the new head looked to both sides (motion "search"). The user did not want the stop: the chain stays a threat after the hit on the head.
- **The waves of stinging hairs** (2026-12-13; the user: the chain is "absolut keine gefahr"): the real caterpillars have stinging hairs that the wind carries away. The first wave comes after 2.2 seconds, then one each 3.6 seconds. The chain bristles for 0.55 seconds: its hairs stand up, from the head to the end (0.07 seconds from one to the next). Then each second caterpillar shoots a hair to both sides of its way, at 270 units per second: the wave runs along the chain, and the chain is a moving wall of shots. The hair on the side of Seven turns to him, at most 0.9 radians: else nearly all hairs flew past a player who stayed under the chain. The chain also crawls faster (175 units per second) and turns more sharply. A wrapped or a dead caterpillar leaves a gap in the wave. The numbers are in `hairs` of `PROCESSIONARY`.
- **The silk bomb:** a wrapped caterpillar stops its whole chain: the ones behind it cannot pass it on the thread, and the head does not leave them. The first build let the others slide on through a wrapped one.
- **The sim** (`sim/processionaries.ts`): each chain keeps the way of its head as a list of points (`Chain.trail` in `state.chains`). Each caterpillar has its way `behind` the head and reads its place from the trail. The head moves the chain in its own move: it crawls, adds a point, lets the others close their gaps and drops the points that no caterpillar needs. The chain is in the state, not in the wave group, because it changes in the game.
- **The look:** each caterpillar is a figure seen from above (`models/processionary.ts`): four grey round segments, each with a dark band, two orange warts and two white tufts (balls, not hairs: see the art direction). The segments move in a wave from the head to the back. A thin pale line along the trail of each chain, from the head to the last caterpillar, is the thread (`render/threads-view.ts`). It shows over a gap too.
- **The first build** came in from the top edge, straight down, at 115 units per second, with 8 hit points (one stone) and a radius of 15. All caterpillars came through the same column, and the bot shot both chains in 14 seconds without a lost spot. In the game, a caterpillar was only 22 pixels long. Now: in from the sides, faster, tougher, a radius of 20, and the spiral around Seven. The bot needs 24 to 28 seconds with each weapon and keeps all spots: it keeps 110 units away from each caterpillar (`botKeep` in `enemy-kinds.ts`).

### The fireflies (built in version 18.0)

The user agreed to a firefly as an enemy, with one firm rule: **no blinding effect.** On 2026-12-01, the user asked for it as the next enemy.

- **The swarm:** 16 fireflies in two loose rows ("Fireflies", "Glühwürmchen"). Each one flies in soft waves around its own place, with its head in the direction of its flight.
- **The rhythm:** each firefly blinks in its own rhythm: a flash of 1.2 seconds, then 2.4 seconds of dark. In the dark, only a faint glow shows. A dark firefly can be hit as a lit one: the dark is no shield. At the peak of each second flash (each third until 2026-12-13), a firefly spits one slow drop (250 units per second) at Seven. The fireflies spit at different flashes: about 2 drops per second for the swarm, before it finds its rhythm.
- **The volley:** the rhythms drift together, as with real fireflies that flash in time. In the sim, each firefly has its `offset` to the rhythm of the swarm, and the offset gets smaller (to 37 % in 4 seconds). After about 14 seconds, the fireflies flash together. When two thirds of them are in the rhythm, these flash at once at the next peak and spit a volley: a row of drops that comes at Seven from all sides of the swarm. Then their rhythms spread out again, as at the start. A firefly in the rhythm does not spit alone: it waits for the volley. Thus the player sees the volley come: the blinking gets more and more even, most go dark together, and then they flash at once. At the start, each firefly is at least 0.08 of a cycle out of the rhythm: else one would wait for the volley from the start.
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
- **The bud and the call** (2026-12-13; the user: the glowworms are no threat; his ideas: females with a better cover, and males that keep coming): two leaves of grass close around each female as a bud. No weapon hurts her there: stones glance off with sparks. In turn, one female opens her bud (0.6 seconds, her light grows), shines and calls for 2.8 seconds, and closes it again. Only then she can be hit (56 hit points). Each call also brings 2 new males to the free places of the swarm, up to its size at the start. Thus the swarm never ends while a female lives: the player must hit the females while they shine, with the males around them. A fast weapon cannot skip the wave.
- **The volley around her:** 2.4 and 5.2 seconds after her call, the males around her flash together, and each one spits at Seven. They are low and near: the drops come from three sides.
- **The place:** the tips are at the height -60, just over the height where Seven flies (the bot flies at -140). Seven shoots her from below.
- **The lure:** in turn, one female calls (every 4 seconds, the first after 6) and lures the 3 nearest males that circle no female yet. They leave the swarm in 1 second and circle around her for 7 seconds, on an oval of 240 by 168 units, low in the field: through the zone of Seven. Then they go back to the swarm. A dead female frees her males at once. The males blink, spit and find their rhythm as in the swarm. The female does not attack.
- **The sim** (`sim/glowworms.ts`, and `followLure()` and `lureFirefly()` in `sim/fireflies.ts`): each male has `lure`, `lureTicks`, the middle of its circle and `pull` (0 in the swarm, 1 on the circle). Its place is a smooth mix of its place in the swarm and its place on the circle. In the swarm, its head points as before. The bot keeps 90 units away from a male that is more than a third of its way to a female (`botKeep`).
- **The light:** the looks have a field `lantern` (the place and the light of a lantern on an enemy). `render/lanterns-view.ts` draws a glow for each enemy with a lantern: the males and the females. A female glows at about 0.3 through the leaves of her bud, and fully in her call.
- **The numbers:** with the fire power 1, the bot needs about 40 seconds with the "Kernspucker" (20 before the bud), 60 with the burning glass and 50 to 70 with the dandelion, and loses 2 to 6 of 7 spots (at most one before). With the gas alone, it loses most games. A player who stands still loses in about 15 seconds.

### The spider mother (built in version 20.0)

The user's idea (2026-11-30): a spider mother with an egg sac that bursts into a swarm of small, weak spiderlings. The user did not want a spider that holds Seven or keeps him on a thread: a loss of control. The choice "Spider Mothers" ("Spinnenmütter") has 3 mothers.

- **The real animal:** the female of the nursery web spider carries her egg sac in her jaws, and the young spiders come out of it together.
- **The carrier:** each mother hangs on a long thread (380 units) from a point over the top edge, and swings on it as a pendulum (0.55 radians to each side, one swing in 7 seconds). Her head points down along the thread. Her thread is her carrier: the field `carrier` of the looks gives it, and the web view draws it. The blades of the glowworms are the other carrier of this field.
- **The egg sac** (kind `eggsac`): she spins it 0.5 seconds after she is down. It hangs at her head, under her. It ripens in 6 seconds: it swells, and the eggs in it move. A ripe egg sac bursts (the registry field `fuseOver`): 10 spiderlings fly out to all sides. A player who shoots the egg sac before (24 hit points, three stones) stops the brood. As long as the mother lives, she spins a new egg sac 4 seconds after the old one is gone. When she dies, her egg sac falls slowly and ripens on.
- **The spiderlings** (kind `spiderling`): small, yellow, with a dark patch, as young garden spiders are. They spread out for 0.5 seconds, then they crawl at Seven and wobble to the sides. One stone kills one (6 hit points). A touch costs a spot. The gas is good against the swarm.
- **No loot from spiderlings** (version 33.0, the user's wish): a spiderling drops no pollen and no drop, and it does not count toward the next drop (the registry field `lootless`). Else a player could let a mother live and farm her broods. The user chose this without a balance: with the burning glass or the dandelion, the wave is now hard (the bot does not win with them).
- **The sim** (`sim/mothers.ts`): the egg sacs and the spiderlings come during the game, with ids from `state.nextId`, as the wasps out of a nest. The three kinds share the wave group `mothers`.
- **The look:** the mother and the spiderling use the figure of the orb weaver in other colors (`models/mother.ts`, `models/spiderling.ts`; the spiderling at 0.42 of its size, with the fast legs of the run on the web). The egg sac is its own figure: a ball of white silk with loose threads and the shadows of the eggs (`models/eggsac.ts`, input `ripe`).
- **The numbers:** a mother has 160 hit points (20 stones). With 90 and 2 mothers, the bot shot them in 8 to 10 seconds, before the first egg sac was ripe. With 3 mothers of 160, the bot needs about 19 seconds with the "Kernspucker", 29 to 32 with the gas, 39 to 53 with the burning glass and 35 to 83 with the dandelion, and keeps all its spots. A player who stands still loses in about 22 seconds.

### The fire ant (built in version 21.0)

The user asked for stronger ants. Of three drafts (fire ants, leafcutter ants, army ants), the user took the fire ants first and the leafcutter ants next.

- **The real animal:** the fire ant is small and red, with a darker back part, and it stings. When one is hurt, it sends an alarm, and the others attack.
- **The play:** a block of 40, as the flying ants (`moveInBlock()` in `sim/ants.ts` takes the spit rate). Each one has 12 hit points (two stones; the flying ant has 8) and spits a little more often (one time in 24 seconds). When a fire ant dies, the fire ants within 150 units in the block (its neighbors) get angry for 4 seconds: they spit one time in 2.5 seconds, about ten times as often as a calm one. The draft said three times as often: in a test, that did not show in the block, so the anger is stronger. Ants on their way in do not get angry. A shot into the middle of the block makes a wave of anger. The player shoots the block from its edge. Each death makes the alarm, also a death in the gas: the gas kills many ants at once, but it makes a big wave.
- **The look:** the figure of the flying ant, smaller, bright orange-red, with a nearly black back part, two rings on it in the color of embers, and a stinger (`models/fireant.ts`). The first colors (a darker red, a dark brown back part) looked too much like the flying ant in the game. An angry fire ant trembles, its brows go down, its stinger comes out, and it blinks white (input `angry`). The player sees which ants spit fast now.
- **The numbers:** the bot needs 25 to 43 seconds (the flying ants: 18 to 31) and loses at most one spot. A player who stands still loses only after about 2.5 minutes: the calm ants spit seldom, and nobody makes them angry.

### The wood ant (built in version 50.0)

The user asked for more kinds of flying ants with other attacks (2026-12-07) and chose four of four drafts: the wood ant, the army ant, the kamikaze ant and the trap-jaw ant. The wood ant ("Rote Waldameise", `woodant`) is the first. The numbers are in `WOODANT` in `src/content/enemies.ts`, the logic in `src/sim/woodants.ts`, the figure in `src/models/woodant.ts`.

- **The real animal:** the red wood ant builds large mounds in forests and at their edges. It bends its back part forward under its body and sprays formic acid at an enemy.
- **The play:** a block of 24 in 3 rows of 8 (the choice "Wood Ants", "Waldameisen"), with all formations and ways in of a block. It does not spit straight down. In turns (each 1.8 seconds, the first after 2.4 seconds), the wood ant at its place nearest over Seven rears up and aims at him for 0.8 seconds (the warning: it follows him with its aim, and the tip of acid glows faster and faster). Then it sprays a fan of 5 drops at the place where he was, spread over 0.95 radians (about 54 degrees), at 330 units per second. At most 2 aim or spray at the same time. Seven finds a gap in the fan (far from the block, the gaps are wide) or gets out of it. 16 hit points: two cherry stones at level 1.
- **The look:** the figure of the flying ant, 15 % bigger, deep red, with a black back part and a pale yellow tip of acid at its end (`models/woodant.ts`). The motion "aim": it rears up, bends its back part forward and the tip grows and glows; "spray": its back part jerks forward. A first try had a black head too: the red middle hides behind the head, and the ants were dark on the dark floor of the nest.
- **The bot** wins with each weapon. With the gas it flies close to the block, where a fan is hard to dodge: it wins with few spots. The gas is a risk against them.
- **In chapter 1** (CAMPAIGN.md): the last wave of "The Entrance" (above ground, where they build their mounds), and in mixed waves later.

### The army ant (built in version 50.0)

The second of the four new ants (the user's choice, 2026-12-07): the army ant ("Wanderameise", `armyant`). The numbers are in `ARMYANT` in `src/content/enemies.ts`, the logic in `src/sim/armyants.ts`, the figure in `src/models/armyant.ts`.

- **The real animal:** army ants have no nest. They march in long columns and take what is in their way.
- **The play:** it takes no place in a formation. The choice "Army Ants" ("Wanderameisen") is 2 columns of 18. Each column is a chain (38 units from ant to ant) that flies through the field at 230 units per second, lap by lap: after each lap it waits a short time over the top edge, and comes back with a new lap, again and again, until its ants are dead. The second column starts 2.5 seconds after the first. The head of a column chooses each lap: its path, its side (as drawn or the mirror picture) and its lane, with a chance of one half near Seven (at most 220 units from him), else anywhere. The ants behind it follow it on the same lap. Its body hurts Seven. 12 hit points: two cherry stones at level 1.
- **The paths** (`ARMY_PATHS`, the user asked for more than the wave line): "wave", a wave line down (150 units to each side, 600 units for one wave); "slant", from one top corner across the field to the other bottom corner; "loop", straight down, a full loop in the middle of the field and on down; "uturn", down to about 200 units over the bottom edge, over the place of Seven, and back up. The paths are smooth curves that a column flies at one speed (`sim/paths.ts`, shared with the long ways in of a block).
- **Tuning:** with one stone per ant and lanes always near Seven, the bot with the "Kernspucker" won in 10 seconds (a column flies into the shots), and with two stones and lanes always near him, it lost with most weapons. With the four paths, it won 10 of 10 games with the "Kernspucker", the dandelion and the gas, and 9 of 10 with the burning glass (its beam must stay on a moving column).
- **The look:** the figure of the flying ant, smaller, amber brown, with the long sickle jaws of the soldiers of the real army ants; it clacks them all the time (motion "march"). Between two laps, the picture does not draw it on its way from the bottom to the top.
- **The bot** does not aim at an army ant out of the field.
- **In chapter 1** (CAMPAIGN.md): alone in the first wave of "The Storerooms", and with the carpenter ants in "The Brood Chambers".

### The kamikaze ant (built in version 50.0)

The third of the four new ants (the user's choice, 2026-12-07): the kamikaze ant ("Kamikaze-Ameise", `kamikaze`). The numbers are in `KAMIKAZE` in `src/content/enemies.ts`, the logic in `src/sim/kamikazes.ts`, the figure in `src/models/kamikaze.ts`.

- **The real animal:** the exploding ants of the genus Colobopsis burst their back part when an enemy attacks them, and spray a sticky poison.
- **The play:** a block of 18 in 3 rows of 6 (the choice "Kamikaze Ants", "Kamikaze-Ameisen"), with all formations and ways in of a block. In turns (each 2.2 seconds, the first after 1.5 seconds), the kamikaze ant at its place nearest over Seven swells and blinks for 0.9 seconds (the warning), then dives at him at 340 units per second; its way bends after him, at most 1.4 radians per second. Within 95 units of him (or out of the field, or after 4 seconds) it bursts: a ring of 7 drops that fly out at 230 units per second, and no loot. At most 2 swell or dive at the same time. Each death is a burst: a shot kamikaze ant bursts in its ring where it is. Shot far from Seven, its ring has wide gaps when it reaches him. 16 hit points: two cherry stones at level 1.
- **The gas stifles it:** a kamikaze ant that dies in the gas does not burst. The gas kills many at once near Seven: with a ring for each one, the bot lost each game with the gas.
- **Tuning:** with one stone per ant and a dive each 2.2 seconds, the bot shot the block in 10 seconds, before most of them dived. With two stones, a dive each 1.5 seconds and rings of 10 drops, the user found it too much. Now (two stones, a dive each 2.2 seconds, rings of 7 drops) the bot wins each game with each weapon, in 16 to 35 seconds, and loses 0 to 2 spots.
- **The look:** the figure of the flying ant, in a dull ochre, with a big back part with two bright yellow bands of poison (`models/kamikaze.ts`). The motion "swell": its back part grows and blinks faster and faster; "dive": it leans forward, its back part big. The bot does not step out of the line of a dive: the dive bends after Seven, and the ant bursts near him. The bot shoots it, so that it bursts far from him. (A wrong line, a place in place of a direction, hid this until 2026-12-11. With the right line, the bot lost 3.2 to 4.4 spots in a game, not 0.6 to 1.3, and lost 30 of 384 games, not 2.)
- **In chapter 1** (CAMPAIGN.md): alone in the first wave of "The Fungus Garden", and mixed in "The Brood Chambers".

### The hover fly (built on 2026-12-13)

The base enemy of chapter 3 is the hover fly ("Schwebfliege", `hoverfly`, the choice `hoverflies`), as the flying ant is the one of chapter 1. The numbers are in `HOVERFLY` in `src/content/enemies.ts`, the logic is in `src/sim/hoverflies.ts`, the figure in `src/models/hoverfly.ts`.

- **The real animal:** a hover fly is harmless, but it wears the bands of a wasp: birds leave it alone. No insect hovers better. A male shadows a rival in the air and copies each of its moves.
- **The idea, the shadow:** the block of 40 does not shoot. In turns (each 1.6 seconds, at most two at a time), the hover fly nearest over Seven darts to a place beside his line of fire, 205 units over him. It copies his moves for 1.1 seconds, 0.13 seconds behind. It blinks for 0.6 seconds (the warning). At the end of the blinking, it darts over the place where Seven will be in half a second if he flies on. There it stands still and shoots 4 drops straight down. Then it darts back.
- **The answer:** turn around at the last moment. Or shoot it: when Seven turns around, his shadow comes a moment too late and is in his line of fire; and it stands still when it shoots.
- **Why beside him:** at first, the shadow stood right over Seven. It flew into his stones before it shot: a player who only stood still and fired lost no spot.
- **Balance** (2 stones per fly, as a fire ant; the bot, 8 games per weapon): it wins each game. The times against the hover flies, and in brackets against the same block of fire ants: cherry stones 43 (40) seconds, burning glass 63 (34), dandelion 28 (28), gas 48 (55). It keeps 6 to 7 spots (fire ants: 5 to 7). A player who stands still and fires loses in 26 seconds. A player who flies slowly from side to side loses too. A player who changes his direction often loses nothing.
- **The bot** does not hunt a shadow. Else the last fly and the bot flew from edge to edge for ever: the fly keeps its distance.
- **The look:** from above: two huge red brown eyes that meet on the head, one pair of clear wings, the two small knobs of a fly behind them, no waist, and an orange back part with black bands. It stands still in the air, only its wings flicker. It looks at Seven. When it dies, its costume bursts: the black bands fly off.
- **The sounds** play existing ones for now: the dive of the mosquito (`hover-dart`), the lane warning (`hover-warn`) and the spray of acid (`hover-string`).

### The trap-jaw ant (built in version 50.0)

The last of the four new ants (the user's choice, 2026-12-07): the trap-jaw ant ("Schnappkieferameise", `trapjaw`). The numbers are in `TRAPJAW` in `src/content/enemies.ts`, the logic in `src/sim/trapjaws.ts`, the figure in `src/models/trapjaw.ts`.

- **The real animal:** the trap-jaw ant holds its long jaws open as a trap. They snap shut faster than any other move of an animal, and the ant can throw itself through the air with them.
- **The play:** 12 in a loose row at the top (the choice "Trap-Jaw Ants", "Schnappkieferameisen"), as the guard ants. In turns (each 1.2 seconds, the first after 2 seconds, at most 3 at the same time), the one at its place nearest over Seven opens its jaws wide (0.6 seconds, the warning), jumps in a flash (0.18 seconds) to a place 110 units from him, over him, braces itself (0.45 seconds, it trembles: the second warning) and snaps: a ring of shock grows around it to 150 units in 0.25 seconds (`moreBodies`: the ring hurts Seven), with a ring of pale sparks and a snip. It rests 0.7 seconds, open to the shots, and jumps back to its place. A still Seven is in the ring: he must get out of it after the landing. 28 hit points: four cherry stones at level 1.
- **Tuning:** with a landing 190 units from Seven, farther than the ring, a still Seven was safe. With 8 ants of three stones, the bot shot the row in 8 seconds. Now the bot wins in 13 to 23 seconds with the burning glass, the "Kernspucker" and the dandelion, with no damage: it reads each warning and keeps out of the rings (`botKeep`). A player gets hit more often. With the gas, which brings it close, it won 8 of 10.
- **The look:** the figure of the flying ant, a little bigger, dark chestnut, with two long, straight, light brown jaws with pale teeth, open to the sides (first they were thin and nearly black, and did not show on the dark floor). Its motions: "cock" (wider open, it crouches, blinks), "jump" (it stretches), "brace" (it trembles, blinks) and "snap" (the jaws slam shut, down to the middle). The snap has its own sound (`jawSnap`).
- **In chapter 1** (CAMPAIGN.md): alone in the third wave of "The Fungus Garden", and mixed in "The Brood Chambers".
- **The setup:** with the four new ants, the grid of the enemies has 2 rows of 14. A test checks that all choices fit in two rows.

### The leafcutter ant (built in version 21.0)

- **The real animal:** the leafcutter ant cuts pieces of leaves and carries them high over its head.
- **The first build** gave each one a leaf in its jaws, in front of its body, as a shield. The user found that the shield was only more hit points, not a new kind of enemy, and the back part of the ant showed through the leaf. The user also wanted the leafcutter ant to look different from the flying ant at first sight.
- **The play now:** a block of 32 in 4 rows of 8, as the flying ants. One stone kills one (8 hit points), and each one spits as the flying ant. At its place, each one cuts a piece of a leaf about one time in 6 seconds and lets it fall. The leaves sail down in a zigzag (75 units per second, 55 to each side): a moving curtain between Seven and the block. A leaf catches the stones until it took 24 damage (three stones), and the beam stops at it and burns it twice as fast. The gas and the seeds of the dandelion go through the leaves, and a chestnut rocket tears all leaves in its circle. The leaves do Seven no harm. The player looks for the gaps or changes the weapon.
- **The sim** (`sim/leafcutters.ts`): the leaves are not enemies (they do not count for the win): they are in `state.leaves`, as the drops. `moveLeaves()` moves them in `step()`. `catchInLeaf()` takes a stone (after the webs, in `seedHits()`), `leafInBeam()` and `burnLeaf()` stop and burn the beam in `beamHits()`, and `tearLeaves()` tears them in the burst of a rocket.
- **The look:** golden brown (the flying ant is rust red), a wide head with two lobes and short spines, spines on the middle part, and a green leaf high over the head as a sail (`models/leafcutter.ts`). The falling leaves are one mesh of instances with a painted texture, in front of the figures and behind the enemy shots (`render/leaves-view.ts`). They turn and tip over as they fall, and a leaf that took hits is smaller. The first texture had no color space: the leaves looked pale.
- **The numbers:** the bot needs 14 to 15 seconds with the dandelion (its seeds go through the leaves), 17 to 22 with the "Kernspucker" and the burning glass, and about 29 with the gas, and loses no spot. A player who stands still does not lose in 2.5 minutes.

### The mortar beetle (built in version 22.0)

- **The play:** a row of 2 (the user, 2026-12-23; before, 4), also in a larger wave. As the bombardiers, they float, turn their backs to Seven and aim in the same way (`moveRowBeetle()`, `addRowBeetles()` and `startRowShots()` in `sim/bombardiers.ts`). Its shot is a hot bubble that flies high, straight to the place where Seven was when it shot, in 1.4 seconds. It hurts nobody in its flight. A thin pink ring on the ground marks its target, and it gets stronger and smaller as the bubble comes down. There, the bubble bursts into a ring of 8 drops (250 units per second). The player gets out of the ring in time. Each beetle shoots about once in 4.4 seconds, in turn.
- **The sim** (`sim/mortars.ts`): the bubbles are in `state.shells`, as the drops: they are no enemies. `moveShells()` moves them in `step()`. The bot keeps out of the ring of each bubble, as out of a stink cloud.
- **The look:** the figure of the bombardier with olive covers, rust ribs and a dark red head, and a wide iron barrel at the tip of its back part that jumps back at the bang (`models/mortar.ts`). The bubbles and the rings are in `render/shells-view.ts`: the bubble is hot pink, as all enemy shots, and larger in the middle of its flight.
- **The numbers:** 56 hit points (the bombardier has 48). The bot needs 14 to 15 seconds (against the bombardiers: 7 to 12) and loses up to 2 spots. A player who stands still loses in about 17 seconds.

### The harlequin ladybugs (built 2026-12-13 for chapter 3)

The rivals of Seven: the harlequin ladybug ("Asiatischer Marienkäfer", short "Harlekin"). Real ones came from Asia and push out the ladybugs of Europe. A real one has up to 19 spots and a black "M" on its pale neck shield, and it bleeds a bitter yellow liquid from its knees when something touches it.

- **The idea:** a dogfight with someone who can do all that Seven can do. The choice "Harlequins" ("Harlekine") is one squad of 7: the leader and three pairs. Each further 7 are one more squad with its own leader, which comes from the other side.
- **The air show:** the squad flies in as a V, changes to a row, flies a loop, and bursts apart to its places. White and orange smoke draws the figure. It takes about 3.5 seconds, and the stones hit all the time. The members of the row are 72 units apart: with 48, one chestnut rocket killed nearly the whole squad.
- **The attack:** from the formation, the leader sends a pair: one to the left of Seven, one to the right. Each one blinks (0.5 second), dives on a curve to a place beside and over Seven, brakes, and aims (0.55 second, its muzzle glows pink). In the last 0.22 second, its direction stays. Then it fires 3 shots and flies a loop back. The way out: leave the cross of the two lines. A dive never aims at the body of Seven.
- **The wing mate:** when one of a pair dies, the other one gets furious: red eyes, a short warning (0.3 second), a faster dive, 5 shots. After this attack, it is calm.
- **The leader** (`harlequinlead`, the dark form: black with orange spots, a white scarf) has 112 hit points, the others have 44. He stays at the low tip of the formation. When he dies, his squad staggers for 2.8 seconds and nobody attacks: the good moment. After that, they attack one by one, but more often. A leader who is the last one attacks himself.
- **No armor:** hard wing covers were an idea of the plan. The earwig, the beetle, the guard ant and the cuckoo wasp have armor already. The squad has enough to read: the pairs, the fury and the leader.
- **The look:** it must not look like Seven. Orange with many small spots, the "M" on the white shield, mean brows, a gun under the head, and covers that are swept back as the wings of a fighter plane. At its death, it spins down as a plane that was shot, with dark smoke.
- **The balance:** the bot needs 19 seconds with the stones, 12 with the double barrel and 23 with the burning glass, and loses 0 or 1 spot. The hornets need 13, 8 and 19 seconds, the rose chafers 18, 11 and 81, both with no lost spot. A player who does nothing loses after 18 seconds.
- **The code:** `content/harlequins.ts`, `sim/harlequins.ts` (both kinds share it and the group `harlequins`), `models/harlequin.ts`, `render/guest-effects.ts`.

### The cuckoo wasp (built 2026-12-13 for chapter 3)

The cuckoo wasp ("Goldwespe") is a jewel: a blue green front and a ruby red back part, all of shining metal. A real one lays its eggs into the nests of other wasps and bees. When they attack it, it rolls itself into a ball, and no sting gets through its armor.

- **The idea:** shoot it, and it becomes a ball that bounces. The choice "Cuckoo Wasps" ("Goldwespen") has 5 of them. They fly fast, long curves. Now and then one brakes, shines (0.6 second) and shoots a fan of 3 splinters.
- **The ball:** the hit on the flying wasp counts (64 hit points), and it rolls it up. No weapon hurts the ball, but each hit makes sparks and a "clink", and pushes the ball away from the place of the hit. Thus a stone left of its middle pushes it to the right. It stops each stone: none pierces, splits, burns or sticks (`solid` in `enemy-kinds.ts` is a function now).
- **The billiards** (`sim/cuckoo-balls.ts`): the ball hurts Seven, and it also hurts other enemies (45 hit points). It rolls on through an enemy that it kills, and bounces off a tougher one. It knocks a flying cuckoo wasp dizzy at once. Two balls swap their speeds. A star, sparks and a small shake show the strike: the player sees that his push did something good.
- **The soft moment:** the ball opens after 1.5 seconds. Each bump (an edge, an enemy) makes this time 0.25 second shorter, and more hits do not make it longer. Then the wasp floats on its back for 2.1 seconds with its pale belly up. It does no harm, and each hit counts double: 4 stones kill it. Seven shoots up, so a dizzy wasp that is low floats up.
- **The look:** steps of color from deep to bright and a white glint that slides, as on the rose chafer. The ball is half blue green, half ruby red with dark seams, and it really rolls. At its death, it breaks into splinters of a jewel.
- **The balance:** the bot needs 13 seconds with the stones, 8 with the double barrel and 9 with the burning glass, and loses no spot (1 spot with the chili stones). These are the times of the hornets. A player who does nothing loses after 17 seconds.
- **The code:** `content/cuckoowasps.ts`, `sim/cuckoowasps.ts`, `sim/cuckoo-balls.ts`, `models/cuckoowasp.ts`, `render/guest-effects.ts`.

### The house fly (built on 2026-12-14)

The first of the three flies for the picnic ("House Flies", "Stubenfliegen"; the choice `houseflies`, 8 flies). Its one idea: **it jumps aside from a stone.** The numbers are in `HOUSEFLY` in `src/content/flies.ts`, the logic in `src/sim/houseflies.ts`, the figure in `src/models/housefly.ts`.

- **The real animal:** a house fly sees about four times as many pictures in a second as a human. For it, a swatter moves in slow motion, and it takes off in a tenth of a second.
- **The flight:** it dashes (720 units per second) with sharp turns and hangs in the air for a moment between two dashes. After 3 to 5 dashes it lands and rubs its front legs for 1.5 to 2.4 seconds.
- **The jump:** it sees a stone that comes to it within 250 units and jumps 125 units to the side in 0.11 second. Then it is out of breath for 1 second: it does not move and cannot jump. Its wings beat slowly, its legs hang, and drops of sweat fly off its head: this is the sign. The second stone hits.
- **When it does not jump:** out of breath, while it rubs its legs, and in its own warning. The burning glass also hits it: it sees only things that fly. Thus the limit of the dodge is clear: one jump, then one second of rest.
- **The attack:** it turns to Seven, buzzes and blinks for 0.6 second, then it dashes through his place (900 units per second) and leaves low to the side. At most 2 attack at the same time. The first build let them fly straight up after the dash: they hit Seven from below, and nobody could see it come.
- **The toughness:** 16 hit points, two cherry stones. It must be weak, because each hit needs two shots.
- **The balance** (the bot, amount 1, 12 games for each weapon): 15 seconds with the stones, 16 with the dandelion, 21 with the burning glass, with 0.3 to 0.6 lost spots. The hornets need 13 to 19 seconds. With the gas, the bot needs 42 seconds and loses 2 spots (at most 5 of 7): the gas reaches only near, and the flies dash away from there.

### The fruit flies (built on 2026-12-14)

The second fly ("Fruit Flies", "Fruchtfliegen"; the choice `fruitflies`, 60 flies). Its one idea: **the cloud is one living thing, and its shape tells the attack.** The numbers are in `FRUIT_FLY` in `src/content/flies.ts`. The cloud is in `src/sim/fly-swarms.ts`, one fly in `src/sim/fruitflies.ts`, the picture in `src/render/fruitflies-view.ts`.

- **The real animal:** fruit flies smell a ripe fruit from far away and come in a cloud. Wild fruit flies have bright red eyes.
- **At rest:** the cloud is a whirl or a long winding ribbon. It flies around Seven, not through him.
- **The three attacks.** Each one takes about 1.1 seconds to make its shape (a pale pink glow), then it stands still and blinks for 0.6 second, then it strikes. It never makes the same attack two times in a row.
  - **The arrow** gathers at the side of the field that is farther from Seven and follows his height. When it blinks, it does not follow him any more. It shoots across the field. The answer: fly up or down.
  - **The ring** closes around Seven. One gap stays open, to the side with more room. Then it gets tight. The answer: out through the gap. Each shot fly makes the ring thinner, because the others share its room.
  - **The wave** is a wall at the top edge on the side of Seven, with a curl at its open end. It sweeps down out of the field. The answer: go to the other side.
- **The cloud lives:** each fly follows its place in the shape with its own speed and jumps out of the way of a stone. Thus the cloud opens around a shot and closes again.
- **Many small targets:** a fly has 3 hit points. A stone flies on and takes up to 4 flies (`flimsy` in `enemy-kinds.ts`). A weapon hits a fly in a larger circle (14) than the body that hurts Seven (9).
- **The pollen:** only each third fly carries pollen (`loaded`). Else one cloud would pay more than a wave of ants.
- **The end:** when 9 flies or 22 % are left, they are frightened: a small whirl that trembles and does not attack. The last flies are no long hunt.
- **The speed:** all flies are one mesh with one painted sheet (`InstancedMesh`), so a cloud is one draw call. A wave with more than 75 flies has two clouds, and only one attacks at a time. The mesh always draws one fly of size 0. Without it, the graphics card got ready at the first cloud, and one frame took 40 to 50 milliseconds.
- **The balance:** 12 seconds with the stones, 18 with the dandelion, 13 with the burning glass, 12 with the gas. Only the gas loses spots (0.6), because the player must be near.

### The greenbottle (built on 2026-12-14)

The third fly ("Greenbottles", "Schmeißfliegen"; the choice `greenbottles`, 3 flies). Its one idea: **bomb runs.** The numbers are in `GREENBOTTLE` and `EGG_CLUSTER` in `src/content/flies.ts`, the logic in `src/sim/greenbottles.ts`, `src/sim/egg-clusters.ts` and `src/sim/egg-bursts.ts`, the figures in `src/models/greenbottle.ts` and `src/models/eggcluster.ts`.

- **The real animal:** a greenbottle is often the first guest at a picnic. It lays its eggs on the food in clusters of up to 200.
- **The run:** they dive in from the top, leave at a side and come back as a line of bombers, high over Seven (290 units per second). They turn outside of the field and come back from the other side.
- **The carpet:** the flies of a line share the columns of one carpet. One column is over the place of Seven at the start of the run, and the columns are 215 units apart. The lane between two columns is always free. Before each drop, the back part opens and blinks for 0.5 second. While it is open, a hit hurts two times as much.
- **The egg cluster** falls faster and faster and bursts on the ground. Three pieces fly up, so the lane beside stays free near the ground.
- **The trick:** a cluster that a shot hits in the air bursts early. Its burst (115 units, 26 damage) hurts the flies near it and lights other clusters, but not Seven. The best shot hits a cluster directly under its fly.
- **The toughness:** 96 hit points. At its death, it swells and bursts with a green splash and a wobble: funny, not disgusting.
- **The balance:** 21 seconds with the stones, 31 with the dandelion (0.5 lost spots), 13 with the burning glass, 19 with the gas. The rose chafers need 18 and 21 seconds with the stones and the dandelion.

### The whirligig beetle (built on 2026-12-14)

The base enemy of the pond ("Whirligigs", "Taumelkäfer"; the choice `whirligigs`, 38 beetles). Its one idea: **a hit makes the neighbors dive.** The numbers are in `WHIRLIGIG` in `src/content/swimmers.ts`. The whirls are in `src/sim/whirls.ts`, one beetle in `src/sim/whirligigs.ts`, the picture in `src/render/whirligigs-view.ts`.

- **The real animal:** a whirligig beetle whirls in wild circles on the water, in groups. Its eyes are split: one half looks over the water, one half under it. When it gets a fright, it dives with a silver bubble of air at its tail.
- **The whirls:** no block, but 4 whirls of 8 to 12 beetles. They wander on one wide figure of eight. Where two whirls meet, they exchange members. A whirl with 3 beetles or fewer joins the other one, and a whirl with 15 or more splits.
- **The entrance:** the beetles come as curling lines from both sides and wind up into their whirls.
- **The dive:** a hit frightens each beetle in a circle of 100 units. It dives for 0.75 to 1.05 seconds, and its whirl flees. A dark shade with a silver bubble and a trail of bubbles show where they come up. Then they must breathe for 1.5 seconds: this is the moment for the next shot. The hit beetle itself stays up.
- **Never tedious:** the last 6 beetles are out of breath. They do not dive any more and stay in one whirl.
- **The gas** comes without a sound and without a wave: it frightens nobody. In the first version, it did, and the bot lost each game with the gas at the fire power 1. Now it wins 3 of 3.
- **The sling:** a whirl turns faster and faster for 1.05 seconds. Its wake gets tight, bright and pink. Then, by turns, it throws one beetle that skips over the water like a flat stone (marks show each place where it touches the water), or a fan of 5 drops. A fright stops the throw.
- **The balance:** 24 hit points. With the strength of chapter 4 (fire power 5, chili), the bot wins in 13 to 28 seconds with 4 to 7 spots left. A player who does nothing loses in 25 seconds.

### The water strider (built on 2026-12-14)

A few large striders on the water ("Water Striders", "Wasserläufer"; the choice `striders`, 5 striders). Its one idea: **where two rings cross, the water shoots up.** The numbers are in `STRIDER` in `src/content/swimmers.ts`. The rings and the spouts are in `src/sim/strider-rings.ts`, the strider in `src/sim/striders.ts`, the picture of the water in `src/render/striders-view.ts`.

- **The real animal:** a water strider stands on the skin of the water and makes a dimple under each foot. It sends ripples to the others as signals, and it feels the waves of its prey.
- **The concert:** three striders (two, when fewer than 4 live) lift their front legs, then each one knocks at its own time. The rings do no harm. The times are such that all rings meet at the place of Seven. Each second concert meets ahead of him, where he is after one second: to fly on in one direction is no way out.
- **The crossings:** one spout comes each 0.24 second at each place where two rings cross, also with a ring of the concert before. Thus a short wall of water runs along a curve through the place of Seven. The foam at each place grows for 0.8 second: first the water boils in a pink ring of foam, then it shoots up for 0.45 second. The pictures are painted as the figures are (strokes of a brush, the colors of the water, a pink edge) and not as hard blue stars and heaps of bubbles (`src/render/strider-spouts.ts`): the user found the first ones strange beside the other art (2026-12-14).
- **The large spouts:** the one at the meeting point and two later ones are 1.5 times as large. Each one throws 9 drops to all sides, and one of them flies at Seven.
- **A dead strider** breaks its ring: the ring fades, and its spouts do not come. The others find new partners.
- **The last one alone** sends, by turns, a high pink wave with one gap, or it leaps at Seven. A mark shows the place of the landing.
- **It jerks aside** when Seven is under it for 1.1 seconds, then not again for 3.4 seconds.
- **The balance:** 270 hit points. At the fire power 5 (chili), the bot wins in 13 to 35 seconds with 5 to 7 spots left. A player who does nothing loses in 22 to 24 seconds. At the fire power 1, the bot wins 2 of 3 games with the stones. With 320 hit points, it lost all 3.
- **A perfect bot is no measure for the danger.** In the first version, it lost no spot, but it also loses none against the hover flies or the mosquitoes. Thus we let it see the game 0.4 to 0.55 second late, as a person does. Then it lost 1.0 to 1.9 spots against the hover flies and 0 against the first striders. The large spouts with their drops came from this measure. With 320 hit points, it lost 0.5 to 0.8 spots. With the 270 hit points of now, it loses 0.1 to 0.3: for more danger in a level, give the striders more life or a partner kind.
- **In mixed waves:** with the hover flies, the bot wins in 22 to 29 seconds (4 to 6 spots left), with the mosquitoes in 14 to 24 (4 to 7). The whirligigs need 18 to 27 seconds with the ants and 17 to 26 with the mosquitoes. Whirligigs and striders together are hard: 24 to 43 seconds, 2 to 7 spots left.

**The pictures of the swimmers** are two small tools for things on the water: `src/render/sprite-batch.ts` (many painted pictures from one sheet in one draw call, with a pink glow, a flash and a depth under the water) and `src/render/water-lines.ts` (painted lines that change in each picture: the wakes and the rings). Both swimmers belong on the water: use them only in the scene `pond`.

**The grid of the enemies** has 18 columns on two rows since the new enemies of chapter 3, with icons of 2.2 in place of 2.5 `cqw`. With 14 columns, the grid had three rows, and the panel was too high for a window of 1280 × 720.

### The damselfly (built on 2026-12-14 for chapter 4)

A slim dancer of blue metal ("Damselflies", "Prachtlibellen"; the choice `damselflies`, 4 of them; first 6: the user wanted about 70 % of the dancers and the hunters under the water, 2026-12-14). Its one idea: **it steps aside from a stone, but it can do that only twice.** The numbers are in `DAMSELFLY` in `src/content/dancers.ts`. The sim is in `src/sim/damselflies.ts`, the figure in `src/models/damselfly.ts`, the marks in `src/render/damselfly-marks-view.ts`.

- **The real animal:** a banded demoiselle sits on a reed and opens its dark wings in a flash as a signal. It flies in jerks, also to the sides and backward, and two males fight in circling dances.
- **The breath:** two light blue shines on its chest are its breaths. A stone that comes at it (250 units ahead) costs one breath: the damselfly steps 108 units aside in 0.09 second and leaves afterimages. Two stones side by side cost both breaths at once. Without breath, it hangs still for 1.25 seconds with heavy wings, a light blue ring closes around it, and each hit counts double. After a step, it sees no stone for 0.2 second: a fast second stone, or one that waits where it lands, hits it.
- **What it cannot leave:** a blast, the splinters, the gas and the beam. So short aimed bursts are better than fire without a pause, and a double barrel takes its breath with one shot.
- **The wheel:** each 1.9 seconds, the two nearest ones fly to a point over Seven and circle each other for 1.5 seconds, faster and faster. They draw a wheel of light in the air. They see only each other: in the wheel, each stone hits. For the last 0.7 second, the wheel stands still, and two pink lines show the way of their dart. Then they dart down in mirror pictures and along the bottom edge to both sides. One line goes through the place of Seven. The place between the lines is safe. The last damselfly dances alone. At most 4 attack at a time.
- **The death:** its four wings break off and twirl away as the seeds of a maple.
- **The balance (bot, seconds):** with the fire power 5 and a coating, 13 to 18 with the double barrel and chili, 15 to 33 with the long one and chili, 18 to 22 with resin, 10 to 18 with a core of step 3 too. Without a coating, 25 to 43, also with the pierce or the split core. The bot keeps 6 or 7 spots. It is tougher for a weak gun: 46 to 62 with the single barrel, and 83 to more than 120 at the fire power 1. A player who does nothing is dead after 16 seconds.
- **Why a breath and not chance:** an enemy that leaves a shot by chance feels unfair, and an enemy that always leaves it is tedious. The player can count two shines.

### The mayfly (built on 2026-12-14 for chapter 4)

The swarm of the evening ("Mayflies", "Eintagsfliegen"; the choice `mayflies`, 36 of them in 6 columns). Its one idea: **the first hit takes only its skin.** The numbers are in `MAYFLY` in `src/content/dancers.ts`. The sim is in `src/sim/mayflies.ts`, the picture in `src/render/mayflies-view.ts` and `src/render/mayfly-painter.ts`. The figure in `src/models/mayfly.ts` is only for the gallery and the setup.

- **The real animal:** the mayfly is the only insect that moults one more time with finished wings. It lives for one evening to dance: the swarm rises steeply and sinks slowly, again and again.
- **The skin:** the first hit does no harm, however strong it is. The mayfly leaps up out of its skin, and no weapon reaches it for 0.22 second. Then it dances on, bright and blue-white, 1.35 times as fast. Its empty skin is glass: it swings and sinks, and it catches one stone and tears. After 5.5 seconds, it melts. A burst, the gas and the beam tear all skins in their way. So the player shoots past the skins, or clears them.
- **The dance:** rings show the places, then the swarm comes up out of the water column by column. A dance takes 3.1 seconds: 27 % of it up, the rest down. Each column is a little behind its neighbor: the swarm dances as a wave of music.
- **The fall:** each 1.5 seconds, one mayfly for each 9 that live hangs over Seven with raised wings (0.75 second), and a pink mark closes on the water. Then it falls straight down. One mark lies at the place of Seven, the others 175 units beside it. A hit in the warning takes its skin and stops its fall. On the water, it rests for 0.6 second and hurts nobody.
- **The end:** the last 7 drop their skins and wind together into one ball of light. It follows Seven slowly and sends a ring of 11 sparks with a gap each 1.5 seconds. Thus nobody hunts single mayflies.
- **The balance (bot, seconds):** with the fire power 5, 19 to 24 with the double barrel and chili, 21 to 26 with the long one and chili, 23 to 33 with resin, 11 to 24 with the pierce or the split core, 35 to 46 with the single barrel. At the fire power 1, 46 to 59. The bot keeps 5 to 7 spots. A player who does nothing is dead after 15 seconds.
- **The picture:** all mayflies, skins and lights are in one mesh (one draw call). In the skin they are grey and dull, after the moult bright with a soft light: the player sees at once which one the next stone kills. The light is white and blue, not golden: gold is pollen.

### The diving beetle (built on 2026-12-14 for chapter 4)

The first hunter from under the water ("Diving Beetles", "Gelbrandkäfer"; the choice `divingbeetles`, 3 beetles; first 4). Its one idea: **it hunts as a shade under you, and it must breathe.** The numbers are in `DIVING_BEETLE` in `src/content/ambush.ts`, the logic in `src/sim/divingbeetles.ts`, the figure in `src/models/divingbeetle.ts`, the marks in `src/render/ambush-marks.ts` and `src/render/ambush-view.ts`.

- **The real animal:** a diving beetle (Dytiscus marginalis) carries its air under its wing covers, as a diver carries his bottle, and comes up with its tail first to fill it again.
- **The way in:** it flies in, large and near to the camera, and drops into the water with a splash.
- **The shade:** it swims around Seven, 150 units away. No shot reaches it, and it does no harm. It is a dark shade with a small ring on the water at each stroke of its oars, so that the player can follow it on black water too.
- **The leap:** bubbles rise for 1 second, and a pink ring closes around the place. In the last half second, the place stays: Seven can get out of it. Then the beetle shoots up with a ring of 8 drops and flies 235 units up the field and 130 to the side. In the air, its body hurts Seven, and each hit on it counts fully.
- **The hard back:** after the leap, it swims on the surface for 1 second. Its covers let only 35 % of a hit through, and the stones make sparks.
- **The weak moment:** after 2 leaps, it has no air left. It comes up over Seven with its tail first, and its silver bubble swells. A light blue ring closes while the 2.5 seconds run out. Each hit counts double.
- **The turns:** at most 2 beetles attack at the same time. When all are down for 1.3 seconds, the next one comes up at once. In the tests of the balance, there was never more than 1.6 seconds with nothing to shoot (the limit is 4 seconds).
- **The leap goes to the side** because a player who stood still and fired up hit the whole leap: with ants in the wave, he never lost, and the wave never ended. Now he loses after 20 seconds.
- **The toughness:** 340 hit points, for the fire power 5. Water puts out a fire: a chili stone burns a beetle only until it dives (`core-effects.ts`, for all enemies under water).
- **The balance** (the bot, fire power 5, the double barrel): 23 to 24 seconds and 2 hits. With ants, hover flies, mosquitoes or kamikaze ants, and with four guns: 16 to 30 seconds and 0 to 4 hits. The games of different seeds are almost the same. A player who does nothing loses after 13 seconds.

### The water scorpion and the dead leaves (built on 2026-12-14 for chapter 4)

The second hunter from under the water ("Water Scorpions", "Wasserskorpione"; the choice `waterscorpions`, 6 of them; first 8). Its one idea: **which of the leaves is alive?** The numbers are in `WATER_SCORPION` and `DRIFT_LEAF` in `src/content/ambush.ts`, the logic in `src/sim/waterscorpions.ts` and `src/sim/drift-leaves.ts`, the figure in `src/models/waterscorpion.ts`, the leaves in `src/render/drift-leaf-shapes.ts`, `drift-leaf-painter.ts` and `drift-leaves-view.ts`.

- **The real animal:** a water scorpion (Nepa cinerea) is no scorpion but a bug. It lies in wait as a dead leaf, breathes through a tube at its tail, and its front legs shut as pocket knives.
- **The leaves:** alder, willow and oak, and two half rotten ones with holes. They drift down the field with the water and harm nobody. A shot leaf takes one stone, turns and goes down. Each sixth leaf hides a grain of pollen. They do not hold the wave: when the last water scorpion is dead, they go down.
- **The signs of a living leaf:** small bubbles at its tube, its front legs, and a twitch with one open eye when a stone passes near. The leaves have the same dark outline and get the same light as the figures: thus only these signs count, at night too.
- **A good eye pays:** the first hit on a sleeping one takes 130 more of its 290 hit points.
- **The strike:** when Seven is nearer than 165 units, it lifts its front legs, its eyes light up, and a pink cone fills for 0.55 second. Then the legs shoot out, 160 units far. It is one hit, never a hold: the player keeps the control.
- **Awake** (after a hit, a strike or a way through the whole field), it shows the red under its wings, swims in jerks to Seven and strikes again and again. Two of them never lift their legs within 0.45 second.
- **The flow:** `flow` is the speed of the water in the wave: 85 in the still pond, 135 in the wild brook. With 50 to 150, the bot needed 16 to 20 seconds.
- **The balance** (the bot, fire power 5, the double barrel): 14 to 22 seconds and no hit. The bot knows which leaf is alive: a player needs longer. In the mixes with known enemies: 10 to 31 seconds and 0 to 2 hits. Together with the diving beetles, it is hard: 21 to 30 seconds and 1 to 4 hits, and the bot lost 1 of 16 games. A player who does nothing, or only stands still and fires, loses.

### The woodlouse (built on 2026-12-14 for chapter 5)

The base enemy of the cellar ("Woodlice", "Asseln"; the choice `woodlice`, 26 of them). Its one idea: **billiards.** The numbers are in `WOODLOUSE` in `src/content/crawlers.ts`, the logic in `src/sim/woodlice.ts` and `src/sim/woodlouse-balls.ts`, the figure in `src/models/woodlouse.ts`, the dust, the trails and the numbers of the chain in `src/render/crawler-effects.ts` and `src/render/crawlers-view.ts`.

- **The real animal:** a pill woodlouse (Armadillidium vulgare) is no insect but a crustacean. It breathes with gills at its legs: thus it loves a damp cellar. In danger, it closes to a ball.
- **The ball:** a stone rolls it up and pushes it away from the place of the hit. A stone beside its middle pushes it to the other side: the player can aim. It bounces off the sides and the top, and gets slower. After 1.9 seconds at rest, it unrolls. A ball can always be hurt: its shell does not protect it.
- **The clash:** a rolling ball knocks the next woodlouse away. This one rolls up and rolls too, and both lose up to 24 of their 78 hit points. A ball also hurts other enemies (up to 46).
- **The chain:** clashes within 1.1 seconds count as one chain. Each clack is one tone higher. No number shows in the field (the user, 2026-12-24). At 6, 12, 20 and 30 clashes, 2 to 5 grains of pollen jump out. They are part of the fixed pollen of the level, not more.
- **The attack:** each 2 seconds, one woodlouse above Seven (and one more for each 13) stops, rolls up and shakes for 0.75 second. Then it rolls at Seven. A stone sends it back into the others.
- **The end of a wave:** with 5 or fewer enemies in the field, they attack each 1.2 seconds. A ball that rolled out at the bottom walks in at the top again. No woodlouse stays lower than Seven can shoot.
- **The light:** the lines walk around a lamp, and in a wider curve while it flares. Without lamps, they walk straight lanes.
- **The ways in** (`entry` of the group, `crawlers` of a level of the campaign): `rack` (a triangle of 15 balls rolls in, stands for 1.5 seconds and unrolls), `break` (a pale ball hits the triangle), `rows` (rows of 7 balls that touch, by turns from the left and the right), `caravans` (lines of 9 walk in from both sides) and `mixed` (the triangle, then lines). The free play takes the next one for each game and wave. `?crawl=rack` in the address holds one.
- **The balance** (the bot, fire power 6, 5 ways in with 4 guns and 4 seeds): it won all 80 games. `rack` took 8 to 11 seconds without a hit, the others 8 to 53 seconds and 0 to 6 hits. The split core needs 8 to 18 seconds, the pierce up to 53. The best chain had 25 clashes; the `caravans` with resin gave only 4 or 5. A player who does nothing loses after 19 to 46 seconds. One who stands still and fires lost 17 of 20 games: only against `rows`, he won 3 of 4.
- **Not perfect:** the start of `rack` and `break` is almost the same in each game. With the pierce, the last few woodlice sometimes take a long time.

### The cockroach (built on 2026-12-14 for chapter 5)

The fast hunter of the dark ("Cockroaches", "Küchenschaben"; the choice `cockroaches`, 12 of them). Its idea: **the light switch, and the run without a head.** The numbers are in `COCKROACH` in `src/content/crawlers.ts`, the logic in `src/sim/cockroaches.ts`, the figure in `src/models/cockroach.ts`.

- **The real animal:** it is one of the fastest runners of all insects, it flees the light, and its body lives on for days without its head.
- **In the dark,** it runs in short dashes and gathers above Seven, never nearer than 165 units. Each 2.1 seconds, up to 3 shiver for 0.62 second. Then they rush over the place of Seven with a speed of 800. Their line does not change in the last 0.12 second: Seven can get out of it. One that ran out of the field comes in again through a joint.
- **In the light of a lamp,** it panics: it stops its attack, runs out of the light the shortest way, and each hit counts 1.6 times. Thus a stone on a lamp is a weapon against a rush.
- **Without its head:** the head pops off, and the body runs on in wild curves for 1.5 to 2.5 seconds. It is beaten and starts no attack, but it still hurts Seven when he stands in its way. One more hit ends it and gives 1 grain more, if the level has some left. A pale stump shows where the head was. It does not hold the end of the wave.
- **The ways in:** `joints` (it squeezes out of the joints of the floor in 0.85 second), `sides` and `mixed`.
- **The balance** (the bot, fire power 6): 4 to 49 seconds and 0 to 3 hits. Together with woodlice, it is hard: with 14 woodlice and 6 cockroaches, the bot won 4 of 5 games, with and without lamps. With 10 woodlice, 5 cockroaches and a row of ants, it won 5 of 5 without lamps and 3 of 5 in the coal cellar. A player who does nothing loses after 22 to 25 seconds. One who stands still and fires won 7 of 12 games against cockroaches alone.

### The cellar spider (built on 2026-12-14 for chapter 5)

The dancer of the cellar ("Cellar Spiders", "Zitterspinnen"; the choice `cellarspiders`, 5 of them). Its one idea: **hit it before it whirls, or wait for its breath.** The numbers are in `CELLAR_SPIDER` in `src/content/longlegs.ts`. One spider is in `src/sim/cellarspiders.ts`, its loops and its rope are in `src/sim/silk-loops.ts`. The figure is in `src/models/cellarspider.ts`, the webs and the silk are in `src/render/cellarspiders-view.ts`.

- **The real animal:** a cellar spider (Pholcus phalangioides) whirls its body in its web when something touches it, so fast that an enemy sees only a blur.
- **The whirl:** the first stone hurts it and makes it whirl for 1.2 seconds. Stones fly off with a ping, to the side, and can hit another enemy. Then it is dizzy for 2 seconds and takes +50 % damage. At most 2 whirl at the same time: there is always another target. A burst and a fire hurt it in the whirl too, and do not make it whirl. A stone and the beam do it no harm in the whirl. Resin makes the whirl four times as short.
- **The lasso:** it swings a loop of silk over its head for 0.7 second. The loop flies to Seven, lies open for 0.45 second and closes. Only the closing ring hurts. It never holds Seven. With 3 spiders or more, two throw: the second loop lies on the side to which Seven flies. A hit on the thrower lets its loop go slack.
- **The skipping rope** (rare: first after 8.5 seconds, then 14 seconds after the last one, only with 3 spiders or more): two spiders go to the sides of the field and swing a thread between them down the field. It hurts only near the floor. High up, it passes over Seven. When one of the two whirls, the rope tears. The others throw nothing while it swings.
- **The entrance:** they come down from the vault on a thread, with a shadow that gets sharp. Then each one spins a loose web. They change their places on their long legs. In the dark, their eyes shine and a glint runs along their threads.
- **The bot** aims at a whirling spider again in the second half of the whirl. In the first version, it flew to the next spider each time, came too late each time, and needed up to 2 minutes. Thus a player who stays and waits is faster than one who chases.
- **The balance:** 560 hit points. With fire power 6 and the double barrel, the bot wins in 30 to 39 seconds, with chili in 13 to 27 seconds, with resin in 12 seconds, with 5 to 7 spots left. A player who does nothing loses in 20 seconds.

### The millipede (built on 2026-12-14 for chapter 5)

The wall of the cellar ("Millipedes", "Tausendfüßer"; the choice `millipedes`, 3 of them with 20 segments each). Its one idea: **a living wall that is slow, and opens where you break it.** The numbers are in `MILLIPEDE` in `src/content/longlegs.ts`. Its way is in `src/sim/millipede-way.ts`, the animal in `src/sim/millipedes.ts`. The head is in `src/models/millipede.ts`, the beads and the legs are in `src/render/millipedes-view.ts`.

- **The real animal:** a millipede has two pairs of legs on each ring of its body, and they walk in waves. In danger it rolls up into a spiral, and many kinds let a stinking juice out of pores at their sides.
- **Not a small centipede:** it is slow, does not bite and does not hunt. It crawls from edge to edge, one row lower each time, down to 150 units under the middle of the field, and up again. It catches the stones for all that is behind it.
- **The gap:** each segment has its own 150 hit points. A broken one leaves a gap, and the body behind it closes up slowly, in about 1 second. This is the window for the shots at the enemies behind the wall.
- **The spiral:** after 4 lost segments, after a quarter of the life of its head, when Seven is near its head, or after a calm time, it rolls up. Its pores glow, then it sprays three arms of drops that turn. Only one at a time rolls up, and it rests for 8 seconds after it.
- **The open middle:** a stone that flies at the middle of the spiral passes over the outer turns and hits the head. There, a hit counts 2 times. A light blue ring shows the place.
- **Its death:** the head has 1250 hit points. Without it, the whole animal falls apart, from the front to the back. Each segment leaves its pollen.
- **The picture:** hundreds of legs are one batch of copies (`src/render/part-batch.ts`), and the beads another one. 60 segments with their 240 legs cost no slow frame (median 16.6 ms, 99 % under 19 ms).
- **The balance:** with fire power 6 and the double barrel with split or pierce, the bot wins in 33 to 47 seconds with 4 to 7 spots left, with chili or resin in 11 to 39 seconds. The single barrel is too weak for them. A player who does nothing loses in 57 seconds alone with them, and in 16 to 20 seconds in the mixed waves. With fireflies or mosquitoes behind the wall, the bot wins in 26 to 44 seconds with 2 to 5 spots left. Together with the cellar spiders, they are very hard: 44 to 57 seconds, and the bot lost 1 of 9 games.

### The meal moth (built on 2026-12-14 for chapter 5)

The swarm of the pantry ("Meal Moths", "Mehlmotten"; the choice `mealmoths`, 30 moths). Its one idea: **the lamp is the bait.** The numbers are in `MEAL_MOTH` in `src/content/lightfolk.ts`. The flocks and their attacks are in `src/sim/moth-flocks.ts`, one moth in `src/sim/mealmoths.ts`, the dust in `src/sim/moth-dust.ts`, the picture in `src/render/mealmoths-view.ts`.

- **The real animal:** a moth flies straight because it keeps the moon at a fixed angle. With a near lamp, the same angle makes a spiral into the light. Its wings have scales that come off as dust.
- **The flight:** each moth really flies in this way (`flyRound()`): it keeps the light at an angle to its way. Thus the circles and the spirals come by themselves.
- **The flocks:** 6 flocks of 5 moths. Each flock circles a calm lamp in wide rings (72 to 165 units) with a soft zigzag. When the lamp comes down too low, the flock flies to the next one. At most 2 flocks share one lamp, if there are enough lamps.
- **The bait:** a stone on a lamp makes it flare. All moths in 520 units turn to it and spiral into a tight ball. There, they are dazzled: they do not attack, and they do not hurt. Seven waits a moment, then he shoots into the ball.
- **The limit of the feast:** a flare draws 4 to 16 moths, not the whole wave. In the games of the bot, it is 7 most of the time. It is more when Seven waits until two flocks circle the lamp. After the light, a moth is dizzy for 0.9 seconds, and for 4 seconds no flare draws it. The lamp itself must rest too.
- **The line:** each 2.1 seconds, one flock at a calm lamp winds up tight in a cloud of dust and gets pink (0.95 seconds). Then its moths fly one behind the other on a winding line through the place of Seven. A flare also draws them out of the attack: this is the second way to answer it.
- **The dust hurts, but only with its pink rim.** A trail that hurts nobody looked like a danger and was none. Now, the trail is a wall across the field for 1.2 seconds. Then its rim goes, the dust gets thin, and Seven can fly through it. It never hides him: it is behind all figures.
- **Without lamps** (the free play in the garden), the first moth of each flock has the moon in its eyes, and the others circle it. A hit on it makes its light flare up and draws the moths around it. It takes only 45 % of the damage, so that the light does not go out at once.
- **The last 6 moths** stay in one flock and attack faster. No hunt after single moths.
- **The death:** it folds its wings and lets itself fall, as real moths do at the cry of a bat. Scales puff out.
- **The balance:** 42 hit points: one shot of the fire power 6. With the strength of chapter 5, the bot wins in 7 to 22 seconds. A bot that reacts 0.2 seconds late loses up to 5 of 7 spots. A player who does nothing loses all 7 spots in 15 to 21 seconds.

### The silverfish (built on 2026-12-14 for chapter 5)

The hunter in the joints ("Silverfish", "Silberfischchen"; the choice `silverfish`, 10 fish). Its one idea: **it swims in the joints of the floor, as in an old game with a maze.** The numbers are in `SILVERFISH` in `src/content/lightfolk.ts`. The net is in `src/sim/joints.ts`, the shoals in `src/sim/shoals.ts`, one fish in `src/sim/silverfish.ts`, the picture in `src/render/silverfish-view.ts`.

- **The real animal:** silverfish are older than the dinosaurs. They have no wings, they eat paper and glue, they lose their scales when something grabs them, and they run from the light into the next crack.
- **The net:** it has its own columns (each 160 units) and rows (each 150 units). It lies on the ground and goes down with it. It does not follow the painted slabs: thus it works on each floor. The silver shimmers in the joint where a shoal runs.
- **The shoals:** 3 shoals of 3 or 4 fish, one behind the other. A shoal turns only at a crossing, on a round corner.
- **The hunt:** each shoal wants another column: the one of Seven, or the one at his left or right. Thus they cut off his way. At its crossing, a shoal stops, and scales glitter in the whole lane (0.62 seconds). Then it rushes down the lane. By turns, it comes back through the row of Seven from the farther side (0.85 seconds of warning).
- **The way out:** between two lanes is always enough room. And a shoal in its lane is a gift: a stone along the lane hits all of them.
- **The light:** a shoal roams around the pools of the lamps. A flare chases it away, also out of its warning. A flare in its lane is a shield: the shoal turns off at the crossing before it.
- **The silver scales:** under 62 % of its life, a fish loses its silver. It is dull from then on, and its shoal is slower (a dull shoal: 30 % slower). This shows the damage. It takes no more hits than before.
- **The death:** it melts as a drop of silver that runs into the joint.
- **The balance:** 280 hit points. With the strength of chapter 5, the bot wins in 11 to 21 seconds. A bot that reacts 0.2 seconds late loses 1 to 3 spots. A player who does nothing loses all 7 spots in 41 to 44 seconds. In the first version with 150 hit points, the bot won in 7 seconds, and an idle player lived for 72 seconds: the rushes missed him too often.

### The fungus gnat (built on 2026-12-21 for chapter 6; Claude's choice)

The pest from the pots ("Fungus Gnats", "Trauermücken"; the choice `fungusgnats`, 16 of them). Its one idea: **the only enemy that comes from below.** The numbers are in `FUNGUS_GNAT` in `src/content/pests.ts`, the logic in `src/sim/fungusgnats.ts`, the figure in `src/models/fungusgnat.ts`, the soil and the shades in `src/render/pests-view.ts`.

- **The real animal:** a fungus gnat (Bradysia) is a small, thin, dark gnat with long legs and smoky wings. Its larvae live in the damp soil of pots, and the adults fly up out of the soil when something touches the pot.
- **The column:** all gnats wait in the soil under the bottom edge. Each 1.7 seconds, up to 5 of them come up as a column. First, crumbs of soil jump at the bottom edge for 0.95 seconds (the warning), near Seven and 0 to 170 units to a side. Then the gnats rise one after the other (0.15 seconds apart) in a dancing snake, past Seven, to the top. In the soil and in the warning, no weapon reaches them, and they do not hurt. In the column, they hurt.
- **The top:** at the top, they turn in a curve to their places: 3 rows, with each second row shifted. There they dance in small loops.
- **The dive:** each 1.25 seconds, the gnat that is nearest over Seven quivers for 0.45 seconds. Its line does not change in the last 30 % of the warning. Then it dives at Seven with a speed of 640, always down (at least as steep as 0.55), and goes into the soil. A later column brings it up again. Thus no wave stays open: each gnat comes back until it dies. With 4 or fewer gnats, a dive comes each 0.8 seconds.
- **The spit:** each 1.9 seconds, one gnat at its place spits a small, slow, pink drop at Seven.
- **The picture:** a pale shade on the floor under each gnat, and a patch of loose soil with jumping crumbs where a column comes up. It fades in and out.
- **The bot** stays 330 units under the lowest row, and gets out of the lane of a column (`src/sim/bot-pests.ts`). In the first version, it dodged each dive to the side and up, and so flew into the rows of the gnats: it lost.
- **The balance:** 46 hit points (two stones of the fire power 6). With the gear at the start of chapter 6, the bot wins in 9 to 15 seconds with no hit. With 32 gnats, it wins in 17 to 29 seconds with 5 to 7 spots left, with 64 gnats in 46 to 63 seconds with 2 to 5 spots left. A player who does nothing loses in 16 to 18 seconds.
- **Easier to see (104.0):** the user could hardly see the small dark gnats on the dark floor. Now they are 1.35 times as large, rust orange with pale wings. Their radius stays 15: with 18, they touched Seven too often, and the bot lost.

### The potato beetle (built on 2026-12-26 for chapter 6; in the place of the whitefly)

The volleyball team of the greenhouse ("Potato Beetles", "Kartoffelkäfer"; the choice `potatobeetles`, 9 of them). Its one idea: **three beetles play volleyball with a tomato, and they smash it at Seven.** The numbers are in `POTATO_BEETLE` in `src/content/pests.ts`, the logic in `src/sim/potatobeetles.ts`, the figure in `src/models/potatobeetle.ts`, the tomatoes in `src/render/tomatoes-view.ts`.

The user, 2026-12-26: the whiteflies do not fit the game at all. "Replace them with something new. Something creative, with a completely new way to attack." The whitefly is gone from the game. A save with whiteflies in the free play gets the potato beetles (schema version 25).

- **The real animal:** the potato beetle (Leptinotarsa decemlineata) has ten black stripes on cream wing covers, and an orange neck shield with black dots. It eats the leaves of potatoes and of tomatoes: the tomato is its plant too.
- **The team:** three beetles at the corners of a triangle, which sways as one. The teams come in from the top, 0.7 seconds apart.
- **The rally:** one beetle pulls out a small green tomato (0.55 seconds), then they pass it on (0.62 seconds each). With each touch, it gets riper: green, orange, red. All eyes are on the ball.
- **The smash:** when the tomato is red and it is the turn of the team (one smash in 1.25 seconds for all teams), one beetle sets it high (0.85 seconds), and the next one rises for the smash. A pink ring on the floor follows Seven, and stands still for the last third. The tomato flies there and bursts into 7 pink drops.
- **The answer of the player:** a tomato in the air is a target. In the rally, it bursts over its own team (100 hit points): 130 damage to all enemies in a circle, and the beetles are dazed for 1.7 seconds. A smash that a shot meets (55 hit points) flies back and does 320 damage.
- **The look:** a white sweatband with a red dot and two loose ends, and wristbands. The open striped covers stand out like two sleeves. The dazed beetle has tomato juice on its face.
- **The bot** keeps out of the ring and off the way of the smash (`smashZones()`).

### The froghopper (built on 2026-12-21 for chapter 6; Claude's choice)

The jumper of the greenhouse ("Froghoppers", "Schaumzikaden"; the choice `froghoppers`, 6 of them). Its one idea: **it leaps, and its old place stays as a wall of foam.** The numbers are in `FROGHOPPER` in `src/content/pests.ts`, the logic in `src/sim/froghoppers.ts`, the figure in `src/models/froghopper.ts`, the foam in `src/render/pests-view.ts`.

- **The real animal:** a froghopper (Philaenus spumarius) is the best jumper of all insects, for its size. Its wide head and its stout body look like a small frog. Its larva hides in a ball of foam ("cuckoo spit") on the stems.
- **The leap:** it sits for 1.5 to 2.5 seconds and looks at Seven. Then it crouches for 0.5 seconds (the warning), and leaps in a fast, flat arc (speed 1150, 0.36 to 0.68 seconds) to a new place, 260 to 620 units away and far from the others. It is no jump in one frame: the player sees the arc. High in the arc, its figure is larger, its shade stays on the floor, and it is over Seven: its body does not hurt. Its places are in the upper part of the field, not lower than 20 units under the middle.
- **The foam:** at its old place, it leaves a ball of foam. For 4 seconds, the ball catches each stone and each fluff of the dandelion (radius 42). Then it bursts. Thus it can hide behind its own foam, and the player must aim around it.
- **The pounce:** each 3.2 seconds (first after 3.4 seconds), the next froghopper that crouches leaps at the place of Seven (not lower than 330 under the middle). A pink ring on the floor shows the goal, and it closes as the leap comes.
- **The spit:** in each sit, with a chance of 45 %, it spits a pink blob of foam at Seven. With more than 6 froghoppers, they share the chance: a large group does not spit more than 6 of them.
- **The bot** keeps out of the ring of a pounce and away from a pounce that landed. It does not dodge the usual leaps.
- **The balance:** 380 hit points. With the gear at the start of chapter 6, the bot wins in 9 to 15 seconds with 6 or 7 spots left, with 24 froghoppers in 26 to 33 seconds with 4 to 7 spots left. A player who does nothing loses in 13 to 15 seconds. In the first version, the froghoppers also sat at the height of Seven: their spit came flat across the field, and the bot lost in a wave with gnats each time.

### The pests together (built on 2026-12-21 for chapter 6)

- **In the waves:** each kind has its group in `Wave` (`fungusgnats`, `potatobeetles`, `froghoppers`, each with `count` and `top`), its choice in the free play (the gnats and the potato beetles are "Flyers", the froghopper is a "Beetle"), and its numbers in `scaleWave()`. `?enemies=fungusgnats&scene=greenhouse` starts them in the free play.
- **The danger of chapter 6:** the three together are harder than the kinds of chapter 5. With the gear at the start of chapter 6, the bot wins the mixed wave of the free play in 11 to 16 seconds. With the amount 2 of the free play (`waveOfChoices()`), it won 3 of 4 games (16 to 41 seconds, 3 to 6 spots left), with the amount 4 also 3 of 4 (25 to 48 seconds, 2 to 5 spots left). The same test with four pairs of the kinds of chapter 5 gave 3 losses in 32 games, all with the millipedes and the woodlice. Gnats with froghoppers are the hardest pair.
- **The hit points are for chapter 6:** the campaign must not make them tougher (a factor of 1 in the `tougher` of chapter 6).
- **The pollen:** the usual drop of each dead enemy. The levels of the campaign have their fixed pollen.
- **The sounds:** each event has a sound name in `src/content/sounds.ts`. Until their own takes come, they play takes of other sounds. The wished takes are in `sound-library/ch6-pests.tsv`.

### The mealybug (built on 2026-12-21 for chapter 6)

Claude's choice, 2026-12-21. The pest of the greenhouse ("Mealybugs", "Wollläuse"; the choice `mealybugs`, 8 bugs in a block of 4 by 2). Its one idea: **an ant carries it, and its wax takes the first hits.** The numbers are in `MEALYBUG` and `HERDER` in `src/content/mealybugs.ts`. The sim is in `src/sim/mealybugs.ts`, the figures in `src/models/mealybug.ts` and `src/models/herder.ts`, the effects in `src/render/swarm-effects.ts`. On the setup screen, it is in the family "Crawlers".

- **The real animals:** a mealybug is a soft, pink gray scale insect under a coat of white wax wool, with wax threads at its rim. It cannot fly. Garden ants keep mealybugs as cattle for their sweet honeydew, and they carry them to new plants.
- **The pair:** the bug is the member of the block. A black garden ant ("Schwarze Wegameise", the kind `herder`) holds it from above and follows it. From Seven, the bug is in front of the ant: a plain stone hits the wool first. A piercing stone, a splinter and a stone past the edge of the wool (the wings of the ant, `herderWings()`) reach the ant.
- **The wax:** 300 points of wax. While the bug has wax, a hit takes its damage from the wax, and only 20 % of it from the body. No hit kills a bug with wax. The hit that takes the last wax does all its damage to the body. The wax gets smaller with each hit (the input `wear`), and flakes fly off. Thus the player sees the pink body come out. The chili burns all the wax off at once, with smoke and embers.
- **The fall:** when its ant dies, the bug falls slowly to the floor (1.5 seconds). It tumbles and fades. While it falls, nothing hurts it, it hurts nobody, and the bot does not aim at it. On the floor, it drops its pollen and goes. Thus a good shot at the ant ends a pair at once.
- **The honeydew:** in each 0.95 seconds, one bug in its place, at least 220 units over Seven, lifts its back end, and a pink drop swells there (0.6 seconds of warning). Then it flicks the drop on a curve to the place of Seven: the drop leaves 0.7 radians to one side of the straight line and comes back to it there (`Drop.bend`). Each bug changes the side with each drop. With 3 bugs or fewer, the drops come 1.6 times as often.
- **The free ant:** an ant without its bug gets angry (0.5 seconds), dives at Seven, comes back from the top edge, and then spits and dives now and then from the place of its bug.
- **The balance:** the bug has 380 hit points, the ant 420. With the gear at the start of chapter 6 (with chili), the bot wins in 6.1 to 6.9 seconds with 7 spots left. Without chili, the wax counts: 9.6 to 12.0 seconds. With hover flies: 8.0 to 11.0 seconds, 6 to 7 spots left. A player who does nothing loses all 7 spots in 16 seconds (14 seconds with the hover flies). For a comparison, the cellar spiders of chapter 5 take the bot 11 seconds.
- **The room:** a pair needs more room than an ant: the bug has the radius 28, and the block flies a little higher (`top` 340). With the radius 34, the wheels and the daisy left the field.

### The owl butterfly (built on 2026-12-21 for chapter 6)

Claude's choice, 2026-12-21. The giant of the palm house ("Owl Butterflies", "Bananenfalter"; the choice `owlbutterflies`, 4 butterflies). Its one idea: **closed, it is bark; open, it is a target, and it shoots.** The numbers are in `OWL_BUTTERFLY` in `src/content/owlbutterflies.ts`. The sim is in `src/sim/owlbutterflies.ts`, the figure in `src/models/owlbutterfly.ts`. On the setup screen, it is in the family "Flyers". Use a few of them in a wave, together with other kinds.

- **The real animal:** the owl butterfly (Caligo) is a large butterfly of the tropics. The underside of its wings is brown as bark, with a big eye spot on each hind wing, as the eye of an owl. The upper side is a dull blue gray, with a brown edge and a cream band on the fore wing. Nothing bright blue.
- **The figure:** each wing has two layers: the upper side and the underside. Closed, the wings are swept back and turned over: the player sees the bark and the owl eyes. Open, they lie flat and wide: the player sees the upper side, and the pupils of the eye spots on the hind wings stare at Seven. The input `open` (`openness()`) turns the wings over in 0.15 seconds, and back in 0.3 seconds.
- **The loops:** each butterfly circles a middle of its own (150 units to the sides, 98 up and down, 6.5 seconds for a circle). The middle drifts slowly to new places near its column. The butterflies stay in the upper part of the field.
- **The attack:** each 2.1 seconds, the butterfly that glided longest, at least 230 units over Seven, flutters fast (the warning, 0.6 seconds): its wings flip half over again and again, and it gets slow. Then it opens its wings and hangs in the air for 1.5 seconds. It turns its head to Seven and shoots two fans of pink shots: 5 shots, then 4 shots between the lines of the first fan. A player in a gap of the first fan must move. At most 2 are open or flutter at a time. With 2 or fewer left, they open 1.4 times as often.
- **The damage:** closed, a hit does half its damage (the bark), and the wings are a target of the radius 36. Open, a hit does double damage, and the wings are a target of the radius 54. Thus the player dodges the fans and shoots then. A hit on the closed wings gives bark dust and a dry sound; a hit on the open wings gives blue gray scales and a soft sound.
- **The balance:** 800 hit points. With the gear at the start of chapter 6, the bot wins in 10.6 to 13.7 seconds with 4 to 7 spots left. With ants: 7.1 to 10.2 seconds, 5 to 7 spots left. A player who does nothing loses all 7 spots in 19 seconds.

### Sounds of the swarms (2026-12-21)

The new sound names play takes of other sounds now: for example "mealyFlick" is a higher "honeyDrop", and "owlOpen" is a lower "cuckooOpen" (`src/content/sounds.ts`). The wished takes are in `sound-library/ch6-swarms.tsv` (10 rows, one take each). With the new takes, use `takes("<name>", ...)` for these names.

### The crab spider (built on 2026-12-22 for chapter 7)

Claude's choice, 2026-12-22. The ambusher of the blossoms ("Crab Spiders", "Krabbenspinnen"; the choice `crabspiders`, 8 spiders). Its one idea: **look well before it moves.** The numbers are in `CRAB_SPIDER` in `src/content/hunters.ts`. The sim is in `src/sim/crabspiders.ts`, the figure in `src/models/crabspider.ts`, the petals in `src/render/hunters-view.ts`. On the setup screen, it is in the family "Field".

- **The real animal:** the crab spider (Misumena vatia) spins no web. It sits in a blossom with wide open front legs, as a crab. In some days, it takes the color of the blossom: white or yellow. Two red bands stay on its sides.
- **The petals:** large petals drift down in dull yellow, cream or dull rose. Some are empty (0.6 for each spider, 2 to 6), and some carry a spider in their color. A petal has the form of a ray petal and stops the stones. After 78 damage, it curls in 0.75 seconds and falls.
- **The tell:** the form, not the color: two claws in a wide bow, eyes that glint, and the red bands. The view dyes the figure softly when it lands on a petal of another color (`FigureView.dye`).
- **The leap:** when Seven is less than 170 units beside its lane, it opens its claws for 0.62 seconds. For the first 0.37 seconds, its aim follows him. Then it leaps on a thread (1180 units per second), 45 units past his place, snaps for 0.42 seconds and climbs back. With a chance of one half, it takes another petal. At least 0.7 seconds lie between two leaps. After 2.1 seconds with no leap, the nearest spider leaps, so that a corner is not safe.
- **Without its petal:** it hangs on a long thread for 2.4 seconds, gets white, does not bite and takes double damage. Then it climbs out and comes back on a new petal.
- **The balance:** 460 hit points. With the gear at the start of chapter 7, the bot wins in 9.2 to 14.4 seconds with 6 of 7 spots. Twice as many: 18 to 22 seconds. A player who does nothing loses in 17 seconds.

### The robber fly (built on 2026-12-22 for chapter 7)

Claude's choice, 2026-12-22. The best hunter of the air ("Robber Flies", "Raubfliegen"; the choice `robberflies`, 6 flies). Its one idea: **change your direction.** The numbers are in `ROBBER_FLY` in `src/content/hunters.ts`. The sim is in `src/sim/robberflies.ts`, the figure in `src/models/robberfly.ts`.

- **The real animal:** the robber fly (Asilidae) waits on a stem, works out where an insect will be, and catches it in the air. A beard of stiff hairs keeps its face safe. It has a high chest, a long tail and big eyes with a notch between them.
- **The places:** 4 at each side edge and 4 at the top edge. The middle of the field stays free.
- **The aim:** its thin dashed line goes to the place where Seven will be when the fly arrives, if he flies straight on (`leadPoint()`). It reads his speed over about 0.11 seconds. The line follows him for 0.85 seconds. Then it is fixed for 0.3 seconds: one hot pink line over the whole way of the strike. The fly shoots along it with 1750 units per second. At most 3 flies aim at the same time, about 0.5 seconds apart. The gap is a little random. The line uses `aimPointOf()`: the bark doll draws it.
- **After the strike:** for 1.25 seconds, it is slow, does not hurt and takes 1.8 times the damage. Then it flies to the nearest free place.
- **The balance:** 520 hit points. With the gear at the start of chapter 7, the bot wins in 7.7 to 9.2 seconds with 6 or 7 spots. Twice as many: 9 to 22 seconds with 4 to 7 spots. A player who does nothing loses in 19 seconds.

### The cicada (built on 2026-12-22 for chapter 7)

Claude's choice, 2026-12-22. The loudest insect ("Cicadas", "Singzikaden"; the choice `cicadas`, 5 cicadas). Its one idea: **choose which song to stop.** The numbers are in `CICADA` in `src/content/hunters.ts`. The sim is in `src/sim/cicadas.ts`, the rings in `src/sim/song-rings.ts`, the figure in `src/models/cicada.ts`.

- **The real animal:** the male has two drums with ribs at the root of its belly. Many cicadas sing in a rhythm. A cicada that flees squirts, and it is a bad flier. It has a wide head with an eye at each corner, three tiny red eyes between them, and clear wings with strong veins.
- **The stalks:** each cicada comes in on a stalk with a leaf from the top edge. When it dies or leaves, its stalk goes out again.
- **The song:** each 1.6 seconds, the next cicada in the row sings. Its wings open, its drums beat and a pink shiver grows around it (0.8 seconds, the warning). Then 3 rings come, 0.55 seconds apart. A ring grows with 265 units per second up to 880 units and hurts. It has one gap (0.64 radians), and the gap turns 0.34 radians from ring to ring. The rings stop no stones. With 2 or fewer cicadas, a song comes only each 2.9 seconds: then there is silence between two songs.
- **It stays fair:** `fitGap()` looks at the gaps of all rings in the field. It takes a gap that Seven can reach from the other gaps with at most 380 units per second. Without this rule, two songs could close the way.
- **Hits:** 95 damage in a song stop it: its rings break, and it is silent for 3.4 seconds. At half of its hit points, it takes off one time, squirts 3 drops at Seven and flies to a new stalk.
- **The bot:** `src/sim/bot-hunters.ts` works out where the bot is when each ring comes, and takes a place in all gaps. It shoots a cicada first that sings.
- **The balance:** 760 hit points. With the gear at the start of chapter 7, the bot wins in 9.6 to 10.9 seconds with all 7 spots. Twice as many: 18 to 27 seconds with 3 to 7 spots. A player who does nothing loses in 17 seconds.

The hit points of all three kinds are for the gear at the start of chapter 7: the levels need no factor for them. They give the usual pollen. The family "Field" is new on the setup screen: the families "Flyers" and "Beetles" were full (14 enemies and the dice in one row).

**Sounds:** the prompts are in `sound-library/ch7-hunters.tsv` (8 sounds, one take each).

### The locust (built on 2026-12-22 for chapter 7)

Claude's choice, 2026-12-22. The river of the sunflower field ("Locusts", "Wanderheuschrecken"; the choice `locusts`, 40 locusts). Its one idea: **the flock is one body: a river that flows through the place of Seven.** The numbers are in `LOCUST` in `src/content/hoppers.ts`. The sim is in `src/sim/locusts.ts`, the geometry of the river in `src/sim/locust-river.ts`, the figure in `src/models/locust.ts`, the marks on the floor in `src/render/hoppers-view.ts`. In a wave: `locusts: { count: 40 }`. More than 40 make a second flock, 3.2 seconds later, from the other side. Use 36 to 40: the bot is through 24 in 4 seconds.

- **The real animal:** the migratory locust is a shy grasshopper while it is alone. When many of them touch each other, they change their color and fly as one swarm, for days.
- **The course:** each pass follows a course of points with even steps: the valley (down to Seven and up again), the serpent (three times across the field), the plunge (around Seven: he is safe between its two arms) and the loop (a wide circle through his place). The first pass of a wave is the valley. Then each pass is a random other one. The sides change.
- **The warning:** before each pass, pale shades of locusts run along the whole course (1.25 seconds) and leave a band of dust. The band fades while the river comes. A dark shade alone did not show on the dark floor of the field.
- **The river:** it flows with 480 units per second. Three scouts fly in front. Then the locusts come in clumps of 9, with gaps of 135 units: the lanes for Seven. When some die, the others close up. With 7 or fewer, they fly 1.35 times as fast.
- **The stone in the river:** a blast, the burst of a special weapon and the bark doll part the river (165 units around their middle). It closes again after about a second. The vortex and the foam still catch the locusts that fly in.
- **The landing:** each 2.1 seconds, up to 2 locusts leave the river over Seven. They sit, chew and spit twice, then they take off and come back with the next pass. At most 5 sit on the floor.
- **The field:** all code asks `locustField()` for the size of the field. The courses are parts of this size, and the tests also check them on a field that is 900 wide and 1600 high.
- **The balance:** 26 hit points: one main stone at the fire power 7 kills it. With the gear at the start of chapter 7, the bot wins in 12.8 to 17.0 seconds and loses no spot, because it knows the course of each locust. A player who does nothing loses all 7 spots in 17 seconds. The pollen is the usual drop of each enemy (a level of the campaign has its fixed pollen).
- **The speed:** the figures are few parts in the shared batches, and all marks of the two kinds are one draw call.

### The click beetle (built on 2026-12-22 for chapter 7)

Claude's choice, 2026-12-22. The armored diver of the field ("Click Beetles", "Schnellkäfer"; the choice `clickbeetles`, 5 beetles). Its one idea: **its back is a shield, and on its back, it is weak: until it clicks.** The numbers are in `CLICK_BEETLE` in `src/content/hoppers.ts`. The sim is in `src/sim/clickbeetles.ts`, the figure in `src/models/clickbeetle.ts`. In a wave: `clickbeetles: { count: 5, top: 320 }`. 4 to 7 are good.

- **The real animal:** a click beetle on its back cannot turn over with its short legs. A peg under its chest snaps into a groove with a loud click, and the beetle flies up. The two false eyes on its neck shield are those of the eyed click beetle (Alaus oculatus).
- **The dive:** at its place, it holds its back to Seven. Each 1.15 seconds, one of them closes its covers and pulls up (0.55 seconds, with a pink lane on the floor), then it dives in a straight line. At most 2 aim and dive at the same time.
- **The shield:** the stones bounce off with sparks, and do a tenth of their damage. But their force adds up: the beetle shakes more and more, and falls on its back.
- **On its back:** after a miss, it crashes on the floor, turns over high in the air and lands on its back over Seven: there, his stones reach it. It kicks for 1.35 to 2 seconds, and each hit does 1.6 times its damage.
- **The click:** it bends (0.9 seconds, two small ticks): the peg slides out, and a pink ring with a gap shows on the floor. Then it clicks: 20 pink shots fly out, but none into the gap. The gap is a little beside Seven: he must move. The beetle flips high, gets larger, and lands at a new place, or dives again at once.
- **The balance:** 880 hit points. With the gear at the start of chapter 7, the bot wins in 11.5 to 12.0 seconds with 4 to 6 spots left; against 7 beetles in 12.3 to 19.4 seconds. With the locusts: 13.3 to 21.9 seconds, 6 to 7 spots left. A player who does nothing loses all 7 spots in 14 seconds.

On the setup screen, both kinds are in the family "Field" ("Feld"): the families "Flyers" and "Beetles" have no more room. The prompts of their sounds are in `sound-library/ch7-hoppers.tsv` (8 sounds, one take each).

### The springtail (built on 2026-12-23 for chapter 8)

Claude's choice, 2026-12-23. The popcorn of the cave ("Springtails", "Springschwänze"; the choice `springtails`, 48 springtails in two crowds). Its one idea: **one flip scares the next ones: the player can start the chain.** The numbers are in `SPRINGTAIL` in `src/content/cave-jumpers.ts`. The sim is in `src/sim/springtails.ts`, the bumps in `src/sim/springtail-bumps.ts`, the figure in `src/models/springtail.ts`, the marks on the floor of all three kinds in `src/render/cave-jumpers-view.ts`. In a wave: `springtails: { count: 48 }`. A crowd has at most 26.

- **The real animal:** the round springtails (Symphypleona) have a fork under their tail. The fork is under tension. When something scares the animal, the fork snaps down and throws it through the air, over and over.
- **The crowd:** it strolls over the upper half of the field. Each one dances around its own place. They have four dull colors: amber, plum, moss and rust.
- **The flip of their own:** each 1.7 seconds, the one nearest to Seven crouches (0.42 seconds, the warning) and flips at him. Its flip scares the ones less than 92 units away, for 2 steps of the chain. With 8 or fewer, they flip each 0.8 seconds.
- **The flight:** two hops in a straight line. They bounce off the edges and off each other. High in a hop, a springtail is over Seven and does not hurt. Each landing scatters 2 pink drops. Then it lies on its back for 0.9 seconds.
- **The wild chain:** a hit on a springtail on the floor scares the ones around it, for 5 steps. In this chain, each bump costs both of them 16 hit points, a bump into another enemy costs that enemy 60, and a landing scatters only 1 drop.
- **The balance:** 30 hit points. With the gear at the end of chapter 7, the bot wins in 9.6 to 18.1 seconds with all 7 spots. A player who does nothing loses in 15 seconds.

### The cave cricket (built on 2026-12-23 for chapter 8)

Claude's choice, 2026-12-23. The blind leaper of the cave ("Cave Crickets", "Höhlenschrecken"; the choice `cavecrickets`, 5 crickets). Its one idea: **its feelers are the warning: where a tip finds Seven, it leaps next.** The numbers are in `CAVE_CRICKET` in `src/content/cave-jumpers.ts`. The sim is in `src/sim/cavecrickets.ts`, the figure in `src/models/cavecricket.ts`. In a wave: `cavecrickets: { count: 5, top: 345 }`. 3 to 6 are good.

- **The real animal:** the cave cricket (Rhaphidophoridae) has no wings and cannot sing. It has a high hump. It sees nearly nothing, and feels its way with feelers that are many times as long as its body.
- **The feelers:** it sits on a side wall. Its two feelers are 790 units long and sweep the field. Only the outer half finds Seven. The feelers do not hurt.
- **The leap:** the feelers turn pink, and arrows show the arc (0.62 seconds): through the place of Seven to the other wall. For the first third of the warning, the arc still follows him. A cricket that finds nobody leaps after 2.4 to 3.8 seconds, but not at Seven. At most 2 crouch and leap at the same time.
- **The curtain:** in the arc, its legs shake off a drop each 0.085 seconds. The drops fall straight down: a curtain in the form of the arc.
- **On the wall:** it hits the wall hard and only clings to it for 1.15 seconds. Each hit then does 1.8 times its damage.
- **The balance:** 640 hit points. With the gear at the end of chapter 7, the bot wins in 10.6 to 13.8 seconds with 6 to 7 spots. A player who does nothing loses in 26 seconds.

### The trapdoor spider (built on 2026-12-23 for chapter 8)

Claude's choice, 2026-12-23. The trap in the floor ("Trapdoor Spiders", "Falltürspinnen"; the choice `trapdoors`, 6 spiders). Its one idea: **closed, nothing reaches it: lure it out, then shoot it.** The numbers are in `TRAPDOOR` in `src/content/cave-jumpers.ts`. The sim is in `src/sim/trapdoors.ts`, the figure in `src/models/trapdoor.ts`. In a wave: `trapdoors: { count: 6, top: 350 }`. 3 to 6 are good: each burrow needs room.

- **The real animal:** the trapdoor spider (Ctenizidae) lives in a hole with a lid of silk and earth. Threads lie around the lid as rays. The spider holds its legs on them and feels each step.
- **The burrow:** the lid comes out of the ground (0.95 seconds) and goes with the floor. It has the colors of the floor: the 7 trip threads show it. A burrow that is too low sinks, and the spider digs a new one at the top.
- **The lure:** Seven touches a thread or the lid. The lid trembles (0.62 seconds, pink threads and an arrow line), then the spider leaps at him, up to 290 units far. When it misses, it is dazed for 1.5 seconds: it does not hurt, and each hit does 2.4 times its damage.
- **Its own time:** each 0.95 seconds, the one that waits longest comes out a little and shoots 3 fans of 3, 2 and 3 shots. Each hit in the open does 1.5 times its damage. At most 3 are out in this way at the same time. Thus no wave stays open.
- **The speed of the floor:** `TRAPDOOR.groundSpeed` (27.3) is the speed of the floor in all forms of the cave (26, times `SCENE_SCALE`). A lid does not fit a floor with another speed: when a form of the cave has another speed, change this number too.
- **The balance:** 480 hit points. With the gear at the end of chapter 7, the bot wins in 22.4 to 28.4 seconds with 4 to 7 spots. A player who does nothing loses in 14 seconds. All three kinds together: 22.1 to 30.4 seconds with 6 to 7 spots.

On the setup screen, the three kinds are in the new family "Cave" ("Höhle"). All marks of the three kinds (shades, lids, threads, feelers, arrows) are one draw call. The hit points are for the gear at the end of chapter 7: the levels need no factor for them. The prompts of their sounds are in `sound-library/ch8-crawlers.tsv` (8 sounds, one take each).

### The whip spider (built on 2026-12-23 for chapter 8)

Claude's choice, 2026-12-23. The eerie guest of the cave ("Whip Spiders", "Geißelspinnen"; the choice `whipspiders`, 5 spiders). Its one idea: **it feels for you, and then its leg is a whip.** The numbers are in `WHIP_SPIDER` in `src/content/spinners.ts`. The sim is in `src/sim/whipspiders.ts`, the figure in `src/models/whipspider.ts`. In a wave: `whipspiders: { count: 5, top: 385 }`. 3 to 6 are good.

- **The real animal:** a whip spider (Amblypygi) is flat and wide, and it runs to the side as a crab. Its first pair of legs is several times as long as its body. It does not walk on them: it feels its way with them in the dark.
- **Its carrier:** it cannot fly. It rides on a slab of slate that hangs in silk from the roof. The slab swings slowly. When the spider dies, its slab goes up without it.
- **The feeling:** the two legs go slowly over the field. A touch hurts nothing. But the spider now knows where Seven is, and it strikes next.
- **The strike:** the slab comes down, and one leg draws back for 0.95 seconds. The arc shows on the floor, and it fills from the side where the whip starts. After the first half of the warning, the arc is fixed. Then the whip sweeps through it in 0.4 seconds. The whip hurts along its whole line, and its tip throws a curved row of 8 drops. At most two spiders strike at the same time.
- **Its weak moment:** after the crack, the leg lies limp for 1.5 seconds. Then the spider takes 1.7 times the damage.
- **With the cocoons:** a whip also opens the cocoons that it hits.
- The figure has only two stumps in place of its long legs. `src/render/spinners-view.ts` draws the legs as soft bows, in one draw call for all spiders.
- The bot gets out of the arcs (`src/sim/bot-spinners.ts`).

### The spitting spider (built on 2026-12-23 for chapter 8)

Claude's choice, 2026-12-23. The builder of the maze ("Spitting Spiders", "Speispinnen"; the choice `spitters`, 6 spiders on 3 ropes). Its one idea: **its shot stays in the air.** The numbers are in `SPITTER` in `src/content/spinners.ts`. The sim is in `src/sim/spitters.ts`, the figure in `src/models/spitter.ts`. In a wave: `spitters: { count: 6, top: 415 }`. 3 to 7 are good.

- **The real animal:** a spitting spider (Scytodes) has a high dome with spots. The dome holds glue. The spider shakes its head and spits a zigzag of glue in a small part of a second.
- **Its way:** it walks on a rope of silk that hangs from side to side. Two spiders share a rope. A rope without spiders falls.
- **The spit:** its dome swells for 0.8 seconds, and a lane with small drops shows the way of the ribbon. Each second ribbon goes to a side of Seven: it closes a way, and it does not hit him.
- **The ribbon:** it hangs in the air for 4.6 seconds and sinks slowly. It hurts at a touch. It never slows or holds Seven (the user wants no loss of control). Stones stop in it, and they cut it piece by piece. The burst of a special weapon and the burning glass cut all pieces that they reach. When the spider dies, its ribbon dries at once and crumbles.

### The ivy bee (built on 2026-12-23 for chapter 9)

Claude's choice, 2026-12-23. The rolling ball ("Ivy Bees", "Efeubienen"; the choice `ivybees`, 38 bees in 2 balls). Its one idea: **one large target, or many small ones: the player decides with each hit.** The numbers are in `IVY_BEE` in `src/content/ivy-guests.ts`. The sim is in `src/sim/ivybees.ts`, the figure in `src/models/ivybee.ts`. In a wave: `ivybees: { count: 38 }`. A ball has at most 24 bees.

- **The real animal:** the ivy bee (Colletes hederae) flies in autumn, while the ivy is in flower. Many males hang on to one female: a ball that rolls over the ground.
- **The ball:** it crosses the field and bounces off all four edges. Each bounce shakes a fan of drops into the field. The bees turn with the ball. A thin ball is small and fast.
- **The coat:** the female is in the middle. With a full coat, she takes only 30 % of the damage. Each 85 points of damage peel 2 bees off. They fly out, turn (the warning), shoot two times and come back: the ball grows again.
- **The burst:** when the female is dead, the ball bursts to all sides. The bees without a ball join the other ball, or they circle over Seven.
- **The look:** brown fur, dull ochre bands, gray wings. Not golden: that is the color of the pollen.
- **The balance:** a bee has 62 hit points, the female 620. With the gear at the end of chapter 7, the bot needs 12 to 27 seconds. A player who does nothing loses in 13 seconds.

### The crane fly (built on 2026-12-23 for chapter 9)

Claude's choice, 2026-12-23. The dancer on long legs ("Crane Flies", "Schnaken"; the choice `craneflies`, 12 flies). Its one idea: **a hit takes a leg, not the life, and the leg goes on.** The numbers are in `CRANE_FLY` in `src/content/ivy-guests.ts`. The sim is in `src/sim/craneflies.ts`, the figure in `src/models/cranefly.ts`. In a wave: `craneflies: { count: 12, top: 300 }`.

- **The real animal:** the crane fly (Tipulidae) cannot bite. When something holds its leg, it throws the leg off. The leg twitches for a while.
- **The dance:** it tumbles up and down, and the dance sinks through the field and comes up again. In turns, a fly spreads its legs, its feet get pink (0.5 seconds), and each foot throws a drop.
- **The legs:** a stone finds the leg that the player sees. The leg falls, lies on the floor for some seconds and hurts at a touch. Each 1.05 seconds, it kicks out 4 drops: it gets pink before. Many legs make a pattern to fly through. At most 26 lie there.
- **Light and fast:** each lost leg makes the fly faster. Without a leg, it darts at Seven.
- **The clean hit:** a stone on the thin body kills it at once.
- **The balance:** with the gear at the end of chapter 7, the bot needs 10 to 13 seconds. A player who does nothing loses in 44 seconds.

In a level of 5 waves with both kinds and with the chestnut husks, the bot loses 2 to 5 spots (2.7 on average, 6 games) in 73 to 103 seconds. Without the husks, it loses 3.2 spots on average and needs about 12 seconds more. On the setup screen, the two kinds are in the new family "Autumn" ("Herbst"). The marks of both kinds (shades, the middle of a ball, the legs) are two draw calls (`src/render/ivy-guests-view.ts`). The prompts of their sounds are in `sound-library/ch9-husks.tsv`.

### The red admiral (built on 2026-12-23 for chapter 9)

Claude's choice, 2026-12-23. The drunk butterfly of the autumn garden ("Red Admirals", "Admirale"; the choice `admirals`, 12 butterflies). Its one idea: **it hiccups: shoot it while it is blown up.** The numbers are in `ADMIRAL` in `src/content/autumn-fliers.ts`. The sim is in `src/sim/admirals.ts`, the bumps in `src/sim/autumn-bumps.ts`, the figure in `src/models/admiral.ts`. In a wave: `admirals: { count: 12 }`. 6 to 12 are good.

- **The real animal:** the red admiral (Vanessa atalanta) drinks the juice of fallen plums in October. The juice ferments, and the butterfly reels.
- **The flight:** it reels in loops that swell and shrink, by turns fast and slow. The middle of the loop wanders over the upper half of the field.
- **The hiccup:** each 0.25 seconds, one of them blows itself up (0.6 seconds, the warning): its belly and its eyes swell. Then it burps and flies out of its loop.
- **The burps, by turns:** a braid at Seven (two snakes of 9 drops that swing against each other) or a ring of 14 drops. All drops reel too: their way swings to both sides. The places where the snakes cross are the safe way through the braid.
- **The balloon:** a stone on a blown up one lets the air out. There is no burp, and it whizzes away from the stone.
- **The bump:** two that touch spin for 1.15 seconds, are weak (1.6 times the damage) and scatter 5 drops each. A bump of a balloon costs both 95 hit points and scatters only 1 drop each.
- **The balance:** 270 hit points. With the gear at the end of chapter 8, the bot wins in 18 to 36 seconds with 5 to 7 spots. A player who does nothing loses in 16 seconds.

### The acorn weevil (built on 2026-12-23 for chapter 9)

Claude's choice, 2026-12-23. The top of the autumn garden ("Acorn Weevils", "Eichelbohrer"; the choice `acornweevils`, 12 beetles). Its one idea: **it spins around its snout: go with the gap, then shoot it while it is stuck.** The numbers are in `ACORN_WEEVIL` in `src/content/autumn-fliers.ts`. The sim is in `src/sim/acornweevils.ts`, the figure in `src/models/acornweevil.ts`. In a wave: `acornweevils: { count: 12 }`. 6 to 12 are good: each top needs room.

- **The real animal:** the acorn weevil (Curculio glandium) has a snout as long as its body. It turns around the snout to drill a hole into an acorn.
- **The top:** the snout goes into the ground (0.65 seconds, a pink ring closes). Then the beetle runs around it for 3.1 seconds, from 3 to 15 radians in a second. It throws a spiral of drops. At most 5 spin at the same time.
- **The gap:** no drop flies into the gap (0.42 radians to each side of its middle). It starts beside Seven and turns slowly. Two pale posts in the ring show it.
- **The weak moment:** the snout is stuck for 1.3 seconds: each hit does 2.4 times its damage. The spinning top takes only 0.75 times the damage. When the snout comes out, a fan of 9 shots flies at Seven, and the beetle flies to a new place, often near him.
- **The acorn:** each third weevil comes on an acorn. The acorn takes the hits (520 hit points) and rolls away from the stones. It bounces off the edges. A fast one costs each enemy that it hits 170 hit points and throws a weevil on its back. Two acorns push each other as billiard balls.
- **The charge:** the acorn trembles (0.6 seconds, pink arrows) and rolls at Seven. When it breaks, its weevil lies on its back for 1.5 seconds (1.8 times the damage).
- **The balance:** 240 hit points. With the gear at the end of chapter 8, the bot wins in 26 to 32 seconds with 5 to 7 spots. A player who does nothing loses in 14 seconds.

### The winter moth (built on 2026-12-23 for chapter 9)

Claude's choice, 2026-12-23. The frost of the autumn garden ("Winter Moths", "Frostspanner"; the choice `wintermoths`, 13 males and 5 females). Its one idea: **break the stars of ice before they burst: their splinters hit the moths.** The numbers are in `WINTER_MOTH` in `src/content/autumn-fliers.ts`. The sim is in `src/sim/wintermoths.ts` and `src/sim/ice-stars.ts`, both figures in `src/models/wintermoth.ts`. In a wave: `wintermoths: { count: 13, females: 5 }`. A male and a female are two kinds (`wintermoth`, `wintermothfemale`).

- **The real animal:** the winter moth (Operophtera brumata) flies in November and December. The female has only stubs of wings: she walks up the trees and waits.
- **The stars:** each male drops a star each 0.9 to 1.5 seconds, often near Seven. The star grows for 2.05 seconds and glows pink for the last 0.65 seconds. Then it bursts into six arms of 2 drops. The fast drop of each arm grows two side branches, as the arm of a snow crystal.
- **The splinters:** each weapon breaks a star before that. The splinters fly 80 to 175 units far and cost each enemy there 35 to 135 hit points: a full star is the best bomb. They also break the stars near it, one after the other.
- **The pair:** each 1.9 seconds, a female calls (dots in a ring). The nearest male carries her. A pair makes stars that are 1.5 times as large, with 4 drops for each arm. Seven kills one of the two: then the pair is over.
- **The color:** the ice is dull and gray. It is not blue and not cream white: cream white are the stones of Seven.
- **The balance:** 330 hit points (a female: 280). With the gear at the end of chapter 8, the bot wins in 15 to 40 seconds with 3 to 7 spots. A player who does nothing loses in 20 seconds. All three kinds together: 31 to 55 seconds with 4 to 6 spots.

On the setup screen, the three kinds are in the new family "Autumn" ("Herbst"). All marks of the three kinds (shades, stars, holes, rings, arrows, scents) are one draw call (`src/render/autumn-fliers-view.ts`). The wings of both butterflies are painted pictures (`src/render/autumn-wings-painter.ts`): one picture for each side. The hit points are for the gear at the end of chapter 8: the levels need no factor for them. The prompts of their sounds are in `sound-library/ch9-fliers.tsv` (8 sounds, one take each).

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
- **Motion:** a clump pops up a little, falls, and hops at the bottom edge, each time less high. At the third contact it lies still, blinks for 1.2 seconds and goes away. The pollen of a dead boss or mini boss never goes away (the user, 2026-12-23): it lies still without a blink, and after 5 seconds the rest of it flies to Seven. Thus the player has a second chance, and must go down, away from the enemies, to get it.
- **Magnet:** nearer than 110 units to Seven, a clump flies to him. The player does not have to hit it exactly.
- **Score:** the display at the top left shows the grains that Seven collected. The screens "won" and "lost" show the score too.
- The numbers are in `LOOT` in `src/content/tuning.ts`, and the logic is in `src/sim/loot.ts`.
- **Rejected:** aphids (ladybugs eat them, and ants keep them, but they are green as the garden), and drops of honeydew (too similar to the drops that the ants spit).

### Weapon capsules and the fire power (built in version 3.0, gone in 49.0)

The weapon capsules are gone since version 49.0 (the user's choice of 2026-12-07): the drops in their soap bubbles took their place (see "Drops" in CAMPAIGN.md). The fire power now comes from the workshop in the campaign, and from a choice on the setup screen in the free play (1 to 7). The text below is the history.

- **What:** a dead enemy sometimes drops a blue capsule that glows. Blue is the color of the capsule only. Seven collects it, and the fire power of both weapons goes up one level.
- **Look:** since version 9.0, the capsule is a blue dewdrop with a white arrow up in it, 1.5 times the size of its hit area. It fits the garden, and the arrow says "stronger". The user did not like the first look, a blue pill with a white band. A soft blue glow lies behind it and fades smoothly to its edge (the same glow texture as the enemy drops, `render/glow-texture.ts`). It pulses slowly, about once per second (the user's wish): the drop breathes by 3 %, the glow by 6 % in size and by 20 % in light. The first halos were four hard circles, too large and too bright, and their pulse was too aggressive for the user.
- **How often:** about each tenth dead enemy, and for sure after 9 dead enemies with no capsule. Thus one wave gives four to six capsules, and the player reaches the double shot of level 4 in the demo.
- **Motion:** a capsule sinks slowly straight down and does not hop. Thus it differs from pollen. The magnet of the pollen works for it too.
- **A hit** costs Seven one spot, but no level. From version 3.0 to 8.0, a hit also cost one level. The user did not want that: since version 9.0, Seven keeps his fire power for the whole game.
- **At level 10,** a capsule gives 5 points.
- A new game starts at level 1 again.
- **Changed from the first plan:** there, a capsule of another color changed the weapon. The user changes the weapon with the keys, thus a capsule only adds a level, and the level is the same for both weapons.

How the player sees the fire power (the user's questions):

- **On Seven:** the "Kernspucker" has one barrel for each stone of a shot: one, or two with the double barrel. The spray head of the gas gets wider with each level.
- **In the cockpit:** until 51.0, the level as a big number, and one slanted stripe for each level. Since 52.0, no display (see section 12).
- **At the moment of the new level:** big blue words in the middle of the field, "Stufe 4" and what the level gives ("Doppelschuss", "Dreifachschuss", "Vierfachschuss", "Stärkere Kerne" or the number of gas streams), and blue sparks around Seven.- **The stones** get 4 % larger with each level, in the picture and in the hit area: at level 10 they are a third larger. More would make four stones side by side look like a wall.

### The big caterpillar, the first boss (built in version 29.0)

The mini boss of the tutorial (CAMPAIGN.md). It teaches what a boss is: its entrance, the bar of its life, a weak spot and phases. The numbers are in `BIG_CATERPILLAR` in `src/content/enemies.ts`, the logic is in `src/sim/bigcaterpillar.ts`, the figure is in `src/models/bigcaterpillar.ts`.

- **The look,** after the caterpillar of the swallowtail ("Schwalbenschwanz"): a big bright green caterpillar stands up on its back end on a large leaf. It is 1.7 times the size of the other figures. Each segment has a black band with orange dots, small dark breathing holes with a yellow rim, and legs: fleshy prolegs at the bottom, short black true legs at the top. Its face shows its mood with lids, brows, a red iris and two jaws with light teeth: content while it eats, angry when it attacks and from phase 2 on, furious when it cries out. In a cry it pushes its orange fork out of its neck ("Nackengabel", the osmeterium), as a real swallowtail caterpillar does in danger. The user found the first look too plain, the face in the cry "too happy" and the shading too flat: since then all its round parts have the surface "soft" (six steps of light instead of three, `render/toon.ts`).
- **The leaf** is a shape of its own (`kind: "leaf"`, `render/leaf-geometry.ts`): a thin blade with a real outline, pointed at both ends, cupped, with a tip that curls up and round bites that the caterpillar ate out of its edge. Its midrib, its side veins, its darker edges and its yellow tip are painted on its points (the colors of the points multiply the color of the part). The user did not like three earlier leaves: a flat oval, a row of ovals that looked like a cloud, and two folded ovals with veins that floated over the leaf.
- **Its carrier:** the leaf hangs slanted at the end of a twig that comes into the field from the top. The user asked how a caterpillar on a leaf can stay in the air: who does not fly needs a carrier (see "Enemies that do not fly"). The twig is a pendulum: it hangs from a point 520 units over the place of the leaf. The wind sways it a little. From phase 2 on, the angry caterpillar rocks it to and fro: the leaf swings on the arc of the pendulum, and the whole figure turns with the twig (`swing` in the input of the figure).
- **The entrance** (see "The entrance of a boss" in CAMPAIGN.md): the twig bends down into the field in 2.4 seconds. Then the caterpillar rears up and cries out for 1.8 seconds. During its entrance, nothing hurts it, it does not attack, and its body does not hurt Seven (`harmless` in the record of the kinds).
- **The cry,** in the look of the roar of the bosses in Silksong (the user showed two pictures): the screen shakes for the whole cry, and the scene gets dark and nearly gray. Rings of light grow out of its mouth one after the other: each ring is a soft, thick band of blurred streaks that point outward, with sharp bright spikes that stand out of it and flicker. The light is a warm pale cream, not gold. The rings are SVG over the field (`ui/cry-effect.tsx`, the shapes in `ui/cry-shapes.ts`), under the cockpit. The sim gives the time of the cry (`sim/boss-bar.ts`): a pause stops the cry too. Its two cries look the same (the user's wish): the roar of its entrance and its cry of rage at a new phase (both 1.8 seconds): the same rings, the same shake, the same dust and bits of its leaf. A boss cries out only at its entrance and at a new phase (the user's rule, 2026-12-07). Its call in a phase is no cry: the caterpillar drums its jaws on its twig to call the small caterpillars (1.4 seconds, the motion "drum", the sound `caterpillarDrum`, a few crumbs of bark, no rings, no shake; it rocks its twig on), as real caterpillars send signals. The ant queen commands her soldiers with a raised leg and a sharp chirp (`queenCommand`), also no cry. Two first tries did not please the user: soft rays that turned slowly, then sharp lines out of the mouth.
- **The sound of the cry** (2026-12-10): each boss has its own cry (the user's wish: "Es soll kein allgemeines Boss-Brüllen geben. Jeder seinen eigenen Schrei."): `caterpillarRoar` (a deep wet gurgling bellow), `crackerRoar` (a crunchy grinding growl with clacking jaws), `queenRoar` (a regal piercing shriek), `cutterRoar` (a screech with scissor snaps and rustling leaves), `bulletCry` (a harsh raspy shriek) and `stagRoar` (a deep rattling bellow, as a rutting stag). Its cry of rage is its own roar, 1.12 times as fast (`caterpillarRage` and so on). The events "boss-roar" and "boss-rage" name the boss (`BOSS_ROARS`, `BOSS_RAGES` in `audio/event-sounds.ts`). Before, all bosses but the bullet ant shared one roar (`bossRoarGrowl`).
- **The feedback of a hit** (the user asked for it): the caterpillar flashes white and flinches. Its head jerks back, it squeezes its eyes shut, and bits of its green skin fly. A hit on its weak spot flashes and flinches more, gives bright sparks at its head and makes the screen jump a little. Its leaf and its twig do not flash (`flash: false` on a part). The bar of its life flashes, and the part that a hit took shows light for 0.5 seconds, then it shrinks. A hit in its entrance, its roar or its cries of rage does no damage (its call of the small caterpillars is its weak spot): the shot bounces off with hard light sparks, the caterpillar shines a little and does not flinch, and its cry goes on (the user saw the cry stop at a hit: the view played the motion "hit", which the boss does not have). The special weapons follow the same rule (fixed in 29.1, the user found it): the blast of a chestnut rocket asks the kind for its damage (`HitBy` "blast"), so the boss takes none in its cries; and the net of a silk bomb does not wrap it then (`silkProof`), because the silk would stop its cry.
- **The name card** at the bottom right (the cockpit is at the bottom left, the user's wish): "Tutorial · Mini Boss" over "The Big Caterpillar" (German "Tutorial · Mini-Boss", "Die große Raupe"), from its cry until 1.2 seconds after it: 3 seconds.
- **The bar of its life** at the top of the field, with its name. Two notches mark the starts of phases 2 and 3. From phase 2 on the bar is red, in phase 3 it pulses.
- **The weak spot:** it lifts its head for 0.8 seconds before it spits and keeps it up for 0.5 seconds after the spit, and while it drums to call the small caterpillars. While its head is up, a hit does 1.5 times its damage. Else its thick skin takes 0.4 of the damage.
- **Three phases** (the user's wish):
  - Phase 1: it eats its leaf, and the wind sways its twig a little. Each 2.6 seconds, a fan of 3 slow drops at Seven.
  - Phase 2, at 2/3 of its life: a cry of rage. It rocks its twig to and fro, and each 2.1 seconds it spits a fan of 5. Each 9 seconds it cries out and calls 2 small caterpillars (the user's wish: "so ein Schrei soll die Raupen herbeibeschwören"): they come down on their silk threads, as the caterpillars of the waves, and burst near Seven. The first call comes about 2.5 seconds after the end of the cry of rage, when it eats.
  - Phase 3, at 1/3 of its life: a cry of rage again. It rocks faster, spits each 1.5 seconds, calls 2 black caterpillars of the peacock butterfly each 8 seconds (the user's wish: their burst shoots rings of spines), and drops balls of frass that fall slowly.
  - During a cry of rage, nothing hurts it: one strong hit cannot jump over a phase.
- **Its death:** a shower of pollen dust, 12 clumps of pollen (since 49.0 no drop: the fight is over). The picture: see "The death of a boss" in "How the effects are built".
- **The balance:** the bot beats it in about 45 seconds with the "Kernspucker" at level 1 and in about 70 seconds with the "Brennglas" (`src/sim/play.test.ts`).
- **The setup:** two tabs at the start of the row of the waves, "Waves" and "Bosses" ("Wellen", "Bosse"). The tab "Bosses" shows the grid of the bosses in place of the waves: a click chooses the boss. The round keeps its waves for the next fight with waves. The settings toughness, pollen and upgrades work in a boss fight too. The amount does not: there is one boss. The address option `?boss=bigcaterpillar` starts with the boss fight.
- **The data file:** the round has two new fields, `fight` ("waves" or "boss") and `boss`. A migration (`src/migrations/to-v2.ts`) gives an old round the fight "waves".

### The shared parts of a boss

The next bosses use the parts of the big caterpillar that each boss needs. A new boss brings only its numbers, its figure, its moves and its attacks.

- `BOSS_RULES` (`content/enemies.ts`): the flinch after a hit, the lost part of the bar and the name card, the same for all bosses.
- **Chapter bosses have 5 phases, mini bosses 3** (the user, 2026-12-10: "Ant Queen bzw. Kapitel-Bosse brauchen 5 Phasen, Mini-Bosse nur 3"). Each new phase starts with the cry of rage of the boss. A boss is "desperate" in the last third of its phases (`isDesperate()` in `sim/boss.ts`): the last phase of a mini boss, the phases 4 and 5 of a chapter boss. Then its face loses its mind, the faster boss music plays, and its bar throbs.
- `BOSS_INFO` (`content/waves.ts`): what the shared parts know of each boss: its hit points, the times of its entrance and its cries, the height of its mouth, and where each of its phases starts (`phases`: 1 to 3, or 1 to 5).
- `BossParts` (`sim/state-enemy-base.ts`): the state that each boss has: its phase (`BossParts<PhaseNumber>` for a chapter boss, 1 to 3 for a mini boss), its flinch, a shot that bounced off, and the lost part of the bar. Each boss also has the states "waiting", "entering", "roaring" and "raging".
- `sim/boss.ts`: `isBoss()`, the next phase with its cry of rage (one phase for each hit at most), the number of its phases (`phaseCount()`), `isDesperate()`, the flinch and the bounce of a hit, and the lost part of the bar.
- `sim/boss-bar.ts`: the bar, the name card and the cry for the displays, for each boss. The bar has a notch at the start of each phase after the first: 2 notches for a mini boss, 4 for a chapter boss. `cryLengthOf()` has one case for each boss: the compiler asks for the case of a new boss.
- The effects (the shake of a cry, the sparks of a hit, the death of a boss) and the input of the animator (`hurt`, `blocked`) work for each boss.
- `models/boss-face.ts`: the face of the bosses: eyes with lids, a glint and a red iris (`bossEye()`), and the moods proud, angry, furious and dazed (`face()`). The player reads the anger of each boss in the same way. At rest a boss is proud: open eyes, the lids a little low at the inner corner, steep brows. The first face at rest was content, with half-closed lids and soft brows: the user found both bosses sad or tired. The face tells the fight: in phase 1 a boss glares, proud; in phase 2 it is angry, with red in its eyes, and its body shows it (the user found the eyes alone not clear enough): the skin of the queen glows red-orange between her plates, her gems glow red, her back part throbs and her jaws and feelers move fast; the big caterpillar pushes out its orange fork a part, as a real swallowtail caterpillar under threat, and its dots glow red; in the last third of its phases (phase 3 of a mini boss, phases 4 and 5 of a chapter boss) it loses its mind (`mad` in the input): one eye wide open under a high brow, the other shut a little, small pupils that twitch. The user chose this order of moods.
- `models/soldier.ts` and the soldiers: see the queen of the ants below.

### The seed cracker, the mini boss of chapter 1 (built in version 59.0)

The mini boss in the middle of the ant nest (the user's wish, 2026-12-10: each chapter has a mini boss at about its middle; the user let Claude choose the ant). The numbers are in `SEED_CRACKER` and `BIG_SEED` in `src/content/enemies.ts`, the logic is in `src/sim/seedcracker.ts` and `src/sim/bigseeds.ts`, the figures are in `src/models/seedcracker.ts` and `src/models/bigseed.ts`. It uses the shared parts of a boss: its entrance, its cries, its bar, its name card ("Chapter 1 · Mini Boss") and the feedback of a hit.

- **The look:** a major worker of the harvester ants (Messor): as the real majors, a huge red-brown head with fine ridges and huge jaws, made to crack seeds, on a small black body with wings. It has the face of the bosses. A golden grain sits between its jaws. It is 3.2 times the size of a flying ant. Its icon on the setup screen shows the same.
- **Its entrance** (the user's wish, 2026-12-10: as the entrance of the big caterpillar; first it flew in from the top while the ground braked, and the user found that strange): its store comes with the ground in the arrival, as the tree of the big caterpillar: a big pile of grains near the top edge (`render/seed-pile-view.ts`), painted one time when it shows first (`render/seed-pile-painter.ts`): a mound lit from the top left, about 500 grains of four kinds (golden wheat, pale barley, dark seeds, striped sunflower seeds; the grains at its top larger and lighter), loose grains around its foot and a soft shade. (Its first look, a heap of single grain pictures, was too flat for the user.) The seed cracker sits on it, a little smaller (it is on the floor, far from the camera), its wings still, and cracks grains with pleasure, its eyes half shut: it has not seen Seven (1.2 seconds after the arrival). Then it sees him (0.9 seconds): its head snaps up, its eyes go wide (the mood `SURPRISED` of the bosses, shared with the big caterpillar), its grain falls, and its face turns furious. It lifts off and flies down to its line in front of its store (1.1 seconds), and gets its full size. Then it cries out. The pile stays for the fight. Nothing hurts it before its cry. In a new try after a death, the pile is there at once: it notices Seven at once and lifts off (`again`). The sounds: the intro of the bosses, and its leap sound when it lifts off.
- **Its way of moving is its own:** it hovers on a line in the upper part of the field and follows Seven to the side, slowly (150, 200, 250 units per second in its phases). It does not fly from place to place as the queen, and it does not hang at one place as the big caterpillar. It guards the storerooms.
- **Four attacks,** each with its own warning, in a fixed order in each phase:
  - **The crack:** it squeezes the grain in its jaws for 0.9 seconds (its head bends down, the grain trembles and gets flat), then the grain cracks into a fan of shards at Seven: 7 shards, 9 in phase 2, two fans of 9 in phase 3.
  - **The toss:** it swings its head back (0.6 seconds) and tosses a big seed at Seven, two seeds in phase 2 and 3. A big seed flies at 330 units per second, always down, spins, bounces off the sides of the field and leaves at the bottom. Its body hurts. Three stones crack it: 2 grains of pollen.
  - **The rain:** it rears up and slams its head against the roof (0.8 seconds). A row of golden grains falls from the top edge across the field, with one gap of 200 units near Seven. Two rows in phase 3, 1.3 seconds apart. The grains fall faster in each phase (210, 240, 270).
  - **The leap** (from phase 2 on): it crouches for 0.9 seconds, and a mark shows under Seven: a dark shadow that grows and a pink ring that closes on the place (`render/leap-mark-view.ts`). Then it jumps there in 0.85 seconds. In the air it is 55 % larger (near the camera), and its body does not hurt Seven. It lands with a ring of 12 shards and dust, and is dazed for 1.2 seconds. Then it flies back up to its line.
- **The order:** phase 1: crack, toss, crack, rain. Phase 2: leap, crack, toss, rain, crack. Phase 3: leap, crack, leap, toss, rain. Between two attacks it hovers 1.1, 0.8 or 0.55 seconds.
- **The weak spot:** while it squeezes a grain (its head is down) and while it is dazed after its leap, a hit does 1.5 times its damage. At other times its armor takes 0.6 of the damage. As for the other bosses, the time decides, not the place of the hit: the player waits for the squeeze and the daze, and shoots then.
- **The balance:** 2000 hit points (1600 until 65.0; the user, 2026-12-12: the fight was too short). With the "Kernspucker" and the fire power 3, the bot won 5 of 6 games in about 69 seconds and kept 1 or 2 of 7 spots. With the fire power 2 (a player at its place in the chapter), the fight takes about 83 seconds: the bot lost 6 of 6 games, in two of them with less than 110 hit points left to shoot. With the fire power 1, it lost 2 of 2 games with 1600 hit points. A player who does nothing dies after about 26 seconds. (With 1100 hit points, the fight was over in 40 seconds: too short.)
- **The sounds** (ElevenLabs, see `sound-library/README.md`): the crack of the grain, the toss, the slam against the roof, the leap, the heavy landing, and the bounce of a big seed. All takes are candidates.
- **Its death:** a shower of pollen dust, 14 clumps of pollen. The other enemies (its big seeds) burst with it.
- **The user's verdict** (2026-12-10): "ja fantastisch". **Still open:** grains that roll off its pile when its slam shakes the roof.

### The giant leafcutter, the mini boss of chapter 2 (first a prototype on the branch `proto/bugfight-minibosses`)

A prototype (the user's words, 2026-12-10: "Mini Bosse sind toll"). It is in the free play, tab "Bosses", and since 2026-12-13 the mini boss of chapter 2 (the level `giant-leafcutter`). The address `?boss=giantcutter&scene=antnest&form=hollow` starts it in the gardens of fungus (`form` is an option of the address for the free play). The numbers are in `GIANT_CUTTER` and `LEAF_BLADE` in `src/content/minibosses.ts`, the logic is in `src/sim/giantcutter.ts` and `src/sim/leafblades.ts`, the figures are in `src/models/giantcutter.ts` and `src/models/leafblade.ts`, the marks of her attacks are in `src/render/boss-marks-view.ts`. She uses the shared parts of a boss: her cries, her bar, her name card ("Prototype · Mini Boss") and the feedback of a hit.

- **The second round** (the user played the first one, 2026-12-10): she now comes from a pile of leaves (the user: "Muss aus einem Berg leafs kommen"). Her attack is no beam: she throws cutting leaves in arcs ("zerschneidende Blätter, die im Bogen geworfen werden"). She has more leaves on her. The walls of leaves are gone ("Die Linien aus Blättern sind schlecht"). The user liked the whirl, but twice as many leaves now fly off at its end.
- **The third round** (the user played the second one, 2026-12-10): the user liked the attacks. Changes: the leaves on her cut into her body ("Blätter clippen immer mit dem Körper"): the sail on her back and the leaves on her head are gone, and no leaf touches her body now. The whirl moved too little ("das Drehen bewegt sich zu wenig im Raum"): now she sweeps across the whole field. Her ring catches each shot in the whirl ("die Blätter im Kreis sollen in der Zeit jeden Schuss abfangen").
- **The fourth round** (the user played the third one, 2026-12-10): no leaf in her jaws ("Am besten ist es, wenn die Riesen-Blattschneiderin gar kein Riesenblatt vor sich hat. Sie hat ja genug Blätter beim Schießen."). The user could still hit her in her whirl ("Ich konnte die Riesen-Blattschneiderin immer noch treffen"): see "The whirl" for the cause and the fix. Own sounds for both prototypes (see "The sounds").
- **Her entrance** (`src/sim/floor-entrance.ts`, as the seed cracker): her store, a big pile of cut leaves, comes with the ground in the arrival (`render/leaf-pile-view.ts`, painted one time by `render/leaf-pile-painter.ts` in the style of the pile of grains). The pile has about 200 half moons of leaves (fresh green, yellow green, dark green, some brown and red), a dark damp mound, loose pieces around its foot and a soft shade. She sits on it and cuts a leaf. She sees Seven, she lifts off, and she cries out. The pile stays.
- **The look:** a soldier of the leafcutter ants (Atta): a huge rust head with two lobes and a spine on each lobe, spines on her thorax, and long thin jaws that cross as the blades of scissors. She carries no leaf: the leaves are in her attacks. Before a throw, a fan of three pale, sharp blades shows in her jaws, over her body with a gap (no leaf touches her body in any motion). Her figure is 3 times the size of a flying ant.
- **Her way of moving:** she hovers on a line near the top. Before each attack she glides to a new place on the line, at least 280 units to the side (1, 0.85, 0.7 seconds in her phases).
- **Two attacks:**
  - **The throw:** she fans out her blades (0.8 seconds; 0.55 for the next volley). A mark shows on the floor at the place of Seven: a shadow, and a ring of 8 small leaves that closes on it. Then she throws a volley of leaf blades (4, 5, 6 in her phases). Each blade flies on an arc through the mark: the outer blades start 0.95 radians to the side and curve in, so the blades come from both sides and meet at the mark. Each blade turns on a little past the mark, then flies straight out of the field. A blade spins as a propeller, has a thin pink rim (it hurts), and flies at 500 units per second. Two stones tear it. Each throw has 2 volleys. Then she whets her blunt jaws for 1 second: her head bends down, her front legs hold her jaws, and the two blades rub against each other. Her eyes look down at her work: her weak spot.
  - **The whirl** (from phase 2 on): she spins on her line (0.6 seconds) while a ring of 8 (phase 3: 10) leaf pieces grows around her to 170 units. Then she sweeps through the field at 720 units per second on average: down to her side of the field (600 units from the middle), at 40 units over the height of Seven (from -260 to 120), and across the whole field to the other side. Keeping away is not enough: the player must read her way and get out of it. While her ring turns (from the first moment of her spin to the end of her sweep), it catches each shot (`shield` of the kind, in `hurt()` of `sim/hits.ts`): a stone and a seed of the dandelion stop at the edge of the ring, the beam of the burning glass stops there, and a chestnut rocket bursts there. Nothing of it hurts her: no damage, no flinch, no sound of a hit. Bits of leaf fly at the side of the ring to Seven, with the sound of a leafy deflect (`ring-catch`). The cause of the bug of the third round: a caught hit took no hit points, but it still gave the event of a hit: the sound of a hit on a boss and the shine on her body. And her dizzy pose turned her body on for half a second after the sweep, while she was open: a hit then looked like a hit in her spin. A test fires real stones, the beam and the seeds of the dandelion at her through `step()` in each state of her whirl. The ring blows the gas and the net of a silk bomb away: they do not hurt her either. At the end, twice as many pieces as in the ring fly off, all around her, and she is dizzy for 1.1 seconds at the far side: her weak spot. Then she flies back to her line.
- **The order:** phase 1: throw, throw. Phase 2: whirl, throw, throw. Phase 3: whirl, throw, throw. The blades: 4, 5, 6 in one volley, 2 volleys in each throw.
- **The weak spot:** while she whets her jaws and while she is dizzy, a hit does 1.5 times its damage. At other times her head takes 0.6 of the damage.
- **The bot:** it gets out of the way of each blade (`inLine` of the blade: its direction now), and it does not aim at the blades. It keeps 270 units from her while she whirls (`botKeep`), and it does not aim at her then.
- **The balance** (since 2026-12-13, 1625 hit points: the user wanted 30 % more): with the fire power 3 and the double barrel, as a player has them there, the bot won 4 of 4 games in 61 to 65 seconds and kept 3 to 6 spots; with the fire power 2, 2 of 4. Before, with 1250 hit points (her whirl is longer now, and no shot hurts her in it), with the "Kernspucker" and the fire power 2, the bot won 10 of 12 games in 73 to 82 seconds (with the entrance of about 9.5 seconds) and kept 1 to 6 of 7 spots; her sweep costs it 1 to 4 spots in each game. With the fire power 3, 6 of 6 in 65 to 70 seconds. With the fire power 1, 3 of 6. A player who does nothing dies after about 38 seconds. (Tries of the third round: with 1600 hit points and a sweep at 620, the fights took 100 seconds and the sweep hit the bot never; at 760 to 820 with 1300 hit points, the bot lost most games.)
- **The sounds** (ElevenLabs, 2026-12-10, see "Prompts of the two mini boss prototypes" in `sound-library/README.md`): she lifts off her pile (`cutterEmerge`), fans out her blades (`cutterFan`), throws a volley (`bladeThrow`), whets her jaws (`cutterWhet`), whirls (`whirlStart`, then the loop `whirlLoop` for as long as her ring turns, in `game-sounds.ts`; the first sound `whirlSpin` was 3 seconds long and stopped before a long sweep ended), her ring catches a shot (`ringCatch`), the ring flies off (`whirlBurst`), she is dizzy (`cutterDizzy`), she dies (`cutterDeath`, in place of the build-up of the bosses), and a blade tears (`bladeTorn`). Her cry is her own (`cutterRoar`, and `cutterRage` at a new phase: the same, faster): no boss shares a roar (the user's wish, 2026-12-10). All takes are candidates.
- **Decided:** she is the mini boss of chapter 2. Her sounds stay at candidate A (the user, 2026-12-10: the choice in the sound lab does not matter).

### The bullet ant, the first mini boss of chapter 1 (first a prototype on the branch `proto/bugfight-minibosses`)

A prototype as the giant leafcutter. Since 61.0, she is the first mini boss of chapter 1 (the level `bullet-ant`). The address `?boss=bulletant&scene=antnest&form=burrow` starts it before the bank of the burrow. The numbers are in `BULLET_ANT` in `src/content/minibosses.ts`, the logic is in `src/sim/bulletant.ts`, the figure is in `src/models/bulletant.ts`. Her entrance is her burrow (the user asked for a starting place that differs from the piles of the other mini bosses, 2026-12-10; the user agreed to a burrow): a dark round hole in the floor near the top edge, with a ring of dug soil and a rim of loose crumbs of earth (`render/burrow-view.ts`, painted one time by `render/burrow-painter.ts` in the style of the piles). The hole comes with the ground in the arrival. She lurks in it: only her head shows in the dark, with her evil eyes and her twitching feelers. She sees Seven: her eyes go wide, then furious. She bursts out of the hole: clods and dust of earth fly, the screen shakes (`burrow-burst`). Then she cries out. The hole stays on the floor for the fight. A new try after a death has the short entrance.

- **The second round** (the user played the first one, 2026-12-10): the user liked her look ("sieht top aus") and her attacks. Changes: a better warning than the plain pink lane ("sieht lieblos aus"); her lanes go through the whole screen, and at the end of a run of lanes she shoots with her back part ("am Ende der Sequenz an Bahnen mit dem Hinterteil schießen"); she is no longer harmless while she pants ("schlecht, bitte ändern").
- **The look:** the ant with the most painful sting in the world (Paraponera clavata): big and glossy black, a long head with red-brown toothed jaws, a hump on her thorax, a big node at her waist, a heavy back part and a long red sting with a pink drop of venom. Smoky wings lie over her back. The player sees her fully from above: her head points along her way, and the view turns her (`seenFromAbove`). Her head and her back part reach out of the circle of her body and hurt Seven too (`moreBodies`).
- **Her way of moving:** she hunts Seven. She stalks him from a place 330 units to one side of him and 230 units over him, and takes the other side after each attack. She is the boss that moves most: the player must keep moving.
- **Two attacks and her rage:**
  - **The run of sprints:** she crouches and aims (0.7 seconds; 0.5 for the next sprint). Her lane goes from her through Seven to the edge of the field. The shadow of her way darkens on the floor from edge to edge, and a row of glowing chevrons in the hot red of her sting runs ahead of her along it, with a wave of light. The lane follows Seven until 0.3 seconds before she runs: then it locks, and the chevrons burn hot. She shoots along it at 1500 units per second, her sting first, and out of the field. Out of sight she turns, and she comes back in at the same edge (0.45 seconds) for the next sprint: 3, 4 and 4 sprints in her phases. After the last sprint she comes in over the top edge to a place near the top (at the height 250, 380 units to the side away from Seven). There she turns her back on Seven and shoots a salvo from her sting, and then she pants for 1.4 seconds: her weak spot. Her body still hurts, but she is far from Seven: he shoots her from below without danger. The bot keeps 150 units from her body then.
  - **The salvo:** she turns her back on Seven (0.55 seconds), lifts her back part, and shoots drops of venom from her sting at him, one each 0.13 seconds at 620 units per second: 5, 6 and 8 drops that sweep across him.
  - **Her rage:** the less life she has, the faster she gets: all her speeds are up to 1.6 times higher, and her waits as much shorter (her aim never under 0.4 seconds).
- **Her sting:** a touch of her body costs 2 spots, not 1 (`stingSpots`).
- **The order:** phase 1: sprints, salvo, sprints. Phase 2: sprints, salvo. Phase 3: sprints, sprints, salvo. Between two attacks she stalks 1, 0.9 or 0.7 seconds (a quarter more or less by chance).
- **The weak spot:** while she pants, a hit does 1.5 times its damage. At other times her armor takes 0.6 of the damage.
- **The bot:** it gets out of her lane (`inLine`, as the ram of a rhinoceros beetle), and it keeps 150 units from her body at all other times (`botKeep`), also while she pants.
- **The balance:** 1400 hit points (the first round had 1600: the run of sprints and the salvo take more time now). With the "Kernspucker" and the fire power 2, the bot won 12 of 12 games in 71 to 78 seconds and kept 1 to 4 of 7 spots. With the fire power 3, 6 of 6 in about 68 seconds. With the fire power 1, 6 of 6 in about 95 seconds. Her sprints never hit the bot: it sees each lane at once and gets out of it. Only her venom costs it spots. For a player the sprints are more dangerous: the lane follows him until it locks. A player who does nothing dies after about 18 seconds.
- **The sounds** (ElevenLabs, 2026-12-10, see "Prompts of the two mini boss prototypes" in `sound-library/README.md`): she bursts out of her burrow (`burrowBurst`), cries out (`bulletCry`: her roar and her cries of rage; `boss` of the events "boss-roar" and "boss-rage" names the boss), aims (`laneWarn`), sprints and comes back in over the top (`bulletDash`), shoots venom (`venomSpit`), pants (`bulletPant`) and dies (`bulletDeath`). Her rear before a salvo (`bulletRear`) and her way back in at an edge (`bulletReturn`) are her own too (2026-12-10; before, they were the aim of a bombardier beetle and the drop of a rose chafer). Her cry of rage is her cry, faster (`bulletRage`). All takes are candidates.
- **Decided:** she is the first mini boss of chapter 1 (61.0). Her sounds stay at candidate A (the user, 2026-12-10: the choice in the sound lab does not matter).

### The queen of the ants, the boss of chapter 1 (built in version 30.0)

The boss of the ant nest (CAMPAIGN.md). The numbers are in `ANT_QUEEN` and `SOLDIER` in `src/content/enemies.ts`, the logic is in `src/sim/antqueen.ts` and `src/sim/soldiers.ts`, the figures are in `src/models/antqueen.ts` and `src/models/soldier.ts`. She uses the shared parts of a boss: her entrance, her cries, her bar, her name card and the feedback of a hit work as for the big caterpillar.

- **The look:** a big queen, twice the size of the other figures, with the face of the bosses. Her huge gaster has dark plates and pale stretched skin between them, as a queen that lays eggs has. She has the stumps of her wings (she broke them off after her flight), three simple eyes on her brow that shine as a crown, big toothed jaws and long bent feelers. She sits in the cap of an acorn, as a royal bowl: rows of scales, a rim, a short stalk and a pale inside. Her seat (the acorn cap) hurts Seven too: two circles under her body (`moreBodies` in `enemy-kinds.ts`), turned with her tilt. The first seat was a leaf, flat and bright as plastic; the user wanted something that fits her better, because the big caterpillar has a leaf already. She lies at ease in her cap, as a king on his throne (the user's wish; first she stood upright on it): deep in the bowl, her body leaned to her left side onto a cushion of red velvet with golden tassels, her chin on her left front leg, her right front leg on her belly, her middle legs over the rim, her back part across the bowl (`LOUNGE` and `LOUNGE_LEGS` in `models/antqueen.ts`). Each motion lies on top of this pose: in her spray her back part still bends forward, so that its pale skin shows. Her cap is full of honeydew (ants milk aphids for it): a golden pool a little under the rim, with a darker edge, a bright shine and the dark inner wall above it, for depth (the user found the flat pale inside without depth). When her carriers tilt the cap, the pool stays nearly level and rocks back (`slosh()`: a turn against the tilt and a wave; no real fluid). She wears a royal mantle (the user's wish): purple velvet behind her over the cushion, and a stand-up collar of white ermine: an arch of fluffy tufts with black tail tips behind her neck and her head, from shoulder to shoulder, with a golden clasp on each shoulder. Her chest stays free: a first collar around her neck cut through her face, her jaws and her front leg, and the user asked for little clipping.
- **Her tilt:** she tilts with her cap into her flight, and to the side of her ram while she aims and rams (at most 0.3 and 0.4 radians). The sim knows the tilt (`tilt` in her state): her carriers keep to the rim of the tilted cap, and the player sees where her ram goes.
- **Her fight is not the fight of the big caterpillar.** The first build had the same plan: she stayed at the top, sprayed and called helpers. The user found that "nearly 1 to 1 the same" and named Chicken Invaders as the model: a boss that moves over the field and has many different attacks. After the second build the user found her "much too easy". Thus her fight has these parts now:
- **Her carriers** (`bearer`, a kind of enemy of its own, `src/sim/bearers.ts` and `src/models/bearer.ts`): she cannot fly: four carrier ants carry her in the cap of an acorn, as in a litter. They are the flying ant of the waves in pale sand, a little bigger. A player takes them for enemies and shoots at them (the user's note): thus they are enemies. The user's idea: they are special ants in armor, hard to kill. They wear steel gray armor (bands around the back part, a plate on the chest, a helmet). The armor lets 0.35 of the damage through, with sparks: with 40 hit points, a carrier takes about 15 cherry stones at level 1. They hold the rim of her cap: the back carriers fly behind it, the front carriers in front of it (the `depth` of their look). Their bodies hurt Seven, as any enemy (the user found it strange that a touch did nothing). In her entrance and her cries, nothing hurts them and they do not hurt Seven: else they would fall before she fights.
  - With fewer carriers, she flies slower: with one carrier at 0.45 of her speed.
  - When a carrier dies, a new one comes for it after 4 seconds (the user's wish): it flies in from the top to its place in 1.2 seconds. Thus the player must kill all four fast to make her fall.
  - **Without carriers, she falls** out of the field at the bottom (faster and faster), and she is away for 2 seconds. Then four new carriers bring her back from the bottom to her next place: she peeks in, as after a ram (see "Her way back from the bottom" below), and they fly her up (1.4 seconds). In her fall, while she is away and while she peeks in, her body does not hurt Seven: she falls through his place, and a hit there would not be fair. In her flight up, she and her carriers hurt Seven. While they bring her back, nothing hurts her new carriers: else she would fall again at once. **Each fall takes 10 % of the hit points of her phase** (105.1, the user's wish: a reward for the player who kills all four in time; `fallLoss`). It can start her next phase, but it never kills her. If her cry of rage comes while she falls, she falls on after the cry. (A first build let her lie stunned in the middle of the field. The user chose the fall out of the field.)
  - When she dies, her carriers burst with her (see "The death of a boss").
- **She flies from place to place:** after each attack, her carriers fly her to a new place in the upper part of the field (1000 units wide, 110 to 260 units over the middle). The golden ratio gives the places: two places one after the other are far apart. At a new place she waits a moment (1 second in phase 1, 0.7 in phase 2, 0.6 in phase 3 and 4, 0.55 in phase 5), then she attacks. In her flights, drops of acid fall from her, straight down (each 0.7 seconds in phase 1, 0.4 in phase 2, 0.38, 0.36 and 0.34 in phases 3 to 5): the field is never calm.
- **Six different attacks**, each with its own warning (the smash from phase 4 on, the whirl in phase 5):
  - **The fan:** she bends her gaster forward (0.8 seconds), then she sprays a sweep of acid drops at Seven (the drops leave one after the other over 1 second, across 1.8 radians).
  - **The ring:** her gaster swells and throbs (0.9 seconds), then it bursts out a ring of acid drops in all directions. One drop flies straight at Seven: he must move. From phase 3 on, a second ring comes 0.45 seconds later, turned by half a step: it fills the gaps of the first.
  - **The ram:** she shakes with anger and aims at Seven (0.8 seconds), her carriers beat their wings faster. For the last 0.35 seconds her aim is fixed: the player can get out of the line. Then her carriers ram her through the field in a straight line, always down (at least 0.6 radians under the line across the field), and she comes back from the bottom to her next place (the user's wish: first she came back from the top). If her cry of rage comes in the middle of a ram, she rams on after it: a flight up from there would cross Seven.
  - **The smash** (from phase 4; a combination of her ram and her ring): she aims as for a ram, but 1 second, and a mark on the floor shows where she stops: a dark shadow and a dotted ring of glowing pink dots, 300 units along her line (`smashMark()`, `render/boss-marks-view.ts`). The dots pulse while her aim follows Seven, and burn still and bright when it is fixed (the last 0.35 seconds). She rams to the mark and stops there with a whoosh and a thump (`queenHalt`). There her back part swells for 0.6 seconds (its skin open: her weak spot, in the middle of the field), then it bursts out one ring of 12 drops (speed 210), one of them at Seven. Then she rams on in the same direction, out of the field, and comes back from the bottom. If her cry of rage comes at the mark, she rams on after it. The bot keeps away from her body at the mark.
  - **The whirl** (phase 5, her big attack): her back part swells for 1.1 seconds (the sound of her swell), and three faint pink lines grow from it: there her jets start. Seven is in the middle of the gap between two lines. Then three jets of acid turn around her for 2.6 seconds (0.8 radians per second; a drop in each jet each 0.13 seconds, speed 200): three arms of a spiral. Her next whirl turns the other way. Her skin is open the whole time. The sound: `acidWhirl`. The bot keeps farther from her: the gaps between the jets are wider there.
  - **Her command:** a cry (1.2 seconds) that calls her soldiers. **Her ants:** the user wanted all the ants of the waves in her fight, the easy ones first and the hardest ones last (2026-12-08; `squadKinds` of each phase, `src/sim/squads.ts`). With her 5 phases (2026-12-10), each phase calls two kinds by turns, the easy ones first: phase 1 flying ants (they spit) and leafcutter ants (their curtain of leaves), phase 2 fire ants (their anger) and carpenter ants (they dive), phase 3 wood ants (their fans) and army ants, phase 4 army ants and carpenter ants, phase 5 wood ants and fire ants. A block is one row of 4 over her places, the army ants come in two columns of 5. **Only plain ants, and half of them** (105.1, the user's wish): until then, 8 or 9 came in a row, and trap-jaw ants and kamikaze ants came in phases 4 and 5. Her soldiers are half as many too: 1, and 2 in phase 5. **No row stands on another one** (105.1, the user's report): while ants of the last rows live, a new row takes the first free of 3 rows (`squadRows`), and without a free row she waits. Two soldiers do not wait at the same place. The army ants still march through the others. The wood ants are the hardest kind for the bot: they come late. Her first ants come 2.5 seconds after her entrance; when none of her ants lives, the next ones come 2.5 seconds later, with her chirp (`squadPauseSeconds`, `callAnts()` in `src/sim/antqueen.ts`). A new phase starts with its first kind. A kind with living ants loses its turn. An ant that the player lets live does not hold up the rest (the user asked, 2026-12-12; until then it did): 20 seconds after her last call she calls the next kind anyway (`squadLatestSeconds`), and a new phase calls its first kind 10 seconds after its start (`squadPhaseSeconds`; at once was too hard: the bot won 4 of 24 fights in place of 18). She waits while more than 4 of the old ones live (`squadLeftMost`). The ants keep all moves and attacks of their kind: the wave gets their group (`state.wave`), because the members of a group move with the group of their wave. She skips her command while enough soldiers live: then the next attack of the order comes at once. (First she called ants only with her command, once in each round of her attacks, and only the flying ants, the fire ants, the leafcutter ants and the carpenter ants, 5 to 7 in a row; some big clods fell in her last phase. In a real fight, only one kind came in each phase. The user wanted all kinds and more of them, and no clods. With the fire power 4, the bot wins each of 6 games in 43 to 80 seconds and meets 3 or 4 kinds; with the fire power 3 it loses, as before, and meets up to 7 kinds.)
- **Her hall, her court and the alarm** (built in 51.0; the user wanted something for her, as the storm for the big caterpillar, and a place that looks like no other): in the campaign, she fights in her own form of the nest (`anthill` in `NEST_FORMS`): a clearing of pale sand in the evening sun (`nest-anthill-painter.ts`). In this form, her hall gets two things with her entrance (`src/render/court.ts`, `court-view.ts`, `hall-painter.ts`). A **hill** at the top, a little left of the middle, behind her. Since 75.0, the hill is a painted picture of the user (2026-12-15, `src/render/pictures/queen-hill.webp`, see the README there): a mound of sand with needles, twigs and pebbles, the cup of an acorn on its top (as her seat), and the dark mouth of her tunnel in its front slope at the bottom right. Its painted sand ends in a light edge: since 100.1, a mask fades the hill into the floor before that edge (`HILL_FADE`), because it looked cut out. Since 100.1, the hill is also twice as large, with a radius of 340 units (the user, 2026-12-23). The hill lies so that the mouth of its tunnel is at the place where she comes up (`hall.tunnel`, a test checks it). The floor of the form makes the hill a part of the ground: a pale apron under its edge, crumbs and pebbles around it, its shade at the bottom right, and the worn trails of the picture go on over the sand as the road of the nest. (Before 75.0, the painter drew the hill and a road as a separate picture.) Her **court**: about 200 small workers without wings. Some climb out of the tunnel in two lanes (they grow and get clear as they come up out of the dark; a worker that did not start yet is not to be seen), the others walk in from out of the picture. Then they stand in a loose crowd on the left, at the top and on the right, also in the corners, around the hill, each with its head a little in its own way to her. They are on the floor, far below Seven: small (62 units, the worker fills a third of it), dark and under the haze, as the workers on the trails. They are scenery: they cannot be hit. In the campaign, she comes after her court: she waits until all of her workers stand (`gatherSeconds`, 6.5 s; the flight stops at the start of the fight). Then she comes up out of the tunnel (`hall` in `ANT_QUEEN`): the camera shakes a little and earth flies out of it (`queen-emerge`). Her size in the picture shows her height (`rise` in the sim, `size` in `enemy-looks.ts`): she and her carriers are tiny deep in the tunnel. They come out of the dark: a faint veil first, clear at the foot of the ramp (`opacity` in `enemy-looks.ts`, `FigureView.fade`; a fading figure gets its own outline, else its dark lines stay; its parts keep writing their depth, else the dark outlines behind them covered the whole figure and she looked black). Her carriers bring her low up the tunnel and down its ramp. At its foot they take off with a swoosh and dust (`queen-takeoff`), fly in a curve to the side and up to her first place, and she grows to a little over her size and back (an overshoot). Her soft shade stays on the floor: it shows as she comes out of the dark, lies farther to the bottom right of her the higher she flies, and fades (`court-view.ts`). The user did not like the first version: a straight way up, with no shade. (In a top-down view, a shade that stays on the floor and separates from the figure is the strongest sign of height.) At the top, she roars. In the free play, she comes in from the top edge, as before. In her entrance, the hall gets darker, as under the clouds of the storm (`alarm.gloom` in `ANT_QUEEN`, through `weatherOf()`). Phase 1 is calm: the court watches. From phase 2 on, the court drums to her in the beat of a heart: a double thump, 1 beat per second in phase 2, 1.3 in phase 3, 1.6 in phase 4 and 2.1 in phase 5; the hall gets darker in each phase. In phase 5 (her last, desperate phase) the hall trembles: each beat shakes the picture a little (`trembles` in `alarm`, the event `court-drum` with `tremble`) (`antQueenAlarm()` in `src/sim/antqueen.ts`, the event `court-drum`, the sound `courtDrum`). At each beat, the workers move their heads to her and rear up. The court gets more restless in each phase, and in phase 5 it is frantic: it shakes and steps fast. In her cries, it drums fully. When she dies, the workers run away fast, all in a jumble: after a short shock, each to its own side in a zigzag, out of the picture, or (some near the hill) back down into the tunnel. They fade in 2 seconds. The hill stays. (The user's corrections, 2026-12-08: first, the court stood in two rows along the walls, 108 units big, and a red light pulsed at the edges of the picture. The user said: it looked stuck on the picture and too big, and the red pulse looks as if Seven is near his death. Then the court stood in two ordered rows of a half circle, between the walls. The user wanted no walls, a loose crowd that fills the corners, a hill with a big entrance at the top in the middle, not round, that looks like a way under the floor and like a hill, and a road from it to the bottom edge.)
- **The order of her attacks** is fixed for each phase, again and again, so that the player can learn it. The user wanted her more aggressive, with more and faster rams: phase 1: ram, fan, command, ring, ram, fan. Phase 2: ram, ram, fan, command, ring, ram, fan. Phase 3: ram, ram, ring, ram, fan, command, ram, ram, ring, fan. Phase 4: smash, fan, ram, command, smash, ring, ram, smash, fan. Phase 5: whirl, ram, smash, fan, command, whirl, ram, ring, smash. A new phase starts with the first attack of its order.
- **The weak spot:** in the fan, the ring, the stop of her smash and her whirl, her gaster bends or swells: its pale skin is open, and a hit does 1.5 times its damage. Else her armor takes 0.6 of the damage.
- **Her way back from the bottom** (after a ram and after a fall): she jumps under her next place. First she peeks in at the bottom edge for 0.8 seconds: her head, her crown and her eyes show over the edge, right under the place where she comes up. This is the warning, and her body does not hurt Seven yet: Seven can be at the bottom edge. Then her carriers fly her up through the field (1.1 seconds after a ram, 1.4 seconds after a fall), and she and her carriers hurt Seven (the user's wish: first her way back did not hurt, and the user found that strange). Her line (`queenLine`) is the line up to her place: the bot gets out of it. The bot stays out of the line of a big body until its seat and its carriers passed it too: else it flew back under her too soon and into her lower carriers. First she peeked in only with her feelers: the box of the cockpit at the bottom left hid that.
- **Her cries:** her roar and her cries of rage last 1.8 seconds, her cry that commands 1.2 seconds. She cries out at her entrance and at the start of each of her phases 2 to 5. In each of her cries (also the cry that commands) nothing hurts her, the silk of a silk bomb does not wrap her, and her body does not hurt Seven. At other times her body hurts Seven, also in her ram.
- **The soldiers** (`soldier`, a new kind of enemy): the shape and the motions of the carpenter ant in her dark red. A soldier flies out of her to a place over the field, aims at Seven for 1 second (it opens its jaws: a warning), and dives in a straight line (520 units per second). Out of the field at the bottom, it comes back from the top to a new place (1.5 seconds) and dives again, until a weapon kills it. One cherry stone kills it. She has 2 soldiers at a time in phases 1 to 4, and 3 in phase 5.
- **The phases:** she is the boss of a chapter: 5 phases (until 2026-12-10 she had 3, as a mini boss). Phases 2 to 5 start at 4/5, 3/5, 2/5 and 1/5 of her life, each with her cry of rage; her bar has 4 notches. In each phase she flies faster (340, 420, 460, 500, 540 units per second) and rams faster (760, 900, 960, 1050, 1100). Her fan has 7 drops in phase 1, 9 in phase 2 and 3, two crossing sweeps of 7 in phase 4 and of 8 in phase 5 (speed 290). Her ring has 14 drops, 16 in phase 2, two rings of 14 in phase 3 and two rings of 16 in phase 4 and 5 (speed 230). Phase 1 to 3 are her old phases, a little softer in phase 3: they are the first part of a longer fight now. Phase 4 brings her smash, phase 5 her whirl and the trembling hall. From phase 4 on she is desperate (`isDesperate()`): her mad face, the faster music, a throbbing bar.
- **Her death:** a shower of pollen dust, 16 clumps of pollen (since 49.0 no drop: the fight is over). The picture: see "The death of a boss" in "How the effects are built". When a boss dies, all other enemies in the field burst with it, and their shots are gone (the user's wish; `burstWithBoss()` in `sim/boss.ts`): her carriers, her soldiers and her blocks of ants, or the small caterpillars of the big caterpillar. They drop no loot: the boss drops its shower. First they stayed, and the player had to shoot them after the boss.
- **The balance:** she has 2650 hit points (5/3 of her 1600 with 3 phases): her phases 1 to 3 are as long as before, phases 4 and 5 come on top. She is meant to be hard. With the "Kernspucker" and the fire power 4, the bot won 19 of 21 games with 3 phases, in about 64 seconds; with 5 phases it wins 30 of 41, in about 92 seconds (64 to 142; 1.44 times as long), and phase 4 and 5 take about 20 to 40 seconds. With the fire power 3 it wins none, as before. (These numbers are from the time when the fire power 4 gave a second stone. Since 2026-12-13, the bot needs the fire power 6 and the double barrel, see CAMPAIGN.md.) It dodges worse than a player (`src/sim/play.test.ts`: each fight comes to an end, and the bot wins at least two of five known games: one long game can end in another way on the Linux of the CI). The bot aims only at her, not at her armored carriers (`botIgnores`): their armor would take its stones. It gets out of her ram: her line is wider than the line of a small enemy (`inLine` and the radius of her body), and while she rams, the bot does not aim at her and keeps away from her body (`botIgnores`, `botKeep`). Without that, the bot flew back to her as its target and into her body.

### The stag beetle, the boss of chapter 2 (2026-12-13)

**The animal.** The male stag beetle (Lucanus cervus) has huge red-brown antlers: they are his jaws. Males fight at places where sap flows out of old oaks. They hook the rival, lift it and throw it off the branch. At dusk they fly with a loud, deep drone. All attacks of the boss come from this.

**The figure** (`models/stagbeetle.ts`). Seen from above: a wide black head with the eyes of the bosses, steep brown brows, a black neck shield, chestnut wing covers with fine lines, six legs with claws, feelers with an elbow and an orange comb. The antlers have the shape of the real ones: they bend out and in again, with a big tooth, some small teeth and a fork. They open and close all the time: one sees his mood in them. Under the covers is a soft, light back with rings, and the thin wings. He is about 370 units long with his antlers: the longest boss until now.

**His arena** is the stump of an old oak (the form "sapstump", `render/sap-stump-view.ts`): its cut disc fills the field. Dark amber sap flows over its top edge, without a pink rim: it is no danger and no pollen. The stump comes with the ground. In the free play without this form, only a pool of sap comes, as the piles of the mini bosses.

**His entrance.** He licks the sap with his orange brush, his back to Seven. His eyes go wide, he turns round, gets furious, walks to his line and cries out. Nothing hurts him before.

**His attacks.** He walks on his line over Seven and turns his antlers to him. Each phase has its order. No attack comes two times in a row.

| Attack     | Warning                                                                                                                                                                                               | Danger                                                                                                 | The way out                                                                                                                                                |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Snap       | He opens his antlers (1.05 s in phase 1, 0.85 s in phase 5). On the floor, two pink antlers close around their reach. The mark follows Seven, and it is fixed 0.35 s before the lunge: then it burns. | The antlers snap shut in the circle (118 units).                                                       | Leave the circle. If he misses, his antlers stick in the wood for 2.3 s: the weak moment, his covers slip apart. If he catches Seven, they do not stick.   |
| Toss       | He hooks a piece of bark for 0.9 s: it lifts between his antlers.                                                                                                                                     | The piece flies turning to the place of Seven. It catches shots.                                       | Go out of its way, or break it with about four stones.                                                                                                     |
| Year rings | He walks to the middle and rears up for 0.85 s.                                                                                                                                                       | Each stamp sends a splintered wave with a pink crest outwards, at 250 units a second. It has six gaps. | Fly through a gap. One is always a short way to the side of Seven, the next one at his other side.                                                         |
| Sap        | He swings round and dips his antlers into the sap for 0.85 s. Thick drops hang on them.                                                                                                               | Slow, heavy drops with a pink rim fall for 3.4 s. Each second one falls at the column of Seven.        | Fly between them. The sap only hurts: it never holds or slows Seven.                                                                                       |
| Flight     | He opens his covers and flies out of the field. Then each lane shows for 1.05 s (the next ones 0.7 s): the shadow of his way, and small antlers that run along it.                                    | He charges along the lane, by turns from the side and from the top. Drops of sap fall behind him.      | Leave the lane. His soft back is bare all the time. After he lands, his wings do not fit under the covers: he folds them for 1.9 s, and takes more damage. |

**His phases** (at 80, 60, 40 and 20 % of his hit points, each with his cry of rage):

1. Snap and toss.
2. Armor: plates close over the neck shield and the covers. Shots glance off with sparks (22 % of the damage). In a weak moment, the plates break off, two of them at most. The sap joins.
3. The year rings join, two waves one after the other. He lunges two times in a row. The plates that are left burst.
4. He flies, three lanes. It gets dark in the forest.
5. The fork of one antler is broken off, his eyes glow red. Three lunges, three waves, four lanes, almost no pause between two attacks.

**Rules that came out of the tests.** While his antlers stick, while he cries out and while he walks back up, they do not hurt: the player is close under him then, and a hit would be unfair. A new phase clears his waves and his sap and brings him back to the top. One weak moment takes two plates at most: else the armor was gone after one snap. At the start of the phases 3 and 5, one drop (a spot, a shield or a rush) falls for Seven.

**The guests at his sap** (`sim/stag-guests.ts`). First, only rose chafers came (the user, 2026-12-13: "ab und zu ein paar Käfer als Gegner wäre toll! Müssen nicht viele sein"). Since 2026-12-23, stronger insects of the chapter come in each phase, as with the queen of the ants (the user's wish): 2 rose chafers, 5 wood ants, 2 bombardier beetles, 2 rhinoceros beetles, and in phase 5 2 rhinoceros beetles with 3 rose chafers. The next ones come in his first walk 14 seconds after the last one died. There are no hornets (the user), and no stink bugs, mortar beetles or spiders: their clouds, rings and webs take the room to get out of his way.

**The small ants for the drops** (the user, 2026-12-23): a row of 8 flying ants comes again and again, 7 seconds after the last one died. They do not spit, and one stone kills each of them. More dead enemies mean more drops, and in his level each one drops 3.5 times as often: about one drop for 30 dead enemies, besides the two sure ones. The ants fly under the other guests, in full view (at first they hung over the top edge, where nobody saw them).

**His sounds** are in `sound-library/README.md`: he bellows as a rutting stag, and his flight hums at 42 Hz, as a real rhinoceros beetle.

**Balance** (the bot, 6 games each, 2026-12-13, with 7 spots, piercing stones and the rose chafers):

| Fire power | Barrel         | Won    | Time         | Spots left |
| ---------- | -------------- | ------ | ------------ | ---------- |
| 4          | double or long | 5 of 6 | 131 to 134 s | 1 to 5     |
| 4          | plain          | 2 of 6 | 182 to 185 s | 1 to 2     |
| 3          | double or long | 4 of 6 | 151 to 158 s | 1 to 2     |

Since the second play-test, the rose chafers come again and again, and they hold 1.7 times as much: with the fire power 4 and the double barrel, the bot wins 4 of 8 games, with the fire power 3 none. The user found the fight good with the fire power 3 (before the chafers got tougher).

A player who does nothing dies after 33 s. A bot that reacts 0.15 s late loses after 56 to 80 s in phase 2 or 3 (against the queen of the ants, a bot that is 0.2 s late loses after 43 to 60 s): for a person, he is about as hard as the queen.

### The giant centipede, the second mini boss of chapter 2 (2026-12-13)

**The animal.** Giant centipedes (Scolopendra) hunt at night. They are flat and very fast. They have one pair of legs on
each segment, long feelers, and two poison claws under the head. By day they lie under leaves and bark. All attacks of the
boss come from this. It is also a tribute to the arcade game Centipede: a long body winds through the field. But this
one hunts.

**The idea of the fight.** The caterpillars of the processionary moth walk in a line and follow the first one. The giant
centipede is one animal, and it is everywhere in the field. Its body is the moving obstacle. Its back is armor: shots
spark off it. Only its head takes damage. Thus the player always asks: where is its head, and where is the way out?

**The figure** (`models/centipede.ts`, `models/centipedesegment.ts`). Seen from above: a flat head plate with the eyes of
the bosses and steep brows, two thick claws with black tips and a pink drop, two long feelers with rings. Each segment is
a glossy red-brown plate with a pair of orange-brown legs. The legs move in a wave from the head to the tail. The last
segment has the two long tail legs. The head and the segments are separate enemies on one track. In the gallery, the head
shows four segments behind it.

**Its entrance.** It lies curled up in a heap of dead leaves and gnaws at a leaf. The heap comes with the ground. Then it
sees Seven, gets furious, uncurls, runs out of the heap and cries out. Nothing hurts Seven before. The entrance lasts about
9 seconds. In a new try it is short. The fight needs no form of its own: it works on the plain forest and on each form.

**Its attacks.** All marks have one picture: a pink way with the prints of its legs. An attack never comes two times in a row.

| Attack | Warning                                                                                                 | Danger                                                                                                                                           | The way out                                                                                                         |
| ------ | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Venom  | It rises for 0.75 s and opens its claws.                                                                | It spits fans of pink drops, in phase 3 also a whip: 26 drops, one by one, while its head swings.                                                | Fly between the drops. Its head is open: the weak moment.                                                           |
| Run    | For 1.05 s, the mark shows its way in waves from edge to edge.                                          | It runs the way with its whole body. In phase 2 it comes back: the two waves cross. In phase 3 its legs shoot. They glow pink for 0.45 s before. | Stay in a bend of the wave or under it.                                                                             |
| Coil   | For 0.75 s, a ring with a gap follows Seven. Arrows show the gap. The ring is fixed for the last 0.2 s. | It runs the ring, waits 0.3 s, and gets tight in 1.05 s. Then its claws clash in the middle, and a ring of drops flies out (2 rings in phase 3). | Leave through the gap. It is at a side or at the bottom. If the claws miss, it is dizzy for 1.9 s: the weak moment. |
| Dive   | It digs into the leaves. A trembling trail shows its way. A pink circle is fixed for 0.9 s.             | It bursts out in the circle (88 units) with 8 drops around it. Its body follows, away from Seven.                                                | Leave the circle.                                                                                                   |

**Its phases** (at 2/3 and 1/3 of its hit points, each with its cry of rage):

1. Venom (3 fans), coil, run.
2. Dive, venom (4 fans), run (there and back), coil, venom.
3. Run with shots of its legs, venom (2 fans and the whip), dive (it bursts out two times), coil. A sure help drop comes at the start.

Each time it loses a part of its life, its last segment breaks off: from 14 segments down to 6. It gets up to 20 % faster.
At its death it gets stiff, and its segments burst one after the other from the tail to the head. Segments give no pollen:
only the boss does.

**The shots of the coil** (the user, 2026-12-23): Seven is between two drops of the first ring, and the second ring closes these gaps. The first build had 2 to 3 rings of up to 12 faster drops: too hard. The bot dodges badly so near to it: without the rings it won 9 of 10 games, with them 3 of 10.

**Numbers** (`content/centipede.ts`): 3250 hit points (2500 before the user's second play-test: 30 % more). Its head takes 135 % of the damage in a weak moment, else 70 %.

**Rules that came out of the tests.**

- The gap of the ring does not point up. Else Seven leaves the ring over it, and he cannot shoot at its head.
- After a burst, its body goes away from Seven. Else it ran over him, and no player could get out of the way. Near an edge of the field it also goes away from him: its way is steeper there.
- Each attack must show early. The coil was the last attack of phase 1 before: a player with the double barrel never saw it.
- It is dizzy over Seven, not at the place of the ring: there its head was often beside him or under him.

**Balance** (the bot, 6 games each, 2026-12-13, fire power 3, 7 spots, about 9 s of the time are the entrance):

| Barrel | Won    | Time         | Spots left |
| ------ | ------ | ------------ | ---------- |
| single | 5 of 6 | 117 to 119 s | 1 to 5     |
| double | 6 of 6 | 89 to 92 s   | 2 to 5     |
| long   | 6 of 6 | 88 to 91 s   | 2 to 5     |

With the first 1900 hit points, the double barrel ended the fight at the start of phase 3: its last attacks did not come. A player who does nothing dies after about 50 s.

**Files.** `content/centipede.ts` (numbers), `sim/centipede.ts` (moves), `sim/centipede-ways.ts` (ways),
`sim/centipede-body.ts` (segments), `sim/bot-centipede.ts`, `models/centipede.ts`, `models/centipedesegment.ts`,
`render/centipede-painter.ts`, `render/centipede-marks-view.ts`, `render/centipede-effects.ts`. To play it:
`?boss=centipede&scene=forest`.

**Its sounds** are its own (`sound-library/README.md`): its two cries, its run, its claws, its burst out of the leaves, its scratching under the leaves and its death. Its venom and its breaking plates borrow the sounds of others.

### The harvestman, the second mini boss of chapter 3 (2026-12-14)

The harvestman ("Der Weberknecht") is a giant on stilts: the tripods of "War of the Worlds", seen from above. Its small
round body hangs high over the field. Its eight feet stand in the field, and Seven flies between its legs. Test it with
`?boss=harvestman&scene=picnic`.

**Biology.** A harvestman (Leiobunum) is no spider: its body is one round piece, and it has no web and no poison. Its two
eyes sit on a small turret. The second pair of legs are its longest legs: they are its feelers. It squirts a bad smell
from two glands at its sides. When an enemy grabs a leg, the leg breaks off. It twitches for minutes: the enemy looks at
the leg, and the harvestman gets away.

**What hurts.** The rule is always the same: pink hurts, brown does not.

- A foot on the ground is pink and has a thin pink ring. A foot in the air is brown: nothing touches it.
- The knees and the thighs are high over Seven. They are larger there, and their shadows are far away. They never hurt.
- The body hurts only when it drops.
- A lost leg is pink while it twitches. A dashed mark shows its next place.

**Its life.** Shots at its body count for 75 %, and for 135 % while it sits low. Shots at a foot on the ground count for
60 %. Thus each shot counts. At 5/6, 2/3, 1/2 and 1/3 of its life, a leg breaks off: the one that took the most shots. Two
legs always stay on each side. The other legs share the place of the lost one.

**Its entrance.** Eight tall grass stems stand at the sides of the field. They tremble and get brown: they are its legs.
Its body comes down over the top edge, very large and near to the camera. Its feet step to their places, its eyes look at
Seven, and it cries out. In a new try, the entrance takes 1.6 seconds.

| Attack               | What the player sees                                                                                 | The way out                                                                   |
| -------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Stamp                | A dashed ring follows Seven. It gets full and stands still for 0.36 seconds, then a foot comes down. | Keep flying, then turn away from the full ring.                               |
| Sweep                | A band with arrows shows the way of a long leg. After 1.05 seconds, the leg runs along it.           | Fly out of the band, to the inside or to the outside.                         |
| Plunge               | The body hangs over Seven with a large ring, then it drops.                                          | Fly out of the ring. Then the body sits low for 2.3 seconds: its weak moment. |
| Walk (from phase 2)  | It walks to both sides of the field. Its feet come down in a rhythm, each with its ring.             | Fly between the rings, in its rhythm.                                         |
| Stink (from phase 2) | Its two glands swell. Two jets of drops swing from side to side and cross.                           | Fly with the gap between the jets.                                            |

**Its phases.** With each phase it has fewer legs, stands lower and is faster.

1. 100 % to 67 %, eight to seven legs: three stamps, one sweep, the plunge.
2. 67 % to 33 %, six to five legs: the walk, the stink, two sweeps (one from each side), and drops fly off its plunge.
3. 33 % to 0 %, four legs: it limps (a long beat, then a short one). A second foot stamps beside each one. It drops two
   times, and aimed drops fly out of its stink.

**Its death.** Its legs give way one after the other and lie on the ground in a zigzag. Its body shakes and bursts, then
its feet.

**Balance** (the bot, 2026-12-14, 8 games for each barrel, fire power 4, `core=pierce`). 4940 hit points: 30 % more since the play test of the user (2026-12-14). The times below are from the 3800 before; now a win takes 73 to 80 seconds with the double barrel and about 103 with the single one. A player who does
nothing dies after 31 seconds. The times have about 10 seconds of entrance in them.

| Barrel | Won    | Seconds  | Spots left of 7 |
| ------ | ------ | -------- | --------------- |
| Single | 7 of 8 | 75 to 85 | 2 to 5          |
| Double | 8 of 8 | 58 to 63 | 3 to 5          |
| Long   | 8 of 8 | 54 to 61 | 3 to 6          |

**Files.** `content/harvestman.ts` (all numbers), `sim/harvestman.ts` (its body and its attacks), `sim/harvestman-legs.ts`
(steps, sweeps and lost legs), `sim/harvestman-feet.ts` (each foot is a target), `sim/bot-harvestman.ts` (the bot),
`models/harvestman.ts` (the body), `render/harvestman-pose.ts` (the joints of its legs, with the perspective of the tall
things), `render/harvestman-legs-view.ts` (all legs are one shape: two draw calls), `render/harvestman-marks-view.ts` and
`render/harvestman-effects.ts`. It has its own battle music. It has its own sounds too.

### The two hazards of the picnic (built on 2026-12-14)

The fly swatter and the popcorn are the hazard levels of chapter 3. Their rules, orders and numbers are in `CAMPAIGN.md` ("The fly swatter", "The popcorn"). This section says how they look and why.

- **One clear rule in each.** The swatter: get out of the shadow. The popcorn: shoot the kernels before they land. Each level shows its rule before it is dangerous: the first stroke hits the flies, and the first kernels fall slowly.
- **The colors have a fixed meaning.** Pink is danger: the rim of the mark, the lane of the sweep, the ring around a muffin. Pale blue helps: the round hole of the swatter. Gold is only pollen and the number of a long chain. Thus the kernels are dark red with smoke, and the popcorn is cream white.
- **The shadow of the swatter** is the same picture two times: a soft one and a sharp one. A small copy of the picture makes it soft, with no blur filter. At the mark, the picture goes from the soft one to the sharp one, and it gets smaller.
- **What lies on the cloth stays quiet.** The popcorn gets darker when it lies still. The food of the flies is a little darker than its picture. In the first try, both were as bright as the things that the player must see. The burst of the giant kernel is only a thin veil: it must not blind the player.
- **The muffins** stand between x = -480 and 480. In the first try, they stood between -600 and 600, and the display of the special weapon covered the left one.
- **A player who does nothing** lived only for 35 seconds (swatter) and 41 seconds (popcorn) in the first try. Two changes helped: after a hit, the next stroke goes to the flies, and a kernel to the middle muffin falls a little beside the first place of Seven.
- **The ground stands still** in both levels.
- **The work for the computer:** the pictures are painted one time, when the level first shows. The popcorn, its shadows, the smoke and the glow are instanced meshes. In 70 seconds of popcorn, no frame took longer than 28 ms (measured on 2026-12-14 in a window of 1600 x 960).

**Files.** `content/swatter.ts`, `content/popcorn.ts` (numbers), `sim/swatter.ts`, `sim/popcorn.ts` (logic), `sim/bot-swatter.ts` (the bot in both), `models/lazyfly.ts`, `models/kernel.ts`, `render/swatter-painter.ts`, `render/swatter-view.ts`, `render/popcorn-painter.ts`, `render/popcorn-view.ts`, `render/popcorn-pieces.ts`, `render/chain-numbers.ts`, `render/picnic-effects.ts`. To play them in the free play: `?hazard=swatter&scene=picnic` and `?hazard=popcorn&scene=picnic`. The option takes each hazard in `HAZARDS` but the rain.

### The two hazards of the pond (built on 2026-12-14)

"Don't Move!" ("Nicht bewegen!", hazard `frog`, form `lilies`) and "The Thunderstorm" ("Das Gewitter", hazard `storm`, form `storm`) are two hazard levels for chapter 4. Each one has about 70 seconds and at most 100 grains.

**Don't Move!** A giant pond frog comes up between the water lilies and looks for prey. The eye of a real frog sees only what moves.

- **The rule:** while its eyes are open, Seven stands still and shoots. While they are closed, he flies. The frog counts the way of Seven: after 95 units it knows his place. The way fades by 80 units in each second. Thus a hand that trembles does no harm, and the mouse and the keyboard have the same rule.
- **The signal:** the lids open slowly for half a second, with a sound. The player looks at Seven, not at the frog. Thus a ring around Seven shows the same: it closes in gold before a look, it fills with pink while the frog notices him, and it opens in pale blue when he can fly.
- **The tongue:** a mark and a lane show its way for 0.6 seconds, for the second time in the same look for 0.44 seconds. While the tongue is out, the frog sees nothing: Seven can always leave the mark. A hit costs one spot. It never holds him.
- **Why the player moves on purpose:** the tongue takes all midges on its lane. If Seven lured it, their pollen flies to him. With 5 midges at one time, the frog croaks and closes its eyes. A water caltrop in its mouth gives 5 grains, and the frog sees stars for 2.4 seconds.
- **Why a player who stands still loses:** swarms of midges dance, draw together and fly through the place of Seven. The caltrops drift down, and no stone breaks them: a stone only pushes them back, with a "clink". The pollen on the water falls on the other side of the field.
- **The curve:** one calm frog at the top (a lesson, its own meals keep away from Seven), then one at the left and one at the right with long and short looks, then one that blinks with half its lids (it still sees), then two frogs in turn, and both together at the end.

**The Thunderstorm.** Cattails stand in the dark water. They are the lightning rods.

- **The rule:** the cattails of a way light up one after the other. A pink band on the water shows the way between them. After about one second, the lightning jumps along the bands. It hurts Seven and the clegs (horseflies) on its way.
- **The player changes the net:** some volleys break a cattail, and its head bursts into fluff. Then the lightning takes another way. A new band shows for at least 0.75 seconds. Thus no shot makes a surprise.
- **Why the player takes a risk:** the clegs hunt Seven, but they turn slowly. He can lead them over a band. The first cleg of a lightning gives 2 grains, each next one gives 1 more, up to 5. A shot cleg gives 1.
- **The curve:** single ways, a net, a ring that closes around Seven, a wave from side to side, two lightnings at the same time. At the end, a huge lightning starts in the middle and runs out over all cattails. Then the rain stops, and the fluff floats over the pond. Gusts bend the rain, push the clegs and let big drops fall.
- **No flash.** Some people do not tolerate fast bright light. The lightning itself is bright, but the whole picture gets only a little lighter (2 %), in 0.07 seconds, and it fades for half a second. At least 0.5 seconds are between two lights. Never make this stronger. The power comes from the sound, a small shake and the fluff.

**Balance** (fire power 5, with chili and the double barrel, resin and the long barrel, or pierce and the double barrel). The bot won all 24 games of the frog and all 36 games of the storm. It kept 4 to 7 spots, about 6 on average. It got 61 to 94 grains (frog) and 47 to 81 grains (storm). A player who does nothing loses after 28 seconds (frog) and 24 seconds (storm). With only the fire key, he loses after 30 and 24 seconds, with 4 and 11 grains. The bot sees each band after 0.24 seconds and makes no mistakes with the ring. A person is slower: the levels are harder for him than these numbers say.

**First tries that failed:**

- The light over the whole picture was four times as strong. It looked like a flash.
- The clegs came only in small groups. The bot then lost no spot in half of its games.
- The bands of the finale went away at the start of the lightning. Then nobody could see where it still comes. Now a band stays pink until the lightning gets there.

**The work for the computer:** the sprites are in one sheet, the bands and the lightnings are two meshes. In 68 seconds of each level, one frame took longer than 28 ms (about 45 ms, window of 1600 x 960): the first cattails of the storm, if it is the first game after the page opened. The computer then prepares the colors of the figures. In the second game, this frame is gone. No enemy is there at this time.

**Sounds:** each event has its own sound (`audio/event-sounds.ts`, `sound-library/README.md`).

**Files.** `content/frog.ts`, `content/storm.ts` (numbers), `sim/frog.ts`, `sim/storm.ts` (logic), `sim/bot-weather.ts` (the bot in both), `models/pondfrog.ts`, `models/midge.ts`, `models/waternut.ts`, `models/cattail.ts`, `models/cleg.ts`, `render/frog-painter.ts`, `render/frog-view.ts`, `render/storm-painter.ts`, `render/storm-view.ts`, `render/pond-weather-effects.ts`. To play them in the free play: `?hazard=frog&scene=pond&form=lilies` and `?hazard=storm&scene=pond&form=storm`. The hint shows only in the campaign.

### The Lord of the Flies, the first mini boss of chapter 3 (2026-12-14)

**The animal.** A fly tastes with its feet. It spits on its food to make it soft, then it sucks it up with a mouth like a
sponge. To land on a ceiling, it turns over in the flight. Its maggot turns into a fly in its own old skin: a hard, brown
barrel (the pupa). A blow fly smells food from more than a kilometer away. All moves of the boss come from this.

**The idea of the fight.** He eats himself fat, and the player shoots him thin. His fat (`fat`, 0 to 1) is the center of
the fight. The player sees it, because the body of the boss grows and shrinks:

- **Fat**, he is large and slow. His fat is a cushion: he takes only 62 % of the damage. He uses his heavy attacks. The belly flop and the roll end in a weak moment.
- **Thin**, he is small, fast and nervous. He takes 95 % of the damage. He uses his fast attacks.
- 760 hit points of damage shoot all fat off him. Then he is thin until his next meal.

**The figure** (`models/flylord.ts`). Seen from above: a dark blue body with light stripes, two large red eyes with steep
brows, a sponge mouth, a crown of biscuit with cherries, and a collar of cake paper. The cream is on his belly and his
feet. He loses his crown at phase 2 and his collar at phase 3.

**Its place.** The giant cream cake (`render/cream-cake-view.ts`) lies at the top of the field, on a blue plate. In each
cry of rage he sucks in a large piece of it, and the plate shows. The cake belongs to the boss, not to the scene. Thus
the fight works in each place. It belongs on the picnic.

**His entrance.** The player sees the cake with a black heap on it. The heap rubs its front legs. Then he turns round, sees
Seven, flies up and cries out. The entrance lasts about 10 seconds. In a new try it is short.

**His attacks.** An attack never comes two times in a row.

| Attack      | Body | Warning                                                                          | Danger                                                                                      | The way out                                                             |
| ----------- | ---- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Belly flop  | fat  | He crouches. A ring closes around Seven. It is fixed for the last 0.4 s.         | He lands in the circle (158 units), and 14 drops fly to all sides. In phase 3: three jumps. | Leave the circle. He then lies flat for 1.7 s: the weak moment.         |
| Roll        | fat  | For 1.15 s, a dark lane with pink dots shows the whole way.                      | He rolls from wall to wall. 5 drops fly off each wall.                                      | Fly out of the lane. At the end he is dizzy for 1.9 s: the weak moment. |
| Cream blobs | fat  | A ring shows where each blob lands, 1.45 s before.                               | 4 to 6 blobs fly in high arcs. Each one bursts into 6 drops. The first one flies to Seven.  | Leave the rings.                                                        |
| Dash        | thin | For 0.95 s, a dotted zigzag shows his way, as a child draws the flight of a fly. | He darts along it. The first line goes through the place of Seven.                          | Leave the line. The dots come in his order.                             |
| Aimed spits | thin | He jerks to a new place and looks at Seven for 0.42 s.                           | 4 to 6 fast drops, one from each place. In phase 3: two at a time.                          | Keep in motion.                                                         |
| Pupae       | thin | He knocks on the cake.                                                           | 2 or 3 brown pupae roll over the field. After 4.2 s, two flies hatch out of each one.       | Break them before they hatch. They tremble for the last second.         |

**His meal.** After three attacks he turns over in the flight and lands on his cake. He eats for about 3.5 s and gets
fat. His courtiers (2 to 4 small flies in paper collars) come out of the cake. They fly around him and catch shots. Then
one after the other blinks and darts at Seven. The player can spoil the meal: 1.9 s of fire on him make him choke. His
cheeks get thick and green to show it. Then he throws up all the cream, and he is thin and open for 2.5 s. Only the time
of the fire counts, not the weapon. Thus the choke works with each upgrade. If nobody spoils the meal, he burps.

**His phases** (at 2/3 and 1/3 of his hit points, each with his cry of rage: he is fat again):

1. Fat: belly flop, blobs. Thin: spits, dash.
2. Fat: roll, blobs, belly flop. Thin: pupae, spits, dash.
3. Fat: three belly flops, roll (three walls), blobs. Thin: dash, spits, pupae. A sure help drop comes at the start.

**His death.** He swells up as a balloon and bursts. Cream rains down on the field. The ruin of the cake stays. Only the
boss gives pollen: the courtiers and the pupae give none.

**Numbers** (`content/flylord.ts`): 3250 hit points (the user, 2026-12-14: 30 % more; first 2500). With the fire power 4, the bot needs 78 to 95 seconds with the double barrel. He takes 150 % of the damage in a weak moment.

**Rules that came out of the tests.**

- The first attack of each phase is a new one. Else a strong weapon ends the phase before the player sees it.
- The cream of the cake is a dull, warm gray. Thus the pink drops stay clear on it. The cream that only shows has no pink.
- The three pictures of the cake go to the graphics card while the cake comes into the field. Before, the first cry of rage had one frame of 96 ms.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 4, 7 spots, the seed core "pierce", about 10 s of the time are the entrance):

| Barrel | Won    | Time       | Spots left        |
| ------ | ------ | ---------- | ----------------- |
| single | 8 of 8 | 83 to 98 s | 4 to 6 (avg. 4.5) |
| double | 8 of 8 | 67 to 73 s | 3 to 6 (avg. 4.8) |
| long   | 8 of 8 | 64 to 75 s | 2 to 6 (avg. 4.6) |

A player who does nothing dies after about 29 s.

**Files.** `content/flylord.ts` (numbers), `sim/flylord.ts` (moves), `sim/flylord-ways.ts` (roll and dash),
`sim/cream-globs.ts`, `sim/courtiers.ts`, `sim/pupae.ts`, `sim/bot-flylord.ts`, `models/flylord.ts`, `models/fly-parts.ts`,
`models/courtier.ts`, `models/pupa.ts`, `render/cream-cake-painter.ts`, `render/cream-cake-view.ts`,
`render/flylord-marks-view.ts`, `render/flylord-effects.ts`. To play it: `?boss=flylord&scene=picnic`.

**His sounds** and his music (`musicBossFly`) are his own.

### The wasp queen, the boss of chapter 3 (2026-12-14)

**The animal.** She is a paper wasp (Polistes). In spring she is alone: she chews old wood and builds the first comb with her own jaws. The cells are exact hexagons. Her workers hatch from cells with white caps. Paper wasps fight real duels for their rank. A wasp can sting again and again. In autumn the state falls apart. All parts of the fight come from this.

**The idea.** She is a fencer, and the fight is a duel. The floor plays along: it is her board. She must feel different from the other end bosses: the ant queen is a fat mother who is carried, the stag beetle is strong and slow. She is slim, proud and fast.

**The figure** (`models/waspqueen.ts`). Seen from above: black and deep yellow, a narrow waist, four long amber wings, long legs with orange feet, a crown of light paper points and the eyes of the bosses with brows. Her sting is a rapier of steel with a guard. At rest it trails behind her. To fence, she swings her back part under her body, so that the blade points past her head at Seven: a real wasp stings in this way. She is about 330 units long with the blade.

**Her arena** is the hall of combs in her paper nest (the form "comb" of the picnic, `render/comb-floor-view.ts`). The floor has 80 cells, each with a cap of gray, beige and brown paper. They lie exactly where the board of the sim has them (`sim/comb-cells.ts`). Nothing in the hall is pink or golden.

**Her entrance.** Over the comb in the middle, a big cap with a double wall bulges as a heart beats. She cuts it open from inside in one clean circle. The cap flies off, she climbs out, unfolds her wings, salutes with her sting and cries out. Nothing hurts Seven or her before.

**Her attacks.** No attack comes two times in a row.

| Attack  | Warning                                                                                                                                           | Danger                                                                                   | The way out                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Combo   | She stands en garde. A pink lane shows for 1 s in phase 1 and 0.8 s in phase 5 (the next lanes 0.8 to 0.56 s). It is fixed 0.32 s before the end. | She lunges along the lane at 1700 units a second. A feint shows only a white thread.     | Leave the lane. After the last lunge she flies back (she hurts nobody then) and is out of breath for 2.3 s: the weak moment. |
| Volley  | She curls her back part under her for 0.75 s.                                                                                                     | Two or three fans of 5 to 7 stings. Each second fan is turned by half a gap.             | Fly through a gap.                                                                                                           |
| Parry   | She raises her sting for 0.5 s. Then a cold blue cross shines before her crossed wings for 1.7 s.                                                 | Each shot comes back as a sting, with sparks. At most one in 0.2 s.                      | Do not shoot. If no shot comes, she drops her guard: a weak moment of 1.1 s.                                                 |
| Cells   | The caps of a pattern bulge, and pink light shines out of their cracks, for 1.25 to 1.05 s.                                                       | A jet comes out of each of these cells for 0.24 s.                                       | Fly over a cell that stays calm: there is always one at most two cells away.                                                 |
| Walls   | She flies along the top edge and lays 11 hexagons of paper.                                                                                       | The wall sinks through the field and catches the shots. In phase 3 two walls come.       | Tear a hole with a few stones. Her own lunges tear the paper too.                                                            |
| Guard   | Eight cells around her cell bulge.                                                                                                                | Eight wasps with paper helmets hatch. They fly in a ring around her and catch the shots. | Shoot them: each dead wasp leaves a gap. The death of the last one shocks her: a weak moment of 1.7 s.                       |
| Fan     | The guard opens under her as a fan.                                                                                                               | Each wasp shoots two stings along its ray.                                               | Fly between the rays.                                                                                                        |
| Phalanx | The guard stands abreast. A lane shows under each wasp for 1.2 s.                                                                                 | All thrust down together.                                                                | Stand between two lanes, or under a dead wasp.                                                                               |

**The patterns of the cells** (`CellPattern`): stripes (each second stripe, on another axis at each beat), thirds (two of three colors of the board burst), rings (around her cell), chase (the cell under Seven and three beside it, eight times), and wave (through the hall from side to side, one lane stays free).

**Her phases** (at 80, 60, 40 and 20 % of her hit points, each with her cry of rage and a change that one sees):

1. The duel: lunge, lunge. Volley and parry.
2. The combs open: the cells join, and she fences while they burst. Three lunges.
3. She builds. The combo is lunge, lunge, feint, lunge. Her crown is broken. The hall gets darker.
4. She calls her guard. Her wings are torn. It is darkest now. While she fences, the guard waits in two columns at the top edge.
5. The nest falls apart. A cell that bursts stays open: one sees the meadow in autumn far below. Cool light falls in, and scraps of paper blow through the hall. Her crown is gone. Four lunges with a feint, and waves of cells.

At the start of the phases 3 and 5, one drop (a spot, a shield or a rush) falls for Seven. All her pollen comes at her death.

**Her death.** She salutes for the last time. Then she turns into gray paper, from her head to her tail, and the paper tears. The open floor and the light stay until the ground goes on.

**Rules that came out of the tests.**

- The light of the cells is weak on purpose. In the first version the jets were brighter, and the whole screen was pink: one saw neither Seven nor a free cell.
- The sparks of a hit on her face are few. Else they hide her tired eyes in the weak moment.
- Her walls close the field from edge to edge. In the first version, one hexagon was missing at the end of each wall: a free way out in the corner.
- The view draws all her marks one time, out of the picture, at the start of the fight (`warmUp()`). Else the game stuttered for 45 to 83 ms at the first lane, the first parry and the first cell.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 4, 7 spots, piercing stones):

| Barrel | Won    | Time         | Mean  | Spots left |
| ------ | ------ | ------------ | ----- | ---------- |
| single | 8 of 8 | 142 to 161 s | 155 s | 2 to 6     |
| double | 8 of 8 | 112 to 119 s | 114 s | 3 to 6     |
| long   | 8 of 8 | 108 to 120 s | 115 s | 3 to 6     |

A player who does nothing dies after 54 s. A bot that reacts 0.15 s late loses after 60 to 83 s in phase 3 (against the stag beetle after 61 to 79 s in phase 2).

**Her sounds** and her music ("musicBossWasp") are her own.

**Files.** `content/waspqueen.ts` (numbers), `sim/waspqueen.ts` (moves), `sim/comb-cells.ts` (board), `sim/paper-walls.ts`, `sim/wasp-guard.ts`, `sim/bot-waspqueen.ts`, `models/waspqueen.ts`, `models/waspguard.ts`, `models/paperwall.ts`, `render/comb-floor-painter.ts`, `render/comb-cells-mesh.ts`, `render/waspqueen-marks-view.ts`, `render/waspqueen-effects.ts`, `render/picnic-comb-painter.ts`. To play her: `?boss=waspqueen&scene=picnic&form=comb`.

### The Emperor Dragonfly, the first mini boss of chapter 4 (2026-12-14)

**The animal.** The Emperor Dragonfly (Anax imperator) changes its body in its life. The larva lives in the water. It shoots out a folding mask with two hooks to catch its prey, and it swims with a jet of water out of its tail. Then it climbs out of the water, its skin splits, and the dragonfly comes out. The dragonfly does not chase its prey: it flies to the place where the prey will be. It moves its four wings one by one, so it can stand in the air and fly backwards. In the heat it holds its abdomen straight up to the sun (the "obelisk"). All parts of the fight come from this.

**The idea.** The boss changes its body in the fight: you fight a larva in the water, then the dragonfly that comes out of it. The wasp queen fences along lanes that go through Seven. The dragonfly aims ahead of him: who flies on without a change gets hit. Who changes his direction is safe.

**The figures** (`models/dragonfly-larva.ts`, `models/dragonfly.ts`). The larva is wide, with an armor in olive and brown, spikes at its sides and big eyes. The dragonfly is blue with a green breast, and it has four long clear wings. Both are seen from above. They are one figure: a pose shows one of the two bodies.

**Its arena** has three lily pads. They belong to the boss (`render/lily-pad-painter.ts`), not to the place. The larva pushes them away. The hatching is on the pad in the middle. The dragonfly cools down on one of the three.

**Its entrance.** A shade swims in under the water, and bubbles show its way. The water boils, then the larva breaks the surface and cries out. Nothing hurts Seven or the boss before.

**Its attacks.** No attack comes two times in a row.

| Attack  | Phase | Warning                                                                                                                      | Danger                                                                                                | The way out                                                                                                                          |
| ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Mask    | 1     | A lane with joints shows for 0.85 s (the next shots 0.5 s). It is fixed for the last 0.3 s.                                  | The arm shoots out, 260 units past Seven. Eight drops splash up where the hooks hit the water.        | Leave the lane. After the last shot, the arm lies on the water for 2.2 s: each shot at it counts, with double damage.                |
| Jet     | 1     | It turns its tail to Seven for 1 s. Rows of dots show the fan.                                                               | Three fans of nine drops. Each fan is turned by half a gap. Each jet pushes the larva away.           | Fly through a gap.                                                                                                                   |
| Surge   | 1     | It dives and follows Seven as a shade. Then the water boils in a pink ring for 0.75 s. The ring stays at its place.          | It bursts out in a circle of 138 units, with 13 drops to all sides. Each second surge has two bursts. | Leave the ring, then fly between two drops.                                                                                          |
| Hunt    | 2, 3  | Seven hexagons (the facets of its eye) run ahead of Seven. They light up one by one and close. Then a lane shows for 0.32 s. | It shoots through the mark, 2 to 4 times in a row. After each flight it flings 5 to 7 drops back.     | Change the direction when the hexagons close. After the last flight it cools down on a pad for 1.9 to 2.2 s and takes double damage. |
| Retreat | 2, 3  | It darts in front of Seven and glares at him for 0.45 s.                                                                     | It flies backwards and throws 6 or 7 fans.                                                            | Fly through the gaps and go on with the fire.                                                                                        |
| Wind    | 3     | It flies to the middle and beats its wings. Light strokes and rings show the wind.                                           | Petals fall slowly for 4.2 s. The wind carries them to and fro in curves.                             | Read the curves. The wind never moves Seven.                                                                                         |

**Its phases** (at two thirds and one third of its hit points):

1. The larva: mask, jet, surge. Its armor takes 20 % of the damage.
2. The hatching and the hunter. It climbs on the pad, a line of light opens on its back, the dragonfly comes out, and its wings unfold. This scene takes 5.2 s. Nothing attacks Seven in it, and no shot hurts it (the user, 2026-12-14; before, each shot did 1.5 times its damage). The empty skin stays. It drifts through the field and catches up to 14 drops: a cover for Seven. A flight of the dragonfly tears it.
3. The king of the air: longer chains, shorter marks, and the wind. At the start of this phase, one drop (a spot, a shield or a rush) falls for Seven.

**Its death.** It falls, its four wings come off and turn down as maple seeds, and its body sinks with a high splash and rings on the water. There is no fire: the splash takes the place of the blast of the other bosses.

**Rules that came out of the tests.**

- The larva was too easy at first: the bot was never hit. Now its mask shoots up to three times, and its jets come in threes.
- The white flash of a hit is weaker here. While a shot could hurt it in the hatching, the flash hid the whole scene.
- The view draws all its marks one time, out of the picture, at the start of the fight (`warmUp()`). three.js does not draw what is out of the picture, so these marks need `frustumCulled = false`. Without it, the game stopped for 82 to 137 ms at the first lane.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 5, 7 spots, chili stones, with the entrance of about 8 s). A boss does not burn and does not stick, so the resin and the chili give the same numbers:

| Barrel | Won    | Time         | Mean  | Spots left |
| ------ | ------ | ------------ | ----- | ---------- |
| single | 8 of 8 | 122 to 129 s | 125 s | 3 to 5     |
| double | 8 of 8 | 79 to 105 s  | 91 s  | 3 to 5     |
| long   | 8 of 8 | 78 to 103 s  | 88 s  | 3 to 6     |

This was before its hatching was safe. Now the double barrel needs 89 to 115 s (102 s on average), and the bot wins 8 of 8 games.

A player who does nothing dies after 27 s. Most hits on the bot come from the fans of the retreat.

**Its sounds and its music** are its own (see `sound-library/README.md`).

**A part for other enemies.** `moreTargets` in `sim/enemy-kinds.ts` gives an enemy more places where a shot hits it, besides its middle. The dragonfly uses it for the long arm and for its abdomen.

**Files.** `content/dragonfly.ts` (numbers), `sim/dragonfly.ts` (entrance, phases, hatching, skin), `sim/dragonfly-larva.ts`, `sim/dragonfly-hunt.ts`, `sim/dragonfly-body.ts`, `sim/bot-dragonfly.ts`, `models/dragonfly-larva.ts`, `models/dragonfly.ts`, `render/dragonfly-marks-view.ts`, `render/dragonfly-effects.ts`, `render/lily-pad-painter.ts`. To play it: `?boss=dragonfly&scene=pond&form=lilies`.

### The giant mosquito, the boss of chapter 4 (2026-12-14)

**The animal.** Only the female mosquito drinks blood: she needs it for her eggs. Her proboscis is a sheath with six fine needles, and she spits into the wound before she drinks. Her eggs swim as a raft on still water, and her larvae hang head down under the surface. Males and females tune the tones of their wings to each other: a real duet. All parts of the fight come from this.

**The idea.** She is the vampire of the pond, and the still water is her stage. The player fights with her needle, her mirror image and her whine. She must feel different from the other end bosses: she does not rule (ant queen), she does not ram (stag beetle) and she does not fence (wasp queen). She is elegant, quiet and eerie.

**The figure** (`models/giantmosquito.ts`). Seen from above: a slim, hunchbacked, black body with a silver lyre on the breast, six endless curved legs with white bands, feathered antennas, narrow wings with scales, and a long needle in its sheath. Her belly is transparent. It fills with red light when she has drunk. Real mosquitoes with this pattern are the tiger mosquito and its relatives.

**Her arena** is the black water with the mirror image of the moon (the form "mirror" of the pond). `render/mosquito-mirror-view.ts` draws her mirror image on the water: it is a live picture of her figure, so it moves as she does.

**Her entrance.** First nobody is there: only the moon comes with the ground. Then her mirror image glides through the moon, turns and waits in it. The player sees it before he sees her. Then she comes down out of the dark, unfolds her legs and cries out. The entrance takes 7.4 s, and 1.75 s in a new try.

**Her attacks.** No attack comes two times in a row.

| Attack  | Warning                                                                                                 | Danger                                                                                                                                                                     | The way out                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sting   | A mark follows Seven and stands still for the last 0.3 s. It shows for 1.15 s in phase 1, then shorter. | Her needle strikes there, 3 to 5 times in a rhythm. From phase 2 on, each stab throws a star of 6 to 9 drops of spit. Seven is always in the middle between two of them.   | Leave the mark. Or lure it onto a leaf of a water lily: the needle sticks in it for 2.9 s. This is her weak moment, it ends the rhythm, and there is no spit.                         |
| Needles | Her sheath bends back and six fine pink lines show for 0.95 s (the next volleys 0.62 s).                | Six needles come from far apart to the place of Seven, 2 to 4 times.                                                                                                       | Leave the point where the lines meet.                                                                                                                                                 |
| Rafts   | She glides across the field, low over the water.                                                        | Three rafts of eggs. After 2.9 s, four larvae jerk out of each one. They hang at the surface for 2 s. Then young mosquitoes fly up and sting along a line.                 | Shoot the rafts early, or the larvae while they hang. No stone reaches a larva that swims deep.                                                                                       |
| Legs    | Her legs open as a fan of six lanes for 1.05 s (the next fans 0.66 s).                                  | The legs slap on the water, one after the other, 2 to 4 times.                                                                                                             | Stand between two lanes. Each next fan is turned by half a gap.                                                                                                                       |
| Whine   | She folds her wings and breathes in for 0.85 s.                                                         | Each tone is a ring with a gap. A high tone is fast, pink, and its gap is narrow. A low one is slow, violet, and its gap is wide. Her mirror image sings each second tone. | Fly from gap to gap. Bright dots show the ends of the gap. The code checks that Seven can come from each gap to the next one in time. Nobody needs the sound.                         |
| Mirror  | Mist rises, and there are four of her. They change places four times.                                   | Marks in a row on the height of Seven: all four stab together, two times. A double that dies bursts into nine midges.                                                      | Only the real one has a mirror image. Who finds her and shoots her (2.6 % of her hit points) makes her dizzy for 2.5 s: a weak moment. Up and down beside the row, the water is free. |
| Drink   | She flies to the moon and puts her needle into it.                                                      | She drinks for 3.2 s and gets at most 3.5 % of her hit points back, never more than the start of the phase. At each of three sips, the moon swings as a low tone.          | Her full belly is a larger target and takes more damage. Enough hits on it: she spills all that she drank, and she is weak for 2.4 s.                                                 |
| Seams   | Rows of marks over the whole field for 1.15 s.                                                          | She sews one row after the other, first down, then across.                                                                                                                 | The lanes between the rows are free. After it she is out of breath for 1.5 s.                                                                                                         |

**The stolen spot.** A spot that her needle takes shines in her belly (at most three). When she spills, one of them comes back.

**Her phases** (at 80, 60, 40 and 20 % of her hit points, each with her cry of rage and a change that one sees):

1. The sting. She is slim and proud.
2. The raft. Her belly is full of eggs.
3. The whine. Her belly stays full, and the pond gets darker.
4. The mirror. Mist lies on the water. It is always under Seven, the shots and the marks: it hides nothing that hurts. Her wings lost some scales.
5. The thirst. The mist gets thin. Her wings are torn and a leg is broken. When she has drunk, her belly glows red.

At the start of the phases 3 and 5, one drop (a spot, a shield or a rush) falls for Seven. All her pollen comes at her death.

**Her death.** Her belly swells and bursts as a firework of bright red juice. She folds up and sinks into her own mirror image. Four rings run over the water, it gets quiet, and the moon is calm. Then the pollen falls. She has no blast of fire as the other bosses.

**Rules that came out of the tests.**

- A high tone overtakes a low one, and the two voices sing from two places. In the first version, two rings with different gaps came at the same time, and no way was free. Now each new gap is picked so that Seven can come there in time (`missOf()` in `sim/mosquito-song.ts`).
- A ring that passed Seven gets thin. Else the next ones are hard to see in a long duet.
- The marks of the seams close with a small ring. With the large ring of a stab, one did not see the free lanes.
- The mirror image is strong only when it says something (entrance, whine, mirror). Else it is weaker than she is.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 5, 7 spots, chili seeds, times with the entrance and the first cry):

| Barrel | Won    | Time         | Mean  | Spots left |
| ------ | ------ | ------------ | ----- | ---------- |
| single | 8 of 8 | 212 to 256 s | 231 s | 1 to 6     |
| double | 8 of 8 | 151 to 187 s | 172 s | 3 to 6     |
| long   | 8 of 8 | 153 to 180 s | 168 s | 3 to 5     |

A player who does nothing dies after 25 to 30 s. The bot (`sim/bot-giantmosquito.ts`) looks only 0.48 s ahead and thinks again each 0.25 s. A bot that looks 0.84 s ahead and reacts after 0.1 s wins 8 of 8 and keeps 6 or 7 spots: thus each attack has a way out.

**Her sounds and her music** are her own (see `sound-library/README.md`).

**Files.** `content/giantmosquito.ts` (numbers), `sim/giantmosquito.ts` (moves), `sim/mosquito-stabs.ts` (marks, leaves, seams), `sim/mosquito-song.ts` (rings), `sim/mosquito-mirror.ts` (dance), `sim/mosquito-brood.ts` (rafts, larvae, young mosquitoes, doubles), `sim/bot-giantmosquito.ts`, `models/giantmosquito.ts`, `models/eggraft.ts`, `models/wriggler.ts`, `models/hatchling.ts`, `render/mosquito-marks-view.ts`, `render/mosquito-mirror-view.ts`, `render/giantmosquito-effects.ts`. To play her: `?boss=giantmosquito&scene=pond&form=mirror`.

### The Master Builder, the second mini boss of chapter 4 (2026-12-14)

**The animal.** Larvae of caddisflies live in brooks. They build a case of pebbles, snail shells and sticks around their soft body, and they glue it with silk. Scientists gave them gold and glass, and they built with that too. Some kinds spin nets across the current. At the end the larva closes its case, sleeps as a pupa, and a small brown insect flies out. All parts of the fight come from this.

**The idea.** You take a house apart, and it builds it up again with the things that you shot off. The larva is a grumpy craftsman, and Seven disturbs it at work. Its house has 24 pieces, and each piece has its own life. Only through a hole does a shot hurt its soft body.

**The game with the pieces.**

- A shot breaks a piece off. The piece falls into the water and drifts down with the brook. It hurts nobody.
- The boss throws threads of silk and pulls loose pieces into its holes. A piece that it glued on again has 75 % of its life.
- The player chooses: shoot into the hole now, or destroy the loose piece so that the hole stays open.
- A hole that takes much damage, or stays open for 4 s, turns away: the house rolls its fullest row to Seven.
- When a piece breaks, the glue of the pieces beside it tears. So the second hole in a row comes faster than the first one.

**The figure.** The head is a figure (`models/caddis.ts`): sticks and a leaf on it, big angry eyes, six legs. The rest is painted one time on two sheets (`render/caddis-painter.ts`), and five instanced meshes draw it. The lost things are a button, a marble, blue glass, a bottle cap and a coin. The coin is dull silver: gold is for pollen.

**Its entrance.** A heap of pretty stones lies in the brook. The head comes out, fits the last piece, and looks at its work. Then it sees Seven, pulls its head in, crawls to its line and cries out. Nothing hurts Seven or the boss before. A new try has a short entrance.

**Its attacks.** No attack comes two times in a row.

| Attack | Phase | Warning                                                                                                                                          | Danger                                                                                                                                                   | The way out                                                                                                                                                                              |
| ------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Skip   | 1, 2  | It lifts a flat stone for 0.8 s. Rings show each landing.                                                                                        | 4 or 5 stones skip over the water. A stone hurts only where it lands.                                                                                    | Stay out of the rings. Between two rings, the stone flies over Seven.                                                                                                                    |
| Log    | 1, 2  | It pulls its head in for 1.05 s. A dark lane shows the next way.                                                                                 | Its house rolls through the lane and back, 2 or 4 ways.                                                                                                  | Leave the lane. Then it is dizzy for 2.2 s, weak pieces fall off, and its holes take 1.5 times the damage.                                                                               |
| Net    | 2     | Its threads run for 0.95 s.                                                                                                                      | No danger. The net stops the shots and the way of Seven. It builds behind the net.                                                                       | Cut a piece of the net with a few hits. The net never holds Seven: he slides along it, as at the edge.                                                                                   |
| Button | 2     | It lifts the button for 0.95 s. Dots show the loop.                                                                                              | Two buttons fly as boomerangs, one on each side. A button that comes back closes a hole.                                                                 | Stay inside or outside of the loop. Enough fire breaks the button.                                                                                                                       |
| Wreck  | 2     | It heaves the lead of an angler out of the water for 0.7 s. Then the lead hangs at one side for 0.62 s, and dots show the arc of its next swing. | It swings the lead on a thread of silk through the place of Seven, four times, and drops fly to the outside. Then it lets go, and the lead flies at him. | Go nearer to the hand, or past the end of the arc: the arc stands still for the last 0.28 s. Enough fire on the lead tears the thread: then the larva falls back and is dizzy for 2.2 s. |
| Marble | 2     | Dots show the whole way of the marble for 0.95 s.                                                                                                | It bounces off the edges five times.                                                                                                                     | Read the way, or break the marble.                                                                                                                                                       |
| Dart   | 3     | It coils up for 0.85 s. Dots show the wave.                                                                                                      | It darts down past Seven, and back up.                                                                                                                   | Leave the wave. Then it pants for 1.7 s: its weak moment.                                                                                                                                |
| Cap    | 3     | It crawls under a bottle cap for 0.7 s.                                                                                                          | It throws stones out of it. Then it throws the cap as a boomerang.                                                                                       | Hold your fire: each shot at the cap comes back.                                                                                                                                         |
| Top    | 3     | It puts on a snail shell for 0.75 s.                                                                                                             | It spins after Seven for 4.4 s. Gravel flies off it in two arms.                                                                                         | Hold your fire: each shot comes back. Fly between the arms. Then it is dizzy for 2.1 s.                                                                                                  |
| Gravel | 3     | It turns its back to Seven for 0.75 s.                                                                                                           | It kicks five fans of eight or nine stones. Each fan flies through the gaps of the last one.                                                             | Fly through a gap.                                                                                                                                                                       |

**Its phases** (at 70 % and 38 % of its hit points):

1. The house: stones and the log.
2. The builder: in its cry of rage, it builds a new house of lost things in all places. Now it knows all its tricks.
3. Without a house: the case bursts with a big bang, and its pieces fly to the camera. What is left is a soft white larva, small, fast and very angry. Each shot counts, with 0.6 times the damage, and with 1.5 times in its weak moments. One drop (a spot, a shield or a rush) falls for Seven.

In its weak moments, a touch of it does not hurt. So the player can go near and fire.

**Its death.** It wraps itself in silk. The cocoon sleeps with closed eyes, shakes and bursts. A small plain caddisfly comes out, looks at Seven and flies off. The pollen falls.

**Rules that came out of the tests.**

- The stones got into a hole only in the middle of it. Now a piece is a smaller target (25) than the hole (29).
- The flames of the chili stones hid the holes. The house does not burn and does not stick now (`isCoreProof()` in `sim/boss.ts`), and a chili stone has the full damage of a plain one, as on a boss.
- It held its stone before its face. Now it holds it over its head: the player reads its face.
- Only its weak moments flash bright. Without a house each shot hits, and it was white all the time.
- Four darts one after the other took a third of the last phase. Now there are two, and the list has two turns of them.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 5, 7 spots, chili stones, with the entrance):

| Barrel | Won    | Time        | Mean  | Spots left |
| ------ | ------ | ----------- | ----- | ---------- |
| single | 7 of 8 | 99 to 109 s | 104 s | 0 to 5     |
| double | 8 of 8 | 69 to 86 s  | 79 s  | 4 to 6     |
| long   | 8 of 8 | 76 to 84 s  | 79 s  | 2 to 5     |

This was with 4800 hit points. In the campaign, the player also has the third step of his stones: the fight took only 49 s. Now the larva has 6600 hit points and each piece of its case 88 (before: 72). With the weapons of chapter 4, the bot won 24 of 24 games in 51 to 94 s, mostly in about 65 s.

**Tougher things and the mirror (102.2, the user, 2026-12-24).** All things that lie in the water or fly have 5 times as many hit points as at first: stone 130, button 750, bottle cap 1300, marble 850, lead 2100, and a loose piece 2 times the life of the same piece in the house (before: 0.4). In 102.1 it was 3 times, and that was not enough for the user. The pieces of the house and the nets did not change. While the boss hides under its bottle cap in the last phase, and while it whirls in its shell, it takes no damage and throws the shots back, as the queen of the wasps does with her parry: the same cold mark and the same sound, at most one shot in 0.2 s. The player can no longer shoot the cap off. The bot with the weapons of chapter 4 holds its fire at the mirror. With the double barrel and the fan, it won 8 of 10 games, in 84 s, and kept 2.5 spots (102.1: 73 s, 3.5 spots). With the long barrel (step 4) and the sight, it won 10 of 10, in 63 s, and kept 4.7 spots (102.1: 60 s, 5.1 spots).

The wrecking ball took the place of a row of sticks with one gap (the user, 2026-12-14: "kann weg und mit was anderem ersetzt werden (andere gefährliche attacke)"). With it, the second step of the piercing stones and the double barrel, the bot won 8 of 8 games in 58 to 76 s and kept 3 to 5 spots.

A player who does nothing dies after 38 to 45 s. A player who only fires and does not move dies after 58 to 97 s, in phase 2. Most hits on the bot come from the darts and the snail shell, and in phase 1 from the stones.

**Its sounds and its music** are its own (see `sound-library/README.md`).

**Files.** `content/caddis.ts` (numbers), `sim/caddis.ts` (entrance, attacks, phases), `sim/caddis-house.ts` (places of the pieces), `sim/caddis-parts.ts` (its targets), `sim/caddis-things.ts`, `sim/caddis-wreck.ts` (the wrecking ball), `sim/caddis-nets.ts`, `sim/caddis-ways.ts` (the ways of its attacks as pure numbers), `sim/bot-caddis.ts`, `models/caddis.ts`, `render/caddis-painter.ts`, `render/caddis-view.ts`, `render/caddis-marks.ts`, `render/caddis-effects.ts`. To play it: `?boss=caddis&scene=pond&form=brook`.

### The Deathwatch, the first mini boss of chapter 5 (2026-12-14)

"The Deathwatch" ("Die Totenuhr", kind and boss choice `deathwatch`), in the cellar form `wine`. **The idea: it fights as a clock.** Knock, knock, knock, strike: each attack has a beat that the player sees. No attack needs the sound.

**The biology.** The deathwatch beetle (_Xestobium rufovillosum_) lives for years in old oak. It knocks with its head on the wood, 6 to 10 times in a second, to call a mate, and the mate answers. In silent nights people heard it in the beams and thought that it counts the hours to a death. It also answers to a pencil that taps, and in danger it plays dead. All of this is in the fight.

**Its look.** A giant brown beetle as an old monk: a hood over its head, a rope around its body, pale checkered tufts of hair. Its eyes shine in the dark.

**The entrance.** The barrel comes with the ground. Two eyes open in the hole of a knot. It knocks three times, its head breaks through the staves, and it cries out.

**Phase 1, the barrel** (until 72 % of its life). The barrel turns slowly. A stone breaks its staves (21 pieces with 210 hit points each) and hurts the beetle behind them.

- _Knock:_ three knocks at one place. The crack there grows at each knock and glows pink. Then its head breaks out and spits a fan of 5 or 7 splinters. It stays for 1.45 seconds: its weak moment. It does this at two places.
- _Cork:_ the barrel turns its bung to Seven. The cork flies at him and bounces 6 times. A stone pushes it away or breaks it. Then the wine spouts out of two holes while the barrel turns a little more than one time.
- _Listen:_ its feelers come out of the bung. If Seven hits one place of the barrel three times, it thinks that he is its mate: it answers there at once, hearts rise, and it spits nothing for 2.5 seconds. Nobody tells the player. Without an answer, it comes out with its fan.

**Phase 2, the clock** (until 42 %). The barrel bursts. Its lid falls on the floor as the face of a clock, then two hands and twelve nails. The beetle sits in the middle and turns against the long hand: its hood turns the stones away (35 % of the damage, sparks), its side takes 90 %, and its back end takes 30 % more damage.

- The hands tremble for 0.5 seconds, then they jump to the next nail. That nail glows before. Before the hands change their direction, they tremble longer. The hands hurt and stop stones. The short hand goes against the long one. At the lower edge of the field, Seven is below the tip of the long hand.
- Each third beat it kicks 5 splinters out of the wood.
- At the end of a round, both hands run to the hour and **the clock strikes it**: 3, 4, then 5 rings of shock with three gaps each. The nails that do not glow show the gaps. From ring to ring, the gaps move on by one nail. Its back end is to Seven while it strikes: a chance for a brave player.

**Phase 3, the flight.** It tears itself off the clock and flies. A pendulum comes down from the vault: an iron disc with a face on a chain. It needs always 1.75 seconds for a swing, and only its chain gets longer or shorter. A groove in the floor shows its next way.

- _Ram:_ it hums, curls up and flies 130 units past the place of Seven. Its aim is fixed for the last 0.34 seconds. It gets stuck in the floor for 1.9 seconds: its weak moment. While it is stuck or flies up again, its body does not hurt.
- _Ride:_ it rides on the pendulum for two swings and kicks splinters off it. Then it is dizzy for 1.7 seconds.
- _Chime:_ four arms of splinters that turn, twelve times.
- _It plays dead_ one time, at 15 % of its life. It falls on its back much too grandly, and the pendulum hangs still. A shot wakes it: two rings of 18 splinters. After 1.9 seconds a leg twitches: then it lies open for 3.4 seconds and takes double damage.

**Its end.** It breaks as a clock. Its two wing covers open as doors, and a small wooden cuckoo comes out on a spring and calls three times.

**Why this way.**

- The hour of the clock has a use: the player can count the strikes, and the place of the hands shows how many come.
- The pendulum is a thing with weight, but it is not the wrecking ball of the Master Builder: it never aims. The player learns its time and uses it.
- A hit through a hole hurts more than a hit on a stave, and it breaks the next stave behind the hole. Thus the barrel falls apart where the player shoots.
- All marks are things of the world: cracks, nails, the trembling hands, the groove of the chain.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 6, 12 200 hit points, pierce core and chili stones of step 3, 7 spots):

| Barrel | Won    | Time         | Mean  | Spots left |
| ------ | ------ | ------------ | ----- | ---------- |
| single | 7 of 8 | 139 to 161 s | 152 s | 0 to 5     |
| double | 8 of 8 | 78 to 97 s   | 84 s  | 3 to 6     |
| long   | 8 of 8 | 79 to 85 s   | 82 s  | 3 to 6     |

A player who does nothing dies after 31 seconds. A player who only fires and does not move dies after 33 to 40 seconds.

**Sounds:** it has its own sounds (`deathwatch…`) and its own music (`musicBossDeathwatch`).

**Files.** `content/deathwatch.ts` (numbers), `sim/deathwatch.ts` (moves), `sim/deathwatch-barrel.ts`, `sim/deathwatch-clock.ts`, `sim/deathwatch-flight.ts`, `sim/deathwatch-things.ts` and `sim/deathwatch-parts.ts` (what a stone can hit besides the beetle), `sim/bot-deathwatch.ts`, `models/deathwatch.ts`, `render/deathwatch-view.ts` with its parts (`-barrel-view`, `-clock-view`, `-pendulum-view`, `-end-view`), `render/deathwatch-wood.ts` and `render/deathwatch-painter.ts` (the painted pictures), `render/deathwatch-effects.ts`. To play it: `?boss=deathwatch&scene=cellar&form=wine`.

### The water pearl, the third hazard of chapter 4 (built on 2026-12-14)

A fat, shining drop of water bounces through the field. Seven is the paddle. The level is a tribute to the old games "Breakout" and "Arkanoid", as the popcorn is one to "Missile Command". Its place is the pond in the evening (form `dusk`).

**Biology.** A leaf of the lotus has tiny bumps of wax. Water touches nearly nothing there: it stays a round pearl and rolls off (the lotus effect).

**The rules.**

- The pearl bounces off the back of Seven. The place of the touch decides its way: the farther out, the flatter it flies (up to 62 degrees from straight up).
- At the top lie plants. The pearl breaks them. What is in a plant shows on it: golden grains, or a gift in a bubble.
- A pearl that falls out at the bottom bursts. The last one costs a spot. Then a fish tips a lotus leaf, and a new pearl rolls off it.
- A stone pushes the pearl away and a little up: five to eight stones turn a pearl that falls. It is the rescue from far away. Stones also break plants, but a layer needs about two seconds of fire. The pearl needs one hit.
- In a row without a touch of Seven, each plant gives a higher tone. From the third plant on, the number shows.

**The four pictures.** The current brings each one from a side. When its time is over, the current takes the rest away: there is no long hunt for the last plant. Four seconds before that, the plants shake and lines run over the water.

| Picture | Time | Idea                                                                                                          |
| ------- | ---- | ------------------------------------------------------------------------------------------------------------- |
| carpet  | 25 s | Only duckweed: the lesson.                                                                                    |
| lotus   | 27 s | Lotus buds need two hits: half open, then they bloom. Two pads with a high edge throw the pearl back, faster. |
| snails  | 27 s | Water snails crawl along their rows, eat the duckweed and lay eggs. They keep the pollen that they ate.       |
| lily    | 34 s | The great water lily: two rings of petals turn around its closed heart. Without the last petal, it opens.     |

**The gifts.** Each one sinks in a light blue bubble. "Split" makes three pearls of each one (at most 6). "Steel" makes the pearl heavy: it flies through all plants for 6.5 seconds. "Tray" gives Seven a wide lotus leaf for 10 seconds. "Net" is a net of spider silk at the bottom that saves one pearl.

**The dancing midges** (`dancemidge`) are the danger for a player who only waits. Real males of the non-biting midges dance in a column over the water in the evening. Here, a column stands in the way of the pearl for 4.5 seconds and pushes it aside. Then the midges sink down to Seven, and a touch costs a spot. Two stones kill one.

**Fair physics** (`sim/pearl-physics.ts`).

- Each thing is a box with round corners. Thus each touch has one clear direction, and the pearl never sticks to a corner.
- The pearl moves at most 8 units in one tick. Only a fast mouse moves Seven farther: for him, the whole way of both counts.
- At least 32 % of the speed always goes up or down: no flat way from side to side. After 9 bounces with no plant and no Seven, the pearl turns by chance.
- The last four plants pull a pearl that flies up a little. Before this rule, the bot missed the last one to three plants in most pictures.
- The pearl starts with 430 units per second. Time and each touch make it faster, up to 560 in the first picture and 690 in the last one. With the widest angle, it moves 610 units to the side in a second. The keys move Seven 900: he can reach each pearl.
- A wobbly ring and a dark shade show the place where it lands, up to 1.5 seconds before.

**No fire and no resin on the plants.** The plants are wet. In the first try, chili stones set the whole carpet on fire, and the flames hid the pollen and the gifts. A chili stone has the full damage of a plain one on them (`isCoreProof()` in `sim/boss.ts`).

**Pollen:** 110 grains. 67 are in the plants (12 to 20 in each picture), and 43 are for pictures with no plant left (5, 7, 7, and 24 for the lily).

**Balance** (fire power 5, 2026-12-14). The bot played 12 games with each gun and won all 36.

| Gun of the bot               | Pollen |
| ---------------------------- | ------ |
| Double barrel, chili step 1  | 63 %   |
| Long barrel, resin step 1    | 61 %   |
| Double barrel, pierce step 3 | 67 %   |

Three simple players show the limits (8 games with each gun):

- One who does nothing is out after 47 seconds.
- One who only stands and fires is out after 56 to 83 seconds, with 5 to 7 % of the pollen.
- One who always flies right under the pearl and fires survives, but gets only 20 to 24 %. The pearl then flies up and down in its own hole. Thus the aim is worth it.

**The look.** The pearl is the brightest thing in the dark water: it has its own light, and the light grows in a long row. It is pressed flat at each touch and springs back, but the shine on it stays at the top left. The flowers are white and pale blue, because pink is danger. Gold is only pollen: it also shines through the gaps of the closed lily.

**The work for the computer.** `render/sprites.ts` draws flat pictures new in each frame and uses its meshes again. All pictures of the level are painted one time, in 11 ms. In a test of 60 seconds (3,605 frames), one frame was late: 32 ms, at the click on "Fight". In the level itself, no frame was late.

**Files.** `content/pearl.ts` (numbers and pictures), `sim/pearl.ts` (the level), `sim/pearl-physics.ts`, `sim/pearl-plants.ts`, `sim/dance-midges.ts`, `sim/bot-pearl.ts`, `models/waterpearl.ts`, `models/pondtile.ts`, `models/dancemidge.ts`, `render/pearl-view.ts`, `render/pearl-painter.ts`, `render/pearl-plant-painter.ts`, `render/pearl-effects.ts`, `render/sprites.ts`, `ui/pearl-sign.tsx` (the sign for the map). To play it: `?hazard=pearl&scene=pond&form=dusk&level=5&barrel=double&core=chili`, then "Free play" and "Fight". It has its own sounds.

### The coal chute, the second hazard of chapter 5 (built on 2026-12-14)

The coal merchant tips five loads of coal through a hatch into the cellar. The lumps roll over the floor. A shot lump breaks: a big one into three, a middle one into two, a small one into dust. The level is a tribute to the old game "Asteroids". Its place is the coal cellar (form `coal`).

**Biology.** Coal is a forest of 300 million years ago. In the air of that time there was much more oxygen. Thus a millipede got as long as a car (_Arthropleura_), and a dragonfly as large as a gull (_Meganeura_). Their prints are in the lumps.

**The idea.** In "Asteroids", the player makes his own danger: each shot gives more and faster pieces. Here he also decides where they go.

- A lump breaks across the way of the stone. Its pieces fly to the left and to the right, and away from Seven.
- A stone that hits the left side of a lump pushes the pieces to the right.
- There is no way around the edge of the field, as in the old game. The lumps bounce off the walls and off each other. The floor slopes down: each lump leaves at the bottom.

**The things in the coal.**

| Thing      | Look                         | What it does                                                                                                                                                             |
| ---------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Coal       | blue-black, light rim        | Breaks into smaller lumps.                                                                                                                                               |
| Briquette  | brick that glows orange      | A stone makes it burst: the burst breaks all coal in 205 units. After 6.5 seconds, it bursts by itself and throws nine embers. It blinks faster in the last 2.6 seconds. |
| Anthracite | ice blue, hard glints        | Stones push it. When it is fast, it smashes the coal that it hits. It breaks after about 560 damage.                                                                     |
| Pyrite     | pale metal faces, not golden | Breaks into nine sparks. They fly as splinters of Seven, to the sides and up.                                                                                            |
| Rock       | gray-brown, large            | Nothing breaks it. It is a shelter in the rain of small lumps.                                                                                                           |
| Boot       | a lost boot                  | Help and three grains of pollen are in it.                                                                                                                               |

**The five loads.** Each chute rattles and throws dust for 1.5 seconds before its first lump.

| Load | Chutes           | Idea                                                                                                                                                        |
| ---- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | top              | The lesson: three big lumps, one after the other. The last one has the print of a fern.                                                                     |
| 2    | left             | A stream of middle lumps with two briquettes. Whoever waits for the briquette clears the row.                                                               |
| 3    | three at the top | A rain of 46 small lumps. The large rock goes first, and Seven can fly under it.                                                                            |
| 4    | left and right   | Two streams meet in the middle. It has the print of the millipede and the boot.                                                                             |
| 5    | top, very wide   | One giant block (radius 176). It loses two big lumps at each quarter of its life, gets smaller, and breaks into four. The great dragonfly is in its middle. |

**The fossils.** A print is pale on the split face of a lump. The lump with a print slides and does not roll, so that the player always sees it. The piece that flies ahead keeps the print. The last piece sets its slab free. The slab sinks in a light blue bubble. When Seven catches it, the creature wakes for a moment, gives its pollen and breaks the coal that it touches:

- The fern unrolls its fronds in a circle of 430 units.
- The millipede runs through the whole field in front of Seven, with 15 parts.
- The dragonfly flies in wide bows through the field.

**Fair rules.**

- No shot of the player hurts him. A new piece is harmless for 0.1 seconds, and no stone hits it in this time: one stone breaks one lump, and a piercing stone breaks the next lump on its way.
- No stone hits a lump that is still in its chute. Before this rule, the bot waited at the mouth of the chute and broke each lump there.
- A lump hurts Seven only inside 86 % of its radius. Stones hit it at 104 %.
- With 84 lumps in the field, a middle lump breaks to dust. The most that the bot saw was 50.
- A lump that aims at Seven looks ahead along its bent way (`aimOf()`). The straight way ended 100 to 300 units under him, because of the slope.

**Pollen:** 108 grains. Each big lump gives 1, the last piece of a load 2 (it glows golden), a clean floor 5 for each load (one less for each lump that rolls past), the bombs up to 10, and the fossils 8, 9 and 14.

**Balance** (fire power 6, all ways with 3 steps, 2026-12-14). The bot played 10 games with each gun. It won all 60, in 81 to 98 seconds, with all 7 spots: it sees 0.8 seconds ahead. A bot whose hands are 0.2 seconds late is nearer to a person (8 games with each gun).

| Gun of the bot           | Pollen | With 0.2 seconds of delay      |
| ------------------------ | ------ | ------------------------------ |
| Double barrel, pierce    | 49 %   | 7 of 8 won, 4.0 hits in a game |
| Long barrel, pierce      | 47 %   | 5 of 8 won, 5.5 hits           |
| Double barrel, split     | 59 %   | 7 of 8 won, 4.1 hits           |
| Single barrel, pierce    | 31 %   | 5 of 8 won, 4.9 hits           |
| Double barrel with fan   | 54 %   | 8 of 8 won, 2.9 hits           |
| Double barrel with crank | 53 %   | 5 of 8 won, 5.3 hits           |

One who does nothing is out after 50 seconds. One who only stands in the middle and fires survives with 2 or 3 spots, but he gets only 0 to 5 grains.

**The look.** Dark coal on a dark floor: each lump has a light rim around its dark outline, a deep shade under it, and a pale trail of dust. The lumps are real solids with flat faces (`render/coal-geometry.ts`): when they roll, the faces turn through the light of the lamps and flash. The shader adds three steps of light, strokes of a brush and a light line on the edges. Everything that helps is light blue. Pyrite is pale, so that nobody takes it for pollen.

**The work for the computer.** All lumps of one shape are three draw calls (`render/coal-lump-mesh.ts`). All flat pictures are painted one time, when the level first shows.

**Files.** `content/coal.ts` (numbers and loads), `sim/coal.ts` (the level), `sim/coal-lumps.ts` (how lumps roll and break), `sim/coal-fossils.ts`, `sim/bot-coal.ts`, `models/lump.ts`, `render/coal-view.ts`, `render/coal-lump-mesh.ts`, `render/coal-geometry.ts`, `render/coal-creatures.ts`, `render/coal-painter.ts`, `render/coal-effects.ts`. To play it: `?hazard=coal&scene=cellar&form=coal&level=6&barrel=double&core=pierce&steps=3`, then "Free play" and "Fight".

### The Iron Woodlouse, the boss of chapter 5 (2026-12-14)

**The animal.** A woodlouse is a crustacean: it breathes with gills on its belly, so it needs water. A pill woodlouse rolls up into a perfect ball. It moults in two halves: the back half first, the front half some days later. The mothers carry their young in a pouch of water. A blue woodlouse is a sick one: it has a virus. This one is a legend: it is blue because it is made of iron. All parts of the fight come from this.

**The idea.** You open a suit of armor. It does not ram (stag beetle), and it has no long body that one cuts (centipede). It walks broadside over Seven. Thus he sees its seven plates side by side, and he picks one with his place. Each hit wears the plate above him. After 330 points of damage, the plate breaks off and stays off: the player chooses where he opens the armor.

**Its arena** is the round stone cover of the old well (the form "well" of the cellar) with its three lamps. The vault over it takes part: each time its weight lands, bricks fall.

**Its entrance.** A heap of crates comes with the ground and stands on the cover. It rattles three times, stronger each time. Then an iron ball breaks through it, rolls down to the middle and stands. The ball unrolls, sees Seven, walks up to its line and cries out. Its cry starts after 9.6 s, with the time in which the ground comes. In a new try there are no crates, and it starts after 1.4 s.

**The armor** (`sim/iron-armor.ts`):

| What the hit finds                                                                                       | Part of the damage |
| -------------------------------------------------------------------------------------------------------- | ------------------ |
| A closed plate. From phase 2 on, the hit also wears the plate.                                           | 20 %               |
| An open gap: it turns round, rears up, is dizzy, shoots rust, chokes or cools down, or a lamp dazzled it | 140 %              |
| A bare place: the plate is broken, or it flies as a disc                                                 | 105 %              |
| The soft half after the moult: fresh, and then less each second                                          | 120 to 45 %        |
| The glowing iron                                                                                         | 60 %               |

Chili and resin wear a plate 1.35 times as fast (heat makes the iron soft, and the resin tears off the rust). Each bomb finds the plate that is nearest to it, as a stone does. Gas hurts it only in an open gap, or after the third plate is gone. At least two plates always stay. When a lamp flares up near it, the light dazzles it: its gaps open for 1.3 s.

**Its attacks.** No attack comes two times in a row.

| Attack | Warning                                                                                      | Danger                                                                                                                      | The way out, and what it gives                                                                                                                      |
| ------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Roll   | It rolls up, spins on the spot, scrapes sparks and draws back as a slingshot. No line shows. | The ball rolls at Seven and bounces off the walls as a billiard ball, 2 to 4 times. At each bounce, some bricks come loose. | Leave its way. Then it lies dizzy for 1.6 s with open gaps.                                                                                         |
| Bank   | The same, but it looks at a wall.                                                            | It hits Seven after the bounce.                                                                                             | The same.                                                                                                                                           |
| Slam   | It rears up. Its belly is bare.                                                              | 9 to 12 bricks fall out of the vault. Their shadows grow on the floor. One always falls on Seven.                           | Fly between two shadows: they are never nearer than 122 units.                                                                                      |
| Discs  | It braces, and its plates lift.                                                              | 3 or 4 plates fly to Seven as discs and come back in a loop.                                                                | It is bare where a plate is away. A disc that Seven shoots down is lost for good.                                                                   |
| Rust   | Its plates tremble, and rust trickles.                                                       | 3 or 4 rings of 40 needles of rust, each with 4 gaps.                                                                       | One gap is always near Seven. Its plates stay open the whole time.                                                                                  |
| Wall   | Its plates stand up side by side as the shields of knights.                                  | The wall pushes down to Seven for 3.8 s. Needles fall out of the joints.                                                    | The safe place is under a plate, not under a joint. The needles stop at a place without a plate. A hit wears a plate of the wall 1.5 times as fast. |
| Call   | It knocks on the open well.                                                                  | 8 small woodlice come out and roll up.                                                                                      | A stone sends one at its mother: this takes 170 hit points and opens its gaps.                                                                      |
| Drink  | It turns its head to the water and bends down.                                               | After 2.8 s, one plate is whole again.                                                                                      | Its wet face is bare. 170 hit points of damage or a ball of its young make it choke: its gaps are open for 1.9 s.                                   |
| Wheel  | It spins until its plates glow.                                                              | It runs 1.5 times around the arena as a burning wheel, into the middle and out again. Its track burns for a moment.         | Stay in the middle and follow the gap. At the two ends it gets slower and opens. Then it leaps over the well and cools down in steam for 2.3 s.     |

**Its phases** (at 80, 60, 40 and 20 % of its hit points, each with its cry of rage and one new idea):

1. The ball. Roll, bank and slam. The vault crumbles: one brick falls on Seven each 3.5 s, and faster in each later phase.
2. The plates. Discs, rust and the wall. From now on, the plates wear and break.
3. The moult. It strains, and the old shell of the back half slips off. This half is pale and soft. It gets dark and hard again in 12 s: this is the countdown that one sees. It holds its iron half over Seven, so he must fly out to the side. Then the front half moults. From this phase on, a ring of rust flies between its discs. The old shells lie in the arena. They stop stones and needles, and the ball breaks them.
4. The well. It leaps up and breaks through the cover. Cold mist rises. It walks behind the water now. This is the idea of the first level of the chapter again: the small woodlice are billiard balls, and they are the best weapon.
5. Red hot. The wheel, and all earlier ideas in short form and faster.

At the start of the phases 3 and 5, one drop falls for Seven. A new phase calls all discs back and stops all bricks in the air.

**Its death.** The armor bursts plate by plate, in seven strokes. Then the last of it falls apart in a cloud of dust, and the pollen falls. What is left is a tiny, pale, embarrassed woodlouse. It looks around and runs away. There is no ball of fire as with other bosses: the player must see who was in the armor.

**Rules that came out of the tests.**

- The player must have a way to do damage for most of the time. A gap, a bare place or a soft half is there for 60 % of the time in phase 1 and for 85 to 96 % in the later phases. A test checks that it is more than 40 % in each phase.
- One brick of the crumbling vault always falls on Seven: thus he never stands still for long, also in a quiet moment.
- A slow turn to the goal shows the aim of the ball better than a line on the floor.
- The glowing ball is red. The first one looked golden, and gold is only for pollen.
- White flashes of hits on the large pale half hurt the eyes. They have 40 % of the strength now.
- The last part of a flame does not burn Seven: it looks as if it is out.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 5, 7 spots, chili seeds step 1, times with the entrance and the first cry):

| Barrel | Won    | Time         | Mean  | Spots left |
| ------ | ------ | ------------ | ----- | ---------- |
| single | 8 of 8 | 198 to 216 s | 207 s | 4 to 7     |
| double | 8 of 8 | 149 to 162 s | 157 s | 4 to 7     |
| long   | 8 of 8 | 150 to 164 s | 157 s | 5 to 6     |

With the fire power 6, the single barrel won 8 of 8 in 175 to 186 s. A player who does nothing dies after about 56 s, and a player who only fires after about 55 s. Most hits on the bot come while it throws its discs. The bot (`sim/bot-ironwoodlouse.ts`) looks 0.48 s ahead and thinks again each 0.32 s.

**Harder in 103.0** (the user, 2026-12-24: "ein wenig zu einfach"). It has 24,000 hit points, before 20,000. It lies dizzy for 1.6 s (before 2.3 s) and walks for a shorter time between two attacks. Bricks fall on Seven from phase 1 on (before from phase 2), and about 20 % more often. The ring of rust between the discs comes from phase 3 on, before only in phase 5. All warnings are as long as before. The bot with two guns of level 5 won 32 of 32 games in 111 to 137 s, with 5.9 to 6.7 of 7 spots left. The table above is from before.

**The work for the computer.** All plates, the ball and the discs are painted one time. The pictures of the floor are painted when the boss comes. In a run of 40 s and in the starts of the phases 2 to 5, no frame was longer than 31 ms (the only ones over 28 ms came at the click on "Fight!" and one time at the break of the well).

**Its sounds and its music** are its own (see `sound-library/README.md`).

**Files.** `content/ironwoodlouse.ts` (numbers), `sim/ironwoodlouse.ts` (entrance, attacks, phases), `sim/iron-armor.ts` (plates and gaps), `sim/iron-ways.ts` (ball and wheel), `sim/iron-parts.ts` (discs and old shells), `sim/iron-things.ts` (bricks, rust, flames), `sim/bot-ironwoodlouse.ts`, `models/ironwoodlouse.ts`, `models/ironpart.ts`, `render/iron-painter.ts` (its plates), `render/iron-marks-view.ts` and `render/iron-marks-painter.ts` (crates, cracks, well, flames), `render/iron-effects.ts`; the bricks are in `render/falls-view.ts`. The small woodlice are the ones of the waves (`sim/woodlice.ts`). To play it: `?boss=ironwoodlouse&scene=cellar&form=well`.

### The Cockroach King, the second mini boss of chapter 5 (2026-12-14)

**The animal.** A cockroach runs away from the light. Its antennas are longer than its body. It eats all leftovers: glue,
soap, old beer. It squeezes through a gap of 3 mm. Without its head, it lives on for a week or more, because it breathes
through holes in its sides. The head alone moves its antennas for some hours. All moves of the boss come from this.

**The idea of the fight.** He loses his head, and both parts fight on. The second idea is the light switch: the cellar is
his, the light is the player's.

**The figure** (`models/roachking.ts`, `models/roachkinghead.ts`). A fat, vain cockroach, seen from above. He has a
moustache and steep brows, a bent crown cork as his crown (dull silver, not golden) and a torn blue bag of chips as his
cloak. His two long antennas are bands that the view computes in each picture (`render/roachking-feelers.ts`,
`render/ribbons.ts`). In phase 3 the cloak is torn off, and his face looks over his back.

**His hall** (`render/roachking-hall-view.ts`). It belongs to the boss, not to the scene: a big boiler at the top, hot pipes
around the field with six holes for his court and ten valves, and one big lamp. It belongs to the form `boiler` of the
cellar, and it comes in with the ground.

**The light switch** (`sim/lamps.ts`, the new lamp kind `hall` with a `ball`). The hall is dark. The ball at the cord of the
lamp shines golden when the switch is ready. A stone on it switches the big light on for at most 7.5 s:

- The king covers his eyes and stops each attack. He takes 35 % more damage.
- The small cockroaches run out of the field and hurt nobody.
- In phase 2 the light blinds the head: the body runs against the boiler at once.
- In phase 3 the king falls out of the air.
- His own fish bone, which comes back to him in the light, hits him.
- After 1.9 s a servant with sun glasses runs to the cord and switches the light off. Who shoots him has more light, until the next one comes. Then the switch rests for 6.5 s.

**His entrance.** The light is on. He sleeps on the warm floor under his bag, and only his crown looks out. The servant
switches the light off. He jerks awake, sees Seven, gets up and cries out. In a new try the light is off, and all is short.

**His attacks.** An attack never comes two times in a row.

| Attack            | Phase | Warning                                                                                     | Danger                                                                            | The way out                                                                           |
| ----------------- | ----- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Whip              | 1, 3  | For 0.82 s, one antenna goes up, gets longer and turns pink. The next two: 0.52 s.          | It sweeps over one half of the field, at the side where Seven is. Three sweeps.   | Go to the other half. After that his antennas are in a knot for 1.9 s: a weak moment. |
| Fish bones        | 1, 3  | He looks for something in his bag.                                                          | 3 bones fly in a loop through the place of Seven and come back to him.            | Leave the loop, and do not go back too early.                                         |
| Moldy potatoes    | 1     | The same. A soft pink spot shows each next landing.                                         | 3 potatoes hop after Seven three times. Then they burst into 11 drops.            | Lead them away.                                                                       |
| Parade            | 1, 2  | He points. Antennas and heads look out of the holes for 0.95 s.                             | Files of 5 small cockroaches run down the field. One file starts over Seven.      | Go between the files, or shoot a gap.                                                 |
| Steam             | 1, 2  | He stamps. A valve hisses for 1.15 s, and thin wisps show the whole way.                    | 4 jets of steam from different sides for about 1 s.                               | Leave the wisps.                                                                      |
| Run of the body   | 2     | For 1.15 s the head points at Seven with one antenna. A dark lane shows the first two ways. | The body runs five ways from edge to edge. The head swears at each second bounce. | Leave the lane. Or confuse the head (see below).                                      |
| Curses            | 2     | A bubble with signs (lightning, spiral, star, skull) over the head.                         | 4 fans of 5 drops. Each second fan has its gap where Seven is.                    | Keep in motion in small steps.                                                        |
| Staggering flight | 3     | He opens his wings for 0.95 s. His shadow with a pink rim flies 0.6 s before him.           | He flies in wild curves. Each second corner is at the place of Seven.             | Leave the shadow. He crashes and lies on his back for 2.3 s: a weak moment.           |
| Stampede          | 3     | As the parade.                                                                              | Four rows run in from both sides, faster.                                         | The rows have gaps between them.                                                      |

**His phases** (at 66 % and 33 % of his hit points, each with his cry of rage):

1. The king with his antennas and his leftovers.
2. With a plop, his head comes off. The body runs around without a plan, the crown on its neck. The head stands on its
   antennas as on stilts, hops and swears. Both are targets, and they share one life. Much fire on the head while it points
   confuses it. Then its order is wrong, the body runs against the boiler with a loud gong, and it is dizzy for 2.5 s. The boiler
   keeps the dent. After a wrong order, the next one is right in any case.
3. His head is back, but the wrong way round. He walks backwards, and his sweeps go from the middle to the side: the other way than
   before. The boiler gets too hot: the pipes glow red, and a valve blows by itself each 2.3 s. A sure help drop comes at the start.

**His death.** The light goes on and stays on. He bursts, and his crown falls down, rolls in a curve and lies still. Only the
boss gives pollen: his court gives none.

**Numbers** (`content/roachking.ts`): 8650 hit points, and 0.55 times that in chapter 5 (4757). Until 102.2, he had 6650: the user found him very weak (2026-12-24) and wanted 30 % more. The bot with the two guns of the user and chili 1: 73 s with the double barrel and the fan (before: 64), 60 s with the long barrel and the sight (before: 52), 20 of 20 games won, about 6 spots left. At other times he takes 80 % of the damage, in a weak moment 150 %.

**Balance** (the bot, 8 games each, 2026-12-14, fire power 6, 7 spots, "pierce" and "chili" with 3 steps; about 11 s of the time are the entrance):

| Barrel | Won    | Time        | Spots left        |
| ------ | ------ | ----------- | ----------------- |
| single | 8 of 8 | 96 to 110 s | 2 to 5 (avg. 3.5) |
| double | 8 of 8 | 70 to 91 s  | 4 to 6 (avg. 4.9) |
| long   | 8 of 8 | 72 to 84 s  | 4 to 7 (avg. 5.1) |

A player who does nothing dies after about 34 s.

**Rules that came out of the tests.**

- The body without a head never bounces straight up and down: else it runs two times on the same line.
- In phase 3 the sweep starts at the middle, and the player must cross it. Thus he gets 25 % more time.
- The head stays lower than the lamp: else the lamp hides it.
- The antennas come out from under his head. Only a danger, a knot and the cover for his eyes lie over his face. Else they hide the moustache.
- The pictures of the hall are painted when it shows the first time, while it is still out of the field. In the three phases, no frame took longer than 28 ms, except one at the start of the game (37 ms).

**Files.** `content/roachking.ts` (numbers), `sim/roachking.ts` (moves), `sim/roachkinghead.ts`, `sim/roachking-ways.ts`,
`sim/roachking-things.ts` (bones, potatoes, steam), `sim/roachking-court.ts`, `sim/bot-roachking.ts`, `models/roachking.ts`,
`models/roachkinghead.ts`, `models/roachking-parts.ts`, `render/roachking-painter.ts`, `render/roachking-hall-view.ts`,
`render/roachking-feelers.ts`, `render/roachking-feelers-view.ts`, `render/roachking-things-view.ts`,
`render/roachking-effects.ts`. To play it: `?boss=roachking&scene=cellar&form=boiler`.

**Sounds:** he has his own sounds (`roach…`) and his own music (`musicBossRoach`).

### The Walking Leaf, the first mini boss of chapter 6 (Claude's choice, 2026-12-21)

"The Walking Leaf" ("Das Wandelnde Blatt", kind and boss choice `walkingleaf`), in the greenhouse form `orchids`. **The idea: a game of hide and seek.** She looks like a leaf, and the orchids drop leaves. She hides among them, and the player must find her.

**The biology.** A leaf insect (_Phyllium_) is flat and green. Its abdomen is a leaf with veins and brown, dry spots. Its legs have flat lobes like small leaves. It walks with a rocking sway, as a leaf in the wind. Its eggs look like plant seeds. Its young are red-brown and run fast, as ants. All of this is in the fight.

**Her look.** Seen from above: her abdomen is a leaf blade (`leafBlade()` in `models/walkingleaf.ts`) with bites, a midrib, brown veins and dry spots. Her legs have green lobes. Her head is small, with the eyes of the bosses (heavy lids, V brows) and short red-brown feelers. Her angry face shows from her entrance on.

**The fallen leaves** (`fallenleaf`) have the same blade, with other bites and other dry spots. At the base they have a thick green part, a short stalk and two narrow scales. These look as her thorax, her tucked head and her folded front legs. A leaf never hurts Seven. The stones tear holes into it, and three stones destroy it. The leaves are green, not golden: they do not look like pollen.

**The entrance.** She lies as a leaf among four leaves, and all come with the ground. Her feelers twitch. She sees Seven, stands up and cries out. Her cry blows the leaves out of the field. Nothing hurts her before her cry ends.

**Her attacks.**

| Attack | What happens                                                                                                                                                                                                                                                                                 | The answer of the player                                                                            |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| Hide   | A gust blows 5 to 9 leaves in from the top edge. She runs to her own place among them and folds up as a leaf. All drift down slowly and sway in the wind. In phases 2 and 3, a gust shuffles all of them one or two times, on curves.                                                        | Find her and hit her. She jumps up (startled for 1.6 s, 1.6 times the damage).                      |
| Gust   | She lifts her lobes and throws 2 or 3 fans of 7 to 11 sharp dry leaves at Seven. Each next fan is turned by half a gap.                                                                                                                                                                      | Go through the gaps.                                                                                |
| Eggs   | She curls her abdomen and flicks 4 to 6 eggs around Seven. A shadow shows where each one lands. An egg lies there for 2.6 s and cracks more and more. Then a nymph runs at Seven for 5 s.                                                                                                    | Shoot the eggs on the floor (22 hit points), or the nymphs (40).                                    |
| Glide  | The warm air lifts her (she gets larger). She glides down at Seven in swings that get smaller, as a falling leaf. Her soft shadow follows Seven, with a ring of pink dots. In the last 0.45 s the mark is fixed and the dots burn bright. Her landing hurts and throws a ring of dry leaves. | Get out of the ring when it burns. Then hit her while she lies flat (1.35 s, 1.5 times the damage). |

If nobody finds her in her hide in time (7 to 7.5 s), the leaves fly away and she glides at Seven out of her hiding place.

**Her tells in the hide.** A player who looks well can find her:

- She sways 0.3 of a sway later than the leaves around her: she is out of step with the wind.
- Her feelers twitch out from under her leaf each 1.5 seconds.
- Each 2.3 seconds, her red eyes open a crack.
- In a shuffle, the player can follow her with the eyes.

A hit on her way to her place does not find her: the stones that fly at the start of her hide must not end it at once.

**The phases.**

| Phase          | Order of the attacks                 | Leaves | Shuffles | Fans × leaves | Eggs | Glides in a row |
| -------------- | ------------------------------------ | ------ | -------- | ------------- | ---- | --------------- |
| 1 (from 100 %) | gust, eggs, hide                     | 5      | 0        | 2 × 7         | 4    | 1               |
| 2 (from 67 %)  | hide, glide, gust, eggs, glide, gust | 7      | 1        | 3 × 9         | 5    | 1               |
| 3 (from 33 %)  | hide, glide, eggs, gust, glide, gust | 9      | 2        | 3 × 11        | 6    | 2               |

A new phase starts with a cry of rage. The cry blows the leaves away, and the order of the attacks starts again: thus each new phase starts with a hide.

**Numbers.** 10 000 hit points (until 99.0: 12 000, for a gun with the refill drum). In her normal moments she takes 85 % of the damage.

**The bot** (`sim/bot-walkingleaf.ts`) gets out of the ring of her landing when it sees that the mark is fixed, keeps off her body, keeps away from the nymphs and looks for a way through many dry leaves. **The bot cheats in the hide:** it knows where she is. To act as a player who looks for the tells, it waits 2.2 seconds in each hide before it shoots at her (`botSkipsLeaf()` in `sim/walkingleaf.ts`).

**Balance** (the bot, 2026-12-21, seeds 1 to 6, with the entrance; the start gear of chapter 6: fire power 6, the third steps of the pierce core, of the double barrel, of the chili and of the refill drum, the second step of the fan, the second step of the magazine, 7 spots): the bot won 6 of 6 games in 70 to 103 seconds (87 s on average) and kept 5 to 7 spots. A player who does nothing dies after 37 seconds.

**Sounds and music.** For now, her sounds are takes of other sounds (see `content/sounds.ts`), and she uses the old piece of the giant centipede (`musicBossCentipede`). Her cry is the cry of the giant leafcutter, slower (`roarAt("cutterRoar", …, 0.92)`). The wishes for her own takes are in `sound-library/ch6-leaf.tsv`.

**Files.** `content/walkingleaf.ts` (numbers), `sim/walkingleaf.ts` (her moves), `sim/walkingleaf-hide.ts` (the places of the hide, the sway of the wind), `sim/walkingleaf-brood.ts` (the fallen leaves, the eggs and the nymphs), `sim/state-boss-walkingleaf.ts` (types), `sim/bot-walkingleaf.ts`, `models/walkingleaf.ts`, `models/fallenleaf.ts`, `models/leafnymph.ts`, `render/walkingleaf-marks-view.ts` (the mark of her glide and the shadows of the eggs), `render/walkingleaf-effects.ts`, the look "dryleaf" in `render/drops-view.ts`. To play it: `?boss=walkingleaf&scene=greenhouse&form=orchids`, then "Free play" and "Fight". In the free play, she is in the tab of the bosses.

### The Atlas Moth, the second mini boss of chapter 6 (Claude's choice, 2026-12-21)

**The animal.** The Atlas Moth (_Attacus atlas_) is one of the largest moths of the world. Its wings are red brown, with
cream bands and a clear "window" in each wing. The tips of its fore wings look like the heads of cobras. In danger, it
drops to the ground and beats its wings slowly: the snakes scare the birds. It has no mouth. It lives only some days on the
fat of its caterpillar. As each moth, it cannot leave a light alone. All moves of the boss come from this.

**The idea of the fight.** The moth fights with its whole body and with its wings. The wind of its wings bends the stones
of Seven. The player can use the lamps of the palm house against it.

**The figure** (`models/atlasmoth.ts`, `models/atlasmoth-wings.ts`, `render/atlasmoth-painter.ts`). A huge moth, seen from
above: its wings are about 60 % of the width of the field. Each wing is one painted picture (a plane), with the cream band,
the clear window, the scales and a dark margin. The right and the left side are two pictures, and a torn copy of each
wing shows in phase 3. Thus all four wings need only four draws. The snake heads at the tips of the fore wings are a
picture of their own: they grow out of the tip only when a head rears up. The head has the angry boss eyes, steep brows
and two feathery antennas. The barbs of the antennas use one shape. It has no mouth, only two small palps.

**Its entrance.** It rests flat on the floor of the palm house with its wings open, and it comes with the ground. It looks
like a dead leaf. Then its eyes open, its antennas rise, it sees Seven and flies up to its line near the top edge. Then it
cries out. A new try has a short entrance.

**Its attacks.** An attack never comes two times in a row.

| Attack       | Phase   | Warning                                                                   | Danger                                                                               | The way out                                                      |
| ------------ | ------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Gust         | 1, 2, 3 | It lifts its wings high for 0.95 s. Dust gathers at the side of the wind. | 3 to 5 beats. The wind bends the stones aside. Each beat throws a fan of 5 scales.   | Aim up wind. From phase 2 the wind turns after half the beats.   |
| Snake head   | 1, 2, 3 | A head rears up and hisses for 0.9 s (0.72 s in phase 3). Pink dots aim.  | The wing strikes at Seven as a cobra. The aim is fixed for the last 0.3 s.           | Leave the line of the dots. In phase 2 and 3, two heads.         |
| Reflex       | 1, 2, 3 | None: Seven stays under a wing for 1.4 s.                                 | The head on that side strikes by itself, at most each 4.5 s.                         | Do not stay under a wing.                                        |
| Scale clouds | 1, 2, 3 | It shivers for 0.75 s.                                                    | 8 to 12 soft clouds of scales drift down slowly in two waves and sway. They hurt.    | Go between the clouds. They do not hide the field.               |
| Threat show  | 2       | Its shadow with a pink rim follows Seven for 1.15 s, then it stops.       | It falls on the floor. A ring of 12 scales flies off. One head strikes after 0.95 s. | Leave the shadow. It lies on the floor for 2.6 s: a weak moment. |
| Spiral       | 3       | It flies 1.6 turns around the lamp on the side of Seven and sheds scales. | It stops, aims at Seven for 0.7 s (a pink line), and dives 150 past his place.       | Leave the line. It lies dazed for 1.7 s: a weak moment.          |

**The lamps** (`ATLAS_LAMPS`, the lamp kind `bulb`). Two grow lamps hang low at the sides of the palm house. It is dusk. A
stone on a lamp makes it flare. Then the moth must go to the light: it flies to the lamp, flutters around it for 1 s, bumps
against the hot glass and lies dazed under it for 2 s. In the spiral it falls at once, for 2.6 s. It comes again at most
after 8 s. The bot does not use the lamps: the fight is fair without them.

**Its phases** (at 2/3 and 1/3 of its hit points, each with its cry of rage):

1. Gusts, single snake heads and scale clouds.
2. The threat show joins, the wind turns in a gust, and two snake heads strike one after the other.
3. Its wings are torn. The spiral around a lamp and the dive join. It is desperate (`isDesperate()`): the mad face, the
   faster music.

**Its death** uses the shared death motion of the bosses (`models/boss-death.ts`), and 14 clumps of pollen fly.

**Numbers** (`content/atlasmoth.ts`): 12500 hit points (until 99.0: 14000, for a gun with the refill drum; the Cockroach King has 8650, but the gear of chapter 6 is
stronger). A hit on the head, the thorax or the abdomen counts 100 %, a hit on a wing 35 %. In a weak moment: 180 % on the
body, 60 % on a wing. In its entrance and its cries, nothing hurts it.

**Balance** (the bot, 2026-12-21, the start gear of chapter 6: double barrel, "pierce", "chili" and the drum with 3 steps,
the fan with 2 steps, strength 5, magazine 2): 5 of 5 seeds won, in 75 to 80 s, with 1 to 3 hits. The phases start at about
25 s and 45 s. The unit test `sim/play-atlasmoth.test.ts` checks seeds 1 to 3 (60 to 110 s). A player who does nothing
dies in less than 120 s.

**Rules that came out of the tests.**

- The snake heads show only when they rear up. Else the tips of the wings look like two more enemies.
- The scale clouds are pink, as all enemy shots, and soft. They never cover the screen: no blinding.
- The bot keeps up wind: it moves to the place where the wind carries its stones onto the body.

**Files.** `content/atlasmoth.ts` (numbers), `sim/atlasmoth.ts` (moves), `sim/atlasmoth-attacks.ts`,
`sim/atlasmoth-body.ts`, `sim/state-boss-atlasmoth.ts`, `sim/bot-atlasmoth.ts`, `models/atlasmoth.ts`,
`models/atlasmoth-wings.ts`, `render/atlasmoth-painter.ts`, `render/atlasmoth-marks-view.ts` (wind, aim dots, the shadow),
`render/atlasmoth-effects.ts`. The scales are a new drop look (`scale`, `render/drops-view.ts`). To play it:
`?boss=atlasmoth&scene=greenhouse&form=palmhouse`.

**Sounds:** for now its sounds (`atlas…`) are takes of other sounds. The wishes for its own sounds are in
`sound-library/ch6-atlas.tsv`. Its music is the old alarm of the ant nest (`musicBossAtlas`, `loop-musicAntnestAlarm-2`):
each boss has its own music, and no new piece was made.

### The Diva, the first mini boss of chapter 7 (Claude's choice, 2026-12-22)

A giant old cicada (`diva`, `src/content/diva.ts`, `src/sim/diva.ts`). A periodical cicada lives under the earth for seventeen years, then it climbs up and sings. The Diva waited for seventeen years, and now she wants the whole stage. It is a rhythm fight, but no player needs to hear it: each beat is to be seen. She has 18,000 hit points and three phases. The fight is in the free play and at `?boss=diva&scene=sunflowers&form=blossoms`. In the campaign, she is the first mini boss of chapter 7.

- **Look:** a broad, dark green body with rings and a "W" of old gold, a gold collar, a wide head with heavy mauve lids, V brows, dull red eyes and red lips, and large clear wings with gold veins (one picture for each wing). At the sides of her belly are her two drums, ribbed gold domes. In phase 3, she is pale green, as a cicada that just left its shell.
- **Stage:** three large blossoms at the top of the field. They are part of her fight (`diva-marks-view.ts`), not of the scene. The one under her sinks, and it nods when she lands. All petals are one draw call.
- **Entrance:** the middle blossom is a closed bud. Its petals open one after the other, she grows out of it, unfolds her wings, sees Seven, bows and cries. A new try has a short entrance.
- **The aria:** at each beat, a pink ring with a lace hem goes out of her drums. The next petal lights up with a warm beam: the gap of the next ring is there. The gap moves by a rule. Phase 1: from petal to petal, to and fro. Phase 2: a second gap is its mirror picture, and each third ring comes back from the edge as a violet echo. The echo has its gaps where the ring has them that it meets near Seven: thus he can fly through both. Phase 3: two petals forward, one back, and faster. All gaps are at petals that Seven can always reach.
- **Her drums:** they swell and glow on each beat. Only then they take the full damage, three times as much as her body. 680 damage on glowing drums in one aria is a false note (until 99.0: 950, too much for a new drum with one step: the bot lost all its games): her rings fall apart, she coughs, and each hit counts more. A drum has 1,900 hit points. When it breaks, each ring has a wide hole on its side. A broken drum does not count for a false note. After the moult, both drums are new.
- **The high note:** she breathes in for a long time, and a pink veil shows all that the note will hit. A petal comes off her blossom and hangs in the air: behind it is the only shelter. Her breath does not pull Seven, because nothing takes the control from the player. In phase 2, the petal drifts to a side. In phase 3, it goes to the side and comes back. 600 damage while she breathes in break the note, and she chokes. Thus the player has a choice: shelter or attack.
- **The flight:** between her songs, she flies to another blossom, loud and heavy. Drops fall from her: a cicada drinks so much that it rains. From phase 2, the dew splashes when she lands.
- **The chorus (phase 2):** four old shells of nymphs on blades of grass come from the sides. They sing a small ring at each second beat. A few stones break one. They never reach the middle of the field.
- **The tour (phase 3):** she rips off her shell. Then she dives three times through the place of Seven, from blossom to blossom. Her lane shows, and it is fixed for the last 0.32 seconds. Then she is dizzy, and each hit counts more.
- **Her death:** she tries one last note. It breaks off two times, then she bursts, and the chorus bursts with her. The blossoms stay.
- **The bot** (`bot-diva.ts`) looks 1.3 seconds ahead and takes the nearest safe place. With the gear at the start of chapter 7, it won all five test games in 75 to 81 seconds, with one to three hits.
- **What changed after the first screenshots:** the rings were thin neon lines with a gray haze over the field. Now they are soft waves with a hem. The bud was too small for her. The blossoms were too bright for the scene. The light of the drums hid their ribs. The lane of her dive was not to be seen at all: its strip turned its back to the camera.
- **Her sounds:** the prompts are in `sound-library/ch7-diva.tsv`. **Her music** (`musicBossDiva`) is an old title piece for now.

### The two hazards of the cellar (built on 2026-12-14)

"The Mousetraps" ("Die Mausefallen", hazard `mousetraps`, form `pantry`) and "Candlelight" ("Kerzenlicht", hazard `candles`, form `vault`) are two hazard levels for chapter 5. The first one has 60 seconds, the second one about 80. Each one has at most 100 grains. The traps and the candles are things, no enemies: their state is in `sim/cellar-hazards-state.ts`.

**The Mousetraps** (new form on 2026-12-14). The first form was a puzzle: seven still pictures with traps, one right trap in each, one shot, and then Seven looked on. The user played it: "mouse traps war irgendwie langweilig tbh". The player fired about one time in 8 seconds and waited for the rest. Now the floor runs under Seven, each trap is a weapon, and the chain never has to end. The model is still the old film with a hundred mousetraps and ping-pong balls.

- **The rule:** a trap that a stone hits snaps, flings its bait in the direction of its board, and flies off itself, away from the stone. The bait and the trap bowl the crickets over and set off the next traps. A further stone pushes a trap in the air on. There is no wrong shot: each shot does something, and a good one does much more.
- **The chain** counts each snap and each cricket that a trap or a bait knocks out. It ends when nothing happens for 1.5 seconds. Each second link gives a grain. Each 15th link gives 4 grains and a shower of crumbs. The tones climb with the chain. The pollen opens evenly with the way of the level, so that the start does not take all of it.
- **The kinds:** the single trap throws one wedge of cheese. The twin throws two nuts to its slants. The rat trap throws three and is heavy. The trap on the lid of a jam jar spins as a firework wheel and throws 14 wedges all around. The jars throw the baits back.
- **The way** has five stretches and a finale. They are tables in text (`tableOf()` in `content/mousetraps.ts`):

  | Seconds  | What is new                                                                                                  |
  | -------- | ------------------------------------------------------------------------------------------------------------ |
  | 0 to 8   | The lesson: a line of crickets comes down behind a trap. One stone bowls the line over.                      |
  | 8 to 17  | The dominoes: rows with gaps go off, and the twins and the rat traps spray nuts.                             |
  | 17 to 28 | The paw of the mouse: first it slams on the most traps, then its shadow follows Seven. He leads it to traps. |
  | 28 to 38 | Awake traps hunt Seven, and the lids spin. The jars throw the baits back.                                    |
  | 38 to 47 | The carpet: the floor runs twice as fast, with traps in loose groups.                                        |
  | 47 to 60 | The finale: the floor stands still. The paw slams two times, and then the giant trap falls.                  |

- **The finale:** only the mouse is heavy enough for the giant trap. The shadow of the paw follows Seven, so he leads it onto the trap. Then the trap shuts, the mouse squeaks, shakes its paw and pulls the trap away, and a wave sets off all that is left. This gives 20 grains. If Seven does not do it, the mouse cannot resist the cheese at its sixth stroke: 8 grains.
- **Fair:** a trap under Seven clicks and gets pink, and it snaps 0.3 seconds later. It bites only a Seven who stays. A bait that comes down is slower than one that flies up, and a stone breaks it. The shadow of the paw stops at a pink mark for 0.7 to 1 second before the paw slams. Nothing can stop the level: the floor runs on.
- **The house crickets** (_Acheta domesticus_) live in warm cellars and bakeries and eat crumbs. They march in lines, as pins for the baits. Then each second one hops to a trap and nibbles at the cheese until the bar catches it. The others hop at Seven.

**Candlelight.** An iron wheel with six candles turns slowly in the dark vault. The candles are the only light.

- **The rule:** a stone that flies through a flame takes fire, and it lights each dead wick behind it. The wheel turns, so that each flame comes by under each dead candle. A pale blue star over a dead wick shows the moment.
- **What puts the candles out:** a hawkmoth fans a flame out in 1.9 seconds. A draft from a crack in the wall needs 1.1 seconds. Seven shields the flames with his body: he feels no push and no harm. A drop of water puts out a candle at once, and it hurts Seven. Stones break it in the air.
- **The dark:** with fewer flames, the floor gets darker (0.5 to 0.8), and more eyes look out of it. It never hides Seven, a shot or a warning. With no flame, jaws of shadow close around Seven for 1.5 seconds and bite: one spot. Then one candle burns again.
- **The curve:** only moths; the drafts; the drops; all together. Then a great gust leaves one candle, the wheel turns nearly twice as fast, and the player has 12 seconds to light the others. At the end, all flames stand high and burn the moths that are left.
- **The pollen:** a moth gives 2 grains. After each wave, each burning candle gives 1, at the end 2. All six at the end give 8 more.
- **Biology:** the death's-head hawkmoth (_Acherontia atropos_) has the picture of a skull on its back. It flies to light, and it squeaks when something disturbs it.

**Balance** (10 games of the bot with each gun, 2026-12-14; the bot won all games).

| Gun of the bot, the mousetraps                 | Grains | Longest chain | Spots left of 7 |
| ---------------------------------------------- | ------ | ------------- | --------------- |
| Fire power 6, double barrel, chili pierce, fan | 76     | 175           | 5.9             |
| The same with the crank                        | 74     | 170           | 5.3             |
| Fire power 6, long barrel, resin split         | 72     | 195           | 6.0             |
| Fire power 4, double barrel, pierce 1          | 71     | 190           | 6.0             |
| Fire power 6, no other parts                   | 72     | 166           | 5.7             |

| Gun of the bot, the candles               | Grains | Spots left |
| ----------------------------------------- | ------ | ---------- |
| Fire power 6, double barrel, chili pierce | 70     | 6.2        |
| Fire power 6, long barrel, resin split    | 71     | 6.2        |
| Fire power 4, double barrel, pierce 1     | 54     | 4.3        |
| Fire power 6, no other parts              | 37     | 2.3        |

**Fewer traps in 103.0** (the user, 2026-12-24: "da sind viel zu viele"). The level has 122 traps, before 287. The carpet has 34, before 100. The links give more pollen now, so the pollen stays the same. The bot won 20 of 20 games with two guns of level 5: 72 to 74 grains, a longest chain of 51 to 58, 5.5 of 7 spots left. The table above is from before.

A player who does nothing loses after 13 to 15 seconds (traps) and 39 seconds (candles). With only the fire key, he loses after 22 to 24 seconds (traps) and about 48 seconds (candles), with about 10 grains. The mousetraps take 60 seconds. With fire power 3 and no parts, the bot loses the candles: the moths live too long.

**First tries that failed:**

- The mousetraps as a puzzle (see above): a chain reaction is fun to start, but not to look at seven times.
- Many bulbs on the running floor looked like traps. Now they hang far apart.
- The giant trap lay in the field from the start of the finale. The bot and a fast player ended the level with the first stroke. Now it falls after two strokes.
- The first long chains took all the pollen of the level. Now it opens evenly with the way of the level.
- A dashed pink ring showed the places of the drops. It looked technical. Now it is a painted wave (`render/landing-mark.ts`).

**The work for the computer:** each level paints its pictures one time, when it first shows. Two batches of sprites draw all of them. In 70 seconds of each level, no frame took longer than 28 ms (window of 1600 x 960).

**Files.** `content/mousetraps.ts`, `content/candles.ts`, `sim/mousetraps.ts` (the course), `sim/traps.ts` (one trap), `sim/trap-hits.ts`, `sim/trap-chain.ts`, `sim/trap-ways.ts`, `sim/mouse-paw.ts`, `sim/crickets.ts`, `sim/candles.ts`, `sim/bot-cellar.ts`, `models/cricket.ts`, `models/hawkmoth.ts`, `render/mousetraps-view.ts`, `render/trap-painter.ts`, `render/mouse-paw-view.ts`, `render/paw-painter.ts`, `render/candles-view.ts`, `render/candle-painter.ts`, `render/cellar-hazard-effects.ts`. To play them: `?hazard=mousetraps&scene=cellar&form=pantry` and `?hazard=candles&scene=cellar&form=vault`, then "Free play" and "Fight". Their events play sounds of other things at the moment.

### The Venus flytraps, the tool of chapter 6 (Claude's choice, 2026-12-21)

The lamps are the tool of the cellar. The Venus flytraps are the tool of the greenhouse: a thing that helps the player when he uses it well. Each flytrap stands in a clay pot at a side edge. Its head reaches into the field on a short stalk.

- **The rule:** a stone on the open head (a circle of 44 units) makes the trap snap. The lobes shut in 0.15 seconds. Then the trap catches each enemy in its jaws (a circle of 112 units). An enemy of at most 60 hit points of its kind dies: its loot falls, and it is a kill of the player. A tougher enemy loses 45 % of the hit points of its kind. A boss and the parts of a boss are safe. The enemy shots and the drops in the jaws are gone. The toughness of the level does not change what the trap does.
- **Never against Seven:** a trap that a stone sets off never hurts Seven. Only the hungry traps of "Feeding Time" can bite him (see there).
- **The time:** the trap stays shut for 6 seconds. A caught enemy wriggles in it for the first 1.6 seconds (lumps under the lobes), then the trap digests and breathes slowly. Then it opens in 1.3 seconds. When it is open, the nectar on its lobes shines again: the trap is ready. A stone on a trap that is shut or opens bounces off.
- **Other weapons:** a seed of the dandelion and a champagne cork set it off as a stone does. The burst of a special weapon near the head and the beam of the burning glass on the head set it off too.
- **The bend:** an open head bends toward the nearest enemy within 120 units of its jaws, at most 26 units. The player sees which trap has prey.
- **The places:** in the six forms of the greenhouse with waves, the traps come with the floor (27.3 units per second), one after the other, at eight lanes with other stalks and slants. Each form starts at another lane. The next trap comes 300 units behind the last one (250 on the bench of the carnivorous plants, 280 in the palm house, 320 in the orchid house). Thus 3 to 4 traps are in the field. The glass dome of the mantis and each boss fight have none.
- **The look:** from above, two lobes in a soft green, red inside, with long pale cilia at their edges and a groove in the middle. A short stalk comes from a clay pot with moss. The lobes shut in five pictures, with squash and stretch after the snap, and green and red flecks fly. Shut, the teeth lock as a short fringe over the seam. The colors are dull: no glint, nothing bright. Two batches of sprites draw all traps, from one sheet that the game paints one time.
- **The bot** shoots an open trap over it when at least two enemies are in its jaws (a tough enemy counts as two), else the enemies.
- **Files:** `content/flytraps.ts`, `sim/flytraps.ts`, `sim/state-flytraps.ts`, `sim/bot-flytraps.ts`, `render/flytraps-view.ts`, `render/flytrap-painter.ts`. To see them in the free play: `?scene=greenhouse&form=potting` (or another form). The sounds are stand-ins of other things (`stagSnap`, `budOpen`, `plantKnock`): the wished sounds are in `sound-library/ch6-flytraps.tsv`.

### Feeding Time, a hazard of chapter 6 (Claude's choice, 2026-12-21)

"Feeding Time" ("Fütterungszeit", hazard `feeding`, form `carnivores`) is on the bog bench of the carnivorous plants. Six big hungry flytraps stand at the edges: two at the left, two at the right, two at the top. The lower middle of the field stays free: there Seven rests.

- **The rule:** swarms of small fliers come one after the other. Seven feeds them to the traps: he leads a swarm near a trap and shoots the trap. A big trap lunges up to 120 units to the middle of its prey, and its jaws have 140 units. A sign at the top right counts the fed enemies: "14/70". At 70, it is golden.
- **The swarms:** 12 swarms, by turns a cloud of fruit flies (22 to 34) and a group of house flies (5 to 8), at 1 to 70 seconds. A swarm comes at its time only when no enemy of its kind is left in the field. The fruit flies and the house flies are stand-ins: the whiteflies and the fungus gnats of chapter 6 take their places later. Change only `FEEDING_KINDS` and `swarmWave()` in `content/feeding.ts`.
- **The hungry traps:** a trap that caught nothing for some time gets impatient. Its patience is 16 to 21 seconds at first, then 11 seconds, and 6.5 seconds at the end of the level. A trap near its patience trembles a little. Then it warns for 1.05 seconds: it pulls its head back and trembles hard, its head gets pink, and a painted mark shows where it bites. The mark is on Seven if he is within 300 units of the head, else in front of the trap. Then it bites there by itself. Only this bite can hurt Seven: one spot, if he is in the inner part of its jaws. A bite that caught nothing keeps the trap shut for only 3 seconds. A trap that caught something is not hungry.
- **The goal:** at 70 fed enemies, the traps are full. They bite no more, a shower of 30 grains comes out of them, and no more swarms come. The level ends when the last enemy is gone. Without the goal, it ends after the last swarm.
- **The pollen:** 100 grains, as in the other hazards of chapter 5. The kills share 70 grains. They open with the swarms that came, so that the first swarm cannot take all of them. The shower of the goal gives the other 30.
- **The hints:** "Feeding time! Lead the swarms to a flytrap, then shoot it!" at the start, "A hungry trap bites by itself: get away from the mark!" at the first warning, and "All traps are fed!" at the goal.
- **The bot** waits under the ready trap that is nearest to the middle of the swarm, and holds its fire while no enemy is nearer than 170 units. It shoots the trap when the prey is in its jaws. It keeps out of the mark of a warning trap.
- **Balance** (the gun at the end of chapter 5: fire power 6, the third steps of the stone, the barrel and the drum, the chili 3, the fan 2; the fruit flies 3 times and the house flies 2.3 times as tough, 1.1 times the values of chapter 5). The bot won 4 of 4 games in 60 to 119 seconds. It fed 40 to 82 enemies and kept 6 to 7 of 7 spots. 70 to 100 grains fell, and the bot collected 25 to 59 of them (it does not chase the pollen). The hungry traps bit 7 to 35 times, and the bot lost at most one spot. A player who does nothing loses after about 24 seconds. A player who only stands and fires loses after about 34 seconds: he shoots the swarms, but the traps stay hungry. The test is `sim/play-feeding.test.ts`.
- **Files:** `content/feeding.ts`, `sim/feeding.ts`, `sim/feeding-pollen.ts`, and the files of the flytraps. To play it: `?hazard=feeding&scene=greenhouse&form=carnivores`, then "Free play" and "Fight". The campaign does not have the level yet.

### The two hazards of the greenhouse (built on 2026-12-21)

"Pest Control" ("Schädlingsbekämpfung", hazard `poison`, form `tomatoes`) and "Midday Heat" ("Mittagshitze", hazard `heat`, form `cacti`) are two hazard levels for chapter 6. Claude's choice, 2026-12-21: the user asked for the first and the second hazard of the chapter and was not there. Each level takes about 75 seconds and has about 100 grains. The levels are not in the campaign yet: `?hazard=poison&scene=greenhouse&form=tomatoes` and `?hazard=heat&scene=greenhouse&form=cacti`, then "Free play" and "Fight".

Both levels have no enemy of their own. Their state is in `state.attacks` (`sprayer` and `sun`, in `sim/greenhouse-hazards-state.ts`), and `greenhousePlay()` runs them in each tick. Known enemies come as **guests** (`content/guests.ts`, `sim/guests.ts`): small waves at fixed times. A wave waits while an enemy of one of its kinds lives. A guest drops no share of its own. The hazard pays its share, and two times its share if the hazard killed it. The grains of a kill by the hazard fly to Seven: he cannot fetch them out of a cloud or a burning spot.

#### Pest Control

Seven is the pest control ("Du bist der Kammerjäger"). The first version (2026-12-21) had the gardener as the one who sprayed: his clouds hurt Seven too, and Seven led the pests into them. The user, 2026-12-26: "no fun at all. We can use gas, but rework the whole level." Now the gas is the joy, not the danger.

- **The sprayer:** in this level, Seven has only the gas (`takeSprayer()`). His special weapon stays. His "Kernspucker" does not matter here: the level is the same for all ways.
- **The chain:** the gas makes a pest sick: it turns green, and bubbles rise out of it. After about 0.34 seconds, it bursts, and each pest in 86 units gets sick too. Thus one puff can take a whole crowd, if the crowd is close together: wait until a formation is dense. A counter ("×60") follows the chain. From the 6th pest of a chain on, each one gives two times its share. From 25 pests on, the chain gets its words, from 60 on greater ones ("Epidemie!").
- **The cans:** 10 cans of gas float down, with a green shine. The gas, a burst or another can sets one off: all pests in 270 units get sick, and the enemy shots there are gone.
- **The crowds:** ten crowds with 516 pests: aphids, ants, fruit flies, leafcutter ants, mosquitoes, fire ants, and a last block of 84 ants. The clock of the level runs 3 times as fast while no pest lives: there is no waiting.
- **The danger:** the shots and the dives of the pests, and an empty tank in the middle of a crowd.
- **The balance:** the bot wins in 64 to 68 seconds with 0 to 3 hits and 88 to 94 of 100 grains. Its longest chains have 140 to 330 pests. A player who does nothing loses after 28 seconds.

#### Midday Heat

Drops of water on the glass roof of the cactus house focus the sun into spots on the floor.

- **A drop:** a small clear lens with a glint, 150 units over its spot, so that the player sees it above the spot. It sticks for 0.9 to 2 seconds, then it slides down 90 to 160 units, and its spot wanders with it. It leaves a faint wet trail.
- **The steps:** the drop forms (0.8 s, no light), its spot gets warm (2 s, pale and large), hot (1.5 s, smaller, with a pink ring that pulses faster and the first smoke), and then it burns (an orange core, smoke and embers). Only the light of a spot glows: the floor does not. From the noon at second 47, each step takes 0.6 times as long.
- **The danger:** a burning spot sets the enemies in it on fire (24 damage, each 0.4 seconds). Seven in a burning spot smokes, and after 0.32 seconds it burns him (one spot). A guest that dies while the sun burns it gives two times its share.
- **The answer:** Seven shoots the drop on the roof. A drop has 100 hit points: a few stones burst it. A drop that bursts gives a grain, and its spot goes out at once. The special weapons and the beam burst drops too.
- **The guests:** the enemies of the cactus house come in waves (`HEAT_GUESTS`: ants, fire ants, hover flies, and the mealybugs with the ants that carry them; 2026-12-22: the mealybugs took the place of the carpenter ants). When the last drop and the last guest are gone, a cloud covers the sun, and the end gives 6 grains.

**Balance** (2026-12-21; the column of Pest Control is about its first version). The gear of the start of chapter 6: fire power 6, double barrel, chili pierce stones, the refill drum (all third steps), the fan (second step). The enemies are 1.1 times as tough as in chapter 5 (chapter 6 has no own values yet).

| Player, seeds 1 to 3 | Pest Control                                      | Midday Heat                                  |
| -------------------- | ------------------------------------------------- | -------------------------------------------- |
| The bot              | Won in 72 to 80 s, 0 to 1 spot lost, 65–71 grains | Won in 74 s, 0 to 2 spots lost, 60–65 grains |
| Does nothing         | Lost after 50 s, 43 grains                        | Lost after 59 s, 15 grains                   |
| Only fires           | Lost after 53 s                                   | Lost after 110 s                             |

The bot burst 37 or 38 of the 38 drops. The poison killed 83 to 99 pests. The bot dodges much better than a person, so for a person both levels are harder than for the bot. With the new guests (2026-12-22, 12 games, the tougher enemies of chapter 6), the bot lost 2.4 spots in Pest Control and 1.7 in Midday Heat.

**First tries that failed:**

- (The first version of Pest Control) The clouds killed the pests while they flew. A player who did nothing got most of the pollen. Now only a cloud that rests kills, and most sprays come from the sides, low through the field.
- The heat was too safe: the spots were small and slow. Now they are larger, they slide faster and farther, and they burn Seven sooner.
- (The first version of Pest Control) A long stripe on the floor showed the way of a spray. It looked like a wooden stick. Now a row of soft dots shows it.
- The burning core was white and too bright. Now it is pale amber, and the warning ring has soft edges.

**The work for the computer:** each level paints its pictures one time, when it first shows. The pest control has three batches of sprites, the heat four (one of them adds light).

**Files.** `content/guests.ts`, `content/poison.ts`, `content/heat.ts`, `sim/guests.ts`, `sim/poison.ts`, `sim/heat.ts`, `sim/greenhouse-hazards.ts`, `sim/greenhouse-hazards-state.ts`, `sim/bot-greenhouse.ts`, `render/greenhouse-hazards-view.ts`, `render/poison-view.ts`, `render/poison-painter.ts`, `render/heat-view.ts`, `render/heat-painter.ts`, and the map signs `ui/poison-sign.tsx` and `ui/heat-sign.tsx`. The events play takes of other sounds at the moment. The wished new sounds are in `sound-library/ch6-hazards.tsv`.

### The ripe sunflower heads, the tool of chapter 7 (Claude's choice, 2026-12-22)

The Venus flytraps are the tool of the greenhouse. The ripe sunflower heads are the tool of the sunflower field: a heavy head leans over a side edge into the field on its bent stalk. Three or four of them are in the field at a time. They move down with the plants.

- **The fan:** a stone that hits a ripe head shakes it. It nods for 0.1 seconds, then it throws 11 striped seeds in a fan of 72 degrees. The fan points into the field and turns a little (29 degrees at most) toward the nearest crowd. A burst of a special weapon near the head does the same.
- **The damage:** each seed does the damage of 1.8 stones of the plain barrel at the fire power of Seven, and it flies through one enemy. A kill of a seed is a kill of the player. A boss takes only 30 % of it: a whole fan is worth about 6 stones, if all seeds hit.
- **The seeds never hurt Seven.** They are large drops with a point, dark with cream stripes, and they leave a pale trail. No shot of an enemy looks like this.
- **Ripe again:** an empty head gets ripe in 8 seconds. Empty, its disc is pale, with open cells. It fills in three steps: empty, half full, ripe. Ripe, it is dark and full of striped seeds, with a warm orange light around it, and a soft pop shows the moment.
- **The places:** `SUNFLOWER_SEEDHEADS` in `src/content/seedheads.ts` gives each form its own order and distance. The `sunset` arena has none: it is free for the boss. The `gale` has none: Seven flies to the right there, and a head would stand in his way. Boss fights and hazard levels have none, unless the wave brings its own `seedheads`.
- **The bot** shoots at a ripe head when at least 4 enemies are in its fan (`bot-seedheads.ts`). In a test with two games for each wave, the heads made the hover flies faster (6.6 to 4.9 seconds) and the carpenter ants much faster (14 to about 5.5 seconds). With ants and fire ants, the bot was a little slower (7.0 to about 7.3, and about 7.6 to 9 seconds): it loses time on the way to a head. Thus the heads help most against many or tough enemies.
- **The code:** the numbers are in `src/content/seedheads.ts`, the logic is in `src/sim/seedheads.ts`, the picture is in `src/render/seedheads-view.ts` and `seedhead-painter.ts`.
- **In the forest of chapter 2**, the heads are the clocks of giant dandelions (`SeedheadLook`; the user, 2026-12-23): the same rules, half as many heads, white parachutes for the seeds and soft sounds. Their pictures are in `src/render/dandelion-head-painter.ts`.
- **To see it:** `?scene=sunflowers&form=edge`, then the free play.

### The hanging cocoons, the tool of chapter 8 (Claude's choice, 2026-12-23)

The great spider keeps her prey in the cave. Her cocoons hang on silk at the side edges and come with the ground: 4 or 5 are in the field at a time. **Each cocoon shows what is in it: the player looks first, then he shoots.** Some stones open a cocoon.

- **A warm light that breathes:** a caught firefly. It says thanks with a small loop and flies into the densest crowd. There it bursts in green sparks. They hurt only enemies, as much as 7 stones, and a boss takes 0.3 of it. With no enemy in the field, it waits around Seven.
- **Dark legs that kick:** six spiderlings. They hunt Seven for 8 seconds, then they flee. They give no pollen, and they do not hold the end of a wave.
- **A fat shape that turns slowly (rare):** the larva of a ladybug. It leaves 6 grains of pollen and crawls home. In a level, these grains are a part of the fixed sum.
- **The places:** `CAVE_COCOONS` in `src/content/hanging-cocoons.ts` has a plan for each form of the cave with waves. At the mouth, most cocoons hold a firefly. In the larder, half of them hold spiderlings. The arenas and the hazards have none. A wave can bring its own plan (`cocoons`), or `NO_COCOONS`.
- **The colors:** the silk is a dull grey-green, because cream is the color of the stones of Seven. The light is apricot, and the sparks are green, because gold is the color of the pollen.
- **The names in the code:** `src/sim/cocoons.ts` has the cocoons of the silk bomb. Thus the files of this tool are called `hanging-cocoons`.
- The bot opens a cocoon with a firefly when 4 or more enemies are in the field (`src/sim/bot-hanging-cocoons.ts`).

### The chestnut husks, the tool of chapter 9 (Claude's choice, 2026-12-23)

Green, spiny chestnut husks hang into the field on twigs from the side edges. They come with the ground. The numbers are in `HUSK` and `CHESTNUT` in `src/content/husks.ts`. The sim is in `src/sim/husks.ts`, the picture in `src/render/husks-view.ts` and `husk-painter.ts`.

- **The cracks:** 4 stones make the first crack, 8 the second one: the brown nut shines in them. The 12th stone opens the husk. A burst of a special weapon opens it at once.
- **The pinball:** a shiny chestnut shoots out at the nearest enemy. It bounces from enemy to enemy and off the edges, 15 times. For the first 3.4 seconds, the bottom edge is closed too. Each knock does 10 times the damage of a plain stone: one knock kills a bee (a boss takes 22 % of it). It never hurts Seven.
- **The push:** a stone on the chestnut gives it a new push and 2 more bounces, also when it is tired. A tired one is dull. It hurts nobody and rolls out at the bottom.
- **The chestnut man:** the first chestnut of each level has arms and legs of matches, the cap of an acorn as a hat, and two eyes that look in two directions. He flails, turns over at each knock, and waves when he rolls out. He is there to make the player laugh. He works as each other chestnut.
- **Easy to tell apart:** the chestnut is red brown with a soft pale green light. Enemy shots are pink, pollen is golden, the stones of Seven are cream.
- **The places:** the forms with waves have them, each one from another lane (`AUTUMN_HUSKS`). The bosses and the hazards have none, unless their wave brings a plan. A wave with `husks: NO_HUSKS` has none.

### The Pinwheel, a hazard of chapter 7 (Claude's choice, 2026-12-22)

"The Pinwheel" ("Das Windrad") is a hazard level among the wildflowers (the form `wildflowers`). A child left a large toy pinwheel in the field. Seen from above, its four curved sails turn over the field. The wheel is the weapon, and the player drives it.

- **Drive it:** a stone on a sail pushes the wheel around, on the side that the stone hits. A stone near the tip pushes more than one near the hub. The wheel slowly loses its speed.
- **The sails mow:** a sail that moves hits each enemy in its way, with 10 damage when it is slow and 105 at full speed. It hits Seven too, for one spot. A very slow sail (less than 0.55 radians per second) hurts nobody. Seven has a free strip under the sails.
- **The gust:** a fast wheel (from 3.2 radians per second) throws a ring of air each 2.4 seconds. The ring blows the shots of the enemies away.
- **The wind** turns the wheel too, at 12, 29 and 46 seconds. Arrows at the side show it 1.4 seconds before. At 62 seconds, a storm comes with a warning of 2 seconds. It blows for 9 seconds and makes the wheel very fast.
- **The goal:** mow 180 enemies. A sign in the field counts them. The goal gives 16 grains of pollen, the end 6. An enemy that the wheel mows gives two times its pollen. All pollen of the level is 112 grains.
- **The clock** runs four times faster while the field is empty. A good player does not wait for the next crowd.
- **The end:** the wheel gets very fast, comes off its stick and flies away.
- **The crowds** are in one constant, `PINWHEEL_CROWDS` in `src/content/pinwheel.ts`: 12 crowds of ants, hover flies, kamikaze ants, mosquitoes and fire ants. A new kind also goes into `PINWHEEL_KINDS`. The kamikaze crowds are small, because they are the hardest to dodge under the sails.
- **The bot** drives the wheel from one side, and stays under the sails. With the gear of chapter 7, it won each of 3 games in about 61 seconds. It lost 1 or 2 spots, mowed 235 enemies and got 94 to 99 grains. A player who does nothing loses his 7 spots after about 30 seconds.
- **The code:** the logic is in `src/sim/pinwheel.ts`, the picture is in `src/render/pinwheel-view.ts` and `pinwheel-painter.ts`. The sign for the map is `src/ui/pinwheel-sign.tsx`.
- **To see it:** `?scene=sunflowers&form=wildflowers&hazard=pinwheel`, then the free play.

### The Harvester, the first hazard of chapter 7 (Claude's choice, 2026-12-22)

"The Harvester" ("Der Mähdrescher", hazard `harvester`, form `rows`) is a scene of a film: a combine harvester, as large as a house, drives through the sunflower field. It is no boss. To play it: `?campaign=the-harvester`, or `?hazard=harvester&scene=sunflowers&form=rows`, then "Free play" and "Fight". It takes 72 to 103 seconds.

#### Act 1: the flight

- **The start:** the ground shakes. Mice run up past Seven, and the shades of birds fly over him. After 3.2 seconds the reel comes in at the bottom, over the full width.
- **The reel** takes everything that comes into it. At its edge, Seven loses one spot and is safe for a short time. It comes up slowly and stops at a height that leaves him the upper part of the field.
- **The stones:** clods of earth with a field stone come with the ground, each over one of three gears. Seven shoots a clod (420 hit points). Its stone rolls down, runs over the insects in its way, and jams the gear: clank, steam, and the machine falls back with the ground for 2.7 seconds. Then it comes again, faster and higher. With the third stone, the reel breaks.
- **The heads:** from the second round, the reel throws heads of sunflowers. A pink lane warns for 0.85 seconds. A head flies up and falls back, with a soft pink rim. Up to four insects near its way cling to it, and the reel takes them: two times their pollen. A head that Seven shoots bursts, and its seeds hurt the insects near it.
- **The guests** flee up out of the reel, then they go to the places of their kind. In their panic they hurt nobody.

#### Act 2: over the machine

The machine goes on under Seven and stops at four parts. The five fuses are the goal. A sign at the top right shows the three gears, then the five fuses.

| Part          | Fuses | What it does                                                                      | The free place                     |
| ------------- | ----- | --------------------------------------------------------------------------------- | ---------------------------------- |
| The cab       | 1     | The wiper sweeps over a pink sector. The washer sprays in its pauses.             | Under the reach of the wiper       |
| The tank      | 1     | The pipe rattles, then it pours a stream of seeds that follows Seven slowly.      | Beside the stream: he flies around |
| The exhaust   | 2     | Pink lanes warn, then hot smoke shoots down out of two to four of the five pipes. | The lanes of the other pipes       |
| The spreaders | 1     | Two discs throw straw in arms that turn against each other.                       | Between two arms                   |

A special shot bursts at each thing of the machine that Seven can shoot. A fuse has 880 to 2090 hit points. The pauses of a part get shorter (down to 0.55 times) after 6 seconds at it. Eight loose bolts on the machine give a grain each.

#### The end

The last fuse blows. The machine coughs and stands in steam, and the steam chases the last insects away. Seven flies back to the tank, and the seeds fly out of it: 22 grains.

**The enemies** are in one record: `HARVESTER_GUESTS` in `content/harvester.ts` (ants, fire ants, kamikaze ants, carpenter ants and hover flies, and a small river of locusts out of the tank). The flight changes only their place, so each kind that a guest wave can have fits in.

**The pollen:** at most 123 grains. This is more than a player can get, because it counts each guest two times, as if the reel took all of them.

**Balance** (2026-12-22). The gear of the start of chapter 7: fire power 7, and the third steps of the double barrel, the chili pierce stones, the refill drum and the fan. The enemies are as tough as in the campaign. The bot won with each of the seeds 1 to 12, in 72 to 103 seconds. It lost 1 to 6 of 7 spots (3.3 on average). A player who does nothing loses after about 14 seconds. The test is `sim/play-harvester.test.ts`.

**First tries that failed:**

- 30 locusts fled from the reel in its last round. Their river had no room there, and the bot lost all spots in 5 of 12 games. Now 14 of them come out of the tank.
- The guests came up from below and hit Seven without a warning. Now an insect that flees hurts nobody.
- The reel took no insect: they flew too high for it. Now the thrown heads bring them down.
- The stream of seeds turned too fast: nobody could fly around it. Now it turns at 0.5 radians per second.
- The mark of the wiper was a large bright pink area. Now only its edge is bright.
- The steam looked like gray balls, and the thrown heads looked like the flowers of the ground. Now the steam has many small lumps, and the heads have a pink rim.

**The work for the computer:** the game paints the machine one time, when the level first shows: the stubble, the body, the header, the glass, the pipe, the wiper and its mark are single pictures. Two sheets hold all small parts. Six batches of sprites draw the bars of the reel, the plants, the moving parts, the heads and the air.

**Files.** `content/harvester.ts`, `sim/harvester.ts` (the acts), `sim/harvester-flight.ts`, `sim/harvester-parts.ts`, `sim/harvester-hits.ts`, `sim/harvester-places.ts`, `sim/state-harvester.ts`, `sim/bot-harvester.ts`, `render/harvester-view.ts`, `render/harvester-air.ts`, `render/harvester-effects.ts`, `render/harvester-painter.ts`, `render/harvester-things.ts`, `render/harvester-kit.ts`, and the map sign `ui/harvester-sign.tsx`. The prompts of its sounds are in `sound-library/ch7-harvester.tsv`.

### The praying mantis, the boss of chapter 6 (Claude's choice, 2026-12-21)

**The animal.** A praying mantis (Mantis religiosa) is a hunter that waits. She is green and thin and looks as one more stem among the stems. She is the only insect that turns her head to look over her shoulder. Her strike with her two spiny forelegs is one of the fastest moves in the animal world. Before it she holds her forelegs folded, as hands in prayer. On the inner side of each foreleg is a black spot with a white middle: the sign of her kind. When a mantis is in danger, she rears up, spreads her wings and rattles them. A female lays her eggs in a ball of foam (an ootheca) on a stem. It gets hard, and many tiny nymphs come out of it at once. After a hunt she cleans her forelegs with her mouth. All parts of the fight come from this.

**The idea.** A duel. She never holds Seven (the rule of the user): a strike costs a spot, and he flies on. The fight is about the moment: her lane shows, Seven leaves it, and then her arms lie out on the leaves and she is open.

**Her arena** is the crown of a large plant under the glass dome (the form "dome" of the greenhouse). Seven stems come from a root over the top of the field (`render/mantis-marks-view.ts`). She sits on them, her head down. Two large leaves at the sides are her places for a strike across the field.

**Her entrance.** She sits on the middle stem as one more stem, and the crown comes with the ground. Then her head turns to Seven, slowly. She unfolds from the stem and cries out. Nothing hurts her until her cry ends.

**The damage** (`mantisFactor()` in `sim/mantis.ts`):

| What the hit finds                                                     | Part of the damage |
| ---------------------------------------------------------------------- | ------------------ |
| She prays on her stem: her folded forelegs cover her, the stones spark | 30 %               |
| She walks to a stem                                                    | 75 %               |
| Her arms are open: her warning and her strike, and while she lays eggs | 100 %              |
| Her display: she rears up with open wings                              | 125 %              |
| Her groom                                                              | 150 %              |
| Her weak moment: after a strike her arms lie out for about 1 s         | 160 %              |
| High in a leap                                                         | 50 %               |

**Her attacks.**

| Attack  | Warning                                                                                                                              | Danger                                                                                           | The way out, and what it gives                                                |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Strike  | Her arms open wide. A lane shows: a soft shadow and two pink lines. It follows Seven. 0.22 s before the strike it flashes and stays. | Her arms shoot out along the lane, and her body lunges after them, at most to the line y = -200. | Leave the lane after the flash. Then her arms lie out: her weak moment.       |
| Double  | As the strike.                                                                                                                       | One strike, then she leaps to the large leaf on the other side and strikes across the field.     | Two times the way out of a strike.                                            |
| Display | She rears up and opens her wings with the two eye spots.                                                                             | 2 or 3 volleys: a fan of 5 or 6 shots from each eye spot.                                        | Seven is always in the middle between two shots of each fan. She takes 125 %. |
| Eggs    | She bends her back part and lays an egg case behind her, on her stem.                                                                | After 4.8 s it trembles and hatches 6 to 8 nymphs that hop at Seven. Then they run on.           | Break it before (420 hit points). At most two at a time.                      |
| Groom   | She lifts one foreleg to her mouth.                                                                                                  | Nothing.                                                                                         | A gift: 150 % for 1.25 to 1.9 s.                                              |
| Frenzy  | Her madness (phase 5).                                                                                                               | 4 strikes in a row, each after a leap to a new place around Seven, never under him.              | The same way out each time. In the air her body does not hurt.                |

After each strike she walks to the stem over Seven, never to the same one again. In phase 5 she leaps there.

**Her phases** (at 80, 60, 40 and 20 % of her hit points, each with her cry of rage):

1. The hunter. Strike, strike, groom.
2. The threat. Her display comes.
3. The mother. Her egg cases and the double strike come.
4. Faster, with two double strikes.
5. Her madness. The frenzy, and each fan of her display is a ring of shots with three gaps. One gap is at Seven.

Her warning gets shorter in each phase (0.62 to 0.44 s), and so do her waits. At the start of the phases 3 and 5, one drop falls for Seven. She loses the tip of an antenna in phase 4, and the tip of a wing cover in phase 5. From phase 2 on her face is angry and her jaws work.

**Her death.** She rears up with her forelegs wide and shakes, then she tips over on her side, her legs curl in and her wings hang open (`models/mantis.ts`). Then the blast of all bosses.

**Balance** (the bot, 2026-12-21, gear of the start of chapter 6: fire power 6, double barrel step 3, pierce step 3, chili step 3, drum "refill" step 3, fan step 2, magazine 2, 26,000 hit points, times with the entrance): seed 1 won in 112 s, seed 2 in 107 s, with 0 hits on the bot. A player that does nothing dies after about 50 s. The bot (`sim/bot-mantis.ts`) looks 0.48 s ahead, thinks again each 0.24 s, and at once when she does something new. The bot is better than a player: the play test of the user decides if her warning is long enough.

**The work for the computer.** The stems are one painted picture (painted once), seven planes. The lane is four planes. She is one figure.

**Her sounds** are old takes for now (`content/sounds.ts`). The wished new takes are in `sound-library/ch6-mantis.tsv`. **Her music** is the first take of the old centipede piece, which no fight played (`musicBossMantis`).

**Files.** `content/mantis.ts` (numbers), `sim/mantis.ts` (entrance, attacks, phases), `sim/mantis-lanes.ts` (her body and her lanes), `sim/mantis-brood.ts` (egg cases and nymphs), `sim/bot-mantis.ts`, `models/mantis.ts`, `models/ootheca.ts`, `models/mantisnymph.ts`, `render/mantis-marks-view.ts`. To play it: `?boss=mantis&scene=greenhouse&form=dome`.

### The Black Biker, the second mini boss of chapter 7 (Claude's choice, 2026-12-22)

**The animal.** The violet carpenter bee (_Xylocopa violacea_) is the largest bee of the land. It is deep black, and its
wings have a dull violet shine. It hums very low. It gnaws round holes and long passages into dry, old wood, and the
sawdust falls out of the hole. The idea of the rocker comes from the task of the main session.

**The idea of the fight.** It flies as a heavy motorbike. It does not hang at the top edge: it races through the whole
field. The player reads the dust on the ground, goes to the inside of the curve and hits its side.

**The figure** (`models/blackbiker.ts`, `render/blackbiker-painter.ts`). It is seen from above. Painted pictures lie on its
round body: the fur of its back with a harness of leather, studs and a pale skull, the black lacquer of its abdomen, and a
bald forehead of steel. It has two exhaust pipes, antennas as handlebars, a scar over one eye, heavy lids and always a red
iris. It leans into the curves, and one leg slides over the ground. The first version had plain balls with hard white
shines and wide round eyes. It looked surprised, not dangerous.

**Its entrance.** The post of an old fence comes with the ground. The shadow of the biker races over the field two times,
with dust behind it. Then it races in, brakes with a skid mark, turns its head to Seven, revs up and cries. A new try has
one shadow.

**Its attacks.** An attack never comes two times in a row. All splinters have the pink rim of the shots.

| Attack  | Phase   | Warning                                                         | Danger                                                                                  | The way out                                                          |
| ------- | ------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Race    | 1, 2, 3 | It revs up for about 1 s. Dust and pink dots show its road.     | It races along the road. In the curves, splinters fly to the outside.                   | Go to the inside of a curve. In phase 3, two roads show at one time. |
| Burnout | 1, 2, 3 | It flies to the middle and revs up for 0.75 s.                  | It turns around itself. 2 wings (phase 3: also the exhaust) throw gusts of splinters.   | Turn with the gap. From phase 2 it stops after half and turns back.  |
| Ram     | 1, 2, 3 | A line follows Seven for 1.15 s. It is fixed for the last 0.36. | It races along the line to the edge. From phase 2, splinters fly to both sides.         | Leave the line, or stand behind the post. In phase 3, two rams.      |
| Drill   | 1, 2, 3 | Sawdust falls out of the right hole for 0.55 to 0.75 s.         | It looks out and spits a fan of splinters. Two other holes shoot out plugs of wood.     | Shoot its head: 1.3 times the damage. Or shoot the post to pieces.   |
| Gang    | 2, 3    | It whistles, then dust shows the road of the V.                 | 3 or 4 small bees ride behind it, circle Seven as a wheel with a gap, shoot, then dart. | Shoot a bee: the gap is larger. A line shows each dart.              |

The roads (`sim/blackbiker-roads.ts`) are a hairpin around Seven, a lap, an eight and a snake. In phase 3, its exhaust burns:
sparks lie on its road for 0.95 s and hurt.

**Its weak moments.** Its forehead takes only a quarter of the damage while it races or rams.

- Enough hits on its side in one race: it slips, skids and lies dizzy for 2.2 s.
- The post stops its ram: it lies dizzy for 2.8 s. Two such crashes break the post.
- The post breaks while the biker is in the wood: it falls out and lies dizzy for 2.4 s.

It takes 1.8 times the damage while it lies there. The post also stops the stones of Seven. When it is broken, the cry of
the next phase shakes a new post off the fence, to the other side of the field.

**Its death.** It loses its hold, spins faster and faster, and bursts in the big blast of a boss.

**The balance.** It has 17000 hit points. With the gear at the end of chapter 6 (fire power 7, magazine 5, all third
steps), the bot won six of six games in 85 to 105 seconds. A player who does nothing dies after about 40 seconds.

**The sounds:** the prompts are in `sound-library/ch7-biker.tsv`.
Free play: `?boss=blackbiker&scene=sunflowers&form=wildflowers`.

### The Drillmaster, the first mini boss of chapter 9 (Claude's choice, 2026-12-23)

A giant wood wasp (`drillmaster`, "Der Bohrmeister", `src/content/drillmaster.ts`, `src/sim/drillmaster.ts`). A giant wood wasp does not sting: the long tool at its tail is a drill, and with it, it goes deep into solid wood and lays its eggs. He is the old, stubborn foreman of the wood pile. He drills through the arena itself, and each hole stays. He has 6,800 hit points and three phases. The fight is in the free play and at `?boss=drillmaster&scene=autumn&form=woodpile`. He is the first mini boss of chapter 9.

- **Look:** a long tube in black and dull ocher, half a nutshell as a helmet, a red pencil behind one antenna, heavy brows, smoky amber wings and a drill at his tail that turns. No bright gold: that is pollen.
- **Arena:** a deck of six great logs, part of his fight (`drillmaster-marks-view.ts`), not of the scene. It comes with the ground. There are seven places for holes, all in the upper half: thus Seven can shoot into each one. When there are too many holes, resin closes the oldest one.
- **Entrance:** the tip of his drill comes out of the wood and cuts a round lid. He climbs out, shakes the dust off, sees Seven and roars. A new try has a short entrance.
- **The bore:** he drills himself in and vanishes. The tip cuts through the bark and hunts Seven, and splinters fly to both sides. Old holes squirt resin. The bark bulges, then he bursts out of another place with a ring of splinters.
- **The jam:** while he is in the wood and his drill turns, the open holes glow. 580 damage of stones into them jams the drill. He sticks in that hole for 2.9 seconds, and each hit counts more. Thus the player has a choice: get away from the tip, or attack through his holes.
- **The saw:** he saws from side to side, and a curtain of splinters falls. It has gaps.
- **Phase 2:** he throws round cores that roll at Seven (stones break them). He cuts a seam across the field: it opens and splinters fly to both sides, but not at the burls. He knocks on the wood, and grubs look out of his holes and spit. A grub covers its hole.
- **Phase 3:** he breaks the pile. Rows of trunks roll through the field. One piece is missing, and one is hollow: stones break it. He drills from hole to hole five times, then his drill is hot and he rests. He dives at Seven three times, and the mark is fixed for the last 0.34 seconds. If the mark is on an open hole, he falls in up to his chest: a long weak moment for a player who lures him there.
- **The bot** (`bot-drillmaster.ts`) shoots into the holes, goes to the gaps and gets out of the mark late. With the full gear of the end of chapter 7, it won all six test games in 87 to 115 seconds and lost two or three of its seven spots in each one. A player who does nothing loses after about 28 seconds.
- **The strength** is set for the toughness 1. Chapter 9 has no `toughness`: these are his real hit points.
- **What changed after the first screenshots:** the orange light covered the holes, so now it is a ring around each one. The light in the gap of the trunks looked like fire, so now it is pale. The trunks were flat and got round ends and a shade. Grubs sat on closed holes, so now they hide when the resin comes.
- **His sounds:** the prompts are in `sound-library/ch9-drill.tsv`. His other sounds are takes of other sounds. **His music** (`musicBossDrill`) is an old take of the Master Builder.

### The Green Knight, the boss of chapter 7 (Claude's choice, 2026-12-22)

**The animal.** A great green bush-cricket (Tettigonia viridissima). Its German name is "Grünes Heupferd": the green hay horse. Its long head looks like the head of a horse. Its two antennae are longer than its body, its hind legs throw it far, and it has a brown stripe on its back. In nature only the males sing, and only the females have the long blade at the tail (they lay eggs with it). This one has both: he is a legend of the field. All parts of the fight come from this.

**The idea.** A tournament. He is the knight and his horse in one: his head wears the helmet of a war horse, his antennae are his lances, his blade is his sword. He is grim, but he is honorable: before each large attack he salutes. The praying mantis waits and strikes from a stem. He is the opposite: open, heavy, fast in a straight line. He uses the whole field and leaves it, and Seven fights him from all sides. He never holds Seven, and nothing moves Seven.

**His arena** is the disc of the largest sunflower in the evening light (the form "sunset").

**His entrance.** The disc comes with the ground. A long shadow falls over it from the evening sun and gets smaller: he lands, folds his wings, turns his head to Seven and salutes with his lances. Then his cry. Nothing hurts him until his cry ends. A new try after a death has a short entrance.

**His armor.** Five plates of old iron with a rim of dull gold: helmet, collar, one on each wing cover, croup. Each hit wears the nearest plate (3000, 2600, 2300, 2300 and 2000 points). A plate cracks two times, then it breaks off with a loud moment, flies away and lies on the disc for a while. It stays off. Under it he is soft and light green. The plates never take a hit away from his body: they only make it smaller.

| What the hit finds                                                            | Part of the damage |
| ----------------------------------------------------------------------------- | ------------------ |
| A plate                                                                       | 50 %               |
| A place without a plate                                                       | 130 %              |
| His back in a ride (behind his collar)                                        | 170 %              |
| He comes back tired after a ride                                              | 150 %              |
| His back while he sings: his wings are up                                     | 140 %              |
| His weak moments: he fell, his sword bounced off, his shield broke, he kneels | 190 %              |
| His sword (it counts for the parry)                                           | 35 %               |
| In a leap                                                                     | 40 %               |

**His attacks.**

| Attack  | Warning                                                                                                                       | Danger                                                                                                                                                 | The way out, and what it gives                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Joust   | His lances sink. A pink lane shows and follows Seven. 0.32 s before the ride it flashes and stays.                            | He rides along the lane and out of the field. He cannot turn. From phase 2 on his feet throw up seeds, and he rides again from the edge where he left. | Leave the lane after the flash. His back is open, and he comes back tired.                                                                |
| Leap    | He ducks and leaps out of the picture. Only his shadow stays, with a faint ring. It hunts Seven and stops: the ring is clear. | He lands after 0.5 s: a shock in the ring, and 1 to 3 rings of seeds with 5 gaps.                                                                      | Leave the ring, then fly through a gap. The disc stays cracked there for 15 s. A crack in his lane catches his foot: he falls, for 2.3 s. |
| Sword   | He leaps over Seven, his tail to him. The full arc shows.                                                                     | The blade swings through the arc: 1 to 3 times.                                                                                                        | Leave the arc. Or stay under the blade and fire: 300 points on it parry the swing, and he staggers for 2 s.                               |
| Song    | He leaps to the middle of the top and lifts his wings.                                                                        | 3 to 5 fences of sound, each with one gate. In phase 4 each second fence comes from a side.                                                            | Fly through the gates. His back is open.                                                                                                  |
| Squires | He points a lance to each side.                                                                                               | 4 young ones leap in, salute as he does, and leap at Seven (150 points each).                                                                          | Shoot them while they salute.                                                                                                             |
| Shield  | He turns it, and a lane shows.                                                                                                | It bounces off the edges 5 times, a little to Seven each time, and comes back.                                                                         | In his hand it stops the stones: fire past it. If it breaks (2600 points) while he stands, he staggers.                                   |
| Tourney | Each ride and each leap has its warning.                                                                                      | 5 rides from all four sides with 2 leaps between them.                                                                                                 | The same ways out, faster. Then he kneels for 2.4 s: he has no breath left. A crack ends the tourney at once.                             |

The trap with the crack is the best thing to do in this fight: the player picks the place of the landing, and then he stands behind it.

**His phases** (at 80, 60, 40 and 20 % of his hit points, each with his cry of rage):

1. The duel. Joust, leap, sword.
2. The song comes, his jousts have two rides, and his feet throw up seeds.
3. The squires come, two leaps in a row, two swings.
4. His collar breaks off, and he takes it as his shield. Three rides in a row. The fences cross.
5. The last tourney. His last plates burst off and one lance is broken. Only the tourney and the sword with three swings.

His warnings get shorter in each phase (the lane 0.85 to 0.46 s, the sword 0.95 to 0.68 s), and so do his waits. At the start of the phases 3 and 5, one drop falls for Seven.

**His death.** He goes down on his knees and salutes Seven one more time. Then the blast of all bosses.

**Balance** (the bot, 2026-12-22, gear of the start of chapter 7: fire power 7, double barrel step 3, pierce step 3, chili step 3, drum "refill" step 3, fan step 3, magazine 5; 26,500 hit points, times with the entrance): the seeds 1 to 4 won in 128, 142, 122 and 133 s, with 1 to 6 hits on the bot. That is 500 hit points more than the praying mantis, who never hit the bot. A player that does nothing loses. The bot (`sim/bot-greenknight.ts`) looks 0.54 s ahead, stays out of each warning, flies under the blade to parry it, and goes round his shield. It does not set the trap with the crack on purpose. The play test of the user is open.

**The work for the computer.** His shadow, his lanes, his arc and his landing are one draw call, all his seeds and fences are one more. His pictures are painted once.

**His sounds:** the prompts are in `sound-library/ch7-knight.tsv`. **His music** (`musicBossKnight`) is an old take of the stag beetle for now.

**Files.** `content/greenknight.ts` (numbers), `sim/greenknight.ts` (entrance, attacks, phases), `sim/greenknight-body.ts`, `sim/greenknight-armor.ts`, `sim/greenknight-weapons.ts` (shots and cracks), `sim/greenknight-court.ts` (squires and shield), `sim/bot-greenknight.ts`, `models/greenknight.ts`, `models/knightsquire.ts`, `models/knightshield.ts`, `render/greenknight-painter.ts`, `render/greenknight-marks-view.ts`, `render/greenknight-effects.ts`. To play it: `?boss=greenknight&scene=sunflowers&form=sunset`.

### The Great Weaver, the boss of chapter 8 (Claude's choice, 2026-12-23)

"Die Große Weberin" (`greatweaver`): a huge, very old orb weaver over a deep shaft. The user's wish for chapter 8: new enemies, an end boss and much creativity. Her idea: **her web is the arena, and it is alive.** All that she does goes through its threads, and the player can cut them.

**Her look.** A dark, hairy back with a pale leaf on it, and in the leaf a mark as an old skull. Eight banded legs, two large red eyes and six small ones, red jaws. Her legs really walk: the sim gives each foot a thread, and a foot steps to the next thread when her body moved away from it (`sim/greatweaver-legs.ts`). The figure bends each leg to its foot. Her pictures are painted once.

**Her web** (`sim/greatweaver-web.ts`, `render/greatweaver-web-view.ts`). 16 spokes and 12 rings of old gray silk with drops of dew. It bows under her weight. Each step, each landing and each cut sends a ripple through it. The web is one mesh and one draw call. The marks are three more.

**The cuts.** The web has 16 panels in two bands. Each panel has a knot, and stones on the knot tear the panel (520 points; a rim shows what is left). A cut panel hangs in rags, and:

- she breaks in there if she runs or lands on it. She hangs for 3 s, does not hurt, and takes 2.1 times the damage. This is her weak moment;
- a pulse of a ring stops at the hole, and a plucked thin thread ends there;
- the panel does not answer her landings.

After 5 s she comes and mends one hole (1.4 times the damage while she does it).

**Her entrance.** The flight stops over an empty web. It hangs still for 0.7 s. Then it trembles, more and more, and red eyes shine deep in the shaft. She climbs up out of it through the threads, sees Seven and cries out. In a new try all this takes about one second.

| Attack  | The warning                                                                 | What comes                                                                                              | What helps                                                    |
| ------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Harp    | A pink wave runs along a thread from the hub to the edge (0.78 to 0.66 s).  | The whole thread strikes. From phase 3 on it throws off pearls of glue. Chords of up to 8 threads.      | Fly between two threads.                                      |
| Ring    | Two pulses run around a ring from both sides. A star shows where they meet. | A star of 10 to 12 pearls.                                                                              | Leave the place, or cut a panel on their way.                 |
| Rush    | She braces, and a lane with the prints of her claws shows.                  | She runs along it past Seven. 1 or 2 times in a row.                                                    | Leave the lane. Stand behind a hole: she breaks in.           |
| Nets    | Her hind legs spin.                                                         | 2 or 3 nets fly in a bow, open on the web and stay for 9 s. They hurt, and they stop the stones.        | Shoot them (520 points), or fly around them.                  |
| Cocoons | The same.                                                                   | Cocoons hang on the web and kick more and more. After 4.6 s, 5 young come out of each one and hunt him. | Shoot the cocoons first (700 points).                         |
| Climb   | She gathers and jumps up to the camera. Her shadow hunts Seven and stops.   | She drops on her shadow, 2 or 3 times. The web answers: the knots shine and throw 3 pearls each.        | Leave the claws of the mark. Cut panels do not answer.        |
| Pour    | She shakes at her hub.                                                      | Her young pour from her back over the web: along the spokes, or in three arms that turn.                | Fly between the rows. Her back is bare then: the full damage. |

She never holds Seven, and she never makes him slow.

**Her phases** (at 80, 60, 40 and 20 % of her hit points, each with her cry of rage at the hub):

1. The harp, the ring and the rush.
2. The nets and the cocoons come. Chords of two and three threads.
3. She climbs. Her threads throw off pearls.
4. Her young ride on her back and take 30 % of the damage, and she pours them over the web.
5. Four panels tear for good, and she mends nothing more. She hunts Seven: four rushes in a row, and then she pants for 1.9 s (1.4 times the damage). All threads of her harp strike in two turns.

At the start of the phases 3 and 5, one drop falls for Seven.

**Her death.** Her legs let go one after the other, and her web tears spoke by spoke. She falls into the shaft, smaller and smaller. Then the hit comes up from the depth: a heavy shake, dust, grit and the shower of pollen. No stain stays: there is no ground.

**Balance** (the bot, 2026-12-23, the gear of the balance of the Green Knight, 12,000 hit points (the campaign has 1.2 times that), times with the entrance of 9 s): the seeds 1 to 6 won in 138 to 166 s, with 2 to 6 spots left and 1 to 3 falls into a hole. A player that does nothing loses. The bot (`sim/bot-greatweaver.ts`) looks ahead, stays out of each warning and cuts panels when she is far away. The play test of the user is open.

**Her sounds:** the prompts are in `sound-library/ch8-weaver.tsv`. Her other sounds are old ones. **Her music** (`musicBossWeaver`) is an old take for now.

**Files.** `content/greatweaver.ts` (numbers), `sim/greatweaver.ts` (entrance, attacks, phases), `sim/greatweaver-web.ts`, `sim/greatweaver-strings.ts` (harp, rings, answers), `sim/greatweaver-body.ts`, `sim/greatweaver-legs.ts`, `sim/greatweaver-prey.ts` (nets, cocoons, young), `sim/bot-greatweaver.ts`, `models/greatweaver.ts`, `models/weaverprey.ts`, `render/greatweaver-painter.ts`, `render/greatweaver-web-view.ts`, `render/greatweaver-marks-view.ts`, `render/greatweaver-effects.ts`. To play it: `?boss=greatweaver&scene=cave&form=lair`.

### The level from the side (Claude's choice, 2026-12-22)

The user's wish: a level in which Seven is at the left and the enemies come from the right. A level says it with `view: "side"` (`content/campaign.ts`). The free play does it with `?view=side`, if all its enemies can come from the side.

**How it works.** The sim does not know the side. Seven still flies at the bottom of a field, and the enemies still come over its top. Only the field has another shape, and the camera turns by 90 degrees.

- **The field** is in the state: `state.field` (`FRONT_FIELD` or `SIDE_FIELD` in `sim/field.ts`). The side field is 900 wide and 1600 high. Its top is at the same height as in a normal level: thus the places that count from the top stay right. Up in the field is right on the screen, and right in the field is down on the screen (`toScreen()`, `fromScreen()`).
- **The waves:** `sideWave()` (`sim/side-view.ts`) fits each wave into the narrow field: fewer columns, more rows, and nearer to Seven. A formation or a way in that has no room there gets a similar one.
- **The controls:** the mouse, the touch, the keys and the gamepad steer on the screen. `turnedInput()` turns the result into the field. The gun, the sight and the special weapons shoot up in the field: thus to the right. A special weapon has its normal reach (the rocket: 520), so Seven must fly near for it.
- **The picture:** `turnTo()` in `render/view.ts` turns the camera. The layers in the places of the screen (the dark, the passage, the weather, the signs of a catch) turn with it. The floor shows the middle 900 of its painting, turned, and it scrolls from the right to the left. The setup and the gallery always show from the front.
- **The light:** the lights turn with the camera, so the figures have their light from the same side of the screen as always. The shadows in a painted floor are part of the painting. The form `gale` is painted for this view. Another scene has its painted light from the top right.
- **The sound:** the place between the ears comes from the place on the screen.
- **The start:** Seven flies in from the left edge in 1.3 seconds. The player can steer at once. For 3.4 seconds, an arrow of blown straw and the line "Off to the right, into the wind!" show the way (`ui/side-sign.tsx`). The camera never turns during the play.
- Boss fights always play from the front.

**The list of the enemies.** Only the kinds in `SIDE_KINDS` (`sim/side-view.ts`) can come from the side: the ants, the fire ants, the carpenter ants, the wood ants, the kamikaze ants, the hover flies, the mosquitoes, the anopheles, the house flies, the damselflies, the wasps with their nests, the hornets and the locusts. A new kind can join when its code obeys these rules:

1. It reads the edges from `state.field`, never from `FIELD`. Its shots also end at these edges.
2. It takes a distance to the sides with `acrossOf()` and a height with `depthOf()`. In a normal level, both give the number back as it is.
3. A block kind gives the `view` of its block to its places and its ways in.
4. It does not assume that Seven is at `y = -350`. From the side, he is near `y = -1000`.
5. A picture of its own (a mark or a sign) that covers the screen or has a text uses `toScreen()`.
6. Put it into `SIDE_KINDS`, and into `WAVE_OF` in `sim/side-view.test.ts`. If its group has a `top`, lower it in `sideWave()`. The test plays the kind on the side field: the bot must win.

A normal level did not change: the same seed gives the same game, tick for tick.

**Files.** `content/field-view.ts`, `sim/field.ts`, `sim/side-view.ts`, `sim/side-entry.ts`, `sim/input.ts`, `render/view.ts`, `render/stage.ts`, `render/background.ts`, `ui/side-sign.tsx`.

### Rolling Bales, a hazard of chapter 7 (Claude's choice, 2026-12-22)

"Rolling Bales" ("Rollende Ballen", hazard `bales`, form `gale`) always plays from the side. A storm rolls round bales of straw over the field, from the right to the left. To play it: `?hazard=bales&scene=sunflowers&form=gale`, then "Free play" and "Fight". In the campaign, it is the level `rolling-bales`.

- **The warning:** lines of dust show the lane of a bale for 1.35 seconds. The two edges of the dust show how wide the bale is.
- **The bales:** a small one (134 wide, 440 hit points, speed 390, 1 grain) and a big one (226 wide, 1350 hit points, speed 310, 2 grains). A bale takes all stones, and it costs Seven one spot. The straw goes round with the bale, and its cracks show how much it is broken.
- **Shooting always helps:** each stone brakes a bale a little, to 40 percent of its speed at most. A stone at one end turns it to the other side: a small bale turns fast, a big one slowly. Enough stones burst it. A special shot bursts at a bale and takes up to 900 hit points.
- **A bale as a weapon:** a bale that rolls to the side (faster than 75) rolls over the enemies in its way. They pay two times their share, and the number of them shows. Four under one bale are a strike. A bale also knocks other bales out of their lanes. A bale that rolls straight goes by under the flying enemies.
- **The riders:** three big bales carry wasps (`BALE_RIDERS`). They fly off one after the other, and all at once, angry, when their bale bursts.
- **The five parts** (about 70 seconds): single bales; the first big ones, with hover flies; walls with a gap, a stair and ants; wasps and mosquitoes; and the storm with walls whose gap changes, and fire ants. Then the wind stops, and the end gives 6 grains. The bar of the level shows the part of the storm that is over.

**Balance** (the gear of the end of chapter 6: fire power 7, the third steps, 7 spots; seeds 1 to 3). The bot won in 70 seconds without a hit. The bales rolled over about 20 enemies, and it got 40 to 45 of the 133 grains. A player who does nothing loses after 22 seconds. A player who only shoots straight wins with 4 to 5 hits. A bot that does not shoot loses after about 40 seconds. The bot dodges better than a person. The test is in `sim/bales.test.ts`.

**First tries that failed:**

- Each bale rolled over the enemies. Then the storm killed all enemies without the player. Now only a bale that he turned does it.
- The special shots flew over the bales. Now they burst at them.

**The work for the computer:** one picture of straw, and one draw call for all bales, their shades and the dust.

**Files.** `content/bales.ts`, `sim/bales.ts`, `sim/bales-state.ts`, `sim/bot-bales.ts`, `render/bales-view.ts`, `render/bale-painter.ts`, `render/bale-effects.ts`, and the map sign `ui/bales-sign.tsx`. The prompts of its sounds are in `sound-library/ch7-sideways.tsv`.

### The Blind Watchman, the first mini boss of chapter 8 (Claude's choice, 2026-12-23)

"Der blinde Wächter" (`watchman`) guards the hall of crystals of the cave (the form `crystals`). Real model: the blind cave beetles _Leptodirus_ and _Anophthalmus_: a swollen body that shines like amber glass, a slim head without eyes, and extremely long legs and feelers. To see him: `?boss=watchman&scene=cave&form=crystals`.

- **His idea: he hears.** Each shot of Seven adds noise, and silence takes it away. He turns to the last loud noise. A thin amber ring around Seven shows how loud Seven is. Arcs of sound run from the noise to his feelers, and his feelers point at it. He never knows where a silent Seven is.
- **The crystals** (`watchcrystal`): three large crystals stand in the arena. They stop all stones. Five or six strong hits in a short time make one ring for 3.6 seconds: then he hears only the crystal. If he runs into a crystal that rings, it breaks into splinters, and he lies on his back for 3 seconds (1.9 times the damage). This is his weak moment. A silent crystal holds: he is dizzy for 1.2 seconds, and it begins to ring. A broken crystal grows again after 7.5 seconds, and at once at the cry of a new phase. Thus the player can always win.
- **Silence is no free safety.** If he hears nothing, he walks through the field and searches with wide sweeps of his feelers. They hurt, and a pink light lies under them. Noise or a crystal calls him out of his search.
- **Phase 1:** he listens and charges, stomps three fans of stones at the noise, and searches.
- **Phase 2:** he stomps for the echo. Rings run over the floor. They do no harm, but where a ring meets Seven, crystals burst out of the floor 0.72 seconds later. Behind a large crystal, the ring has a gap: there he does not find Seven. He charges two times, and stones fly when he brakes and when he gets up.
- **Phase 3:** his rampage. He screams until all crystals ring. Then he runs from one to the next. Each one breaks in another pattern: a ring, close fans with wide lanes, two rings one after the other. The last one throws him on his back for 3.6 seconds.
- **His face has no eyes.** His anger shows in two heavy brow plates in a steep V, in his sickle jaws, and in the empty pits under the plates: a dim red smolders there, and it grows in each phase.
- **His entrance:** he comes with the ground as a boulder of amber, with his legs folded. He hears the wings of Seven, and legs, neck and head shoot out. He taps on a crystal: it rings, and his head follows it at once. This shows the player the rule of the fight before the fight starts. Then he cries, and his name card shows.
- **The feelers of the figure are the feelers of the sim:** both use the same turn and the same bend (`watchmanFeeler()`), so the danger is exactly where the picture is.
- **The doll of bark does not fool him.** This is the rule for all bosses.
- **More danger (second round, 2026-12-23):** in the first version, the bot lost no spot. Now a stump of a broken crystal throws one or two more rings of splinters (a pink ring closes around it first). His legs kick stones while he lies on his back. Each stomp also sends a slow ring of stones. From phase 2 on: he sometimes feints (he starts, stops after a few steps and aims again), but never at a crystal; his feelers close from both sides like scissors; and the echo brings a row of three crystals out of the floor. **The hall answers:** each crystal that a ring of his echo hits throws a few slow splinters. Thus the shade behind a crystal is no free place.
- **The bot** (`bot-watchman.ts`) makes a crystal ring while he listens, and shoots at him on his back. With the gear of the end of chapter 7, it wins six of six games in 99 to 110 seconds, and loses 1 to 4 of 7 spots, 2.2 on average (17,500 hit points). A play test of a person is open.
- **Files:** `content/watchman.ts`, `sim/watchman.ts` with `watchman-ears.ts`, `watchman-attacks.ts`, `watchman-body.ts` and `watch-crystals.ts`, `models/watchman.ts`, `models/watchcrystal.ts`, `render/watchman-painter.ts`, `render/watchman-marks-view.ts` and `render/watchman-effects.ts`.
- **His sounds:** the prompts are in `sound-library/ch8-watchman.tsv`. His music (`musicBossWatchman`) is an old take of the Deathwatch.

### The Count, the second mini boss of chapter 8 (Claude's choice, 2026-12-23)

A lesser horseshoe bat (`count`, `src/content/count.ts`, `src/sim/count.ts`), an old, vain nobleman. He is the first boss that is no arthropod: next to Seven, he is a giant. His wings are his cape. His idea: **he sees with sound**. He has 6,300 hit points (1.35 times that in the campaign) and three phases. The fight is in the free play and at `?boss=count&scene=cave&form=roost`.

- **Look:** grey brown fur with a silver ruff, large ears that turn alone, the horseshoe on his nose, silver brows over a red iris, a gold monocle with a chain, two fangs. Each wing has two parts, an arm and a hand that folds at the wrist. Its back is dusky, its inside is dark wine red. Wrapped, two halves of a closed cape with a high collar take the place of the wings. In phase 3, his wings are torn, and the monocle is gone.
- **Stage:** a bridge of stone at the top, and four pillars of dripstone at the sides. They come with the ground and stay after his death. They are part of the fight (`count-marks-view.ts`), not of the scene.
- **Entrance:** he hangs from the bridge and sleeps in his cape. An ear turns, one eye opens, then the other one. He throws his cape open, bows and cries.
- **The echo:** he breathes in and cries. A pale lilac ring runs through the field. Where it meets Seven, an echo comes back: a pink mark. He dives there. The mark does not follow Seven. From phase 2 on, he cries again after each strike, and his claws throw drops.
- **The herald moths** are friends. They flutter through the field. A moth swallows its part of the ring: behind it is a gap. When Seven hides there, no echo comes back, and the Count is puzzled: a weak moment. A dead moth leaves a cloud of dust. The dust is louder than Seven, so the Count dives into it. He sneezes, loses his way and crashes into a pillar: his great weak moment, with double damage for 3 seconds. Thus the player has a choice: hide behind a moth, or shoot it as a trap. The Count eats a moth that he meets: then its dust is lost.
- **The cape:** closed, nothing hurts him. Then he throws it open from one side to the other, and a wall of drops flies out. After the last sweep, his chest is bare. One sweep in phase 1, two in phase 2, three in phase 3.
- **The swoop:** he leaves the field. His shadow glides over the floor in a curve through the place of Seven, and a pink way stays behind it. Then he comes on the same way.
- **The hunt (phase 2):** four or five fast lunges in a zigzag. The line shows, and it is fixed for the last 0.2 seconds. Then he is out of breath: a weak moment.
- **The colony (phase 2):** he calls his family. A lane shows, then 21 small bats stream through it. In phase 3, a second lane comes from the top.
- **The roof (phase 3):** he flies up to the camera and hangs there, large and out of reach. He listens, his shadow grows on the mark, and he lets go. Two rings of drops fly off. He kneels: a weak moment.
- **His weak moments** are often low in the field, where Seven cannot fly under him. Thus he drags himself up a little.
- **His death:** he wraps himself in his cape one last time and bursts into a cloud of small bats. They fly away.
- **The bot** (`bot-count.ts`) leaves each mark, and shoots the moths while he is wrapped or away. With the gear at the end of chapter 7, it won all five test games in 83 to 100 seconds, with none to two hits.
- **What changed after the first screenshots:** the bridge looked like a log of wood, and the pillars looked like shells of turtles. The ring was a zigzag, as electricity. The raised wings covered his ears. The dust looked like a starfish. The bats of his death were one large smear.
- **Files.** `content/count.ts`, `sim/count*.ts`, `sim/bot-count.ts`, `sim/state-boss-count.ts`, `models/count.ts`, `models/count-wings.ts`, `models/countbat.ts`, `models/countmoth.ts`, `render/count-*.ts`. The prompts of his sounds are in `sound-library/ch8-count.tsv`. His other sounds are takes of other bosses. **His music** (`musicBossCount`) is an old piece for now.

### The Dripstone Organ, a hazard of chapter 8 (Claude's choice, 2026-12-23)

"The Dripstone Organ" ("Die Tropfsteinorgel", hazard `organ`, form `dripstones`) is a level where the cave is the weapon. Seven hollow dripstones lie side by side on the floor, as the pipes of an organ. Their round mouths point up the field.

- **Play a pipe:** a stone in the mouth of a full pipe makes it sound. A column of air blows out and sweeps the enemies (190 damage) and their shots away. A light in the mouth shows that a pipe is full. It fills again in 5.6 seconds.
- **The chord:** three neighbors sound one after the other, with at most 1.5 seconds between two tones. Then a wave of sound rolls over the full field (120 damage). It takes all shots with it, and a crystal at the edge starts to shine.
- **Drops of water** fall from the roof onto the pipes. A ring shows the place 1.5 seconds before. A drop fills an empty pipe, and it plays a full one for free.
- **Thin dripstones** fall too. A shade grows for 1.35 seconds. One that falls onto the place of Seven costs him one spot. One that falls into a pipe is a plug. Seven shoots the plug (110 hit points), and the pipe fires it up the field as a cannon (700 damage).
- **The goal:** all 12 crystals shine. Each gives 2 grains of pollen, all of them together 8 more, and the end 6. An enemy that the air sweeps gives two times its pollen. All pollen of the level is 124 grains.
- **The clock** runs 3.5 times faster while the field is empty.
- **The end:** the pipes play up the scale without Seven, and then all together.
- **The tones:** the seven pipes have the tones of a scale of five tones. Thus no order of the pipes sounds wrong.
- **The crowds** are in `ORGAN_CROWDS` in `src/content/dripstone-organ.ts`: 11 crowds of ants, hover flies, fungus gnats, kamikaze ants, mosquitoes and fire ants. Most of them fly in columns over the pipes.
- **The bot** won each of 3 games with the gear of chapter 7, in 63 to 72 seconds. It lost 0 to 2 of its 7 spots, and the organ swept about 245 enemies. It got 119 to 122 grains. A player who does nothing loses after 25 seconds.
- **The code:** `src/sim/organ.ts`, `src/render/organ-view.ts` and `organ-painter.ts`. The sign for the map is `src/ui/organ-sign.tsx`.
- **To see it:** `?hazard=organ&scene=cave&form=dripstones`, then the free play.

### The Glowing Curtain, a hazard of chapter 8 (Claude's choice, 2026-12-23)

"The Glowing Curtain" ("Der leuchtende Vorhang", hazard `curtain`, form `glowthreads`) is about gaps. The model is a real animal: the larva of a fungus gnat in the caves of New Zealand hangs threads with drops of glue from the roof, and it shines to catch midges.

- **The curtains:** 15 curtains come down the field. The glue costs Seven one spot. Each larva (120 hit points) holds the threads at its two sides. When Seven shoots it, its threads fall and a gap opens. The threads that fall hit the enemies under them.
- **Three kinds:** a curtain can stand still, sway from side to side, or close its gaps again to one half. Some curtains come close together: their gaps are at different places.
- **Midges** stick in the glue. Seven sets them free when their threads fall. A free midge gives 1.5 grains. 18 of the 31 midges are the goal (10 grains).
- **Fireflies** stick there too. A hit makes one burst, and all threads within 330 units fall.
- **The big larva** (540 hit points) comes two times. She creeps to a gap and spins its threads again in 1.3 seconds, until Seven shoots her. She pays 4 grains.
- **Drops of glue:** a larva swells for 0.65 seconds, and then it flings a pink drop at Seven.
- **The guests** never dive, and their ways in stay in the upper half. Seven has no room for them in a gap.
- **The end:** the last curtain falls, and the lights on the roof of the cave shine as stars. The end gives 8 grains. All pollen of the level is 114 grains.
- **The bot** won each of 3 games in about 90 seconds. It lost 1 to 3 spots, and set 21 or 22 midges free. It got 65 to 69 grains, because it does not shoot at the guests much. A player who does nothing loses after 16 seconds.
- **The code:** `src/content/glow-curtain.ts`, `src/sim/glow-curtain.ts`, `src/render/curtain-view.ts` and `curtain-painter.ts`. The sign for the map is `src/ui/curtain-sign.tsx`.
- **To see it:** `?hazard=curtain&scene=cave&form=glowthreads`, then the free play.

### The Echo, a hazard of chapter 8 (Claude's choice, 2026-12-23)

"The Echo" ("Das Echo", hazard `echo`, form `lake`) is a flight in the dark. Seven flies over a black lake. He sees only what is near him, and his stones show him the rest.

- **The rings of light:** each stone that hits a rock, a crystal or an enemy makes a ring of light. It runs outward and shows for a moment what is there. The ring of a rock reaches 380 units, the ring of a crystal 640.
- **Rocks** come with the way. A rock costs Seven one spot. Between two rocks, there is always room for him.
- **Crystals** keep the light for 6 seconds after a hit. The ring of a crystal lights the crystals within 330 units: a chain. Each crystal pays 2 grains, one time. 22 of the 34 crystals are the goal (10 grains).
- **The olm** hunts under the water. It is blind. Pale pink waves along its line warn for 1.8 seconds, then it shoots through. It costs Seven one spot, and it eats each enemy on its way. A good player leads the enemies onto its line.
- **It is fair:** the dark is never full black. The eyes of an enemy and the glint of a wet rock show when Seven is within 460 or 430 units. The shots of the enemies shine by themselves.
- **The end:** the light comes back, and the full cave is full of crystals. The end gives 8 grains. All pollen of the level is 126 grains.
- **The dark** is one small light map: `src/render/light-map.ts` adds soft spots of light on a canvas of low resolution and draws it one time over the field. Thus many lights cost only one draw call.
- **The bot** won each of 3 games in 73 to 75 seconds. It lost 0 or 1 spots, lit all 34 crystals and got 100 to 104 grains. But the bot sees in the dark: for a player, the level is harder. A player who does nothing loses after 25 seconds.
- **The code:** `src/content/echo-lake.ts`, `src/sim/echo-lake.ts`, `src/render/echo-view.ts` and `echo-painter.ts`. The sign for the map is `src/ui/echo-sign.tsx`.
- **To see it:** `?hazard=echo&scene=cave&form=lake`, then the free play.

The three levels share four files, so that the lists of the game need only one line for all of them: `src/sim/cave-hazards.ts`, `src/sim/bot-cave.ts`, `src/render/cave-hazards-view.ts` and `src/render/cave-hazard-effects.ts`. Their sounds use takes of older sounds. The wishes for own sounds are in `sound-library/ch8-hazards.tsv`.

### The Fog Crow, the second mini boss of chapter 9 (Claude's choice, 2026-12-23)

"The Fog Crow" ("Die Nebelkrähe", boss `fogcrow`) is a hooded crow (Corvus cornix) in the morning fog: a gray body, and a black head, black wings and a black tail. For Seven she is as large as a house: she never fits into the field. She is clever, cold and patient, and she plays with her food. To play it: `?boss=fogcrow&scene=autumn&form=fog`.

**Her two ideas**

- **The shade comes first, then the beak.** High in the fog only her shade shows. The player reads where she is, and no weapon reaches her there.
- **She collects shiny things** (`crowthing`): a bottle cap, a coin, a shard of a mirror and a key. She throws them at Seven. A stone of Seven shoves a thing. After stones of 330 damage she cannot resist it: she turns to it and bares her neck for 2.5 seconds. This is her weak moment: her head takes 1.8 times the damage. A thing against her head costs her 900 hit points.

**The entrance.** A bottle cap comes with the ground. Her shade glides over it two times. Then it is quiet. She lands with a thud, picks up the cap, turns one eye to Seven, and cries. Nothing hurts Seven or her in this time.

**The attacks**

- **Shade:** she flies up. Her shade glides to Seven for 2.1 seconds and stands still for the last 0.4 seconds, with a pink ring. Then she falls. Two rings of feathers fly off, and she pecks from there.
- **Peck:** a chain of blows (3, 5 or 6). The mark follows Seven, and it is fixed 0.25 seconds before the blow. From the second blow on, it goes ahead of him on his way. Each blow leaves a hole and a ring of small feathers.
- **Throw:** the cap bounces off the edges, the coin rolls in a curve, the mirror bursts into splinters at the edge, and the key flies a loop.
- **Gale** (from phase 2): she opens her wings over the whole field and beats them. 7 or 8 rows of feathers sail down and sway together. Each row has a gap of 205 units.
- **Feint** (from phase 2): a second, paler shade comes from the other side. It never gets a ring.
- **Flock** (phase 3): she calls. 12 crows race through the field, one each 0.3 seconds. The lane of each crow shows 0.9 seconds before it, with arrows.
- **Hunt** (phase 3): 5 short jumps after Seven, with one blow after each jump.

She does not stay at the top: after each chain of blows she hops to another place, from phase 2 on also at the sides.

**The look.** Each part is a painted picture with single feathers (`render/fogcrow-painter.ts`). She has three heads: one from above for her blows, and one from each side. From the side she looks at Seven with one red-brown eye under a heavy lid, which falls to the beak. The things have dull metal colors: no gold (the pollen), no cream white (the stones of Seven). Her feathers in the air have a pink rim as all enemy shots. The feathers of her death have none.

**The death.** She does not burst as an insect. The last hit throws her back, she crashes, gets up, and flees over Seven with wild beats of her wings. Clouds of feathers come off her, and the last explosion of feathers covers her. The pollen comes as usual.

**Balance** (the gear of the end of chapter 7: fire power 8, the third steps, 7 spots, and the trigger; 19,000 hit points). The bot won 5 of 5 games in 82 to 100 seconds. It kept 4 to 7 of its 7 spots. A player who does nothing loses after 26 seconds.

**First tries that failed**

- The circle of her back hurt Seven while only her shade was over him. Now she has no body in the air.
- A white flash for each hit made a pale ghost of her, because her feathers are dark. Now her flash is weak.
- The clouds of feathers at her death had the pink rim of the shots. They looked dangerous.

**The work for the computer:** all pieces of one kind (the feathers, the holes, the arrows, the crows of the flock) are one draw. All pictures are painted one time, the blur of her shade too.

**Files.** `content/fogcrow.ts`, `sim/fogcrow.ts` (her phases), `sim/fogcrow-attacks.ts`, `sim/fogcrow-body.ts`, `sim/fogcrow-things.ts`, `sim/state-boss-fogcrow.ts`, `sim/bot-fogcrow.ts`, `models/fogcrow.ts`, `models/fogcrow-pictures.ts`, `models/crowthing.ts`, `render/fogcrow-painter.ts`, `render/fogcrow-marks-view.ts` and `render/fogcrow-effects.ts`. The prompts of her sounds are in `sound-library/ch9-crow.tsv`. Her other sounds are takes of other bosses.

### Chestnut Rain, a hazard of chapter 9 (Claude's choice, 2026-12-23)

"Chestnut Rain" ("Kastanienregen", hazard `chestnuts`): the wind shakes a horse chestnut, and pests feast under it. To play it: `?hazard=chestnuts&scene=autumn&form=chestnuts`, then "Free play" and "Fight". Its one idea: **what falls is a danger and a weapon.** The numbers are in `CHESTNUTS` in `src/content/chestnuts.ts`.

- **The warning:** leaves and a sound come before each gust. Then a shade grows on the ground under each thing that falls (1.25 to 2.7 seconds).
- **The four things:** a husk (95 hit points, large), a chestnut, an acorn (in showers that run over the field) and a twig. Each one hits all that is in its circle on the ground, pests and Seven.
- **Knock it aside:** a stone pushes a thing in the air to the other side and throws it up a little. The shade moves with it. A husk that breaks in the air throws its spines.
- **The chestnuts on the ground:** a husk springs open, and its chestnut rolls. The player pushes it with his stones, and it bowls the pests over. A slow one hurts nobody.
- **The feasts:** crowds of ants run in circles around their food. They see a shade at different times: the slow ones stay under it. After 11 seconds they are full and run down out of the field: then they are a danger too.
- **The goal:** hit 60 pests with the nuts. A sign shows the count. The goal gives 14 grains.
- **The end:** at 59 seconds, a giant husk falls (1650 hit points). Its spines stand up, then it shoots 18 of them in a ring each 1.7 seconds. Cracked, it throws three large chestnuts that roll for 5 seconds through the last crowds.

**Balance** (`AUTUMN_GEAR` in `sim/play-autumn-testing.ts`: fire power 8, the third steps, 7 spots; seeds 1 to 4). The bot wins in 78 to 83 seconds and loses no spot: it sees each shade at once. A bot whose hands are 0.1 seconds late loses 0 to 3 spots. The nuts hit 63 to 118 pests. A player who does nothing loses after 29 seconds.

**Files.** `content/chestnuts.ts`, `sim/chestnuts.ts`, `sim/state-chestnuts.ts`, `sim/chestnut-nuts.ts` (in the air), `sim/chestnut-balls.ts` (on the ground), `sim/chestnut-feasts.ts`, `render/chestnuts-view.ts`, `render/chestnut-painter.ts`, `render/chestnut-effects.ts`, and the map sign `ui/chestnuts-sign.tsx`.

### The Kite, a hazard of chapter 9 (Claude's choice, 2026-12-23)

"The Kite" ("Der Drachen", hazard `kite`): a paper kite with a cheeky face dances over the meadow in the storm. To play it: `?hazard=kite&scene=autumn&form=meadow`. Its one idea: **the player steers a whip.** The pinwheel of chapter 7 turns in one place. The kite flies free, and its tail is the weapon. The numbers are in `KITE` in `src/content/kite.ts`.

- **Steer it:** a stone on its left half sends it to the right, and the other way round. The string pulls it home. At the end of the string, it jerks back.
- **The tail:** a chain with inertia, with 8 bows. Its end gets much faster than the kite. A fast piece has a warm rim: it sweeps the pests out of the field, and it hurts Seven too. A slow tail hurts nobody. A swept pest pays two times its share.
- **The looping:** many stones in a short time make the kite fly a circle, and the tail whirls around it.
- **The moths:** they sit down on the last bow and eat it. Then the tail is shorter. The player shoots them off. 32 swept pests sew one bow on again. With no bow left, the moths fly at Seven.
- **The gusts:** arrows and a sound warn for 1.4 seconds, then the wind pulls the kite. In the last ten seconds, the storm throws it from side to side.
- **The end:** each bow that is left gives 3 grains, the string breaks, and the kite flies away with a wink.

**Balance** (the same gear). The bot wins in 72 seconds, loses 1 or 2 spots, and the tail sweeps 116 to 196 of about 380 pests. The late bot loses 2 to 6 spots. A player who does nothing loses all bows, and then all spots after 64 seconds.

**A first try that failed:** the tail had force only when it was very fast. Then the stones did all the work. Now it hurts from the speed 270 on.

**Files.** `content/kite.ts`, `sim/kite.ts`, `sim/state-kite.ts`, `sim/kite-tail.ts`, `sim/kite-moths.ts`, `render/kite-view.ts`, `render/kite-painter.ts`, `render/kite-effects.ts`, and the map sign `ui/kite-sign.tsx`.

### The First Frost, a hazard of chapter 9 (Claude's choice, 2026-12-23)

"The First Frost" ("Der erste Frost", hazard `frost`): ice grows from the edges into the field, until the sun comes up. To play it: `?hazard=frost&scene=autumn&form=frost`. Its one idea: **the ice takes the room of Seven, and it holds the pests for him.** The numbers are in `FROST` in `src/content/frost.ts`.

- **The ice:** 112 crooked plates in a fixed pattern (`sim/frost-plates.ts`). A plate starts at an edge or beside a full plate. The ice covers up to 50 percent of the field at the start and up to 93 percent at the end.
- **Break it:** a stone stops at the ice and cracks it (47 hit points). A plate that breaks takes 18 from each neighbor: a cracked field breaks in one piece. For 2.2 seconds, nothing grows there.
- **The cold:** over the ice, needles of frost close around Seven. After 1 second he loses a spot. Beside the ice he gets warm again.
- **The frozen pests:** a pest over the ice freezes in 0.6 seconds and is harmless. After 7.5 seconds it shakes and breaks free. When its ice breaks, it bursts into 9 shards. A shard bursts the next frozen pest: a chain, with its number. A burst pest pays two times its share.
- **The warm things:** lanterns and embers sink through the field and melt their way. Shot, they burst and melt a large hole. Their light shows how large.
- **The cold breath:** a band of the ground blinks for 1.7 seconds, then ice shoots in from that side.
- **The end:** at 60 seconds, the sun comes up from the top left. After 2.6 seconds, all ice breaks at once, and it gives 20 grains.

**Balance** (the same gear). The bot wins in 61 to 64 seconds and loses 0 to 2 spots. 34 to 113 frozen pests burst. The late bot loses 1 or 2 spots. A player who does nothing loses after 37 seconds.

**First tries that failed:**

- The ice was slow and weak. Then nearly no pest froze. Now it grows about two times as fast.
- The ice ended at the straight edges of its plates. Now crystals make these edges ragged.

**The work for the computer:** the ice is one mesh and one draw call. A small texture holds the state of each plate. All other pictures of the frost are two draw calls and the numbers of the chains.

**Files.** `content/frost.ts`, `sim/frost.ts`, `sim/state-frost.ts`, `sim/frost-ice.ts`, `sim/frost-plates.ts`, `render/frost-view.ts`, `render/frost-ice-mesh.ts`, `render/frost-painter.ts`, `render/frost-effects.ts`, and the map sign `ui/frost-sign.tsx`.

The bot of all three levels is `sim/bot-autumn.ts`. The prompts of their sounds are in `sound-library/ch9-hazards.tsv`.

### Later

Not in the prototype. The rules follow the reference game. The numbers come when we build these parts:

- A hit costs one spot and levels of the fire power.
- A capsule of another color changes the weapon. A capsule of the same color adds a level. (The first plan was that a grain of pollen adds a level too. Now pollen is the score.)
- Later, the pollen also fills the special attack.
- Ten waves make a chapter. A boss ends the chapter. Then a rating shows score, hit rate, loot and rank.
- All numbers of the balance are in one file, `content/tuning.ts`.

### The Thorn King, the boss of chapter 9 (Claude's choice, 2026-12-23)

**The animal.** A hedgehog (Erinaceus europaeus). In autumn he eats himself fat, then he sleeps until spring in a heap of leaves. For a ladybird he is a mountain, and Seven is only a snack. He is not cute: small red eyes under a heavy brow, a wet nose, yellow teeth, scars, broken spines, and a crown of larger spines. An apple and two leaves stick on his back.

**The idea.** Spines and leaves. Raised spines throw each stone back, with sparks. Flat spines let it through. His nose, his face and his belly are always soft. Thus the player reads his spines, and he makes the weak moments himself: he tickles the nose, or he lures the ball over the rake. He never holds Seven, and nothing moves Seven.

**His spines are the show.** 1500 spines lie on his dome. They rise in a wave as grass in the wind, and they are red while they stand up. The wave of the picture is the wave of the sim: a stone finds the same spines that the player sees (`quillsAt()`).

**His entrance.** A quiet heap of leaves comes with the ground. It snores. Then the heap lifts, and one eye opens in the dark. His head breaks out, and he cries. Nothing hurts him until his cry ends. A new try after a death has a short entrance.

| What the hit finds                                            | Part of the damage |
| ------------------------------------------------------------- | ------------------ |
| His nose                                                      | 150 %              |
| His face                                                      | 115 %              |
| Flat spines                                                   | 85 %               |
| Raised spines, and his ball                                   | 6 %                |
| The leaves over him                                           | 40 %               |
| His crown in the hunt                                         | 60 %               |
| His weak moments: he is dazed from a sneeze, or out of breath | 145 %              |
| His belly: he lies on his back                                | 180 %              |

**His attacks.**

| Attack | Warning                                                       | Danger                                                                                                    | The way out, and what it gives                                                                                                                                     |
| ------ | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Sniff  | His snout comes out and sniffs. A ring shows around his nose. | 3 or 4 fans of wet leaves.                                                                                | 800 points on his nose: he sneezes too early into his own leaves, and he is dazed for 2.1 s.                                                                       |
| Heave  | His back lifts. Each husk has a mark on the ground.           | 5 to 8 chestnut husks fall and burst into rings of spines.                                                | Leave the marks. A stone opens a husk in the air.                                                                                                                  |
| Ripple | His spines shiver for 0.65 s.                                 | Waves go over his back. The crest throws spines to both sides.                                            | Fly through the pattern. Fire at the flat places before and behind the crest.                                                                                      |
| Ball   | He rolls up. A pink lane shows, follows Seven, and stays.     | He bounces off the edges 5 to 7 times, faster each time. Apples and leaves fly off him.                   | Leave the lane. Stones turn his way a little. Lead him over the teeth of the rake after the second bounce: the handle hits him, and he lies on his back for 2.5 s. |
| Hunt   | He digs in. Only his crown sticks out, as the fin of a shark. | It hunts Seven, and leaves fly out of its furrow. At the end he breaks out: a ring of leaves with 5 gaps. | Fly in curves. 1500 points on his crown stop him: he comes up dazed.                                                                                               |
| Fling  | A paw goes up.                                                | Bows of leaves, from the left and from the right in turns.                                                | Change the side with each bow.                                                                                                                                     |

**His phases** (at 82, 62, 41 and 20 % of his hit points, each with his cry of rage):

1. Only a mound that moves under the leaves. Only his snout comes out. Sniff and heave.
2. He is awake. The waves of his spines come.
3. The ball and the rake.
4. The hunt under the leaves and the paws.
5. The last light. His spines never lie flat, his crown glows in a dull red, and a storm of leaves blows. Its wind changes the side every 7 s. After each round of his attacks he is out of breath for 1.9 s.

At the start of the phases 3 and 5, one drop falls for Seven.

**His death.** His spines stand up one last time. Then they fall in one wave, he falls over, and the blast of all bosses comes. After it he lies there and sleeps for the winter, under a rain of leaves. There is no blood: he is not dead.

**Balance** (the bot, 2026-12-23, the gear of the end of chapter 7: fire power 8, magazine 5, the third step of each way, 7 spots, and the trigger; 29,000 hit points; times with the entrance): the bot won 5 of 5 games in 141 to 157 s, with 3 to 7 spots left. A player that does nothing loses. The bot (`sim/bot-thornking.ts`) tickles the nose and lures the ball over the rake. The play test of the user is open.

**The work for the computer.** All spines are one draw call, and all leaves of the heap are one more: the shader moves them (`render/thorn-cover.ts`). This is the shape kind `thorns` of a figure (`models/model.ts`). His marks on the ground are one draw call, and his shots and husks are one more. His pictures are painted once.

**His sounds:** the prompts are in `sound-library/ch9-thorn.tsv`. The other sounds, and his music (`musicBossThorn`), are old takes for now.

**Files.** `content/thornking.ts` (numbers), `sim/thornking.ts` (entrance, attacks, phases), `sim/thornking-body.ts` (body, spines, what a hit finds), `sim/thornking-weapons.ts` (shots, husks, rake), `sim/bot-thornking.ts`, `models/thornking.ts`, `render/thorn-cover.ts`, `render/thornking-painter.ts`, `render/thornking-marks-view.ts`, `render/thornking-effects.ts`. To play it: `?boss=thornking&scene=autumn&form=leafpile`.

## 12. Displays and menus

- The displays during the game are HTML and SVG on top of the picture. They give sharp text and shapes at each size.
- **Boards of wood** (since version 47.0): the user wanted "a realistic wood look". The panels of the menus, the cockpit, the score, the buttons and the items of a choice are boards of wood (`src/ui/wood-style.ts`). The wood is two photo textures (CC0, see `src/ui/wood/README.md`).
  - Dark, stained wood for the panels, the displays and the items that are off. Light text goes on it.
  - Wood in the colors of fire for the main button and the items that are on. Dark text goes on it.
  - Light, bare wood for the other buttons. Dark text goes on it.
  - Each board has a light bevel at the top left, a dark edge at the bottom right, a dark outline as the figures have, and a shadow.
  - The panels and the cockpit have a brass nail in each corner. The buttons are boards with only slightly round corners, not pills.
  - The labels and hints are a warm cream.
  - A panel that can scroll does not scroll itself: its content scrolls (`MENU_SCROLL`). Else the nails would scroll away with the content.
  - A first try with painted, uneven edges and brush streaks (SVG filters) did not please the user.
- **The cockpit** at the bottom left (since version 52.0): only a small board of wood with the charges of the special weapon: 3 small icons (a chestnut or a ball of silk), a used charge is a pale outline. A press with no charge left jolts them. See "The special weapons" in section 8. With only the primary weapon (the first levels of the campaign), there is no board.
- **All else shows on Seven** (the user's wish, 52.0: "the menu at the bottom left is much too big"). The eyes of the player are on Seven, not in a corner:
  - **The lives** are the spots on his back. With two spots or fewer, the spots that are left beat as a heart: two fast beats, then a rest (`heartbeat()` in `src/models/seven.ts`). The sound has the heartbeat too.
  - **The gauge of his weapon** is on the weapon: the stones in the drum, the tufts of the dandelion clock, the glow of the hot lens (red and pulsing when it is full), and the gas in the tank. The tank is a shell of dark glass with the yellow gas in it: the gas gets shorter from the valve to the back end when the pressure goes down. While the tank is locked, a red light blinks over the whole tank until the pressure is back (`tank()`).
  - **The weapon that he carries:** a new weapon pops up on his back or in front of his head: it grows over its size and settles in 0.3 second (`switchPop()`). The plan was a short name of the weapon beside Seven. The pop is on Seven himself, and the overlay would need the place of Seven in each picture.
  - **The level of the fire power** has no display. The big words of a new level stay ("Level 8 – Stronger seeds"). The workshops will show the strength later, and the levels will change.
  - **The keys** have no display: the tutorial teaches them.
  - A screen reader reads the lives and the gauge from hidden text in the cockpit (`src/ui/hud.tsx`).
- **History of the cockpit:** from version 11.0 to 51.0, a large board (the user asked for a display that is "much cooler", and gave the design to us) with four instruments: a small ladybug whose spots were the lives, a gauge for the weapon (a pressure gauge with a needle, the drum of a revolver, a dandelion clock, a thermometer) with the keys of the weapons under it, the charges of the special weapon with the key (a mouse and "/ F"), and the level as a big number with ten slanted stripes. It showed all of it twice: once on the board and once on Seven.
- **The score** at the top left: a golden grain and the number, which pops when it changes.
- Screens: the menus (see below), a pause, and "won" and "lost" with the buttons "Play again" and "Main menu". The Enter key does the same as the main button of a screen.
- **The end of a won level of the campaign** (since 2026-12-14, the user's wish: "cooler, more creative", with an own icon and an own animation for each bonus). The screen is a short show (`src/ui/cleared-screen.tsx`, the picture in `cleared-stage.tsx`):
  - The title falls onto the field and gets flat for a moment. An open jar jumps in, and the collected pollen fly into it. A paper label on the jar shows "40 / 60". The big number under the jar counts all grains in it, with the bonuses.
  - **No damage:** Seven hides behind a shield of his own back, in his color. A shot bounces off it, and he looks over its edge. **All pollen:** the last grain falls into the middle of a bud, and a daisy opens. **The pollen pouch:** the green pouch falls down, its thread jumps open, and it spits its grains out. The grains of each bonus fly into the jar.
  - At the end, the lid claps on the jar, all icons jump once, and confetti flies. With no damage and all pollen, the lid is golden, and a red ribbon says "Perfect!". The end of a whole part has no ribbon: its numbers are sums of many levels.
  - A bonus that Seven did not get is a quiet, dark outline at its place. A boss fight has no outline of the daisy, and the pouch never has one.
  - The show takes 3.2 seconds with three bonuses, and 1.2 seconds with none. The buttons work from the start. With "less motion" in the system of the player, the end of the show is there at once.
  - One clock gives the whole picture (`use-show-clock.ts`), as for the figures: each thing is a function of the time. The plan with all moments and sounds is in `cleared-show.ts`. A new sound goes there (`BONUS_SOUNDS` and the names under it).
- One button in the top right corner of the field: the full screen. It is on all screens of the menus, not during the game, because the browser keeps the mouse pointer then.

### The menus (built in version 11.0)

The user asked for a clean title and for a setup before each game, with room for more kinds of enemies and a later choice of the difficulty.

- **Title:** only the name of the game in front of the scene, Seven at the bottom, and two buttons: "Start" and "Settings" ("Einstellungen"). The line "Seven spots. Zero mercy." and the choices are not on the title any more. Enter does the same as "Start".
- **Setup** ("Choose your fight", "Wähle deinen Kampf"), after "Start": one panel in the middle with the location (4 items), the primary weapon (2 items since 13.0, 3 since 15.0) and the special weapon (2 items) side by side in one row, the enemies (a grid of 4 columns since 13.0, of 5 columns since the icons in 15.0) and the big button "Fight!" ("Los!") with the controls under it. The chosen enemies stand at both sides of the panel, the chosen weapons turn under it, and the scene is behind it. A new kind of enemy adds one item to the grid, so the panel grows by a row, not in width. The difficulty will be one more choice in this panel. Enter does the same as "Fight!".
- **Mouse marks** (since 15.0, the user's wish): our own small mouse marks the fire key. On the setup screen, the label "Weapon" has a mouse with the left button lit, and "Special" one with the right button lit. A thin orange line between the two choices shows which items belong to which label (the user found the groups hard to tell apart). Until 51.0, the cockpit had the two mouse marks too.
- **Icons on the setup screen** (since 15.0): each item has its own small icon, drawn by hand as SVG in the style of the cockpit icons (filled shapes, the dark outline `#1a0d10`, the colors of the figures, the head at the top). The locations are round badges (a daisy in the grass, a lily pad with a pink lily, a sunflower head, the moon with a firefly). The weapons show the burning glass, the drum with its cherry stones and the dandelion clock. The specials use the same pictures as the charges in the cockpit (`SPECIAL_ICONS` in `src/ui/weapon-icons.tsx`). "All" shows a small group of an ant, a wasp and a beetle. The icons are in `src/ui/scene-icons.tsx`, `weapon-icons.tsx` and `enemy-icons.tsx`, and `MenuChoice` shows them (prop `icons`). An icon is only a picture: the name stays the name of the item for a screen reader.
- **Layout with the icons:** the location icon is in the line, left of the name. The weapons, the specials and the enemies have the icon over a smaller name (`iconsAbove`). The enemies are a grid of 5 columns, so that "Bombardierkäfer" fits: 2 rows up to 15.0, 3 rows since the variants of 16.0 (14 items). For 3 rows, the enemy grid is compact (`compact` in `MenuChoice`): a smaller icon over a smaller name, with less room around it. The setup has smaller gaps than the other menus. Thus the panel fits without a scrollbar, also in German, at 1280×720 and in a narrow window. The line with the controls stays visible under "Fight!" from a field of 600 pixels on. In a narrower field, the browser makes its text at least 6 pixels high, it cannot be read, and the panel does not fit with it: there it is hidden (a container query on the field). The line must stay one line: Linux has no Impact and draws all menu text with a wider font. The first German line of 16.0 ("Mausrad, 1 oder 2") wrapped there, and the panel got a scrollbar in the CI. Thus the German line is short ("Rad, 1, 2"). To check this on a Mac, give all text the wide font Verdana in the browser.
- **Settings**, after "Settings": the language ("English" and "Deutsch", each name in its own language) and the extras: the button "Figures" to the gallery. Nothing is saved yet except the language, which the browser keeps.
- **The color of Seven** (since 66.0 only in the workshops of the campaign, for 10 pollen: see CAMPAIGN.md; before, a row of the settings. Built in version 15.0, the user's wish after a photo of ladybugs): "Ladybug" ("Marienkäfer") has 6 items in a grid of 3 columns. Red, yellow and orange have black spots. The other 3 are inverted: a black back with red, yellow or orange spots. Each item has a small ladybug as its icon (`src/ui/seven-color-icons.tsx`), with a light outline, so that the black ones show on the dark panel. The color changes only the wing covers, the plate between them and the spots (`SHELL_COLORS` in `src/content/seven-colors.ts`, `SEVEN_FIGURES` in `src/models/seven.ts`). The names of the parts stay the same: the motions and the lost spots work as before. Seven in the game and Seven in the gallery have the chosen color (until 51.0 also the small ladybug in the cockpit). The browser does not keep the color: `AGENTS.md` allows only the language and the AI settings in the browser. After a reload, Seven is red again. The color can go into the save file when the game saves (topic 13).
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

The user wants an iconic figure that repairs Seven and builds his weapons. After a talk about insects that fit a mechanic, the user chose a jumping spider: she makes silk, and silk becomes armor and binds weapons. Her sisters run the workshops of the campaign (see "Workshop" in `CAMPAIGN.md`). She herself is in the gallery.

- **Look:** a black, furry jumping spider with white spots on her back body, big front eyes with a ring of tan hair and white brows, and teal mouth parts with a metal shine. Teal is her color, against the red of Seven. `src/models/spider.ts`.
- **Her three marks**, so that the player knows her from her outline: welding goggles that are pushed up on her head, a sewing needle with a long eye and a thread, and a teal belt with four spools of silk (each color is another kind of silk) and a carabiner with a safety thread. Small details: teal rolled-up sleeves on the four front legs, orange work gloves on the feelers, and a pencil under the strap of the goggles.
- **The view:** she stands upright and shows her face, as the ant does: +y is up, +z is to the camera. All eight legs start under her front body, so that no leg goes through the head or the eyes. The user saw this in the first draft. Check it after a change of a leg.
- **Motions:** "Ready" (she breathes and moves her feelers), "Wave" (her greeting with the left front leg), "Sew" (the goggles come down, three stitches with the needle, the goggles go up), "Jump" (she crouches, jumps and lands soft).
- **Size:** the needle is about as long as she is. The first needle was twice as long, and the user found it much too big. The safety thread is short, because the gallery fits the whole figure into its picture.

### The mentor (built in version 20.1)

The user wants an iconic old and wise figure, a "graybeard". I proposed an old dragonfly ace. The user chose a scarab (a dung beetle): it finds its way by the Milky Way, and in old Egypt it was the sun god Khepri. The mantis, the stag beetle and the moth were not options: they are ideas for bosses. Since 100.0, he brings the gifts of the campaign (see "The mentor" in `CAMPAIGN.md`). Later, he will tell the story (see "Encounter" there). His name is open: "Scarab" and "Skarabäus" for now ("Khepri" and "Old Khep" are ideas).

- **Look:** an upright old beetle that stoops a little forward. His shell is a matte, worn black, with grooves on the wing covers and two crossed scars on the neck shield. Old gold is his color, against the red of Seven and the teal of the mechanic. `src/models/scarab.ts`.
- **His marks:** a crown of six gold teeth with a gold band (the shovel of the head of a real scarab, as the rays of the sun), a gold collar that dips at the front as a chain, a white beard with a drooping moustache, white bushy brows, and amber eyes under heavy lids. His front legs are free, as arms: broad, with rakes at the edge, as the digging legs of a dung beetle. At rest, his hands are folded in front of his belly.
- **The view:** as the mechanic: +y is up, +z is to the camera. The legs and the arms have no turn at rest: each segment points from its joint to the next one. Thus the feet stand exactly on the ground, and a pose turns a leg around the axes of the body.
- **Motions:** "Ready" (slow breath, slow blinks, the feelers twitch), "Read the stars" (he looks up, opens the clubs of his feelers and turns once on the spot with small steps, as a real dung beetle does), "Advise" (he raises a front leg as an old teacher and speaks), "Laugh" (his shoulders shake, his eyes close to slits).
- **No ball yet:** a real dung beetle rolls a ball. I proposed a ball of earth with stars carved in it. The user said: first without the ball.

## 13. Saving (built in version 28.0)

- Bugfight keeps its data in the data folder of all apps, as `bugfight/bugfight.json` (`src/schema.ts`). It is a stateful app since 28.0.
- **The game plays without a folder.** Then it saves nothing. The settings show the row "Save game" ("Spielstand"): "Not saved. Choose where your data lives." and the button "Choose storage" ("Speicherort wählen"). The button opens the dialog of the data folder. No card above the field asks for the storage: the field keeps its size (`folderPrompt: "app"`, see "A game saves in the data folder, but plays without it" in `docs/decisions.md`). A person who picked a storage for another app has it in Bugfight too.
- **With a folder,** the game saves the choices of the setup at each change: the round (its waves, its four settings, and since 29.0 its fight and its boss), the location, the primary weapon, the special weapon and the color of Seven. At the next start, the setup shows them again. The options of the address (for example `?scene=` or `?enemies=`) go first. The line under the header shows "Gespeichert".
- **A sign of the save** (`ui/save-indicator.tsx`, the user's wish): at the bottom right of the field, while the game saves, a turning circle with "Saving …" ("Speichert …"), then for 1.6 seconds a check with "Saved" ("Gespeichert"). After a failed save, a warning with "Not saved" stays. The game in the full screen covers the status line under the header: the sign shows in the field itself. It gets the state from `save` of `useDataFile()`. It is only for the eyes: the status line speaks to a screen reader.
- **The records:** the number of games, the games that Seven won, and the most pollen in one game. A game counts when it ends (won or lost). The settings show them under the row "Save game".
- One save game for each data folder (the user's choice). Since 31.0 (schema version 3), the data file also keeps the progress of the campaign: the ids of the levels that the player won, and the pollen of Seven (see "The frame of the campaign" in CAMPAIGN.md). The progress changes only at the end of a won level: thus the game saves it then, not after each wave. Since then, the progress also keeps the upgrades, the ways, the special weapons and the talismans that Seven bought (`src/schema.ts`, schema version 13 in 69.0). Since 71.0 (schema version 14), it also keeps the levels with each bonus, for the marks on the map (`campaign.bonuses`, migration `src/migrations/to-v14.ts`: an old file starts with empty lists).
- `src/game/saved.ts` has the pure functions: the setup of a game (`setupOf`), the test for a change (`sameSetup`) and the records after a change of the screen (`recordsAfter`). `ui/game-stage.tsx` listens to the game and writes only a real change: the game tells its listeners of each picture.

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

Options in the address: `?debug` opens the debug panel, `?hit` shows the hit areas, `?level=5` sets the level of the fire power, `?weapon=spray` (or `lens`, `seeds`, `dandelion`) starts with that weapon, `?spots=1` sets the spots of Seven, `?rows=1` makes the block of ants smaller, `?enemies=mosquitoes` (or `ants`, `caterpillars`, `earwigs`, `beetles`, `bombardiers`, `stinkbugs`, `wasps`, `weavers`, `all`) chooses the enemies, `?scene=pond` (or `garden`, `sunflowers`, `autumn`, `greenhouse`, `cellar`, `antnest`, `night`) chooses the scene, `?hazard=bottles` (or each name in `HAZARDS`) puts this hazard into the free play, `?special=silk` (or `rocket`, `berries`, `balsam`, `cork`) chooses the special weapon, `?core=`, `?coat=`, `?barrel=`, `?drum=`, `?top=`, `?steps=` and `?talisman=` choose the parts of the "Kernspucker", the steps of its ways and a talisman (`readOptions()` in `src/game/game.ts`), `?bot` lets the bot play, `?log` writes a log of the play (see CAMPAIGN.md), `?fps` shows the pictures per second at the top right, `?pixels=0.5` gives the picture a fixed part of its pixels (a test: is the graphics chip the limit?), `?bloom=0` turns the glow effect off (a test: what does the glow cost?), `?effects=0` turns the short sounds off (a test: what do the sounds cost?), `?hide=seeds,effects,shake` hides these layers of the picture and keeps the camera still (a test: which part of the picture costs the time?). `?hide_ui=true` shows only the location: no screens, menus or cockpit on top, and no figures, shots or effects in the picture (for screenshots of a location, the user's idea; `hideFigures` in `src/render/view.ts`).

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

None in this document. The capsules, the last question here, are gone since 49.0. The open questions of the campaign are in `CAMPAIGN.md`.
