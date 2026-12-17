# Bugfight art: painted maps

This guide tells how to make the painted map of a part of the campaign. Each part (the tutorial and each chapter) has a map. On the map, a path connects the levels of the part. The map pictures are in `apps/bugfight/src/ui/maps/`. The general art rules are in `../STYLE.md`.

The steps are from the map of chapter 2 (2026-12-17). For chapter 2, Gemini painted all 17 places at the first try. The two map pictures before it (tutorial and chapter 1) needed many rounds.

## The state of the maps

| Part      | Map                                                          |
| --------- | ------------------------------------------------------------ |
| Tutorial  | Painted (`tutorial.webp`), before this guide                 |
| Chapter 1 | Painted (`chapter1.webp`), from a collage, before this guide |
| Chapter 2 | Painted (`chapter2.webp`), sketch `chapter2.py`              |
| Chapter 3 | Painted (`chapter3.webp`), sketch `chapter3.py`              |
| Chapter 4 | Painted (`chapter4.webp`), sketch `chapter4.py`              |
| Chapter 5 | Painted (`chapter5.webp`), sketch `chapter5.py`              |

Do the chapters in their order. When a map is painted, change this table.

## Who does what

- **Claude** reads the levels and plans the layout. Claude draws a sketch with a script, writes the prompt, checks the results and builds the picture into the game.
- **The user** gives the sketch and the prompt to Gemini (Nano Banana 3), sends Claude a screenshot of the results and downloads the best picture to `~/Downloads`. Claude cannot use Gemini (see "Why by hand" in `../STYLE.md`). Gemini gives 2 pictures in each run.

## Rules for a map

- **The view:** a miniature world map at the scale of an insect. The camera looks at it a little from above, at a slant, in bright sun. The map is not a flat floor plan, not a side view and not a cut through the ground.
- **The places:** paint only the places that the levels of the part use. Do not add a landmark that no level uses, for example a workshop, a cave or a second hill. Also do not add buildings for the workshops: a workshop stands on open ground next to the places.
- **The landmark:** one big thing, the place of the end boss. The landmarks so far: the old tree (tutorial), the hill of the queen (chapter 1) and the stump of the oak (chapter 2).
- **Next to the thing, not on it:** the circle of a level is opaque and hides what lies under it. The circle of the end boss is 13 units wide. Thus each point stands next to its thing, on free ground, and the thing shows beside the button. Plan free ground next to each place. If the path must go through a thing (for example into the nest of chapter 3), add the thing to `behind`.
- **The path:** the game draws the path between the levels. The picture has no path, no text and no characters. Also, nothing in the picture may look like the dashed path of the game, for example a row of even dots.
- **The brightness:** the maps must look the same. Put the new picture next to `chapter2.webp`: it must not look darker. The game puts a dark gradient over the top and the bottom of each picture.

### The units and the bands

The field of the map is 100 units wide and 56.25 units high. `MAP_PLACES` gives the middle of each level in these units (`x` from the left, `y` from the top). In the sketch scripts, one unit is 16 pixels (1600 × 900).

The screen covers some parts of the map. Painted ground can go there, but no level can stand there. A level (with its radius: 2.5 for a step, 4 for a mini boss, 6.5 for the end boss, see `MAP_SIZES`) must stay in these limits. Two circles need a gap of at least 1.5 units. The test in `apps/bugfight/src/ui/map-places.test.ts` checks them:

- left and right: between 7 and 93
- top: the top of the circle below 10.5 (the title, and the small Seven over a level, who is 4 high)
- bottom: above 42. Between 43 and 58 from the left, the bar is empty: there, a level can go down to 46.

`kit.py` draws these bands hatched into the labeled sketch.

## The steps

Run all commands in the root folder of the repository (or of the worktree).

### 1. Read the levels

- Read the levels of the chapter in `apps/bugfight/CAMPAIGN.md`.
- Find the `form` of each level in `apps/bugfight/src/content/campaign.ts`. The form is the place where the level is.
- Read what each form shows in `apps/bugfight/DESIGN.md` (for example "The forms of the picnic"). Then the map shows the same things as the levels.
- Read the points of the levels in `MAP_PLACES` (`apps/bugfight/src/ui/map-places.ts`).

### 2. Plan the layout

- **Keep the points of `MAP_PLACES`.** The picture follows the path, so the code changes only a little. Move a point only when a place cannot be there. Before chapter 2, the points followed the picture, and each picture needed many fixes.
- **Group the levels.** Levels next to each other that have the same form get one area of the map, for example the three levels of the leaf road in chapter 2.
- **Make a loop if a form comes twice.** If a form comes again later in the chapter, put its area where the path comes back to it. In chapter 2, the leaf road goes out from the clearing and comes back to it.
- **Put the end boss next to the landmark.** Make the landmark large, and leave free ground for the large circle of the end boss beside it.
- **A level with no form** (for example the giant centipede) gets a small place that fits the animal. Use a real habit of the animal: a centipede hides under a flat stone.

### 3. Draw the sketch

A chapter file has three parts. Then it calls `main(LEVELS, sketch, ZONES)` from `kit.py`:

- `LEVELS`: one entry for each level in the order of the path: `(name, x, y, size)`. `name` is a short English name for the legend. `x` and `y` come from `MAP_PLACES`. `size` is `"step"`, `"mini"` (a mini boss) or `"end"` (the end boss), as `size` in `MAP_PLACES`.
- `sketch()`: gives back a list of SVG elements as text: the plain sketch. Use the helpers of `kit.py`: `blob` (a soft area), `scatter` (many small things in an area), `dot`, `leaf`, `log` (a thick line with an outline), `poly` (a shape with corners) and `frame` (the dark corners). All of them take units, not pixels.
- `ZONES`: the names of the areas for the labeled sketch: `(x, y, text)`.

Do this:

1. Copy the file of the last chapter: `cp prototypes/bugfight/art/maps/chapter5.py prototypes/bugfight/art/maps/chapter6.py`.
2. Write the levels of the new chapter into `LEVELS`.
3. Change `sketch()`: draw each area as simple colored shapes with the main colors of its form. Draw the landmark large.
4. Run the script, and turn the SVG files into PNG files:

   ```sh
   python3 prototypes/bugfight/art/maps/chapter4.py /tmp/chapter4
   rsvg-convert /tmp/chapter4/plain.svg -o /tmp/chapter4/plain.png
   rsvg-convert /tmp/chapter4/labeled.svg -o /tmp/chapter4/labeled.png
   ```

5. Look at `labeled.png`. It has the path, the numbers, the zone names and the bands. Move the zone names that cover a level or another name. Then show it to the user.
6. Give `plain.png` to the user for Gemini. It has no text and no path.

### 4. Write the prompt

The user attaches two pictures in this order: first `plain.png`, then the map of the chapter before as the style reference. For chapter 6, this is `apps/bugfight/src/ui/maps/chapter5.webp`, or the JPEG of it that the user downloaded from Gemini.

- Describe each place with words for its position: "bottom left", "at the right edge", "top right of the center". Do not use per cent values: a prompt with zones in % made Gemini paint a dungeon plan.
- Name the main colors and one cool accent of the location. Use the colors from `../STYLE.md` and the forms of the levels.
- Write one sentence for each area of the sketch.
- End with: "No characters, no insects, no paths, no text, no labels. 16:9."

The prompt of chapter 2, as a model:

```text
The first attached image is a rough layout sketch. The second attached image is the style reference.
Repaint the rough sketch as a finished map picture in exactly the style, view and brightness of the second image. Keep every place where the sketch has it, with the same size.
A hand-painted miniature world map of a forest floor, at the scale of a small insect, seen slightly from above at a slant (not a flat floor plan, not a side view).
The landmark, right of the center: the huge stump of a cut old oak, seen from above, with tree rings and a dark red-brown trickle of sap. Its huge roots spread out, the longest ones to the left, with acorns and oak leaves between them. Around the stump: a sunny clearing with fresh moss.
At the bottom of the clearing: a group of round white puffball mushrooms. At the top of the clearing: a fairy ring of small pale mushrooms on deep green moss.
A pale road of leafcutter ants, scattered with small green leaf pieces, curves from the bottom of the clearing along the bottom to the right edge, and back up to the top of the clearing. At the right edge, on the road: a big mound of cut leaves with a dark entrance.
Bottom left: a sunny meadow at the forest edge with white and blue flowers, and a fallen birch trunk lying across it.
Bottom middle: two rotten trunks lying across each other, with bracket fungi.
Top left: a thicket of thorny brambles in cool blue-green shade, with three spider webs with dew and a few weak teal-glowing fungi. At its right end: three leaves with small clutches of yellow ladybug eggs.
Left edge, in the middle: a big flat stone, a little lifted, with a dark gap under it.
Middle left, between the stone and the oak roots: deep old leaf litter in brown, plum and gray, with beech nuts, a snail shell, a feather and three balls of earth.
Light: bright sunny day from the left, warm light on the stump, cooler shade in the thicket. Keep the whole picture bright.
Main colors: fresh moss green and warm red-brown wood, with a cool teal accent in the thicket. Rich and saturated, never olive.
Darker ferns and leaves frame the corners and edges; the center stays bright. Keep open ground between the places.
No characters, no insects, no paths other than the leaf road, no text, no labels. 16:9.
```

### 5. Check the results

- Check each place against the labeled sketch. Look for added landmarks, for example a cave. Take the picture with the fewest faults.
- Fix small faults in rounds. The user attaches the picture and writes: "Keep this picture exactly as it is: the places, the shapes, the colors and the light. Change only two things: 1. … 2. …". One or two small local changes in one round worked well. Chapter 2 needed one round (an uneven fairy ring, a leaf road that did not look like a dotted line).
- Do not ask for other light in such a round: "Keep this picture exactly as it is" holds Gemini back too much, and the light changed nearly nothing. A stronger prompt paints a new picture, and the places move.
- If the places are wrong after two runs, change the sketch or the prompt. Do not try more rounds on a bad picture.
- If the picture is a flat plan with hard black outlines (as a tile set of a game), run again with a style sentence near the top of the prompt: "The style is the most important thing: soft hand-painted brush work as in the second image, with soft edges, soft shadows and rich light. No black outlines, no clean tile pattern." Also describe the slant by what it shows, for example "we see a little of the sides of the barrels". This fixed the cellar of chapter 5 (2026-12-17). A sketch with hard patterns (tiles, plates) leads Gemini to this look.
- Gemini can paint a word of the prompt as text, for example "DECORATIVE" on a stone after "worn carved signs". Look for letters in each picture.
- The user can also fix a picture in Gemini without Claude. Then always use the newest download.

### 6. Build the picture into the game

Use a worktree, as for each change (see `CLAUDE.local.md`).

1. Make the WebP file. A JPEG or a PNG from Gemini both work. Aim for about 150 to 170 KB:

   ```sh
   cwebp -q 62 -resize 1600 900 ~/Downloads/<picture>.jpg -o apps/bugfight/src/ui/maps/chapter4.webp
   ```

2. Check the points on the picture:

   ```sh
   python3 prototypes/bugfight/art/maps/chapter4.py /tmp/chapter4 --grid ~/Downloads/<picture>.jpg
   rsvg-convert /tmp/chapter4/grid.svg -o /tmp/chapter4/grid.png
   ```

   The yellow circles are the levels. Each circle must sit on its place in the picture. If a circle is beside its place, move the point. Change it in `LEVELS` and in `MAP_PLACES`. In `MAP_PLACES`, change `x`, `y` and the classes in `place` (for example `top-[38.8cqw] left-[70.5cqw]`): a test checks that the classes and the numbers agree. Then run the script again.

3. Add the part to `MAP_PICTURES` in `apps/bugfight/src/ui/map-pictures.ts`. `picture` is the background as a Tailwind class: copy it from another part and change only the file name. `behind` is a list of boxes in units (`{ x, y, width, height }`). The path goes behind these boxes, for example behind the trunk of the tutorial tree. If the path goes in front of all things of the picture, `behind` is `[]`.
4. Change the comment of the part in `MAP_PLACES`. Change the line "The map" of the chapter in `CAMPAIGN.md`. Add a row to the table in `apps/bugfight/src/ui/maps/README.md`. Change the table "The state of the maps" in this guide.
5. A new map is a change that the user clearly notices: increase the first number of the app version (`version` in `apps/bugfight/package.json`, for example `79.0.0` → `80.0.0`).
6. Run the tests of the map: `pnpm --filter bugfight exec vitest run src/ui/map-places.test.ts`.
7. Commit in the worktree. Do not push yet.

### 7. Show a preview

1. Run `pnpm build`.
2. Serve `release/` on a port that the browser never opened. On a port that the browser knows, the service worker shows the old copy first. For example:

   ```sh
   mkdir -p /tmp/preview && ln -sfn "$PWD/release" /tmp/preview/pocket-apps
   python3 -m http.server 4190 -d /tmp/preview
   ```

3. Send the user this link: `http://localhost:4190/pocket-apps/bugfight.html?campaign=all&log`. With `?campaign=all`, all levels are won, so the user sees all maps. With an address option, the game saves nothing.
4. Push only after the user says that the map is good. Push as `CLAUDE.local.md` says. Add `[skip ci]` to the commit message only when the user asks for it.

## The files in this folder

| File          | What it is                                                                        |
| ------------- | --------------------------------------------------------------------------------- |
| `kit.py`      | The shared parts: the shapes, the bands, the path, the labels and the grid check. |
| `chapter2.py` | The sketch of chapter 2, the forest floor. Painted in version 79.0.               |
| `chapter3.py` | The sketch of chapter 3, the picnic. Painted in version 81.0.                     |
| `chapter4.py` | The sketch of chapter 4, the pond. Painted in version 82.0.                       |
| `chapter5.py` | The sketch of chapter 5, the vaulted cellar. Painted in version 85.0.             |

The scripts need Python 3 and `rsvg-convert`. The WebP step needs `cwebp`. Install both with Homebrew: `brew install librsvg webp`. The scripts make the same sketch at each run.
