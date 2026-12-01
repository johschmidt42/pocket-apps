# Bugfight art: style guide

This guide is for the painted pictures of the Bugfight campaign: story scenes, portraits and title screens. It is not for the figures in the game. The figures in the game are 3D models in code (see `apps/bugfight/DESIGN.md`).

An image model makes the pictures: Nano Banana Pro in Google Flow. The user types the prompts into Flow by hand. Claude writes the prompts, checks the results and builds them into the game.

**Why by hand:** The user has the subscription Google AI Plus. It includes Flow, but no access to the Gemini API. Thus Claude cannot call the image model itself. A paid API key would cost extra; the user does not want that now. MCP servers that use the browser cookies of the Google account are unofficial and put the whole Google account at risk: do not use them.

The Flow project has the name "Bugfight". The pictures that we keep have a heart (favorite) there. To attach a reference, select it in the Flow project with "+" in the prompt field. The files in this folder are copies for Claude.

## Reference pictures

| File                       | What it shows                                | Use it for                                                                |
| -------------------------- | -------------------------------------------- | ------------------------------------------------------------------------- |
| `round-1/key-frame.jpg`    | Seven on the fallen flower pot in the garden | The look of Seven and the mood. Attach it to each new picture with Seven. |
| `round-1/place-colors.jpg` | The garden without Seven                     | The colors and the shapes of near objects.                                |

The key frame has darker and duller colors than we want. The colors of `place-colors.jpg` are the target.

Only the garden has references now. Each new location gets its own color reference in its first round: a picture of the place without characters.

## Image files and Git

- The originals in full size stay in the Flow project. For a backup, use Google Drive, not Git.
- Git holds only small copies: reference pictures as JPG, 1600 pixels wide (`sips -Z 1600 -s formatOptions 82 <file>`).
- Pictures in the game are smaller again: WebP with about 80 to 150 KB, at the size on the screen. They go into the one HTML file of the app.
- Do not use Git LFS. The files are small, and LFS needs setup in each clone, each worktree and the CI. Check LFS again only if this folder grows past about 100 MB.

## The style in one sentence

The characters and near objects have bold, chunky shapes with crisp outlines. The light and the depth are soft and painterly. The examples are the shapes of "SteamWorld Dig 2" and the light of "Ori and the Will of the Wisps". Do not name these games in a prompt: the model can copy too closely, or Google can refuse the prompt. Describe the features.

## Rules

### Characters and near objects

"Near" means the characters and all things in the foreground and in the middle ground, up to the main object of the scene (in the key frame: the flower pot). All things behind it are background.

- Bold, chunky, stylized shapes. Big heads.
- Crisp dark outlines with varying line weight.
- Cel shading with two tones. Visible brush texture.

### Background

- Soft and painterly. No outlines.
- The farther away, the less detail and the more haze.
- The middle of a scene stays calm and open. A character must have space there.
- In a scene, Seven is about one third of the picture height. He stands a little to the side of the center, as in the key frame. The dark frame stays at the edges and never covers him.

### Light

- Soft rays of light, glowing specks in the air (pollen, dust, fireflies), warm backlight.
- A character in backlight gets a bright rim. This separates it from the background.

### Frame

- Dark silhouettes of leaves and grass at the bottom corners and the edges. They move the eye to the center.

### Color

- Each location has two main colors.
- Colors are rich and saturated: a fresh green, never olive.
- The red of Seven is always the most saturated color in the picture.
- One cool accent is good in a warm picture, for example a blue dew drop.

### World

- The camera is at the height of an insect. Blades of grass are as tall as trees. A dew drop is a glass ball.
- Things of people become giant ruins: a flower pot, a garden hose, a lost toy.

### Locations

The campaign uses the seven scenes of the game. Only the garden is tested. The colors of the other locations are a first proposal: change them after the first round of each location.

| Location        | Main colors                                          | Accent                                 |
| --------------- | ---------------------------------------------------- | -------------------------------------- |
| Garden (tested) | Fresh green and warm gold                            | Blue dew drop                          |
| Pond            | Teal water and blue-green lily pads                  | Soft pink water lilies                 |
| Sunflower field | Golden petals and warm brown earth                   | Blue sky                               |
| Garden at night | Violet shade and silver moonlight                    | Yellow-green glow of fireflies         |
| Autumn garden   | Orange leaves and deep red-brown                     | Cool grey-blue mist                    |
| Vaulted cellar  | Dark brown stone and warm lamplight                  | Cool blue light through a small window |
| Greenhouse      | Humid green leaves and white light through the glass | Bright flowers                         |

## What this guide does not cover yet

- **The story:** The campaign, its scenes and its order are not defined yet.
- **Other characters:** Enemies, the mentor (an old scarab) and the mechanic (a jumping spider) have no picture yet. Each new character first gets a design sheet, as Seven did.
- **Portraits:** Rules for crop and background of a portrait follow after the first test.

## Seven

- A cartoon ladybug pilot. A cocky hero of a 1980s action film, with a wink.
- Small, round, chunky body. Big head.
- The head is fully black with two small white cheek patches. Never a skin-colored face. No eyelashes.
- Eyes narrowed, but alert and sharp. Never sleepy. One raised brow, a one-sided smirk.
- Brass pilot goggles with light-blue lenses on the forehead, with a brown leather strap.
- Two short antennae. Charcoal belly and legs.
- Six legs. Standing: the front pair are arms (often hands on the hips), and four feet touch the ground.
- Seven black spots: three on each wing cover, one in the middle at the front.
- **Show Seven in a side, three-quarter or back view.** His red wing covers must be visible. A plain front view shows only his dark belly: then he is a dark blob, not a ladybug.

## Prompt template

Write prompts in English. Use this order: references, subject, the view of Seven, place, light, frame, colors, checks. The style itself is in the project memory of Flow, so a prompt does not repeat it.

```text
Use the first attached image as the character reference for Seven[ and the second attached image as the color reference].
<What happens: who does what, where.>
Show Seven in a <side / three-quarter / back> view, about one third of the picture height, a little to the side of the center. His red wing covers are clearly visible.
Place: <location>, at the scale of a small insect. <Two or three props, for example a giant ruin of a human object.>
Light: <direction and kind of light>, glowing specks in the air.
Dark silhouettes of leaves and grass at the bottom corners and the edges; the middle stays calm.
Main colors: <two colors from the table>, with <accent>. Seven's red is the most saturated color.
Seven has exactly six legs. On a visible wing cover, at most three black spots.
```

For a close-up of Seven, add: "Count the spots: three black spots on each wing cover and one in the middle at the front, seven in total."

## Settings in Flow

- Image defaults: Nano Banana Pro, 16:9, 2 outputs, thinking level High.
- Agent settings: "Confirm before generating" on "Always".
- The project memory (Agent settings → Memory) holds three entries. For a new Flow project, add them again word for word:

Entry 1, the prompts:

```text
Use my prompts word for word. Do not rewrite, shorten or extend them. Never add text, logos or watermarks to an image.
```

Entry 2, the style:

```text
Art style of the Bugfight project: hand-painted 2D game art, side view, the world at the scale of a small insect. Characters and near objects: bold chunky stylized shapes, crisp dark outlines with varying line weight, two-tone cel shading, visible brush texture. Backgrounds: soft and painterly, no outlines, less detail and more haze with distance. Light: soft volumetric light rays, glowing specks in the air, warm backlight. Dark silhouettes of leaves and grass frame the foreground. Each location has two main colors. The red of the ladybug hero is always the most saturated color in the picture. Colors are rich and saturated: fresh green, never olive. The bottom corners and edges have dark silhouettes of leaves and grass as a frame. The middle of each scene stays calm and open, so that characters can stand there.
```

Entry 3, Seven:

```text
Seven, the hero: a cartoon ladybug pilot, like a cocky 1980s action hero with a wink. Small round chunky body, big head, large expressive eyes. Glossy red wing covers with exactly seven black spots: three on each cover and one in the middle at the front. Black head with two white cheek patches, two short antennae, exactly six thin black legs. Brass pilot goggles with light-blue glass lenses on the forehead, brown leather strap. Show Seven in a side, three-quarter or back view, so that his red wing covers are clearly visible. Avoid a plain front view: it shows only his dark belly.
```

Entry 3 still says "large expressive eyes". The design of round 1 is more exact: narrowed but alert eyes, charcoal belly, no white patches on the chest (see "Seven"). Write these points into each prompt with Seven, or update entry 3.

- Use 4 outputs only for something new without a reference. With a reference, the results are nearly the same.

## How we work

1. Claude writes a prompt and names the reference pictures.
2. The user attaches the references with "+" in the prompt field and starts the prompt.
3. The user sends a screenshot of the results.
4. Claude checks them: number of legs and spots, the face, the view, the colors, the frame. Claude names the best picture and writes the next prompt.
5. The user downloads the picture that we keep to `~/Downloads`. Claude moves it into this folder and gives it a name.

Change one thing per round. Then you see what a change does.

## Lessons from round 1

- Without a reference, the face of Seven changes in each picture: black, skin-colored, with or without eyelashes. Thus always attach a reference.
- "Pronotum with white patches" gave white lumps on the chest. We removed the pronotum. The white cheeks are enough.
- "Half-closed eyes" made Seven look sleepy. "Narrowed but alert" works.
- A prompt that combines two pictures ("the background of image 1, the figure of image 2") mostly gave back one of the two pictures. Better: take the best picture with the right figure and change the background with words.
- The model often draws too many spots. On the key frame, one wing cover has five. Check the spots in each close-up.
