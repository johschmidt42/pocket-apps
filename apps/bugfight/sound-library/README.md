# Sound recordings of bugfight

All recordings for the game. ElevenLabs (Sound Effects, plan "Starter", with a commercial license) made them from the
prompts below. Nothing here goes into the app file. The game uses Opus copies of the files that it plays in
`src/sounds/`: each file in `src/sounds/` goes into the app file (see `src/content/sounds.ts`). `tools/to-app.sh` makes
a copy. Keep all takes here, also the ones that the game does not use: they can fit another sound later.

## Make new sounds

The scripts in `tools/` make, prepare and measure the sounds. Any session can use them. Run all commands below in this
folder (`apps/bugfight/sound-library/`). `make-loop.py` is in this folder, the other scripts are in `tools/`.

### Terms

- **Take:** one file that ElevenLabs made from a prompt: `<name>-1.mp3`, `<name>-2.mp3` and so on.
- **Candidate:** one version of a sound in the game, A to D. The sound lab of the game (Settings → Sound lab) plays
  each candidate. The user chooses by ear: an agent cannot listen.
- **LUFS:** the unit of loudness. −20 LUFS is louder than −30 LUFS; 6 dB more is two times the level.
- **Max momentary loudness:** the loudness of the loudest 0.4 s of a sound. Short sounds use it.
- **Integrated loudness (I):** the loudness of a whole file. Music and loops use it.
- **Loudness range (LRA):** how much the loudness changes in a file. A small range is steadier.

### What you need

- The ElevenLabs key in `~/.config/elevenlabs/api-key`. The scripts read it at run time. Never copy the key into the
  repo, into another file or into a chat. If the file is missing, ask the user. Do not search for the key.
- `ffmpeg`, `python3` and `bc`.
- For the measurements: Chromium of Playwright (`pnpm e2e:install`) and the dev server of bugfight on port 4421:
  `pnpm --filter bugfight dev --port 4421`. Keep it running while you measure. If the port is busy, use another port
  and set it as `PORT` for `measure-avg.sh`.

### Limits of the plan

- Two requests at the same time. A third request gets the error 429 `concurrent_limit_exceeded`. The scripts run at
  most two.
- Sound effects cost credits: about 9 credits for a short sound, 40,000 credits a month.
- Music costs the same credits: about 830 credits for one piece of 60 s (measured on 2026-12-03). 24 pieces used
  half of a month. Make music only when it is needed, and check the credits first.
- The quota starts again each month. To see the credits that are left: `GET https://api.elevenlabs.io/v1/user/subscription`
  with the header `xi-api-key`.

### Steps for a sound effect

1. Write the prompts into a TSV file, for example in `/tmp`. Use one line for each sound, with a tab between the
   columns:
   - name: the name of the sound in camelCase, for example `thunderClap`. It becomes the file name.
   - takes: the number of takes, usually 3.
   - seconds: the length of each take, from 0.5 to 22.
   - style: the words that the script adds to the prompt (see `tools/eleven-sound.sh`). `play`: a sound of the game,
     playful (the default). `boss`: big and menacing. `epic`: huge and powerful. `ui`: a sound of a menu. `jingle`: a
     short tune. `loop`: a sound that lasts, for example wings. `ambience`: the quiet sound of a place.
   - loop: `1` for a sound that lasts and loops, else `0`.
   - prompt: describe the sound in a playful, organic cartoon style. Do not name another game in a prompt.

   ```text
   raindropSplash	3	0.6	play	0	A giant raindrop bursts into a splash of water, a short wet cartoon splash pop
   ```

2. Run `zsh tools/make-sounds.sh <file.tsv>`. It makes the takes in this folder. It does not make a take again if its
   file is already here. It sets the loudness of each take: a sound to −18 LUFS max momentary, without the silence at
   its start and end (`tools/normalize.sh`); a loop to −24 LUFS, with nothing cut. It puts the takes into `src/sounds/`
   as Opus (`tools/to-app.sh`).
   A failed take prints `FAILED` and the error. Run the script again: it makes only the takes that are missing.
3. Put all takes into the game as candidates (step 5). The user listens in the sound lab and chooses. After the
   choice, delete from `src/sounds/` the takes that the game does not use. Keep all takes in this folder.
4. For a sound that loops: run `python3 make-loop.py <name>-1.mp3 loop-<name>-1.mp3 --length <s>`, and run
   `zsh tools/to-app.sh loop-<name>-1.mp3`. Use a length of about 0.6 s less than the take (2.4 s for a take of 3 s). See "Loops".
5. Add the sound to `src/content/sounds.ts`. Read the JSDoc of the helpers there.
   - Add the name to `SOUND_NAMES`.
   - Add the candidates to `SOUNDS`. `takes("<name>", [1, 1, 1], gap)` makes each take a candidate. `oneTake()` uses
     one take. `anyTake()` picks a take at random at each play. A loop uses `loopFile("loop-<name>-1", length, volume)`
     with the length of step 4. The gap is the shortest time in seconds between two plays.
   - Put the target loudness in LUFS as a comment at the end of the line, for example `// -33`. Look at similar sounds
     for the target: hits about −37, the menu about −38, an explosion −25, loops about −38 to −56, the death of a boss −20.
   - Add the name and a description in English and in German to `src/ui/texts.ts` (`soundNames` and `soundWhen`).
     TypeScript shows an error until both have the sound.
   - Play the sound in the game: an event in `src/audio/event-sounds.ts`, a change of the state in
     `src/audio/watch.ts`, or a lasting sound in `src/audio/game-sounds.ts`.
6. Measure and set the volume. The dev server on port 4421 must run. Then run:

   ```sh
   zsh tools/measure-avg.sh '^(raindropSplash)-' /tmp/avg.txt
   python3 tools/calibrate.py /tmp/avg.txt raindropSplash
   ```

   For several sounds, use `'^(raindropSplash|thunderClap)-'` and give all names to `calibrate.py`.
   `measure-avg.sh` renders each candidate four times in Chromium and writes its max momentary loudness to the file.
   `calibrate.py` changes the volumes in `src/content/sounds.ts` in place: in the `takes()` and `oneTake()` lines, so
   that each candidate reaches the target in its comment. For other helpers, change the volume by hand: 6 dB more is
   a volume two times as high. Measure again to check.

7. Add a new table to this README: "Prompts of <the topic> (<the date>)", with the columns of the tables below (files,
   seconds, the style, the take or loop file that the game uses, the prompt).
8. Run `pnpm check`. Commit the takes in this folder and the files in `src/sounds/`.

### Steps for music

1. Run `zsh tools/eleven-music.sh <name>-1.mp3 "<prompt>"`, then again with `<name>-2.mp3`: two takes of each piece. A
   good prompt names the place or the moment, three or four instruments, the mood, "steady tempo, instrumental, no
   vocals" (see "Music").
2. Take the take with the smaller loudness range: run `ffmpeg -i <file> -af ebur128 -f null -` and compare `LRA` in
   the summary at the end.
3. Run `python3 make-loop.py <name>-<take>.mp3 loop-<name>-<take>.mp3 --start 4 --end 6 --fade 2 --length 0 --bitrate 64k`.
   All values are seconds: it cuts the intro (4 s) and the ending (6 s), and crossfades the end into the start over
   2 s. `--length 0` keeps all that is left (about 48 s). It prints the length. If the piece grows much louder from its
   start to its end, first make it even: `ffmpeg -i <take> -af "loudnorm=I=-16:LRA=1" <even>.mp3`. Else the loop
   becomes quiet again at its seam.
4. Run `zsh tools/to-app.sh loop-<name>-<take>.mp3`. Add it with `music("loop-<name>-<take>", length, volume)` in
   `src/content/sounds.ts`. The volume is `10 ^ ((−29 − I) / 20)`. I is the integrated loudness of the loop file (the
   `I:` line of the ffmpeg summary). The mixer and its stereo make the music about 5 dB quieter, so the music then has
   −34 LUFS in the game.

### The files in the game

`src/sounds/` holds only the chosen candidate of each sound. The other takes are only here. To try one of them in the
sound lab, run `zsh tools/to-app.sh <take>.mp3`. The game plays a candidate only when all its files are in
`src/sounds/` (`playable()` in `src/content/sounds.ts`). The files are Opus in Ogg: music with 40 kbit/s, all other
sounds with 48 kbit/s. Chromium decodes them with the same length as the MP3 and at the same sample, so the loops keep
their seams.

### Other tools

- `tools/f0.py <files>` prints the tone of a buzz (the strongest periodicity between 30 and 800 Hz). Use it to compare
  a buzz with the real wingbeat of an insect (see "The wingbeat of the insects").
- `tools/render-sounds.mjs <dir> single` writes each candidate as a WAV file, to listen to it outside the game.

## How the files were made

1. The API `POST /v1/sound-generation` made each file, with `prompt_influence: 0.6` and the length in the table. One
   prompt gave one to three takes (`-1`, `-2`, `-3`). The first two tables have three takes for each prompt. In the
   last table, the plan allowed fewer: all files that the API made are here.
2. ffmpeg made each take mono, set its peak to −1 dBFS and cut the silence at the start and at the end.
3. ffmpeg set the loudness of the take to a maximum momentary loudness of −18 LUFS. From 2026-12-03 (second table), a
   limiter keeps the peak at −1 dBFS. Before, the takes were only made quieter, never louder.
4. ffmpeg wrote it as MP3, mono, 96 kbit/s.

The loudness in the game comes from the volumes in `src/content/sounds.ts`: the agent renders each sound and measures
it (see the decision "Sound effects for bugfight" in `docs/decisions.md`). The scripts are in `tools/`; see "Make new sounds".

## Loops

The four lasting sounds (the wings of Seven, the swarm, the gas and the beam) loop in the game. Their files from the
API (`sevenWings-*`, `swarmWings-*`, `gasLoop-1`, `beamLoop-1`) are quieter at their start and end, and an MP3 file has a
short silence at its start and end. Both made the loop louder and softer every 2 to 3 seconds. Thus
`make-loop.py` makes the files `loop-*.mp3`: it cuts 0.15 s at each edge, crossfades the end into the start over 0.3 s,
and adds 0.2 s of the loop before and after it. The game loops only the 1.5 s between these margins.

## Prompts of the first test (2026-12-03)

| Files       | Seconds | Prompt                                                                                                                 |
| ----------- | ------- | ---------------------------------------------------------------------------------------------------------------------- |
| `blast-1-*` | 1.0     | Cute cartoon explosion for a family video game, a soft round boom with a short low thump, clean, no crackle, no debris |
| `blast-2-*` | 1.2     | Small magical puff explosion in a garden game, a soft whoomp with a sparkly shimmer tail, playful and clean            |
| `blast-3-*` | 0.9     | A chestnut bursts open, a punchy but soft woody pop followed by a gentle low boom, cartoon game sound effect           |
| `death-1-*` | 0.5     | Cute cartoon bug defeated sound, a short soft squeaky pop, video game, clean                                           |
| `death-2-*` | 0.6     | A tiny insect vanishes in a puff, soft cartoon poof with a small descending tone, family game                          |
| `death-3-*` | 0.5     | Small bubble pop with a playful descending boing, mobile game enemy defeated sound effect                              |

## Prompts of all events (2026-12-03)

The model for the style is a playful, hand-drawn 2D cartoon game. Each prompt below ends with: "whimsical hand-made
cartoon video game sound effect, organic and playful, clean, no background noise".

| Files             | Seconds | Prompt                                                                                         |
| ----------------- | ------- | ---------------------------------------------------------------------------------------------- |
| `spit-*`          | 0.5     | A tiny playful mouth pop as a cherry pit is spat out, a short cartoon blowgun pthoo            |
| `hit-*`           | 0.5     | A small seed bonks a hard beetle shell, a short cute wooden cartoon bonk                       |
| `pollen-*`        | 0.5     | Collecting a tiny glowing pollen grain, a short bright magical chime pickup, sparkly and happy |
| `fluff-*`         | 0.6     | A soft playful blow of air that scatters dandelion fluff, a short airy whoosh, gentle          |
| `fluffHit-*`      | 0.5     | A tiny dandelion seed lightly taps an insect, a very short soft delicate tick                  |
| `empty-*`         | 0.5     | Out of ammo, a soft cartoon empty click with a deflated descending tone                        |
| `lensHot-*`       | 1.0     | A magnifying glass gets too hot, a short steam puff with a descending whistle, cartoon         |
| `launch-*`        | 0.7     | A chestnut rocket launches, a short cartoon whoosh with a rising pop                           |
| `capsule-*`       | 0.8     | A power-up is collected, a short cheerful rising magical jingle, bright and bubbly             |
| `sevenHit-*`      | 0.6     | A cute ladybug hero gets hurt, a short cartoon oof bonk with a little wobble, not scary        |
| `sevenDied-*`     | 1.8     | The cartoon hero is defeated, a short sad descending wobbly jingle, playful not dark           |
| `armorHit-*`      | 0.5     | A pebble glances off thick insect armor, a short dull muted cartoon clonk                      |
| `armorBroke-*`    | 0.7     | A piece of beetle shell armor breaks off and falls, a short woody cartoon crack and clatter    |
| `silkTorn-*`      | 0.6     | A silk cocoon tears open, a short soft stretchy cartoon rip                                    |
| `bombard-*`       | 0.6     | A bombardier beetle fires a hot spray, a short cartoon puff pop with a fizzy hiss              |
| `mortarShot-*`    | 0.5     | A beetle lobs a gooey bubble, a short wet cartoon bloop launch                                 |
| `mortarBurst-*`   | 0.6     | A gooey bubble bursts into droplets, a short wet cartoon splat                                 |
| `stinkBomb-*`     | 0.5     | A stink bomb is tossed, a short cartoon whistle throw                                          |
| `stinkCloud-*`    | 0.9     | A smelly stink cloud puffs up, a short comic cartoon pfff, playful                             |
| `waspHatched-*`   | 0.8     | A small wasp crawls out of its nest, a short angry cartoon buzz                                |
| `glowwormCall-*`  | 0.6     | A glowworm flashes a light signal, a soft magical twinkle ping                                 |
| `fireflyVolley-*` | 0.7     | A swarm of fireflies shoots glowing droplets together, a short sparkly magical zap volley      |
| `bossRoar-*`      | 1.8     | A giant cartoon insect boss roars, a big comical creature growl, playful but powerful          |
| `bossRage-*`      | 1.5     | A cartoon insect boss gets angry, a rising furious chitter and grunt, comical                  |
| `bossCall-*`      | 1.2     | A big caterpillar calls its babies, a short comical horn-like creature call                    |
| `webHit-*`        | 0.6     | A pebble sticks in a spider web, a short springy cartoon boing wobble                          |
| `webBounce-*`     | 0.5     | A pebble bounces off a tight web band, a short elastic cartoon twang boing                     |
| `webTorn-*`       | 0.5     | A strand of spider web snaps, a short elastic cartoon twang snap                               |
| `webMended-*`     | 0.6     | A spider quickly weaves a web strand, a short soft zippy cartoon sewing sound                  |
| `leafHit-*`       | 0.5     | A pebble hits a falling leaf, a short soft papery leaf flick                                   |
| `leafTorn-*`      | 0.6     | A dry leaf tears apart, a short soft papery cartoon rip                                        |
| `silkBurst-*`     | 0.8     | A silk bomb bursts into a sticky net, a short soft cartoon fwump with a stretchy whoosh        |
| `waveDone-*`      | 1.0     | A wave of enemies is cleared, a short happy two-note cartoon jingle, bright                    |
| `waveCleared-*`   | 2.5     | The level is complete, a short joyful whimsical cartoon fanfare jingle                         |

## Prompts after the first test in the game (2026-12-03)

Each prompt ends with one of three texts (column "End"):

- P: "whimsical hand-made cartoon video game sound effect, organic and playful, clean, no background noise"
- B: "cartoon video game boss sound effect, big and menacing, clean, no background noise"
- L: "cartoon video game sound effect, soft and organic, clean, no background noise, seamless loop". These files have
  `loop: true` in the API. ffmpeg did not cut or fade them, so that the loop has no seam.

| Files                  | Seconds | End | Prompt                                                                                                                   |
| ---------------------- | ------- | --- | ------------------------------------------------------------------------------------------------------------------------ |
| `lensHotStone-*`       | 1.0     | P   | Water drops sizzle on a hot stone, a short sharp hiss of steam that fades                                                |
| `waveClearedFanfare-*` | 2.0     | P   | Victory in a cartoon game, a short bright triumphant fanfare of brass and xylophone that ends on a happy chord, no voice |
| `sevenHitThud-*`       | 0.5     | P   | A small cartoon beetle hero takes a hit, a short soft thud with a quick dull bonk, painful but cute, no voice            |
| `bossRoarGrowl-*`      | 2.0     | B   | A huge monstrous caterpillar roars, a deep wet guttural growl with a low rumble, threatening, not a cat, not a baby      |
| `caterpillarBurst-*`   | 0.6     | P   | A small caterpillar bursts, a short wet squishy gooey splat pop                                                          |
| `bossDied-*`           | 2.5     | B   | A giant boss monster explodes at its defeat, a huge powerful deep boom with a long rumbling tail, no crackle             |
| `bossHit-*`            | 0.5     | B   | A pebble hits a giant boss monster, a short punchy heavy fleshy thump with impact                                        |
| `queenFall-*`          | 1.5     | B   | A giant ant queen falls from the air and crashes to the ground, a falling whoosh, then a heavy thud                      |
| `guardsDown-*`         | 1.2     | B   | All shields of a boss break at once, a powerful descending power-down whoosh with a heavy thump                          |
| `sevenWings-*`         | 2.0     | L   | The soft fast fluttering wings of a small ladybug in flight, a gentle continuous whirr                                   |
| `swarmWings-*`         | 3.0     | L   | A swarm of flying ants, a soft continuous buzz of many small insect wings                                                |
| `antSpit-*`            | 0.5     | P   | A small ant spits a drop of acid, a short wet cartoon ptoo                                                               |
| `antDive-*`            | 0.8     | P   | A flying ant dives to attack, a short fast whoosh with a rising angry buzz                                               |

## Prompts of the whole game (2026-12-03)

The ends P, B and L are as in the table before. U: "soft playful user interface sound for a cartoon video game menu,
short, clean, no background noise". Each prompt gave three takes. The game uses one take of each (column "Game"): the
take with the lowest spectral flatness, that is the most tone and the least noise. The agent chose it; the player did
not listen to the other takes yet.

| Files               | Seconds | End | Game           | Prompt                                                                                              |
| ------------------- | ------- | --- | -------------- | --------------------------------------------------------------------------------------------------- |
| `reloadTick-*`      | 0.5     | P   | 3              | A small seed clicks into a wooden drum chamber, a tiny soft click                                   |
| `weaponReady-*`     | 0.6     | P   | 3              | A weapon is ready again, a short bright little chime with a soft click                              |
| `weaponSwitch-*`    | 0.5     | P   | 3              | Switching weapons, a quick soft wooden flip and clack                                               |
| `gasLoop-*`         | 3.0     | L   | 1              | A soft continuous spray of fine mist from a small pump sprayer, gentle airy hiss                    |
| `beamLoop-*`        | 3.0     | L   | 1              | A focused sunbeam burns through a magnifying glass, a soft continuous warm hum with a gentle sizzle |
| `silkWrap-*`        | 0.7     | P   | 2              | Silk threads wrap tightly around a bug, a quick soft stretchy swish                                 |
| `sevenGag-*`        | 0.8     | P   | 1              | A cute small beetle coughs in a smelly cloud, a short comic cough, no words                         |
| `waveStart-*`       | 1.2     | P   | (library only) | A new wave of enemies comes, a short playful warning horn                                           |
| `enemyRage-*`       | 0.6     | P   | 1              | An angry ant clacks its jaws, a quick sharp double click of mandibles                               |
| `fireantAlarm-*`    | 0.8     | P   | 3              | Tiny fire ants raise an alarm, a fast high excited chittering                                       |
| `mosquitoWarn-*`    | 0.8     | P   | 2              | A mosquito gets ready to strike, a thin high whine that rises                                       |
| `mosquitoDive-*`    | 0.6     | P   | 1              | A mosquito dives fast, a quick thin buzzing zip                                                     |
| `caterpillarDrop-*` | 0.6     | P   | 2              | A small caterpillar drops from a branch, a short falling whistle and a soft plop                    |
| `fuseHiss-*`        | 1.0     | P   | 2              | A tiny fuse is lit, a short soft fizz                                                               |
| `earwigSnap-*`      | 0.5     | P   | 2              | An earwig snaps its pincers, a quick sharp pinch clack                                              |
| `beetleWarn-*`      | 0.8     | P   | 1              | A big rhinoceros beetle snorts angrily with a puff of steam, short                                  |
| `beetleRam-*`       | 0.8     | P   | 3              | A heavy beetle charges forward, a fast deep whoosh with a buzz                                      |
| `beetleStuck-*`     | 0.6     | P   | 2              | A beetle horn gets stuck in the ground, a heavy dull thunk and wobble                               |
| `chaferDrop-*`      | 0.7     | P   | 3              | A shiny beetle drops down fast, a quick descending whoosh                                           |
| `guardRoll-*`       | 1.0     | P   | 3              | An armored bug curls up and rolls, a rumbling roll of a hard shell                                  |
| `guardDazed-*`      | 1.0     | P   | 3              | A dazed cartoon bug, little birds tweet in a circle and a soft wobble                               |
| `bombardierAim-*`   | 0.6     | P   | 2              | A bombardier beetle prepares to fire, a short rising pressure gurgle                                |
| `stinkCharge-*`     | 0.8     | P   | 1              | A stink bug charges up its glands, a short bubbly gassy gurgle                                      |
| `nestHatch-*`       | 1.0     | P   | 2              | A paper wasp nest starts to hatch, a rising angry buzzing inside paper                              |
| `waspHunt-*`        | 0.8     | P   | 2              | An angry wasp dives at its target, a fast aggressive buzz whoosh                                    |
| `hornetHunt-*`      | 0.9     | P   | 3              | A big hornet attacks, a deep angry buzz that swoops                                                 |
| `spiderLower-*`     | 0.8     | P   | 2              | A spider lowers itself on a silk thread, a soft descending zip                                      |
| `webSpin-*`         | 1.0     | P   | 2              | A spider spins a web, quick soft silky threading sounds                                             |
| `spiderThreat-*`    | 0.6     | P   | 2              | A spider rears up and hisses, a short dry menacing hiss                                             |
| `spiderBite-*`      | 0.5     | P   | 2              | A spider bites, a quick sharp snap of fangs                                                         |
| `bearerArrive-*`    | 1.0     | P   | 2              | Flying ants arrive and lift a heavy load, a buzzing swell of wings                                  |
| `bossSpit-*`        | 0.8     | B   | 2              | A giant caterpillar spits a gooey glob, a wet heavy spit                                            |
| `bossRear-*`        | 1.0     | B   | 3              | A giant caterpillar rears up, a short creaking groan                                                |
| `bossSwing-*`       | 1.0     | P   | 2              | A large leaf swings on a creaking twig, a slow creak and a soft whoosh                              |
| `bossEat-*`         | 1.0     | B   | 2              | A giant caterpillar munches a leaf, loud crunchy chewing                                            |
| `queenFly-*`        | 1.2     | B   | 1              | A giant ant queen carried by flying ants swoops through the air, a heavy buzzing whoosh             |
| `queenBend-*`       | 0.8     | B   | 3              | A giant ant queen bends forward to spray acid, a hissing intake of breath                           |
| `acidSpray-*`       | 1.2     | B   | 3              | A giant ant sprays a fan of acid drops, a wet hissing spray                                         |
| `queenSwell-*`      | 1.0     | B   | 3              | A giant ant queen swells up, a rising bubbling pressure                                             |
| `ringBurst-*`       | 0.8     | B   | 3              | A ring of acid bursts outward, a wet pop and splash                                                 |
| `queenAim-*`        | 0.6     | B   | 1              | A giant ant queen locks on to her target, a short menacing chitter                                  |
| `queenRam-*`        | 1.0     | B   | 1              | A giant ant queen rams through, a heavy rushing whoosh with a roar                                  |
| `queenRise-*`       | 1.5     | B   | 2              | A giant ant queen rises again, carried by buzzing wings, a rising rumble                            |
| `acidDrip-*`        | 0.5     | P   | 2              | A single drop of acid drips and sizzles softly                                                      |
| `hitShell-*`        | 0.5     | P   | 2              | A pebble hits a hard beetle shell, a short hollow knock                                             |
| `hitSquish-*`       | 0.5     | P   | 2              | A pebble hits a soft caterpillar, a short squishy thwap                                             |
| `hitSpider-*`       | 0.5     | P   | 2              | A pebble hits a hairy spider, a short soft thump                                                    |
| `hitPaper-*`        | 0.5     | P   | 1              | A pebble hits a paper wasp nest, a short papery thud                                                |
| `deathShell-*`      | 0.7     | P   | 1              | A hard beetle shell cracks and the beetle tumbles away, a woody crack and clatter                   |
| `deathSpider-*`     | 0.7     | P   | 1              | A cartoon spider is defeated, a short curl-up squeak and a soft pop                                 |
| `deathWasp-*`       | 0.7     | P   | 1              | A cartoon wasp is defeated, a buzz that winds down with a pop                                       |
| `deathMosquito-*`   | 0.5     | P   | 3              | A tiny mosquito is swatted, a quick tiny pop                                                        |
| `deathFirefly-*`    | 0.7     | P   | 1              | A firefly goes out, a soft sparkly fizz that fades                                                  |
| `eggsacBurst-*`     | 0.8     | P   | 1              | An egg sac bursts and tiny spiders scatter, a soft wet pop and skitter                              |
| `nestDeath-*`       | 1.2     | P   | 2              | A paper wasp nest breaks apart, a papery crumple and an angry buzz                                  |
| `waspsAngry-*`      | 1.2     | P   | 2              | Wasps get angry when their nest breaks, a rising furious swell of buzzing                           |
| `beetleRecoil-*`    | 0.5     | P   | 2              | A beetle is pushed back by the force of its own shot, a short heavy thump and a scrape              |
| `uiClick-*`         | 0.5     | U   | 2              | A menu button press, a soft round wooden pop                                                        |
| `uiChoice-*`        | 0.5     | U   | 2              | Choosing an option in a menu, a light soft tick                                                     |
| `uiBack-*`          | 0.5     | U   | 3              | Going back in a menu, a soft descending blip                                                        |
| `uiStart-*`         | 1.0     | U   | 2              | Starting the game, an upbeat whoosh with a bright chime                                             |
| `uiPause-*`         | 0.6     | U   | 2              | Pausing the game, a soft muted down swoop                                                           |
| `uiResume-*`        | 0.6     | U   | 3              | Resuming the game, a soft up swoop                                                                  |
| `goalPop-*`         | 0.8     | P   | 1              | A flower pops open at the goal, a happy pop with a sparkle                                          |
| `jarFill-*`         | 1.2     | P   | 3              | Pollen fills a glass jar, a rising sparkly glassy fill                                              |
| `confettiPop-*`     | 1.0     | P   | 2              | A party popper with confetti, a cheerful pop and sparkle                                            |

## Prompts after the first play of the whole game (2026-12-03)

The player missed the flight of the insects and the crawl of the spiders, and did not like the click of the menus.
The loops became `loop-*.mp3` with `make-loop.py`. The new clicks are four candidates in the game.

| Files              | Seconds | End | Game           | Prompt                                                                             |
| ------------------ | ------- | --- | -------------- | ---------------------------------------------------------------------------------- |
| `mosquitoBuzz-*`   | 3.0     | L   | loop-1, loop-2 | Several small mosquitoes fly around, a thin high whining buzz of wings, continuous |
| `waspBuzz-*`       | 3.0     | L   | loop-1, loop-2 | Wasps fly around, an aggressive continuous buzzing of wings                        |
| `beetleDrone-*`    | 3.0     | L   | loop-1, loop-2 | Big beetles fly slowly, a deep low droning hum of heavy wings, continuous          |
| `spiderCrawl-*`    | 3.0     | L   | loop-1, loop-2 | Many small spiders crawl, soft quick continuous skittering of tiny legs            |
| `spiderScuttle-*`  | 0.6     | P   | 3              | A spider scuttles quickly across, a fast patter of tiny legs                       |
| `spiderClimb-*`    | 0.8     | P   | 2              | A spider climbs up its silk thread, a soft rising zip                              |
| `uiClickBubble-*`  | 0.5     | U   | 1, 2           | A menu button press, a soft bubbly blip, warm and round                            |
| `uiClickMarimba-*` | 0.5     | U   | 1, 2           | A menu button press, a single light wooden marimba note                            |

## Prompts after the second play (2026-12-03)

The crawl of the spiders squeaked: the new rustle and the patter of the spiderlings lost their highs with a low-pass
filter (ffmpeg `lowpass`, two times) after `make-loop.py`. J: "short video game victory jingle, clean, no background
noise" (the player's idea for the victory: a riff of an electric guitar).

| Files                | Seconds | End | Game                                             | Prompt                                                                                                                            |
| -------------------- | ------- | --- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `spiderRustle-*`     | 3.0     | L   | loop-spiderRustleSoft-4, -3 (low-pass 3.5 kHz)   | Many spider legs walk over dry leaves and bark, a soft low dry rustle and tapping, no squeaks, no high pitched sounds, continuous |
| `spiderSwing-*`      | 0.8     | P   | 3                                                | A spider swings past on a long silk thread, a soft airy whoosh with a faint creak of the thread                                   |
| `spiderlingPatter-*` | 3.0     | L   | loop-spiderlingPatterSoft-2, -1 (low-pass 5 kHz) | Many tiny baby spiders scurry over leaves, a soft fast patter of tiny legs, dry and low, no squeaks, continuous                   |
| `victoryRiff-*`      | 2.5     | J   | 3, 1, 2                                          | A cool electric guitar riff, an energetic rock lick that ends on a big power chord                                                |

## Prompts after the third play (2026-12-03)

More riffs for the victory, so that the player does not hear the same one each time, and an epic explosion for the
end of a boss. E: "epic cinematic video game sound effect, huge and powerful, clean, no background noise". The prompt
`victoryRiff` got the takes 4 and 5. The riffs with a spectral flatness over 0.1 stay in the library.

| Files               | Seconds | End | Game                                     | Prompt                                                                                                                              |
| ------------------- | ------- | --- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `victoryRiff-*`     | 2.5     | J   | 4, 5 (with 1 and 3: the riffs at random) | A cool electric guitar riff, an energetic rock lick that ends on a big power chord                                                  |
| `victoryRiffFast-*` | 2.5     | J   | 3 (in the riffs at random)               | A short triumphant electric guitar riff, a fast rock lick that ends on a big power chord                                            |
| `bossDying-*`       | 2.0     | B   | 1, 2, 3                                  | A giant monster is about to explode, small explosions pop faster and faster on its body and a deep rumble rises, the tension builds |
| `bossBlastEpic-*`   | 4.0     | E   | 1, 2, 3                                  | An epic cinematic explosion, a massive deep boom with a powerful shockwave and a long rumbling tail                                 |

## Music (2026-12-03)

ElevenLabs Music (`POST /v1/music`, 60 s, `music_length_ms: 60000`) made two takes of each piece. Music uses the
same credits as the sound effects: about 830 credits for a piece of 60 s. The game uses the take with
the smaller loudness range (ebur128 LRA): it is steadier under the sounds. `make-loop.py --start 4 --end 6 --fade 2
--length 0 --bitrate 64k` cuts the intro and the ending, crossfades the end into the start over 2 s, and writes mono MP3
at 64 kbit/s (about 380 KB for 48 s).

| Files          | Takes | Game                                                            | Prompt                                                                                                                                                                                                                                                         |
| -------------- | ----- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicMenu-*`  | 2     | (library only since 2026-12-17, see \"The music of the title\") | Whimsical playful orchestral folk music for the title menu of a hand-drawn cartoon game about a brave little ladybug in a garden, light pizzicato strings, woodwinds, celesta and soft percussion, cheerful and curious, steady tempo, instrumental, no vocals |
| `musicMap-*`   | 2     | `loop-musicMap-2`                                               | Gentle adventurous map music for a hand-drawn cartoon game, ukulele, flutes and soft marimba, a sense of a happy journey through a garden, light and warm, steady tempo, instrumental, no vocals                                                               |
| `musicFight-*` | 2     | `loop-musicFight-2`                                             | Energetic upbeat action music for a hand-drawn cartoon shoot em up with insects, fast playful drums, bouncy bass, plucky strings, quirky woodwinds and short brass stabs, fun and driving, not dark, steady tempo, instrumental, no vocals                     |
| `musicBoss-*`  | 2     | `loop-musicBoss-2`                                              | Epic boss battle music for a hand-drawn cartoon game, driving drums, dramatic brass, fast strings and a choir-like synth pad, tense and heroic but playful, steady tempo, instrumental, no vocals                                                              |

### The music of the places (2026-12-03)

Each place of the campaign has its own fight music. The same process as above: two takes of 60 s, the take with the smaller loudness range, a loop of 48 s.

| Files               | Takes | Game                     | Prompt                                                                                                                                                                                                                                                                                            |
| ------------------- | ----- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicPond-*`       | 2     | `loop-musicPond-2`       | Bouncy upbeat action music for a hand-drawn cartoon shoot em up with insects at a garden pond, playful marimba and steel drums, plucky harp, bubbly water-like synth blips, light hand percussion and a bouncy bass, fresh and splashy, fun and driving, steady tempo, instrumental, no vocals    |
| `musicSunflowers-*` | 2     | `loop-musicSunflowers-2` | Sunny upbeat action music for a hand-drawn cartoon shoot em up with insects in a field of tall sunflowers, fast banjo and fiddle, stomping hoedown rhythm, slide guitar licks and handclaps, warm and cheeky, fun and driving, steady tempo, instrumental, no vocals                              |
| `musicAutumn-*`     | 2     | `loop-musicAutumn-2`     | Warm lively action music for a hand-drawn cartoon shoot em up with insects among falling autumn leaves, acoustic guitar strums, accordion, bassoon and pizzicato strings, a little bittersweet but playful, fun and driving, steady tempo, instrumental, no vocals                                |
| `musicGreenhouse-*` | 2     | `loop-musicGreenhouse-1` | Hot tropical action music for a hand-drawn cartoon shoot em up with insects inside a warm greenhouse full of exotic plants, congas, bongos and shakers, marimba, pan flute and bright muted trumpets, humid and lively, fun and driving, steady tempo, instrumental, no vocals                    |
| `musicCellar-*`     | 2     | (library only)           | Sneaky playful action music for a hand-drawn cartoon shoot em up with insects in an old stone cellar, walking pizzicato double bass, harpsichord, tuba and clarinet, tiptoe rhythm with a quick snare, mysterious but comical, steady tempo, instrumental, no vocals                              |
| `musicAntnest-*`    | 2     | (library only)           | Busy marching action music for a hand-drawn cartoon shoot em up with insects inside an underground ant nest, tight marching snare and toms, low tuba and trombones, quick xylophone runs, earthy and determined but playful, fun and driving, steady tempo, instrumental, no vocals               |
| `musicPicnic-*`     | 2     | `loop-musicPicnic-2`     | Cheerful swinging action music for a hand-drawn cartoon shoot em up with insects at a summer picnic, upbeat swing with clarinet, upright bass, brushed drums, honky-tonk piano and muted trumpet, sunny and cheeky, fun and driving, steady tempo, instrumental, no vocals                        |
| `musicForest-*`     | 2     | `loop-musicForest-1`     | Lively Celtic action music for a hand-drawn cartoon shoot em up with insects on the floor of a shady forest, fast fiddles, tin whistle, bodhran drum and plucked harp, wooden percussion, adventurous and playful, fun and driving, steady tempo, instrumental, no vocals                         |
| `musicCave-*`       | 2     | (library only)           | Echoing adventurous action music for a hand-drawn cartoon shoot em up with insects in a cave under rocks, deep taiko drums, kalimba, low cello ostinato and dripping glassy plucks, mysterious and a little dark but playful, driving, steady tempo, instrumental, no vocals                      |
| `musicNight-*`      | 2     | (library only)           | Dreamy but driving action music for a hand-drawn cartoon shoot em up with insects in a garden at night with glowing fireflies, celesta and glockenspiel, soft synth arpeggios, light brushed drums and a warm bass, magical and nocturnal, fun and driving, steady tempo, instrumental, no vocals |

The user wished that the music sounds a little threatening at some places. Thus the cave, the cellar, the ant nest and
the night have a darker piece (one take each). The playful pieces of these places stay in the library only. The cave and
the night grew louder over their piece: `loudnorm=I=-16:LRA=1` (cave) and `LRA=3` (night) in ffmpeg made them even before
`make-loop.py`.

| Files                | Takes | Game                      | Prompt                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ----- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicCaveDark-*`    | 1     | `loop-musicCaveDark-1`    | Ominous echoing action music for a hand-drawn cartoon shoot em up with insects in a dark cave under rocks, deep slow taiko hits, a low cello and double bass ostinato in a minor key, dissonant low brass swells, dripping glassy plucks, tense and threatening but still a cartoon, driving, steady tempo, instrumental, no vocals |
| `musicCellarDark-*`  | 1     | `loop-musicCellarDark-1`  | Creepy suspenseful action music for a hand-drawn cartoon shoot em up with insects in an old dark stone cellar, low pizzicato strings in a minor key, an eerie harpsichord, bass clarinet and a ticking percussion, string tremolo stabs, dark and threatening but comical, driving, steady tempo, instrumental, no vocals           |
| `musicAntnestDark-*` | 1     | `loop-musicAntnestDark-1` | Menacing marching action music for a hand-drawn cartoon shoot em up with insects deep inside an underground ant nest, heavy war drums and a relentless snare march, low brass and tuba in a minor key, a grim army of ants on the move, tense and threatening but still a cartoon, driving, steady tempo, instrumental, no vocals   |
| `musicNightDark-*`   | 1     | `loop-musicNightDark-1`   | Eerie dark action music for a hand-drawn cartoon shoot em up with insects in a garden at night, a minor key celesta and music box melody, low string tremolo, deep soft drums and a pulsing bass, mysterious and threatening but magical, driving, steady tempo, instrumental, no vocals                                            |

### The variations after a workshop (2026-12-13)

The user's wish of 2026-12-13: after each workshop of a chapter, the music of the levels is a variation
(`FIGHT_VARIATIONS` in `src/audio/game-sounds.ts`). The first levels of a chapter have the piece of the place. The fork
workshop at the start of a chapter does not count. The take with the smaller loudness range is in the game, at −34 LUFS.

The way to a variation is a description: the tempo of the piece and its family of style, but other instruments and
another mood. The reference of the Music API (`conditioning_ref` with the old piece) gave near copies, also at its lowest
strength. Thus it is not in use.

| Files                 | Takes | Game                       | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------- | ----- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicAntnestDeep-*`  | 2     | `loop-musicAntnestDeep-2`  | Variation of an action music for a hand-drawn cartoon shoot em up with insects inside a dark underground ant nest, 107 bpm, minor key, sneaky groove deeper in the nest, low pizzicato strings, hollow log drums, marimba runs, contrabassoon and muted brass, dark and earthy but playful, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                                  |
| `musicAntnestAlarm-*` | 2     | `loop-musicAntnestAlarm-2` | Variation of an action music for a hand-drawn cartoon shoot em up with insects inside a dark underground ant nest, 107 bpm, minor key, alarm in the nest, rushing low string ostinato, heavy war drums and toms, rattling shakers, stabbing trombones and a dark choir pad, urgent and dangerous, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                            |
| `musicForestDeep-*`   | 2     | `loop-musicForestDeep-1`   | Variation of a lively Celtic action music for a hand-drawn cartoon shoot em up with insects on the floor of a shady forest, 140 bpm, deeper in a misty mushroom glade, plucked harp, low whistle, bass clarinet, frame drum and wooden percussion, mysterious minor key, playful, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                                            |
| `musicForestWild-*`   | 2     | `loop-musicForestWild-2`   | Variation of a lively Celtic action music for a hand-drawn cartoon shoot em up with insects on the floor of a shady forest, 140 bpm, a wild chase through dry autumn leaves, fast fiddles, bagpipe drone, big bodhran and stomps, accordion and a hunting horn, bold and breathless, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                                         |
| `musicPicnicDusk-*`   | 2     | `loop-musicPicnicDusk-2`   | Variation of a cheerful swinging action music for a hand-drawn cartoon shoot em up with insects at a summer picnic, the evening comes at the grill, hot minor key gypsy jazz, two fast rhythm guitars, a wild violin and growling muted trumpet, walking upright bass, brushed snare with stomps, glowing embers, cheeky and dangerous, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                      |
| `musicPicnicWasps-*`  | 2     | `loop-musicPicnicWasps-1`  | Variation of a cheerful swinging action music for a hand-drawn cartoon shoot em up with insects at a summer picnic, the wasps attack at night, minor key big band swing with surf guitar tremolo, buzzing low saxophones and trombones, pounding tom toms as in a jungle drum solo, sharp brass stabs, fast and menacing but playful, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                        |
| `musicPondStorm-*`    | 2     | `loop-musicPondStorm-1`    | Variation of a playful cartoon adventure music for a hand-drawn shoot em up with insects over a garden pond, a thunderstorm rolls in, minor key, rolling timpani and toms as thunder, rushing marimba and pizzicato strings as rain, bold low brass swells, galloping rhythm, wind-like flute runs, dramatic but cheeky, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                     |
| `musicPondNight-*`    | 2     | `loop-musicPondNight-2`    | Variation of a playful cartoon adventure music for a hand-drawn shoot em up with insects over a garden pond, the black swamp at night, spooky swamp blues and jazz, slide guitar, bass clarinet croaking as a frog, bubbling plucked bass, jaw harp, finger snaps and brushed drums with a heavy backbeat, mysterious vibraphone, sneaky and dangerous, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                      |
| `musicCellarCoal-*`   | 2     | `loop-musicCellarCoal-2`   | Variation of a sneaky playful cartoon action music for a hand-drawn shoot em up with insects in an old vaulted cellar, deep down at the coal and the glowing boiler, steam engine rhythm, clanking pipes and hammered iron percussion, hissing steam hits, chugging low strings, growling bass clarinet and muted trombones, gritty ragtime piano riff, sweaty and unstoppable, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals              |
| `musicCellarVault-*`  | 2     | `loop-musicCellarVault-2`  | Variation of a sneaky playful cartoon action music for a hand-drawn shoot em up with insects in an old vaulted cellar, the ancient vault under the house by candlelight, small gothic pipe organ with a catchy riff, pizzicato strings, harpsichord, tubular bells, ghostly theremin melody, bouncing double bass and swinging drums, spooky like a comic haunted castle, dangerous and fun, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals |

### The music of the bosses (2026-12-13)

The user's wish of 2026-12-12: each boss has its own battle music. `musicBoss` stays the music of the big caterpillar.
The same process as above (`BOSS_MUSIC` in `src/audio/game-sounds.ts`). The first two takes of the stag beetle had quiet
parts (a loudness range of 11 to 13 LU): takes 3 and 4 ask for full energy from the first second. The volume of each
loop gives −32 LUFS in the game, 2 dB more than the music of the places. In the last third of the phases of a boss, its
piece goes on 6 % faster (`setPace()` in `src/audio/player.ts`): no second file.

| Files                   | Takes | Game                         | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------- | ----- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicBossBullet-*`     | 2     | `loop-musicBossBullet-2`     | Relentless boss battle music for a hand-drawn cartoon game against a giant armored bullet ant, pounding tribal drums and hand percussion, distorted low bass riff, stabbing trombones and a war horn, tense and aggressive but playful, steady tempo, instrumental, no vocals                                                                                                                                                                                                                                                |
| `musicBossSeed-*`       | 2     | `loop-musicBossSeed-2`       | Comical heavy boss battle music for a hand-drawn cartoon game against a huge seed cracker ant with giant jaws, stomping tuba and bassoon, cracking wooden percussion and castanets, galloping strings and cheeky brass, clumsy but dangerous, driving, steady tempo, instrumental, no vocals                                                                                                                                                                                                                                 |
| `musicBossQueen-*`      | 2     | `loop-musicBossQueen-1`      | Majestic menacing boss battle music for a hand-drawn cartoon game against the giant ant queen in her nest, royal brass fanfare in a minor key, marching snare and timpani, fast low string ostinato and a dark choir pad, grand and threatening, driving, steady tempo, instrumental, no vocals                                                                                                                                                                                                                              |
| `musicBossCutter-*`     | 2     | `loop-musicBossCutter-2`     | Spinning frantic boss battle music for a hand-drawn cartoon game against a giant leafcutter ant that whirls sharp leaves, fast latin percussion, whirling flamenco guitar, sharp violin runs and staccato trumpets, fiery and dizzy, driving, steady tempo, instrumental, no vocals                                                                                                                                                                                                                                          |
| `musicBossCentipede-*`  | 2     | `loop-musicBossCentipede-1`  | Creepy fast boss battle music for a hand-drawn cartoon game against a giant centipede that burrows under dead leaves, skittering wooden percussion like a hundred legs, crawling chromatic bass clarinet and low cellos, sudden brass stabs, dark and breathless, driving, steady tempo, instrumental, no vocals                                                                                                                                                                                                             |
| `musicBossStag-*`       | 4     | `loop-musicBossStag-3`       | (takes 3 and 4) Epic heroic final boss battle music for a hand-drawn cartoon game against a mighty stag beetle knight in an autumn forest, full energy from the first second with no quiet parts, constant huge taiko drums, galloping strings, French horns with a bold minor key theme, clashing metal hits, grand duel, powerful and driving, steady tempo, instrumental, no vocals                                                                                                                                       |
| `musicBossFly-*`        | 2     | `loop-musicBossFly-2`        | Grotesque pompous boss battle music for a hand-drawn cartoon game against the giant fat Lord of the Flies who sits on a cream cake as a king, wheezing pipe organ and circus calliope, oompah tuba, buzzing distorted kazoo-like bass, heavy drums, mad waltz energy turned into a fast stomp, funny and disgusting and dangerous, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                     |
| `musicBossHarvestman-*` | 2     | `loop-musicBossHarvestman-1` | Eerie giant boss battle music for a hand-drawn cartoon game against a colossal harvestman on eight immensely long stilt legs that stamps over a picnic at dusk, huge slow stomps of deep drums under a fast nervous ostinato of plucked strings, theremin, low brass swells, ticking woodblocks like many legs, alien and towering, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                    |
| `musicBossWasp-*`       | 2     | `loop-musicBossWasp-1`       | Furious royal final boss battle music for a hand-drawn cartoon game against the giant queen of the wasps in her hall of paper combs, razor sharp fast violins that buzz and swarm as wasps, flamenco-like handclaps and snare rolls, proud minor key trumpet theme, pounding drums and electric bass, elegant and deadly duel with a swordswoman, very fast and driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                        |
| `musicBossDragonfly-*`  | 2     | `loop-musicBossDragonfly-2`  | High speed aerial duel boss battle music for a hand-drawn cartoon game against the giant Emperor Dragonfly over a pond, glittering fast harpsichord and hammered dulcimer arpeggios, whirring tremolo strings as four glass wings, heroic brass fanfare of an emperor, racing breakbeat drums with taiko hits, sudden sharp stops, brilliant and dangerous, very fast and driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                              |
| `musicBossCaddis-*`     | 2     | `loop-musicBossCaddis-1`     | Clunky heavy construction site boss battle music for a hand-drawn cartoon game against the Master Builder, a giant larva in a house of pebbles and shells in a brook, hammering anvils and stone percussion, rattling pebbles, wooden blocks, stomping tuba and bassoon riff, work song rhythm, grumpy bass accordion, unstoppable and funny, mid tempo stomp with strong groove, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                      |
| `musicBossMosquito-*`   | 2     | `loop-musicBossMosquito-1`   | Terrifying seductive final boss battle music for a hand-drawn cartoon game against the giant mosquito, the vampire of the pond, over still black water under a huge moon, gothic vampire tango with a high whining violin that bends like a mosquito, dark accordion bandoneon, low pizzicato double basses like a heartbeat, church bells, pounding tango drums and electric bass, bloodthirsty and elegant, fast and driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals |
| `musicBossDeathwatch-*` | 2     | `loop-musicBossDeathwatch-2` | Clockwork boss battle music for a hand-drawn cartoon game against a deathwatch beetle that knocks in an old wine barrel like a clock, loud ticking clock and wood knocks as the beat, cuckoo clock and music box melody turned evil, grandfather clock chimes, racing xylophone, staccato low strings, sudden stops where only the knocking goes on, tense and funny, fast and driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                         |
| `musicBossRoach-*`      | 2     | `loop-musicBossRoach-1`      | Wild boss battle music for a hand-drawn cartoon game against the Cockroach King in a hot boiler room, dirty surf rock guitar with ska horns, pots and pans and trash can percussion, frantic drums, a pompous royal brass fanfare that falls apart, crazy organ solo, filthy, cheeky, hard to stop, very fast and driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                                      |
| `musicBossWoodlouse-*`  | 2     | `loop-musicBossWoodlouse-1`  | Colossal final boss battle music for a hand-drawn cartoon game against the Iron Woodlouse, a giant armored creature that rolls over the cover of an ancient well, crushing heavy metal guitars with a huge pipe organ, anvils and iron chains as percussion, deep choir-like brass, rolling thunder toms, a slow heavy theme over fast double bass drums, tremendous weight, epic and grim with a wink, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                |

### The music of the maps (2026-12-17)

The user's wish of 2026-12-17: each chapter has its own map music (`MAP_MUSIC` in `src/content/music.ts`). The map, the
workshops and the gear screen of a chapter play it. `musicMap` stays the music of the tutorial. The prompts keep the
words of `musicMap` and add the place. The ant nest and the picnic grew louder after their start, and the cellar
changed much in loudness: before `make-loop.py`, `loudnorm` made them even (`I=-16`, `LRA=1`, the cellar `LRA=4`).

| Files                  | Takes | Game                        | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ----- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicMapAntnest-*`    | 2     | `loop-musicMapAntnest-2`    | Gentle adventurous map music for a hand-drawn cartoon game, a little journey through the tunnels of an underground ant nest, warm low marimba, soft clicking wooden percussion like busy ant feet, a tiptoeing pizzicato bass and a curious bassoon melody, earthy and a little secretive but friendly, not dark, light and warm, steady tempo, instrumental, no vocals                                                                                                                                               |
| `musicMapForest-*`     | 2     | (library only)              | Gentle adventurous map music for a hand-drawn cartoon game, a happy walk over the soft floor of a shady green forest, recorder and tin whistle melody, plucked harp and nylon guitar, soft frame drum, birdsong-like flute trills, calm and green and dreamy, light and warm, steady tempo, instrumental, no vocals                                                                                                                                                                                                   |
| `musicMapForestCalm-*` | 3     | `loop-musicMapForestCalm-3` | (the user, 2026-12-17: as the ant nest, but calmer; the first forest piece has about 151 bpm, the ant nest about 112) Calm gentle map music for a hand-drawn cartoon game, a slow peaceful walk over the soft mossy floor of a shady green forest, 90 bpm, a warm low marimba melody, soft clicking wooden percussion, a gentle tiptoeing pizzicato bass and a soft bassoon, a quiet recorder answers now and then, cozy and relaxed, calmer than an adventure, light and warm, steady tempo, instrumental, no vocals |
| `musicMapPicnic-*`     | 2     | `loop-musicMapPicnic-1`     | Gentle adventurous map music for a hand-drawn cartoon game, a sunny stroll across a summer picnic blanket in the grass, light accordion melody, cheerful whistling, ukulele strums, a bouncy upright bass and soft brushed snare, sunny and cheeky, light and warm, steady tempo, instrumental, no vocals                                                                                                                                                                                                             |
| `musicMapPond-*`       | 2     | `loop-musicMapPond-1`       | Gentle adventurous map music for a hand-drawn cartoon game, a calm journey along the reeds of a garden pond, flowing harp arpeggios, soft vibraphone, gentle water drop plucks, a warm clarinet melody and light hand percussion, calm and liquid and glittering, light and warm, steady tempo, instrumental, no vocals                                                                                                                                                                                               |
| `musicMapCellar-*`     | 2     | `loop-musicMapCellar-2`     | Gentle adventurous map music for a hand-drawn cartoon game, a careful journey through an old vaulted stone cellar by candlelight, a low clarinet melody in a minor key, music box bells, tiptoeing pizzicato strings and a soft slow echo, mysterious and a little threatening but still a cartoon, calm, steady tempo, instrumental, no vocals                                                                                                                                                                       |

### The music of the title (2026-12-17)

The user's wish of 2026-12-17, with the painted title picture: a cool theme in place of the sweet `musicMenu-2`. The
first round was too hard ("way more relaxed"), the calm take sounded like elevator music, the take with attitude was "a
bit too bad ass". The game plays the easygoing take as `musicMenu` (title, setup, settings). The user finds the other
takes great too: keep them for later, for example for a boss or a trailer. The words "brushes", "upright bass" and
"muted trumpet" lead to lounge music.

| Files                 | Takes | Game                    | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| --------------------- | ----- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicTitle80s-*`     | 2     | (library only)          | Badass swaggering main title theme for a hand-drawn cartoon action game about a tough little ladybug hero with aviator goggles and leather straps, in the style of an 1980s action movie, big punchy gated drums, a crunchy overdriven electric guitar riff, heroic synth brass and a bold minor key melody, bass guitar, cool and confident with a wink, mid tempo heavy groove, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                                    |
| `musicTitleWestern-*` | 2     | (library only)          | Badass swaggering main title theme for a hand-drawn cartoon action game about a tough little ladybug hero with aviator goggles and leather straps, a cartoon western showdown, a cool whistled melody, twangy baritone electric guitar, a heroic trumpet, stomping drums with handclaps and a cracking whip, deep low strings, cool and confident with a wink, mid tempo heavy groove, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                               |
| `musicTitleRock-*`    | 2     | (library only)          | Badass swaggering main title theme for a hand-drawn cartoon action game about a tough little ladybug hero with aviator goggles and leather straps, heavy rock drums and a distorted bass riff with a big orchestra, bold brass hits and a heroic French horn melody, fast strings, playful percussion, like the opening of a cartoon adventure series, cool and confident with a wink, driving, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                                                                                      |
| `musicTitleCalm-*`    | 1     | (library only)          | Relaxed laid-back cool main title theme for a hand-drawn cartoon game about a tough little ladybug hero with aviator goggles who stands calmly on a flower pot in the warm morning sun, 80 bpm, a slow easy groove, brushed drums with a soft kick, a warm round upright bass, a lazy twangy electric guitar with a little tremolo, a few soft muted trumpet notes, relaxed confident swagger, unhurried and sunny, cool but calm, no build up and no drops, steady tempo, instrumental, no vocals                                                                                |
| `musicTitleCool-*`    | 1     | (library only)          | Cool main title theme with attitude for a hand-drawn cartoon game about a tough little ladybug hero with aviator goggles who waits for the next fight, 95 bpm, a head-nodding groove, punchy dry drums with a fat kick and snare, a deep gritty bass riff, a fuzzy overdriven electric guitar riff, a confident whistled melody, a few short brass stabs, laid-back swagger but tough, not epic and not loud, not jazz and not lounge, steady tempo, no build up and no drops, instrumental, no vocals                                                                            |
| `musicTitleEasy-*`    | 1     | `loop-musicTitleEasy-1` | Cool easygoing main title theme for a hand-drawn cartoon game about a little ladybug hero with aviator goggles who stands confidently on a flower pot in the morning sun, 90 bpm, a relaxed head-nodding groove, light dry drums with a soft kick and a crisp snare, a warm bouncy bass line, a clean electric guitar riff with only a little crunch, a confident whistled melody, a touch of playful percussion, cool and friendly with a little swagger, not tough and not aggressive, not jazz and not lounge, steady tempo, no build up and no drops, instrumental, no vocals |

## Prompts of the feedback of the game (2026-12-03)

The heartbeat in the game is code, not a recording: a loop of a heartbeat stumbles at its seam. The game plays the two
beats once a second.

| Files             | Seconds | End | Game                   | Prompt                                                                       |
| ----------------- | ------- | --- | ---------------------- | ---------------------------------------------------------------------------- |
| `heartbeat-*`     | 3.0     | L   | (code: two sine beats) | A soft slow heartbeat, a low warm thump thump, calm but tense, continuous    |
| `lootDrop-*`      | 0.5     | P   | 1                      | Small glowing pollen grains pop out and fall, a soft tiny sparkly plink      |
| `capsuleAppear-*` | 0.8     | P   | 1                      | A power-up capsule appears, a short bright magical shimmer pop               |
| `rocketWhistle-*` | 3.0     | L   | loop-rocketWhistle-1   | A small chestnut rocket flies through the air, a continuous whistling whoosh |
| `shieldEnd-*`     | 0.7     | P   | 3                      | A protective shield fades away, a soft descending glassy shimmer             |
| `bossIntro-*`     | 2.0     | B   | 1                      | A giant boss appears, an ominous deep drum hit with a rising dark swell      |
| `levelUnlock-*`   | 1.2     | P   | 1                      | A new level unlocks on a map, a cheerful magical chime with a little fanfare |

## Prompts of the rare details and of the places (2026-12-03)

A: "calm natural ambience, quiet background sound, no music, no voices, seamless loop" (with `loop: true`, 16 s).
`make-loop.py --start 0.5 --end 0.5 --fade 1.5 --length 0 --bitrate 48k` made loops of 13.5 s.

| Files               | Seconds | End | Game                 | Prompt                                                                                                 |
| ------------------- | ------- | --- | -------------------- | ------------------------------------------------------------------------------------------------------ |
| `frassDrop-*`       | 0.6     | P   | 1                    | A soft round ball drops and lands with a small wet plop                                                |
| `leafCut-*`         | 0.5     | P   | 2                    | Ant jaws snip off a piece of a leaf, a short crisp snip                                                |
| `beamGlance-*`      | 0.6     | P   | 1                    | A beam of light glances off a shiny shell, a short bright glassy ping                                  |
| `processionMarch-*` | 1.5     | P   | 2                    | A long line of caterpillars marches in, many tiny soft feet shuffle together                           |
| `ambGarden-*`       | 16      | A   | loop-ambGarden-1     | A sunny garden in summer, soft birdsong far away, a gentle breeze in the leaves, distant bees          |
| `ambPond-*`         | 16      | A   | loop-ambPond-1       | A quiet garden pond, soft water lapping, a frog far away, gentle dragonfly wings                       |
| `ambSunflowers-*`   | 16      | A   | loop-ambSunflowers-1 | A warm sunflower field in summer, crickets, a soft wind through tall plants                            |
| `ambAutumn-*`       | 16      | A   | loop-ambAutumn-1     | An autumn garden, dry leaves rustle in a soft wind, a crow far away                                    |
| `ambGreenhouse-*`   | 16      | A   | loop-ambGreenhouse-1 | Inside a warm greenhouse, soft water drips, quiet humid air, a faint warm hum                          |
| `ambCellar-*`       | 16      | A   | loop-ambCellar-1     | A vaulted stone cellar, quiet cool air, slow water drops echo softly                                   |
| `ambAntnest-*`      | 16      | A   | loop-ambAntnest-1    | Inside an ant nest under the ground, soft busy scratching of many small legs, a dull earthy rumble     |
| `ambPicnic-*`       | 16      | A   | loop-ambPicnic-1     | A summer meadow at a picnic, birds far away, a soft wind in the grass                                  |
| `ambForest-*`       | 16      | A   | loop-ambForest-1     | The floor of a forest in the shade, soft birdsong in the trees, rustling leaves, a woodpecker far away |
| `ambCave-*`         | 16      | A   | loop-ambCave-1       | A cave under rocks, slow water drops with a soft echo, a deep quiet hum of the earth                   |
| `ambNight-*`        | 16      | A   | loop-ambNight-1      | A garden at night, crickets chirp, a soft wind, an owl far away                                        |

## Prompts of the shower of rain (2026-12-03)

For the hazard level "Regenschauer" in the tutorial. The loops are `make-loop.py --length 2.4`. The level wires them in
`content/sounds.ts` (`rainLoop`, `raindropSplash`).

| Files              | Seconds | End | Game                | Prompt                                                                                                           |
| ------------------ | ------- | --- | ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `rainLoop-*`       | 3.0     | L   | `loop-rainLoop-1…3` | A shower of big rain drops falls on leaves and grass in a garden, a soft steady patter of many drops, continuous |
| `raindropSplash-*` | 0.6     | P   | 1…3                 | A giant raindrop bursts into a splash of water, a short wet cartoon splash pop                                   |

## Prompts of the last gaps (2026-12-03)

The tutorial had borrowed sounds for a flower and for a step of a lesson, and the carriers of the ant queen were silent
when they rush and when they flee. The carriers fly: the first prompts with legs did not fit them. Their takes stay
here as `antPatter-*` and `antScurry-*` for a later sound of ants that run.

| Files          | Seconds | Style | Game                | Prompt                                                                                             |
| -------------- | ------- | ----- | ------------------- | -------------------------------------------------------------------------------------------------- |
| `flowerGlow-*` | 1.0     | play  | 1 to 3 (candidates) | A little ladybug reaches a glowing flower, a soft warm magical shimmer with a gentle rising chime  |
| `lessonStep-*` | 0.8     | ui    | 1 to 3 (candidates) | A small step of a lesson is done, a short bright cheerful two-note chime with a soft sparkle       |
| `bearerRush-*` | 1.0     | play  | 1 to 3 (at random)  | A few flying ants beat their wings faster as they carry a heavy load, a short rising strained buzz |
| `bearerFlee-*` | 1.5     | play  | 1 to 3 (at random)  | A few flying ants fly up and away in a hurry, a buzz that rises and fades into the distance        |
| `antPatter-*`  | 1.0     | play  | (library only)      | A small ant suddenly rushes forward, a quick busy patter of tiny legs on the ground                |
| `antScurry-*`  | 1.0     | play  | (library only)      | A small frightened ant runs away fast, a hasty scurry of tiny legs that fades away                 |

## Prompts of the weather of the shower of rain (2026-12-03)

The player wanted a sound of rain for the whole level. It replaces the sound of the place, as a place does: end A and
`make-loop.py` as in "Prompts of the rare details and of the places" (16 s, two takes, loops of 13.5 s).

| Files       | Seconds | End | Game                          | Prompt                                                                                                                                     |
| ----------- | ------- | --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `ambRain-*` | 16      | A   | `loop-ambRain-1`, `-2` (A, B) | A garden in a summer shower of rain, steady soft rain falls on leaves and grass, gentle patter, a soft rumble of distant thunder, no birds |

The player wanted calm music in place of the fight music, and the weather of a storm: a thunder after each lightning.
The music is as the other music (ElevenLabs Music, 60 s, two takes; the game uses the take with the smaller loudness
range). The thunder is as the takes of end P (3.5 s, three takes; the game picks one at random for each lightning).

| Files         | Seconds | End | Game               | Prompt                                                                                                                                                                                                                                                                            |
| ------------- | ------- | --- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicRain-*` | 60      | —   | `loop-musicRain-1` | Calm gentle music for a rain shower in a hand-drawn cartoon game about a brave little ladybug in a garden, soft piano and light pizzicato strings like falling drops, a warm cello, soft celesta, a little mysterious but cozy, slow steady tempo, quiet, instrumental, no vocals |
| `thunder-*`   | 3.5     | P   | 1…3                | A clap of thunder in a summer storm, a sharp crack and a long deep rolling rumble that fades, no rain                                                                                                                                                                             |

## Prompts of the fliers of the scenery (2026-12-03)

The dragonflies over the pond and the moths at the lantern at night are scenery: the sim does not know them. Each scene
with fliers has a quiet loop (`make-loop.py --length 5.4`), 3 dB under the sound of the place. The game uses the take
without a whine: `f0.py` found 40 Hz in `dragonflyWings-1` (the real wingbeat of a dragonfly is about 30 to 50 Hz) and a
strong tone at 800 Hz in the other two. `mothFlutter-3` has almost no tone, as a soft flutter.

| Files              | Seconds | Style | Game                    | Prompt                                                                                                                             |
| ------------------ | ------- | ----- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `dragonflyWings-*` | 6.0     | loop  | `loop-dragonflyWings-1` | A few dragonflies hover and dart low over a pond, a dry papery whirring of big wings in short bursts with quiet pauses, continuous |
| `mothFlutter-*`    | 6.0     | loop  | `loop-mothFlutter-3`    | A few moths flutter around a lamp at night, a soft dusty fluttering of wings with tiny taps against the glass, continuous          |

## Prompts of the new fliers and of the storm (2026-12-04)

The scenery got more fliers: house flies (garden, picnic, cellar, forest), bumblebees (sunflowers, greenhouse), gnats
(forest) and butterflies (garden, forest, autumn). Real butterflies are silent: they have no sound. The fight with the
big caterpillar got a storm with rain and thunder, but no wind. The game uses the take nearest to the real wingbeat
(`f0.py`): a house fly beats its wings about 190 times a second, a bumblebee about 130 times (usual values from the
literature). The gnats have almost no tone: the take with the clearest whine. The storm uses the steadiest loop (LRA
2.9). The wind follows the drizzle of the storm; a shower of rain has no drizzle and thus no wind.

| Files             | Seconds | Style    | Game                   | Prompt                                                                                                          |
| ----------------- | ------- | -------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- |
| `houseFlyBuzz-*`  | 6.0     | loop     | `loop-houseFlyBuzz-3`  | A few house flies circle and land, a busy humming buzz that comes and goes, continuous (190 Hz)                 |
| `bumblebeeBuzz-*` | 6.0     | loop     | `loop-bumblebeeBuzz-3` | A fat bumblebee flies from flower to flower, a deep warm humming buzz that comes and goes, continuous (129 Hz)  |
| `gnatWhine-*`     | 6.0     | loop     | `loop-gnatWhine-2`     | A small cloud of tiny gnats dances in the air, a very soft thin high whine, continuous                          |
| `stormWind-*`     | 12.0    | ambience | `loop-stormWind-2`     | A stormy wind blows through an old tree, gusts that rise and fall, leaves rustle and branches creak, continuous |

## Prompts of the calls of the bosses (2026-12-07)

A boss cries out only at its entrance and at a new phase (the user's rule). Its call in a phase is no cry: the big
caterpillar drums its jaws on its twig, as real caterpillars send signals, and the ant queen chirps a command. Before,
the call was the roar 1.25 times as fast (`bossCall-*` is an older try that did not fit the boss). The user left the
choice to the agent, which cannot listen: it measured the takes. `caterpillarDrum-3` is a steady roll (9 knocks,
0.100 ± 0.011 s apart, 1.36 s); take 1 is uneven, take 2 has only 3 knocks. `queenCommand-1` has clicks and a chirp
(4 onsets) and few deep tones (8 % under 300 Hz); take 2 has more deep tones, take 3 is one hiss without clicks.

| Files               | Seconds | Style | Game                | Prompt                                                                                                                                                     |
| ------------------- | ------- | ----- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `caterpillarDrum-*` | 1.4     | play  | `caterpillarDrum-3` | A big caterpillar drums its hard jaws on a wooden twig to call its young, a fast rhythmic series of dry wooden knocks and scrapes, organic, no voice       |
| `queenCommand-*`    | 0.9     | play  | `queenCommand-1`    | An ant queen gives a sharp order to her soldiers, a short raspy stridulating chirp with two quick clicks of her mandibles, insect sound, no roar, no growl |

## Prompts of the drops (2026-12-07)

The weapon capsules are gone; four drops in soap bubbles took their place (see "Drops" in `CAMPAIGN.md`). The old
takes `capsule-*` now play when the player buys an upgrade in the workshop (`upgradeBought`); `capsuleAppear-*` stays
in the library only. All takes are candidates in the sound lab; candidate A plays until the user chooses.

| Files          | Seconds | Style | Game        | Prompt                                                                                            |
| -------------- | ------- | ----- | ----------- | ------------------------------------------------------------------------------------------------- |
| `dropAppear-*` | 0.8     | play  | all, A to C | A soap bubble with a small treasure inside floats in, a soft shimmering wobble, light and magical |
| `dropSpot-*`   | 0.9     | play  | all, A to C | A soap bubble pops and a warm healing chime rises, a lost life comes back, bright and happy       |
| `dropCharge-*` | 0.9     | play  | all, A to C | A soap bubble pops and a small round clicks into place, a satisfying wooden reload clack          |
| `dropShield-*` | 1.2     | play  | all, A to C | A soap bubble pops and a shimmering shield of dew wraps around, a glassy watery shimmer, magical  |
| `dropRush-*`   | 1.0     | play  | all, A to C | A soap bubble pops and a sugar rush kicks in, a quick rising sparkly zing, energetic              |
| `boostEnd-*`   | 0.6     | play  | all, A to C | A magic shield of water fades away, a soft short descending glassy shimmer                        |

## Prompts of the court of the queen (2026-12-08)

The court of the queen of the ants drums in the beat of the alarm of her nest, from her phase 2 on (see "Her command"
and the alarm in `DESIGN.md`). All takes are candidates in the sound lab; candidate A plays until the user chooses.

| Files         | Seconds | Style | Game        | Prompt                                                                                                                                                                        |
| ------------- | ------- | ----- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `courtDrum-*` | 0.9     | boss  | all, A to C | A crowd of hundreds of ants drums their heads on a hollow floor of packed earth in alarm: one heavy, muffled double thump like a heartbeat, deep and ominous, under the earth |

## Prompts of the deaths of the ants and the tricks of Seven (2026-12-09)

The user's wish: each kind of ant dies with its own sound; the flying ant, the simplest ant, keeps `death-1-1`. Seven
flies a trick before he lands at a workshop of the ant nest: a somersault (`trickFlip`) or a twisting somersault
(`trickTwist`). All takes are candidates in the sound lab; candidate A plays until the user chooses. The set cost about
330 credits. A first run of the same set was lost: ffmpeg was not in the path, and `make-sounds.sh` deletes its raw
files at its end. Now the script stops before the first request when ffmpeg, ffprobe or bc is missing.

| Files               | Seconds | Style | Game        | Prompt                                                                                                                                                    |
| ------------------- | ------- | ----- | ----------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trickFlip-*`       | 0.9     | play  | all, A to C | A small ladybug does a quick somersault in the air: a playful airy whoosh that swirls once around, with a tiny happy flutter of wings at the end          |
| `trickTwist-*`      | 1.1     | play  | all, A to C | A small ladybug spins in a twisting corkscrew somersault in the air: a playful rising spiral whoosh that whirls around twice, then a bright happy flutter |
| `deathCarpenter-*`  | 0.6     | play  | all, A to C | A big black carpenter ant is squashed: a dry woody crunch like a snapping twig, with a short squeak                                                       |
| `deathFireant-*`    | 0.6     | play  | all, A to C | A tiny red fire ant pops: a short sizzling pop like a hot ember that goes out, with a tiny squeak                                                         |
| `deathLeafcutter-*` | 0.6     | play  | all, A to C | A leafcutter ant pops and drops its leaf: a soft crunchy pop with a papery rustle of a leaf                                                               |
| `deathWoodant-*`    | 0.6     | play  | all, A to C | A wood ant pops with a sour fizz: a short crunchy pop with a little hiss of acid spray                                                                    |
| `deathArmyant-*`    | 0.6     | play  | all, A to C | A hard armored army ant cracks: a sharp crunchy snap with a quick clicking of mandibles                                                                   |
| `deathKamikaze-*`   | 0.6     | play  | all, A to C | A swollen ant bursts: a wet sticky gooey splat pop, like a bubble of glue that bursts                                                                     |
| `deathTrapjaw-*`    | 0.6     | play  | all, A to C | An ant with long jaws dies: its jaws snap shut a last time with a springy twang, then a crunchy pop                                                       |
| `deathGuard-*`      | 0.6     | play  | all, A to C | An armored ant with a hard round head cracks open like a nut: a hard woody crack with a hollow knock                                                      |
| `deathSoldier-*`    | 0.7     | boss  | all, A to C | A big soldier ant falls: a heavy crunchy thud of armor with a short deep grunt                                                                            |
| `deathBearer-*`     | 0.8     | boss  | all, A to C | A big armored carrier ant collapses: a heavy hollow crunch of its armor and a low thud on the earth                                                       |

## Prompts of the ants of the hazard levels (2026-12-10)

The user's wish: each kind of ant dies with its own sound, also the winged male and the young queen of the nuptial flight
and the honeypot ant of the honey chamber. A hit on the ball of honey sounds sticky, and an ant that lays honey plops.
All takes are candidates in the sound lab; candidate A plays until the user chooses. The first run of `hitHoney` asked
for 0.4 seconds: the API needs at least 0.5.

| Files             | Seconds | Style | Game        | Prompt                                                                                                                       |
| ----------------- | ------- | ----- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `deathDrone-*`    | 0.5     | play  | all, A to C | A small dark winged ant is hit in flight: a short dry crispy pop with a quick flutter of thin wings that stops at once       |
| `deathPrincess-*` | 0.8     | play  | all, A to C | A large golden winged young ant queen is defeated: a soft round pop with a sparkly golden chime and a short flutter of wings |
| `deathHoneypot-*` | 0.9     | play  | all, A to C | A big ant with a belly full of honey bursts: a thick wet sticky splat, a gooey glorp of honey that splashes out              |
| `hitHoney-*`      | 0.5     | play  | all, A to C | A small seed hits a tight round ball full of honey: a short soft sticky thwack, a muffled wet thump                          |
| `honeyDrop-*`     | 0.5     | play  | all, A to C | A thick drop of honey drips down: a soft slow gooey plop, sticky and cute                                                    |

## Prompts of the finale drum (2026-12-10)

The ticks of the finale drum of the "Kernspucker" (a prototype of the upgrades, the user's wish): in the last 6 stones
before the blast stone, each shot ticks. The game plays the takes two half tones higher at each step and a little
louder (`finaleTick1` to `finaleTick5`, `tickAt()` in `src/content/sounds.ts`). All takes are candidates in the sound
lab; candidate A plays.

| Files          | Seconds | Style | Game        | Prompt                                                                                                               |
| -------------- | ------- | ----- | ----------- | -------------------------------------------------------------------------------------------------------------------- |
| `finaleTick-*` | 0.5     | play  | all, A to C | One short crisp tick of a small wooden and brass toy ratchet, a single dry bright click like a fuse counter, no echo |

## Prompts of the seed cracker (2026-12-10)

The mini boss of chapter 1 (see DESIGN.md): its attacks and the bounce of its big seeds. All takes are candidates in the
sound lab; candidate A plays.

| Files          | Seconds | Style | Game        | Prompt                                                                                                                  |
| -------------- | ------- | ----- | ----------- | ----------------------------------------------------------------------------------------------------------------------- |
| `seedCrack-*`  | 0.7     | play  | all, A to C | Huge ant jaws crack a hard seed: a loud dry woody crunch and snap, with small shards that scatter                       |
| `seedToss-*`   | 0.6     | play  | all, A to C | A big ant flings a heavy seed with its head: a quick strong swoosh throw with a short grunt                             |
| `seedSlam-*`   | 1.2     | play  | all, A to C | A big ant slams its hard head against an earthen ceiling: a heavy dull thud, then grains of seed rattle and patter down |
| `bossLeap-*`   | 0.8     | play  | all, A to C | A heavy armored ant jumps high into the air: a strong springy push off the ground and a rising whoosh                   |
| `leapLand-*`   | 1.0     | boss  | all, A to C | A heavy armored ant lands hard on an earthen floor: a deep heavy thump with a short crunch and dust                     |
| `seedBounce-*` | 0.5     | play  | all, A to C | A big hard seed bounces off an earthen wall: a short hollow woody tock                                                  |

## Prompts of the two mini boss prototypes (2026-12-10)

The giant leafcutter and the bullet ant, two prototypes of mini bosses (see DESIGN.md). The user asked for own sounds
after the first plays. All takes are candidates in the sound lab; candidate A (take 1) plays. The targets: hits −37,
attacks −29 to −35, the cry of the bullet ant −24 (as the roar of the bosses), the deaths −26 (as the death of the
bosses).

| Files            | Seconds | Style | Game        | Prompt                                                                                                                                   |
| ---------------- | ------- | ----- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `cutterFan-*`    | 0.8     | play  | all, A to C | A giant ant fans out sharp leaf blades in its jaws: a quick scissor snip and a dry papery rattle of crisp leaves                         |
| `bladeThrow-*`   | 0.9     | play  | all, A to C | A volley of sharp spinning leaves is flung through the air: a fast fluttering whoosh with whirring leafy spins                           |
| `bladeTorn-*`    | 0.5     | play  | all, A to C | A crisp green leaf blade is torn apart by a small stone: a short sharp papery rip with a tiny flutter                                    |
| `whirlSpin-*`    | 3       | boss  | all, A to C | A big ant spins fast inside a whirlwind of leaves: a rushing leafy cyclone that rustles and swooshes round and round, rising and falling |
| `whirlBurst-*`   | 1       | play  | all, A to C | A whirlwind of leaves bursts apart: a big leafy whoosh and a scatter of fluttering leaves that fly away in all directions                |
| `ringCatch-*`    | 0.5     | play  | all, A to C | A small pebble hits a fast spinning shield of leaves and glances off: a short leafy thwack with a light rustle                           |
| `cutterDizzy-*`  | 1.2     | play  | all, A to C | A dizzy cartoon bug wobbles after a fast spin: a woozy descending warble with a soft rustle of leaves                                    |
| `cutterWhet-*`   | 1.1     | play  | all, A to C | A giant ant sharpens its scissor jaws by rubbing them together: quick scraping strokes of hard horn blades, like shears being whetted    |
| `cutterEmerge-*` | 1.2     | play  | all, A to C | A big ant bursts up out of a pile of dry cut leaves: a loud rustling crunch of leaves and a flutter of wings that take off               |
| `cutterDeath-*`  | 1.8     | boss  | all, A to C | A giant leafcutter ant shrieks as it falls apart: a high buzzing insect screech that fades, with a shower of rustling leaves             |
| `laneWarn-*`     | 0.8     | play  | all, A to C | A big ant scratches the ground with its claws, ready to dash: a rising skittering hiss full of tension                                   |
| `bulletDash-*`   | 0.7     | play  | all, A to C | A big hard ant dashes past at great speed: a sharp fast skitter of claws and a quick hard whoosh                                         |
| `venomSpit-*`    | 0.5     | play  | all, A to C | A big ant squirts a drop of venom from its stinger: a short wet stinging spit with a tiny hiss                                           |
| `bulletPant-*`   | 1.4     | play  | all, A to C | A tired big insect pants hard: quick raspy clicking breaths, huffing and wheezing                                                        |
| `burrowBurst-*`  | 1.2     | boss  | all, A to C | A big ant bursts out of a hole in the earth: a crumbling burst of soil, clods of dirt thump and scatter                                  |
| `bulletCry-*`    | 1.6     | boss  | all, A to C | A furious giant black ant screams: a harsh raspy insect shriek with angry clicking jaws                                                  |
| `bulletDeath-*`  | 1.8     | boss  | all, A to C | A giant black ant gives a last angry shriek that breaks and fades, with a dry crackle of its armor                                       |

## Prompts of the own cries of the bosses (2026-12-10)

The user's wish: no shared roar, each boss has its own cry. The big caterpillar, the seed cracker, the ant queen and
the giant leafcutter shared the roar (`bossRoarGrowl-*`) and its faster variation for the cry of rage. Now each boss has
its own roar, and its cry of rage is its own roar, 1.12 times as fast (the bullet ant: `bulletCry-*`). The takes
`bossRoar-*`, `bossRage-*` and `bossRoarGrowl-*` stay here; the game no longer uses them. Also in this table: the loop of
the whirl of the giant leafcutter (made with `make-loop.py --length 2.4`) and its short start, and two sounds of the bullet
ant that were borrowed before (her rear before a salvo, her way back in at an edge). All takes are candidates;
candidate A (take 1) plays. The targets: the cries −24, the loop −32, the start of the whirl −30, the rear −33, the way
back in −32.

| Files               | Seconds | Style | Game                                       | Prompt                                                                                                                     |
| ------------------- | ------- | ----- | ------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `caterpillarRoar-*` | 2       | boss  | all, A to C                                | A huge caterpillar rears up and bellows: a deep wet gurgling bellow with a slimy rumble, threatening, not a cat, not a dog |
| `crackerRoar-*`     | 1.8     | boss  | all, A to C                                | A big ant with a giant armored head roars: a heavy crunchy grinding growl with loud clacking jaws                          |
| `queenRoar-*`       | 2       | boss  | all, A to C                                | A giant ant queen gives a furious command: a regal piercing shriek with a ringing insect trill, proud and angry            |
| `cutterRoar-*`      | 1.8     | boss  | all, A to C                                | A giant leafcutter ant shrieks: a sharp screech with fast scissor snaps and a rush of rustling leaves                      |
| `whirlStart-*`      | 0.8     | play  | all, A to C                                | A big ant starts to spin and leaves swirl up around it: a short rising leafy whoosh that speeds up                         |
| `whirlLoop-*`       | 3       | loop  | `loop-whirlLoop-1` to `-3` (2.4 s), A to C | A steady fast whirlwind of rustling leaves that spins round and round, a continuous leafy swirl and whoosh                 |
| `bulletRear-*`      | 0.6     | play  | all, A to C                                | A big ant lifts its heavy back end and aims its stinger: a creaking stretch of hard shell and a rising wet hiss            |
| `bulletReturn-*`    | 0.6     | play  | all, A to C                                | A fast big ant skids around and darts back in: a short scrape of claws on earth and a quick whoosh                         |

## Prompts of the phases 4 and 5 of the queen (2026-12-10)

The queen of the ants got 5 phases (see DESIGN.md). Her smash (phase 4) and her whirl (phase 5) got their own sounds.
The other parts of the two attacks use her sounds from before: her aim (`queenAim`), her ram (`queenRam`), her swell
(`queenSwell`) and the ring (`ringBurst`). All takes are candidates in the sound lab; candidate A (take 1) plays. The
targets: −29 for both, as her ram and her spray.

| Files         | Seconds | Style | Game        | Prompt                                                                                                                                       |
| ------------- | ------- | ----- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `queenHalt-*` | 0.8     | play  | all, A to C | A big flying insect brakes hard in mid air: a short rushing whoosh that stops with a heavy wet thump and a creak of a swelling belly         |
| `acidWhirl-*` | 2.8     | play  | all, A to C | A giant ant queen spins three hissing jets of acid around her: a long wet sizzling spray that whirls round and round, swooshing and bubbling |

## Prompts of the attack of the trap-jaw ant (2026-12-12)

The user did not hear the attack of the trap-jaw ant coming. Thus its attack got a warning when it opens its jaws
(`jawOpen`), a sound of its jump (`jawDash`), and a much louder snap (`jawStrike`: the sound `jawSnap` of the game plays
it; the files `jawSnap-*` stay only in the library). All takes are candidates in the sound lab; candidate A (take 1)
plays.

| Files         | Seconds | Style | Game                    | Prompt                                                                                                                                                    |
| ------------- | ------- | ----- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `jawOpen-*`   | 0.7     | play  | all, A to C             | An ant slowly cocks its long jaws wide open like a spring trap: a fast rising ratchet of dry wooden clicks that gets tighter and tighter, a clear warning |
| `jawDash-*`   | 0.5     | play  | all, A to C             | An insect flings itself through the air in a flash: a very fast sharp whip whoosh that rushes past, with a springy twang at its start                     |
| `jawStrike-*` | 0.7     | play  | all, A to C (`jawSnap`) | A big steel-hard insect trap snaps shut with full force: one loud crisp crack like a mouse trap, with a short punchy shock wave thump after it            |

## Prompts of the cave-in (2026-12-07)

The hazard level "Cave-in" of chapter 1 (see "The cave-in" in `CAMPAIGN.md`), and the snap of the trap-jaw ant. All
takes are candidates in the sound lab; candidate A plays until the user chooses. The whole set, with the two takes of
the music, cost about 475 credits.

| Files              | Seconds | Style | Game                     | Prompt                                                                                                                                                                                                                                                                                                                                                           |
| ------------------ | ------- | ----- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ambCavein-*`      | 14      | loop  | `loop-ambCavein-1`, `-2` | A deep underground rumble of shifting earth in an ant tunnel, low groaning soil, small trickles of falling sand and pebbles                                                                                                                                                                                                                                      |
| `caveinCrumb-*`    | 0.6     | play  | all, A to C              | A small clump of dry earth drops onto packed soil with a soft crumbly thud                                                                                                                                                                                                                                                                                       |
| `caveinRoot-*`     | 0.8     | play  | all, A to C              | A long dry root falls flat onto the earth with a hollow woody thump and a little dust                                                                                                                                                                                                                                                                            |
| `caveinClod-*`     | 1.0     | play  | all, A to C              | A heavy clod of earth slams onto the ground with a deep thud and crumbles apart                                                                                                                                                                                                                                                                                  |
| `clodBurst-*`      | 0.6     | play  | all, A to C              | A clump of dry soil bursts into crumbs when a pellet hits it, a crumbly pop                                                                                                                                                                                                                                                                                      |
| `caveinCollapse-*` | 3       | epic  | all, A to C              | A tunnel of earth collapses with a long rumbling crash of falling soil and stones                                                                                                                                                                                                                                                                                |
| `jawSnap-*`        | 0.5     | play  | all, A to C              | The jaws of an insect snap shut with an extremely fast sharp click, a tiny springy snap                                                                                                                                                                                                                                                                          |
| `musicCavein-*`    | 60      | —     | `loop-musicCavein-1`     | Tense urgent music for a cave-in deep inside an underground ant nest in a hand-drawn cartoon game about a brave little ladybug, rumbling low taiko drums and timpani, a nervous pizzicato string ostinato, low bassoon and tuba, creaking wood block hits like falling clods, suspense that builds, playful but dangerous, steady tempo, instrumental, no vocals |

The user found the sounds not menacing (2026-12-08): a second set with the style `boss` or `epic` and heavy words
replaced them in the game. The first set stays in the library. The roots are not in the game any more (the user found
them silly, 2026-12-08): `caveinRoot` and `caveinRootSlam` stay only in the library.

| Files              | Seconds | Style | Game                           | Prompt                                                                                                                                    |
| ------------------ | ------- | ----- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `ambCaveinDeep-*`  | 14      | boss  | `loop-ambCaveinDeep-1`, `-2`   | An ominous deep underground rumble, the earth groans and cracks overhead, menacing low bass, distant rocks falling, tense and threatening |
| `caveinThud-*`     | 0.8     | boss  | all, A to C (`caveinCrumb`)    | A heavy chunk of earth crashes down onto the ground with a deep booming thud and gritty crumbling debris                                  |
| `caveinRootSlam-*` | 1.0     | boss  | all, A to C (`caveinRoot`)     | A thick root snaps from the ceiling and slams onto the ground with a deep heavy woody crack and thud                                      |
| `caveinBoom-*`     | 1.4     | epic  | all, A to C (`caveinClod`)     | A huge boulder of earth crashes down with a massive deep boom, the ground shakes, rocks and soil scatter                                  |
| `clodCrunch-*`     | 0.8     | boss  | all, A to C (`clodBurst`)      | A big clod of earth is shot and explodes into crumbling rocks and dirt, a crunchy heavy burst                                             |
| `caveinRoar-*`     | 4       | epic  | all, A to C (`caveinCollapse`) | A whole underground tunnel collapses, a terrifying deep roar of tons of earth and rocks crashing down, long rumble                        |
| `roofCrack-*`      | 1.0     | boss  | all, A to C                    | The earth roof of a tunnel cracks overhead with a sharp ominous creak, followed by trickling sand                                         |

The music: take 1 has the smaller loudness range (7.5 LU against 9.8). It grew from −18.2 to −14.6 LUFS from its start
to its end: it was made even with `loudnorm=I=-16:LRA=1` before `make-loop.py`. The loop has −17.5 LUFS integrated.

## Prompts of the flood (2026-12-13)

The hazard level "The Flood" of chapter 1 (see "The flood" in `CAMPAIGN.md`). All takes are candidates in the sound lab.

| Files         | Seconds | Style    | Game                                  | Prompt                                                                                                                                                 |
| ------------- | ------- | -------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `floodLoop-*` | 14      | ambience | `loop-floodLoop-1`, `-2` (`ambFlood`) | Deep water rushes and gurgles through an underground earth tunnel, steady low flood water stream in a small cave, no music, no voices                  |
| `jetCrack-*`  | 1.0     | play     | all, A to C                           | An earth wall cracks and cold water squeezes through the crack with a rising pressured hiss and trickling drops, a short tense warning, low and earthy |
| `jetBurst-*`  | 1.3     | play     | all, A to C                           | A powerful thick jet of water bursts out of an earth wall and roars across a cave, a heavy wet whoosh with deep body, then spray falls                 |
| `raftBurst-*` | 0.8     | play     | all, A to C (`deathRaft`)             | A floating clump of many tiny ants breaks apart on the water, a wet crunchy splash with small plops and tiny squeaks                                   |

## The puffballs (2026-12-13)

The sounds of the first hazard level of chapter 2. A shot puffball has two sounds: its skin tears (`hitPaper`), and it bursts.

| File          | Seconds | Style | Used                          | Prompt                                                                                                                                           |
| ------------- | ------- | ----- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `puffBurst-*` | 0.7     | play  | all, A to C (`deathPuffball`) | A dry ripe puffball mushroom bursts with a soft papery pop and a short airy puff of dust, light and dry, no voice                                |
| `windGust-*`  | 2.6     | play  | all, A and B                  | A single strong gust of wind sweeps across a forest clearing from one side to the other, dry leaves rustle and tumble along, then calm, no voice |

## The egg thieves (2026-12-13)

The sounds of the second hazard level of chapter 2. A saved egg that opens at the end of the level sounds as an egg that is back on its leaf.

| File           | Seconds | Style | Used         | Prompt                                                                                                                                  |
| -------------- | ------- | ----- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `deathThief-*` | 0.7     | play  | all, A to C  | A shiny metal green ground beetle is hit and dies, a crisp hard shell crack with a short angry insect hiss that stops                   |
| `eggStolen-*`  | 0.8     | play  | all, A and B | A tiny worried alarm chirp of a cute insect, two quick high squeaks, something precious is stolen, cartoon game sound                   |
| `eggHome-*`    | 0.7     | play  | all, A and B | A soft warm sparkling chime as a precious golden egg is safely back in its nest, two rising notes, gentle and happy, cartoon game sound |
| `eggLost-*`    | 1.0     | play  | all, A and B | A short sad falling tone of a tiny wooden flute, two notes down, something precious is lost, cartoon game sound                         |

## The ball rollers (2026-12-13)

| Files            | Seconds | Style | In the game  | Prompt                                                                                                                                                                                           |
| ---------------- | ------- | ----- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ballPush-*`     | 0.5     | play  | all, A and B | A small hard seed hits a heavy ball of packed earth and dry leaves: one short, dull, soft thud with a little crumbling soil and a tiny leaf crackle. Dry, close, no echo, no music.              |
| `ballKnock-*`    | 0.7     | play  | all, A and B | Two heavy balls of packed earth and leaves knock into each other like billiard balls, but made of soil: one deep, round, wooden clonk with a short spray of crumbs. Close, dry, no echo.         |
| `rollerBowled-*` | 0.8     | play  | all, A and B | Cartoon game sound: a small beetle with a hard shell is bowled over like a bowling pin: a bright hollow shell clack, then a quick funny tumble with a tiny surprised chirp. Playful, not cruel.  |
| `rollLoop-*`     | 4       | loop  | loop-1       | A heavy ball of earth rolls slowly and steadily over a deep bed of dry autumn leaves: low soft rumble with constant fine leaf crackle. Even volume, seamless loop, no hits, no voices, no music. |

## The stag beetle (2026-12-13)

The sounds of the boss of chapter 2. The loop of his flight is made with `make-loop.py <take> <loop file> --length 7`.

| File            | Seconds | Style | Used                                                                               | Prompt                                                                                                                                                                                                                           |
| --------------- | ------- | ----- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stagRoar-*`    | 2.2     | boss  | in no sound now (see below)                                                        | A huge armored stag beetle rears up and cries out: a deep rattling wooden bellow like a rutting stag, with a hard chitin creak under it, proud and angry, no words                                                               |
| `stagRage-*`    | 1.9     | boss  | not used alone (see below): the cry of rage is a faster `stagCry`, as at each boss | A huge stag beetle flies into a rage: a hoarse rising stag bellow that breaks into a fierce chitin rattle and one hard clash of antlers at its end, no words                                                                     |
| `stagBellow-*`  | 2.4     | epic  | the base of `stagCry`                                                              | A monstrous giant armored beetle roars in fury, very close: a brutal deep guttural roar with a hoarse stag bellow in it, cracking horn, a low chest rumble that shakes the ground, terrifying and aggressive, no words, no music |
| `stagDeath-*`   | 2.0     | boss  | all, A to C                                                                        | A giant beetle dies: a long falling hoarse bellow that runs out of breath, its heavy shell creaks and cracks open                                                                                                                |
| `stagSnap-*`    | 0.7     | boss  | all, A to C                                                                        | Two huge horn antlers snap shut with full force: one massive dry clack of hard horn, like two deer antlers that clash, with a short deep thump after it                                                                          |
| `stagStuck-*`   | 1.2     | play  | all, A to C                                                                        | The tips of big antlers ram into old oak wood and stick: a splintering wooden thunk, then a short strained creak and a grumpy grunt of a big beetle                                                                              |
| `stagToss-*`    | 0.8     | play  | all, A to C                                                                        | A big piece of bark tears off a tree stump with a dry crack and flies away, turning with a heavy fluttering whoosh                                                                                                               |
| `branchBreak-*` | 0.6     | play  | all, A to C                                                                        | A thick piece of dry bark bursts in the air into many small wooden splinters, a crisp dry crack with a light rattle                                                                                                              |
| `stagStamp-*`   | 1.3     | boss  | all, A to C                                                                        | A giant beetle stamps on a hollow tree stump: one deep booming wooden drum hit, then a wave of cracking wood runs outwards and away                                                                                              |
| `stagDrone-*`   | 8       | loop  | loop-1 (42 Hz), loop-2                                                             | A giant heavy beetle flies at dusk: a very deep loud steady wing drone, low thick buzzing hum with a slow flutter, no music, no voice                                                                                            |
| `plateBreak-*`  | 0.8     | play  | all, A to C                                                                        | A thick plate of hard beetle armor cracks and breaks off: a loud crisp shell crack, then heavy pieces clatter on wood                                                                                                            |

**His cry, second version** (2026-12-13; the user: "Der End-Boss-Schrei muss gefährlicher klingen"). The first cry (`stagRoar-*`) was a soft, hollow tone with little bass. `stagCry-1` to `-3` are mixes made with ffmpeg: a take of `stagBellow` (or of `stagRoar`), the same take a third lower, an old `stagRoar` lower too, and the clash of the antlers of `stagRage`, pressed together with a soft distortion. They are rough from the start to the end, with about 10 decibels more below 150 Hz. The target is -22 LUFS, 2 louder than the cries of the other bosses.

## The giant centipede (2026-12-13)

The sounds of the second mini boss of chapter 2. The loop is made with `make-loop.py centipedeTrail-1.mp3 loop-centipedeTrail-1.mp3 --length 4`.

| File               | Seconds | Style | Used         | Prompt                                                                                                                                                                                     |
| ------------------ | ------- | ----- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `centipedeRoar-*`  | 1.9     | boss  | all, A and B | A giant centipede rears up and cries out: a sharp rising insect hiss that breaks into a fast dry rattle of many hard legs, with a low throaty growl under it, hungry and furious, no words |
| `centipedeRage-*`  | 1.7     | boss  | all, A and B | A giant centipede flies into a rage: a shrill tearing hiss that gets higher, its whole long body rattles like dry bones, ends with one hard clack of two big poison claws, no words        |
| `centipedeDeath-*` | 2.4     | boss  | all, A and B | A giant centipede dies: a long falling hiss that runs out of breath, then its body plates crack one after the other, fast, from its tail to its head, like a row of nutshells              |
| `centipedeRun-*`   | 2.2     | play  | all, A and B | Dozens of hard pointed insect legs run very fast over dry leaves and soil, a wave-like dense pattering rattle that comes near, passes by and goes away, no voice                           |
| `centipedeBite-*`  | 0.7     | play  | all, A and B | A long armored body tightens with a quick dry creak, then two big hollow poison claws clash together: one hard bright chitin clack with a short wet snap                                   |
| `centipedeBurst-*` | 1.1     | play  | all, A and B | A giant insect bursts up out of deep dry leaves: a heavy earthy thump, a big rustling splash of leaves and crumbs of soil, a short angry hiss                                              |
| `centipedeTrail-*` | 6       | loop  | loop-1       | Something long and heavy crawls fast under dry leaves: steady low rustling and scratching of many legs, muffled, tense, no music, no voice                                                 |

## Prompts of the talismans and the paint (2026-12-13)

| Files             | Seconds | Style | Take in the game                   | Prompt                                                                                                                           |
| ----------------- | ------- | ----- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `acornBreak-*`    | 0.8     | play  | 1 and 2 (3 is too short)           | A hard hit knocks a small wooden acorn cap off a head, a hollow wooden knock, then it whirls away through the air, funny cartoon |
| `eggshellBreak-*` | 0.8     | play  | none: the acorn cap took its place | A thin eggshell around a small bug cracks and bursts into pieces, a crisp dry crunch with small shards falling, cartoon          |
| `sevenPainted-*`  | 0.8     | ui    | 1 (2 and 3: candidates)            | A quick wet brush stroke of paint with a small happy splat, playful cartoon                                                      |
| `talismanWorn-*`  | 0.7     | ui    | 1 (2 and 3: candidates)            | A small wooden and metal charm is hung on a ring, a short soft clink with a warm magic shimmer, cartoon                          |

## The guests, the hazards and the bosses of the picnic (2026-12-14)

The sounds of chapter 3: the hover fly, the house fly, the fruit flies, the greenbottle, the harlequin ladybugs, the cuckoo wasp, the things of the workshops, the bottle run, the fly swatter, the popcorn and the three bosses. The user did not hear them yet.

| Sound                | Takes | Seconds | Style | Prompt                                                                                                                                                                                                                       |
| -------------------- | ----- | ------- | ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `harlequinShow`      | 2     | 2.8     | play  | A squad of seven small beetles flies past in a tight formation like stunt planes: a bright buzzing whoosh that comes near, loops up and fades, playful and cocky, no engine, no voice                                        |
| `harlequinCommand`   | 2     | 0.6     | play  | A beetle squad leader gives a command: two short sharp chirping whistles, proud and clear, like a tiny referee insect                                                                                                        |
| `harlequinDive`      | 2     | 0.9     | play  | A beetle folds its hard wing covers and dives: a falling buzzing whoosh, fast, aggressive                                                                                                                                    |
| `harlequinShot`      | 2     | 0.5     | play  | A tiny insect gun spits one hard seed: a dry snappy pop with a little ping, a bit lower and meaner than a pea shooter                                                                                                        |
| `harlequinFurious`   | 2     | 0.7     | play  | An angry beetle loses its temper: a short rising raspy buzz that ends in a snap                                                                                                                                              |
| `harlequinConfused`  | 2     | 1.6     | play  | A squad of beetles is confused: wobbling buzzes that go up and down out of tune, dizzy and funny                                                                                                                             |
| `deathHarlequin`     | 2     | 1.1     | play  | A beetle is shot down like a small plane: a spluttering buzz that falls in pitch in a spiral, ends with a soft puff                                                                                                          |
| `deathHarlequinLead` | 2     | 1.6     | play  | The ace of a beetle squad is shot down: a proud buzz breaks, splutters, falls in a long spiral, ends with a deep puff and a rattle of shell pieces                                                                           |
| `cuckooFan`          | 2     | 0.5     | play  | Three thin glass shards fly off at once: a bright metallic swish with a fine ringing edge                                                                                                                                    |
| `cuckooCurl`         | 2     | 0.5     | play  | An armored insect snaps shut into a metal ball: quick clicks of small plates, then one tight clack                                                                                                                           |
| `cuckooClink`        | 2     | 0.5     | play  | A small stone bounces off a shiny hollow metal ball: one clean bright clink, short                                                                                                                                           |
| `cuckooBounce`       | 2     | 0.5     | play  | A metal billiard ball hits a wooden rail: a short warm knock with a little ring                                                                                                                                              |
| `cuckooStrike`       | 2     | 0.5     | play  | Two heavy billiard balls crack together hard, with a bright satisfying sparkle after it                                                                                                                                      |
| `cuckooOpen`         | 2     | 0.8     | play  | A metal ball pops open and a dizzy little insect falls out: a springy pop, then a wobbling tired buzz                                                                                                                        |
| `deathCuckoo`        | 2     | 1.0     | play  | A jewel breaks into many small pieces: a crisp glass burst and a sparkling fall of tiny gems                                                                                                                                 |
| `houseflyJump`       | 2     | 0.5     | play  | A fly leaps aside in a flash: a tiny springy zip with a short wing flick, light and cheeky, very short                                                                                                                       |
| `houseflyRub`        | 2     | 0.9     | play  | Two dry little insect legs rub against each other, quick and greedy, like tiny brushes, soft, no voice                                                                                                                       |
| `houseflyDash`       | 2     | 0.9     | play  | A fly gets angry: its buzz climbs fast to a shrill whine, then one sharp whoosh as it shoots past                                                                                                                            |
| `deathHousefly`      | 2     | 0.6     | play  | A small fly is hit: a short surprised buzz that tumbles down in pitch and ends in a tiny dry pop                                                                                                                             |
| `swarmHum`           | 2     | 2.5     | play  | A cloud of sixty tiny fruit flies hums as one soft living thing: a high airy shimmering murmur that swells and sinks, no voice                                                                                               |
| `swarmForm`          | 2     | 1.1     | play  | Sixty tiny flies rush together into one shape: a swirling rising flutter that gets dense and tight                                                                                                                           |
| `swarmWarn`          | 2     | 0.6     | play  | A tight cloud of tiny flies trembles before it strikes: a fast pulsing high buzz, tense, three quick pulses                                                                                                                  |
| `swarmStrike`        | 2     | 0.9     | play  | A dense cloud of tiny flies shoots past: a broad fluttering whoosh with a sharp high edge                                                                                                                                    |
| `deathFruitfly`      | 2     | 0.5     | play  | A tiny fruit fly pops: one very short soft dry tick, like a small seed that bursts                                                                                                                                           |
| `greenbottleHum`     | 2     | 2.4     | play  | A fat heavy blow fly flies like an old bomber: a deep round droning buzz with a slow wobble, a little silly                                                                                                                  |
| `greenbottleBay`     | 2     | 0.5     | play  | A fat round belly opens like a small hatch: a short wet creak and a soft clack                                                                                                                                               |
| `eggDrop`            | 2     | 0.8     | play  | A sticky cluster of small eggs drops: a soft wet plop, then a thin falling whistle                                                                                                                                           |
| `eggBurst`           | 2     | 0.6     | play  | A cluster of soft jelly eggs bursts: a bright juicy splat with many tiny wet pops, funny, not disgusting                                                                                                                     |
| `deathGreenbottle`   | 2     | 1.1     | play  | A fat fly swells up with a rising squeaky balloon stretch, then bursts in one big comic wet splat with small drops after it                                                                                                  |
| `hoverDart`          | 2     | 0.5     | play  | A small fly darts away in a flash: one very short bright zip with a tiny whip of wings, high and light, playful cartoon, dry, no words                                                                                       |
| `hoverWarn`          | 2     | 0.6     | play  | A hover fly warns: its thin high wing hum rises fast in three quick pulses, like a tiny motor that winds up, cheeky cartoon, no words                                                                                        |
| `hoverString`        | 2     | 0.5     | play  | A fly shoots a string of four small wet drops, one after the other very fast: plip plip plip plip, juicy and light, cartoon, dry, no words                                                                                   |
| `harvestmanRoar`     | 2     | 2.0     | boss  | A giant harvestman, an insect-like creature on endless stilt legs, cries out from high above: a deep hollow wooden creak like a bending tree trunk that breaks into a shrill raspy chirping shriek, huge and eerie, no words |
| `harvestmanRage`     | 2     | 1.7     | boss  | A giant harvestman on stilts flies into a rage: a fast rising raspy shriek over the creak of long stiff legs, ends with a hard double clack of two pincers, furious, no words                                                |
| `harvestmanDeath`    | 2     | 2.4     | boss  | A giant creature on stilts collapses: long thin legs crack and give way one after the other like breaking bamboo poles, with a long falling raspy sigh, then one heavy thud, no words                                        |
| `harvestmanWake`     | 2     | 1.2     | boss  | Tall grass stems tremble and creak: a dry wooden shiver that gets faster, then a dark hollow groan from high above, tense, no words                                                                                          |
| `harvestmanStep`     | 2     | 0.5     | play  | One light foot of a giant on stilts taps down on a blanket on soft ground: a short dry knock with a tiny creak, no voice                                                                                                     |
| `harvestmanStamp`    | 2     | 0.6     | play  | The long stiff leg of a giant stamps down hard on the ground: a short falling whistle, then a heavy dry thump with a puff of dust, no voice                                                                                  |
| `harvestmanSweep`    | 2     | 0.9     | play  | A very long thin leg swings low over the ground in a wide half circle: a deep broad whoosh that comes near and passes, like a huge swung bamboo pole, no voice                                                               |
| `harvestmanPlunge`   | 2     | 0.9     | play  | A heavy round body falls from high above and stops on springy legs just over the ground: a short rush of air, a thick padded boom, then a rubbery creak, no voice                                                            |
| `harvestmanSquirt`   | 2     | 0.5     | play  | Two small glands squirt stinky drops: a quick wet double squirt, juicy and short, a little disgusting, cartoon, no voice                                                                                                     |
| `harvestmanBreak`    | 2     | 0.9     | boss  | A long hollow insect leg snaps off: one loud dry crack like thick bamboo, then the leg clatters to the ground, no voice                                                                                                      |
| `harvestmanTwitch`   | 2     | 0.5     | play  | A torn-off long leg jerks on the ground: a quick dry rattle and scratch, like a stick that jumps by itself, creepy but funny, no voice                                                                                       |
| `flyWarn`            | 2     | 0.8     | play  | A house fly gets ready to charge: a thin bright nervous buzz that climbs in three quick angry steps, dry and near, no voice                                                                                                  |
| `stoneBack`          | 2     | 0.5     | play  | A small smooth cherry stone drops back into a wooden drum: one short, round, hollow click with a tiny bright ring. Dry, close, light, no echo, no music.                                                                     |
| `berryThrow`         | 2     | 0.5     | play  | A small hand throws a handful of light berries: one quick soft swish with a few tiny dry taps. Close, dry, playful, no music.                                                                                                |
| `berryPop`           | 2     | 0.5     | play  | One white snowberry pops under a shoe: a short, crisp, wet little pop, bright and funny, not an explosion. Dry, close, no echo.                                                                                              |
| `mapleStrike`        | 2     | 0.5     | play  | A dry maple seed that spins fast hits something small: a short papery flutter that ends with one light woody tick. Dry, close, no music.                                                                                     |
| `nettleBurst`        | 2     | 0.8     | play  | A stinging nettle bursts: a quick sharp hiss of many tiny needles that fly out, with a short leafy rustle at the end. Dry, close, no voice, no music.                                                                        |
| `bottleClink`        | 2     | 0.5     | play  | A small hard stone hits a thick full wine bottle: one short bright glass clink with a round, slightly muted ring, dry, close, no echo                                                                                        |
| `glassBreak`         | 2     | 0.9     | play  | A thin wine glass breaks at once: a crisp light smash and a short rain of small tinkling splinters, bright and pleasant, close, no echo                                                                                      |
| `bottleKnock`        | 2     | 0.9     | play  | A small flying insect bumps into a heavy full bottle: a deep hollow glass thunk, then the bottle tips over onto a cloth and rolls once, soft wine gurgle inside                                                              |
| `corkPop`            | 2     | 1.2     | play  | A bottle of sparkling wine pops: a loud round cork pop, then a fast fizzing whoosh of foam that flies away like a small rocket                                                                                               |
| `corkParty`          | 2     | 1.8     | play  | Two bottles of sparkling wine pop one after the other, happy foam fizz, a light shower of paper snippets, festive, no voices, no music                                                                                       |
| `chasersCome`        | 2     | 1.3     | play  | Four wasps come fast from behind: a tense buzzing that gets louder and higher, like tiny racing engines starting up                                                                                                          |
| `chaserBuzz`         | 2     | 0.6     | play  | One wasp revs up: a short angry rising buzz, like a tiny motor before a race start, clear warning                                                                                                                            |
| `chaserDash`         | 2     | 0.7     | play  | One wasp shoots past very near: a fast sharp buzzing fly-by with falling pitch                                                                                                                                               |
| `chaserCrash`        | 2     | 0.7     | play  | A wasp flies into a glass bottle: a short comic bonk on glass, its buzz stops at once, two tiny dizzy squeaks                                                                                                                |
| `flylordRoar`        | 2     | 1.8     | boss  | A giant fat fly cries out in rage: a deep wet buzzing burp that swells into a furious fat bumbling roar, gurgling with cream, cartoonish and gross, no words                                                                 |
| `flylordRage`        | 2     | 2.3     | boss  | A giant fat fly loses his temper: a furious high trumpeting buzz, then one huge greedy wet suck as he slurps in a big piece of cream cake, ends with a heavy full gulp, no words                                             |
| `flylordDeath`       | 2     | 2.6     | boss  | A giant fat fly swells up like a balloon: a tight rubbery stretching squeak that climbs higher and higher, then one enormous wet cream burst, and soft dollops of cream rain down with small plops                           |
| `flylordLand`        | 2     | 0.6     | play  | A heavy fat insect lands on a soft cream cake: a short buzz that stops, a thick squashy plop, two quick claps of big thin wings                                                                                              |
| `flylordSlurp`       | 2     | 0.5     | play  | A big fly sucks up thick whipped cream with its sponge mouth: one short wet greedy slurp with a tiny smack, cartoonish                                                                                                       |
| `flylordBurp`        | 2     | 0.75    | play  | A giant fat fly burps after a good meal: one long round buzzing satisfied belch, wet and deep, comic                                                                                                                         |
| `flylordChoke`       | 2     | 0.75    | play  | A giant fly chokes on cream: a sudden gagging gulp, cheeks fill up with a stretched gurgle, panicked short buzz                                                                                                              |
| `flylordSpew`        | 2     | 1.2     | play  | A giant fly throws up a flood of whipped cream: a long thick wet gushing splash with soft splats, cartoonish, ends in a weak dizzy buzz                                                                                      |
| `flylordJump`        | 2     | 0.7     | play  | A very fat fly jumps up with effort: a low strained buzz and a heavy rising whoosh                                                                                                                                           |
| `flylordFlop`        | 2     | 0.9     | play  | A huge soft belly lands flat on the ground: one very heavy wet slap with a deep thud, cream splashes to all sides                                                                                                            |
| `flylordRoll`        | 2     | 1.6     | play  | A big fat round insect rolls fast over cloth: a low rumbling squishy rolling that comes near and passes by, with a muffled angry buzz inside                                                                                 |
| `flylordBounce`      | 2     | 0.5     | play  | A big soft cream-filled ball bounces off a wall: a rubbery thump with a wet splatter                                                                                                                                         |
| `flylordDash`        | 2     | 0.5     | play  | A nervous fly darts away: one very fast sharp zipping buzz, dry and light                                                                                                                                                    |
| `flylordSpit`        | 2     | 0.5     | play  | A fly spits one quick small drop: a short sharp wet pft                                                                                                                                                                      |
| `flylordLob`         | 2     | 0.5     | play  | A fat fly spits a heavy blob of cream high into the air: a hollow cheeky pop with a wet whoosh                                                                                                                               |
| `flylordSplat`       | 2     | 0.5     | play  | A heavy blob of whipped cream falls from high up and bursts on a cloth: one thick wet splat                                                                                                                                  |
| `flylordCrown`       | 2     | 0.9     | play  | A crown of biscuit and sugar icing shatters: one crisp brittle crack and small sweet crumbs that fall on a plate                                                                                                             |
| `flylordCollar`      | 2     | 0.8     | play  | A collar of stiff pleated cake paper tears off: one long dry paper rip and a short flutter                                                                                                                                   |
| `flylordKnock`       | 2     | 0.7     | play  | A fat insect knocks three times on a soft sponge cake with a hard foot: dull quick hollow thuds                                                                                                                              |
| `pupaHatch`          | 2     | 0.5     | play  | A dry brown insect pupa cracks open: one papery crisp pop, then two tiny flies buzz out                                                                                                                                      |
| `swatMark`           | 1     | 0.6     | play  | A big flat thing stops in the air: a short rubbery creak of a bending plastic handle, then a tense held breath of wind, cartoon, no voice                                                                                    |
| `swatSlam`           | 2     | 0.8     | play  | A large plastic fly swatter slams flat on a picnic blanket on grass: one fast whistling swish, then a hard wet slap with a soft deep thump, small plates and crumbs jump, cartoon                                            |
| `swatPaper`          | 1     | 0.7     | play  | A thick rolled-up newspaper hits a picnic blanket: a short whoosh, then a dull hard paper whack with a flutter of pages                                                                                                      |
| `swatSweep`          | 1     | 1.0     | play  | A huge plastic fly swatter sweeps low over a table cloth from one side to the other: a long fast whistling whoosh with a light rattle of its grid                                                                            |
| `swatBroken`         | 1     | 1.3     | play  | A plastic fly swatter breaks: a hard slap, then a loud dry crack of plastic, splinters fall, and a piece of the handle clatters away, cartoon                                                                                |
| `flySquashed`        | 2     | 0.5     | play  | A fat cartoon fly gets squashed flat: a short funny squish with a tiny squeaky toy sound, not gross                                                                                                                          |
| `deathLazyfly`       | 1     | 0.5     | play  | A fat lazy fly is shot: its buzz spins down fast in a little spiral and ends with a small soft plop                                                                                                                          |
| `panRattle`          | 1     | 1.1     | play  | Hard corn kernels start to rattle and jump in a hot metal pan with sizzling oil, fast tinny rattle that gets louder                                                                                                          |
| `kernelJump`         | 2     | 0.5     | play  | One hot corn kernel jumps out of an oily pan: a small metallic ping with a short sizzling swish upward                                                                                                                       |
| `kernelSplit`        | 1     | 0.5     | play  | A glowing hot corn kernel cracks apart in the air into three: a dry bright crack with a fizz                                                                                                                                 |
| `kernelPop`          | 2     | 0.5     | play  | One corn kernel pops into popcorn: a bright, round, satisfying pop with a soft fluffy tail, dry and close                                                                                                                    |
| `kernelPopBig`       | 1     | 0.8     | play  | A very big corn kernel bursts into popcorn: a deep punchy pop, then many soft fluffy pieces fall                                                                                                                             |
| `kernelPopGiant`     | 1     | 2.2     | play  | A giant corn kernel explodes: a short swelling hiss of steam, one huge round pop like a cannon of fluff, then a rain of soft popcorn pieces                                                                                  |
| `bigChain`           | 1     | 1.2     | play  | A chain reaction of popcorn: eight quick pops that climb in pitch, ending in a small bright sparkle                                                                                                                          |
| `muffinBurnt`        | 1     | 0.9     | play  | A hot ember falls on a soft muffin: a soft thud, a sharp sizzle, and a short sad puff of smoke                                                                                                                               |
| `kernelOut`          | 1     | 0.5     | play  | A hot corn kernel falls on a wet cloth and goes out: a small tick and a short fading hiss                                                                                                                                    |
| `muffinSaved`        | 1     | 0.7     | play  | A happy little muffin is safe: a soft plop of popcorn on a cake and two light cheerful bell notes going up                                                                                                                   |
| `waspQueenRoar`      | 2     | 1.8     | boss  | A wasp queen cries out to a duel: a proud, sharp, rising insect shriek like a drawn violin string, with a hard angry wing buzz under it, ends with a clean ring of steel, no words                                           |
| `waspQueenRage`      | 2     | 1.8     | boss  | A wasp queen flies into a rage: a shrill torn shriek that gets higher, wild wing buzz that swells, dry paper rips in the background, no words                                                                                |
| `waspQueenDeath`     | 2     | 2.4     | boss  | A wasp queen dies with dignity: one long falling insect tone that fades, then dry paper crumples, tears into many pieces and blows away in the wind                                                                          |
| `waspQueenCut`       | 2     | 1.6     | play  | A sharp blade cuts slowly through thick dry paper in one clean circle, a steady fine rip that gets faster at the end                                                                                                         |
| `waspQueenEmerge`    | 2     | 1.0     | play  | A round paper lid pops off and flutters away, long thin insect wings unfold with a crisp silky snap                                                                                                                          |
| `waspQueenSalute`    | 1     | 0.9     | play  | A thin rapier swishes up through the air and rings softly, elegant, one clear steel note                                                                                                                                     |
| `waspQueenGuard`     | 2     | 0.6     | play  | A rapier is drawn back and held: a short tense steel slide with a trembling high ring, a warning                                                                                                                             |
| `waspQueenLunge`     | 2     | 0.5     | play  | A very fast rapier thrust: a sharp air whoosh with a short angry wasp buzz in it                                                                                                                                             |
| `waspQueenFeint`     | 2     | 0.5     | play  | A tiny quick flick of a thin blade in the air, light and teasing                                                                                                                                                             |
| `waspQueenVolley`    | 2     | 0.5     | play  | Several thin needles shoot out together: a fast dry fan of small air darts                                                                                                                                                   |
| `waspQueenParry`     | 1     | 0.6     | play  | A rapier snaps into a guard position: a bright hard steel clang with a cold shimmer that holds                                                                                                                               |
| `waspQueenRiposte`   | 2     | 0.5     | play  | A small stone glances off a steel blade: one short bright clink with a spark                                                                                                                                                 |
| `waspQueenCall`      | 2     | 0.9     | play  | A wasp queen commands: three short sharp wing buzzes in a strict rhythm, each a bit higher                                                                                                                                   |
| `waspQueenBuild`     | 2     | 0.5     | play  | A stiff hexagon of dry paper unfolds and snaps flat, crisp and short                                                                                                                                                         |
| `waspQueenCell`      | 2     | 0.5     | play  | A paper cap bursts open from below: a soft hollow pop with a short hot hiss and small paper scraps                                                                                                                           |
| `waspGuardThrust`    | 2     | 0.5     | play  | A row of small wasps dives together: a fast tight buzz that rushes past                                                                                                                                                      |
| `waspGuardHatch`     | 1     | 0.8     | play  | Several small insects chew through thin paper and hatch at once, light crackling and first wing buzzes                                                                                                                       |
| `waspQueenPant`      | 2     | 1.6     | play  | A tired wasp breathes fast and hoarse, weak uneven wing flutter between the breaths, no voice                                                                                                                                |

Chapter 4, the ambush beetles (2026-12-14):

| Sound            | Takes | Seconds | Bus  | Prompt                                                                                                                                                                |
| ---------------- | ----- | ------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `beetleBubbles`  | 2     | 1.0     | play | A cluster of thick air bubbles rising from deep water to the surface and popping faster and faster, close-up, wet, cartoon game sound, a clear warning, dry, no music |
| `beetleLeap`     | 2     | 0.9     | play | A heavy beetle bursts up out of a pond: a deep wet whoosh, a big splash of water and a short angry insect buzz, punchy cartoon game sound, no music                   |
| `beetleGasp`     | 2     | 1.2     | play | A large insect breaks the surface and gasps for air: one long greedy cartoon inhale through a wet snorkel with a small bubbly gurgle at the end, funny, no music      |
| `scorpionFound`  | 2     | 0.5     | play | A dry dead leaf cracks open and a startled insect hisses, short crunchy snap with a small shriek, surprise, cartoon game sound, no music                              |
| `scorpionRaise`  | 2     | 0.6     | play | Two pocket knives open with sharp wet clicks, rising tension, insect legs unfolding, clear half second warning, dry cartoon game sound, no music                      |
| `scorpionStrike` | 2     | 0.5     | play | Two blades snap shut through water: a fast swish, then one hard wooden clack with a tiny splash, punchy cartoon game sound, no music                                  |
| `driftLeafTorn`  | 2     | 0.5     | play | A soggy dead leaf tears and sinks into water with a soft plop, light, short, quiet, cartoon game sound, no music                                                      |

Chapter 4, the whirligig beetles and the water striders (2026-12-14):

| Sound            | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                                              |
| ---------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `whirligigSpin`  | 2     | 1.1     | play | Many tiny hard-shelled water beetles whirl in a circle on the surface of a pond, faster and faster: a light wet whirring that rises in pitch and gets tight, like a small top that winds up, ends just before the release, no voice |
| `whirligigThrow` | 2     | 0.6     | play | A small hard beetle is flung off a spinning ring of water like a stone from a sling: a short wet whip and a quick whistle that flies away, light and cheeky                                                                         |
| `whirligigDive`  | 2     | 0.7     | play | A dozen tiny beetles dive in panic at the same time: a quick handful of small plops on a pond surface, then a short stream of fine silver bubbles under water                                                                       |
| `deathWhirligig` | 2     | 0.5     | play | A tiny shiny beetle dies on a pond: one small crisp shell crack, then a quick gurgle as if a little drain swallows it, funny and short                                                                                              |
| `striderTap`     | 2     | 0.5     | play | A long thin insect leg knocks once on the tight skin of still water: a clear round tok like a soft wooden drum, with one wide ripple that rings out, mysterious and clean                                                           |
| `striderWave`    | 2     | 1.2     | play | A water strider slams both front legs on a pond with full force: a deep hollow boom of the water skin, then a heavy ring wave that rolls out with a rising wet rush                                                                 |
| `spout`          | 2     | 0.6     | play | A column of water shoots up out of a pond: a short strong wet burst with a hissing spray at its top, then a few drops fall back                                                                                                     |
| `spoutLarge`     | 2     | 0.9     | play | A big geyser of pond water explodes up: a deep punchy wet boom, a wide crown of spray, then heavy drops fly off to all sides                                                                                                        |
| `striderLeap`    | 2     | 0.6     | play | A long-legged insect springs off the water skin: a tight elastic twang and a quick airy swoosh                                                                                                                                      |
| `deathStrider`   | 2     | 0.9     | play | A long-legged water insect dies: its four thin legs fold up with fast dry twig clicks like an umbrella, then a small sad glide away over the water                                                                                  |

Chapter 4, the Emperor Dragonfly (2026-12-14). The game uses `loop-dragonflyWingLoop-1`:

| Sound               | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                   |
| ------------------- | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dragonflyRoar`     | 2     | 1.7     | boss | A huge armored water insect larva bursts out of a pond and cries out: a wet gurgling hiss full of bubbles that opens into a hollow rasping screech, water pours off its shell, cold and hungry, no words |
| `dragonflyRage`     | 2     | 1.8     | boss | A giant dragonfly flies into a rage: a high dry screech over four big wings that buzz faster and faster like a propeller, ends in one sharp glassy crack of the wings, proud and furious, no words       |
| `dragonflyDeath`    | 2     | 2.6     | boss | A giant dragonfly dies: its wing buzz stutters and stops, a thin falling screech, papery wings flutter down, then a big deep splash into calm water and a few last bubbles                               |
| `dragonflyMask`     | 2     | 0.5     | play | A long folded insect arm shoots out over water as fast as a whip: one hard whoosh with wet joints that click open in a row                                                                               |
| `dragonflyClack`    | 2     | 0.6     | play | Two big hard insect hooks clap together and hit the water: one bright chitin clack with a short sharp splash                                                                                             |
| `dragonflyJet`      | 2     | 0.9     | play | A strong jet of water shoots out under pressure: a short gurgling suck, then a hard spraying burst with heavy drops                                                                                      |
| `dragonflyBoil`     | 2     | 0.8     | play | Deep water starts to boil: many big bubbles come up faster and faster, a rising deep rumble, tense, no voice                                                                                             |
| `dragonflySurge`    | 2     | 1.3     | play | A heavy armored creature bursts up out of a pond: a big deep splash, a wall of water falls back, a short wet hiss                                                                                        |
| `dragonflyHatch`    | 2     | 1.6     | play | A dry insect skin tears open along its back: slow crisp crackle like thin parchment, then a soft wet slide, small glittering chimes at the end                                                           |
| `dragonflyUnfold`   | 2     | 1.6     | play | Four big glassy wings unfold and fill with light: soft crinkling like thin foil, a rising shimmer, then a first low wing buzz, wonderful and calm                                                        |
| `dragonflyLock`     | 2     | 0.5     | play | Six small glass plates snap together one after the other very fast, and end in one clear high click, like a lens that finds its target                                                                   |
| `dragonflyStrike`   | 2     | 0.7     | play | A giant dragonfly shoots past very close: a hard dry whip of air with a fast buzzing wing tone that drops in pitch                                                                                       |
| `dragonflyWind`     | 2     | 1.8     | play | Four huge wings beat slowly and strongly: deep soft gusts of wind over water, petals and light drops rush past                                                                                           |
| `dragonflyWingLoop` | 2     | 5       | loop | The steady wing buzz of a giant dragonfly that stands in the air: a low dry flutter of four wings with a slow beat in it, no music, no voice                                                             |

Chapter 4, the giant mosquito (2026-12-14):

| Sound                   | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                      |
| ----------------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `giantMosquitoRoar`     | 2     | 1.9     | boss | A giant elegant mosquito queen cries out in the night: a thin whine rises fast into a piercing icy shriek that trembles like a violin string, with a cold hollow breath under it, eerie and proud, no words |
| `giantMosquitoRage`     | 2     | 1.7     | boss | A giant mosquito queen flies into a rage: her high whine splits into two clashing tones that climb to a furious trembling scream, ends with one sharp hiss, no words                                        |
| `giantMosquitoDeath`    | 2     | 2.6     | boss | A giant mosquito dies: her whine gets lower and lower like a string that loosens, a fat juicy balloon swells with a creak and bursts with a wet pop and a splash of many drops, then a soft sinking bubble  |
| `giantMosquitoImage`    | 2     | 2.6     | play | A thin high mosquito whine comes near over still water at night, passes by slowly with a cold echo and fades, nobody to see, eerie, quiet, no music                                                         |
| `giantMosquitoDescend`  | 2     | 1.4     | play | Huge narrow insect wings come down out of the dark: a soft deep flutter with a glassy whine that falls, long thin legs unfold with light dry clicks                                                         |
| `giantMosquitoAim`      | 2     | 0.8     | play | A fine high insect whine gets closer and tighter for a moment and stops dead, as a mosquito that found its place, tense warning                                                                             |
| `giantMosquitoStab`     | 2     | 0.5     | play | A long thin steel needle strikes very fast into still water: a bright short swish and one sharp small splash                                                                                                |
| `giantMosquitoStitch`   | 2     | 0.5     | play | A tiny fast needle stitch into water: one very short crisp tick with a little drip                                                                                                                          |
| `giantMosquitoStuck`    | 2     | 1.1     | play | A long needle pierces a thick wet leaf with a juicy pop and sticks: it vibrates like a thrown knife, then an angry confused buzz                                                                            |
| `giantMosquitoFree`     | 2     | 0.6     | play | A long needle is pulled out of a thick wet leaf: a rubbery squeak and a wet plop                                                                                                                            |
| `giantMosquitoOpen`     | 2     | 0.8     | play | A leather sheath slides back and six fine steel needles spread open one after the other: six quick rising metallic pings                                                                                    |
| `giantMosquitoNeedles`  | 2     | 0.6     | play | Six fine steel needles shoot off at the same time: a bright fast whistling volley, dangerous, short                                                                                                         |
| `giantMosquitoGlide`    | 2     | 1.3     | play | Big narrow insect wings glide low over a pond from left to right: a silky whoosh with a soft trembling hum and fine spray                                                                                   |
| `giantMosquitoRaft`     | 2     | 0.6     | play | A small raft of sticky eggs drops on calm water: one soft wet plop and a light crackle                                                                                                                      |
| `giantMosquitoHatch`    | 2     | 0.9     | play | Many tiny larvae wriggle out of eggs into the water: quick small bubbling pops and a busy squirming gurgle                                                                                                  |
| `giantMosquitoFly`      | 2     | 0.6     | play | A tiny young mosquito pulls itself out of the water and starts its wings: a little drip, then a thin rising buzz                                                                                            |
| `giantMosquitoRaise`    | 2     | 0.9     | play | Six very long thin insect legs rise and spread as a fan: creaking like thin dry branches under tension, gets higher, a warning                                                                              |
| `giantMosquitoSlap`     | 2     | 0.5     | play | One very long thin leg whips flat on a pond: a hard short slap on water with a light spray                                                                                                                  |
| `giantMosquitoBreathe`  | 2     | 0.9     | play | A giant insect breathes in deep through narrow tubes: a cold hollow rising breath, then a moment of silence                                                                                                 |
| `giantMosquitoToneHigh` | 2     | 0.8     | play | One high clear tone of vibrating insect wings like a bowed glass string, starts at once, trembles, flies away with an echo over water                                                                       |
| `giantMosquitoToneLow`  | 2     | 1       | play | One low clear tone of vibrating insect wings like a bowed cello string, starts at once, trembles, flies away with an echo over water                                                                        |
| `giantMosquitoMist`     | 2     | 1.5     | play | Cold mist rises fast over a pond at night: a soft airy swell, and one whine splits into four whispering whines around the listener                                                                          |
| `giantMosquitoSwap`     | 2     | 0.6     | play | Four huge mosquitoes change places in the air: light silky crossing whooshes with a short whine                                                                                                             |
| `giantMosquitoFound`    | 2     | 1.4     | play | An illusion breaks: a glassy shatter that turns into a puff of mist, then a dizzy staggering insect buzz                                                                                                    |
| `giantMosquitoSip`      | 2     | 0.9     | play | A giant mosquito sucks a deep sip out of water through a thin tube: a greedy rising slurp and a round gulp                                                                                                  |
| `giantMosquitoSpill`    | 2     | 1.4     | play | A balloon full of juice bursts open: a big wet splash, many heavy drops fall into water, and a painful falling insect squeal                                                                                |
| `giantMosquitoThread`   | 2     | 1       | play | A long silver thread is pulled tight through the air: a thin metallic zip that rises, like a fast sewing machine that starts up, warning                                                                    |
| `giantMosquitoTired`    | 2     | 1.5     | play | A giant insect is out of breath: short thin panting wheezes and a weak stuttering flutter of wings                                                                                                          |

Chapter 4, the Master Builder (2026-12-14):

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                                 |
| -------------- | ----- | ------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `caddisRoar`   | 2     | 1.8     | boss | A giant grumpy insect larva, a craftsman disturbed at his work, cries out: a deep hoarse grumbling bark that rises into an angry bubbling roar, small pebbles rattle on its house, funny and dangerous, no words       |
| `caddisRage`   | 2     | 2.2     | boss | A giant insect larva flies into a rage: a hoarse stuttering growl that gets higher and breaks into a furious gurgling scream, dozens of pebbles, glass and wood pieces clatter together fast, no words                 |
| `caddisDeath`  | 2     | 2.6     | boss | A tired giant larva gives up: a long falling grumble that turns into a sleepy yawn, silk wraps around it with soft fast swishes, the cocoon trembles, then a soft papery burst and two small insect wings flutter away |
| `caddisBurst`  | 2     | 1.8     | boss | A house of pebbles, glass, buttons and wood bursts with a huge bang under shallow water: a deep explosive thump, then stones, marbles, coins and sticks fly in all directions and rain down with many splashes         |
| `caddisPeek`   | 2     | 0.6     | play | A heap of wet pebbles moves and opens, a big larva pushes its head out: a short scraping of small stones and a surprised little grunt                                                                                  |
| `caddisClack`  | 3     | 0.5     | play | One small smooth pebble is set firmly into a wall of pebbles: a short dry stone click with a tiny sticky squelch of silk                                                                                               |
| `caddisOff`    | 3     | 0.5     | play | A pebble breaks out of a wall of small stones: one hard crack of stone with a few crumbs of sand that fall into water                                                                                                  |
| `caddisTwist`  | 2     | 0.7     | play | A heavy tube of pebbles turns around its axis on a gravel bed: a short grinding rumble of stones that ends with a thud                                                                                                 |
| `caddisThread` | 2     | 0.5     | play | A sticky silk thread shoots out and pulls tight: a quick thin whip sound, then a short elastic twang under water                                                                                                       |
| `caddisWind`   | 2     | 0.8     | play | A big grumpy larva lifts something heavy over its head: an effort grunt that rises, with a low whoosh that builds up as a warning, no words                                                                            |
| `caddisThrow`  | 2     | 0.5     | play | A flat stone is thrown hard from the side: one short low whoosh with a small hiss of air                                                                                                                               |
| `caddisSkip`   | 3     | 0.5     | play | A flat stone skips on the water: one short hollow plip with a light splash                                                                                                                                             |
| `caddisTuck`   | 2     | 1.0     | play | A big larva pulls its head into its pebble house: a quick wet slurp, a hollow plop, then a growing rumble of stones as a warning                                                                                       |
| `caddisRoll`   | 2     | 1.0     | boss | A heavy log covered with pebbles starts to roll over a stony brook bed very fast: a loud rumbling and clattering of stones with splashing water                                                                        |
| `caddisKnock`  | 2     | 0.7     | boss | A heavy log of stones hits a bank of earth and wood: one deep dull bang, pebbles jump and clatter, a splash                                                                                                            |
| `caddisDizzy`  | 2     | 1.5     | play | A giant larva is dizzy: a funny wobbling groan that goes up and down, loose pebbles tick down one after the other, no words                                                                                            |
| `caddisNet`    | 2     | 0.9     | play | An insect spins a net between two stones very fast: many quick silky swishes that end with an elastic snap                                                                                                             |
| `caddisDisc`   | 2     | 1.1     | play | A big round plastic button flies past as a boomerang: a deep fluttering whirr that goes away and comes back                                                                                                            |
| `caddisMarble` | 2     | 0.5     | play | A big glass marble is flicked hard by a finger: one bright glassy click and a short fast hum                                                                                                                           |
| `caddisBounce` | 3     | 0.5     | play | A big glass marble bounces off a wet stone: one clear glassy knock with a small ring                                                                                                                                   |
| `caddisSticks` | 2     | 0.9     | play | A bundle of wet wooden sticks is thrown across a brook: they clatter and land in a row, knock knock knock, with small splashes                                                                                         |
| `caddisCoil`   | 2     | 0.8     | play | A soft angry larva coils up under water before it shoots off: a tight rubbery squeeze that rises, with small fast bubbles, a warning                                                                                   |
| `caddisDart`   | 2     | 0.6     | play | A quick soft larva shoots through shallow water as a snake: one fast wet swoosh with a wriggling splash                                                                                                                |
| `caddisPant`   | 2     | 1.5     | play | A fat little larva is out of breath: fast funny wheezing pants with small bubbles, no words                                                                                                                            |
| `caddisKick`   | 2     | 0.5     | play | A kick throws a spray of gravel through water: a short harsh scrape and a burst of many small stones                                                                                                                   |
| `caddisHat`    | 2     | 0.5     | play | A bottle cap drops on a head and is pulled tight: one tinny metal clonk with a small muffled grunt                                                                                                                     |
| `caddisPlonk`  | 2     | 0.8     | play | A bottle cap is shot off a head: one loud funny metal ping, it spins away with a ringing wobble and falls into water                                                                                                   |
| `caddisWhirl`  | 2     | 1.6     | boss | A big snail shell spins on the water as a top: a hollow humming whirr that gets faster and higher, with water spraying off in circles                                                                                  |

Chapter 4, the frog and the thunderstorm (2026-12-14):

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                                                        |
| -------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `frogCome`     | 2     | 1.6     | play | A huge frog rises out of a pond: a deep swell of water, then a heavy splash that runs off a broad wet back, big drops fall after it, no voice, no croak                       |
| `frogDive`     | 2     | 1.4     | play | A huge frog dives into a pond: one fat deep plunge, the water closes with a gulp, a few bubbles rise, no voice                                                                |
| `frogOpen`     | 2     | 0.6     | play | Warning signal of a cartoon game: two big wet eyelids open with a soft sticky pop-pop, then one short tense high note like a plucked rubber string, clear and quick           |
| `frogClose`    | 2     | 0.6     | play | All clear signal of a cartoon game: two big wet eyelids close with a soft low smack, then a short relaxed falling wooden note, friendly                                       |
| `frogSpot`     | 2     | 0.5     | play | A giant frog notices a fly: a short surprised throaty 'hm?' without words, with a quick rising rubbery tick, alarming                                                         |
| `frogTongue`   | 3     | 0.5     | play | A giant frog shoots out its long sticky tongue: a very fast elastic whip, then a wet slap on water, dry start, hard end                                                       |
| `frogGulp`     | 2     | 0.7     | play | A giant frog swallows a mouthful of flies: a wet slurp, then one deep comic gulp                                                                                              |
| `frogCroak`    | 3     | 1.5     | play | A giant happy pond frog croaks once after a good meal: a deep round rolling croak from two swollen air sacs, proud and funny, it echoes a little over the water               |
| `frogDazed`    | 2     | 1.3     | play | A giant frog is dizzy: a wobbling sinking croak that breaks, with some small wooden bells that go round and round, comic                                                      |
| `frogOuch`     | 2     | 0.8     | play | A soft wet tongue hits a hard spiky nut: a dry wooden knock, then a short squeezed frog yelp, comic pain                                                                      |
| `midgeCaught`  | 3     | 0.5     | play | One tiny midge sticks to a wet tongue: a very short sticky pop with a bright tick, soft, pleasant when it repeats fast                                                        |
| `midgesFly`    | 2     | 1.1     | play | A swarm of tiny midges pulls together and flies off: a thin high whine of many wings that gets denser and rises, light, not harsh                                             |
| `nutClink`     | 3     | 0.5     | play | A small seed stone bounces off a hard dry water chestnut shell: one short dull wooden clink, no breaking                                                                      |
| `cattailsRise` | 2     | 1.2     | play | Several tall reeds push up out of a pond one after the other: wet rustling leaves, water drops, small soft plops                                                              |
| `cattailGlow`  | 3     | 0.5     | play | A cattail gets charged with electricity: a short soft rising hum with fine crackles, one clear note, it repeats many times with a higher pitch                                |
| `stormStrike`  | 4     | 1.6     | boss | A lightning jumps along a line of reeds over a pond: one dry tearing crack at once, then a short rolling thunder, strong but not painful                                      |
| `stormFinale`  | 2     | 3.8     | boss | The biggest lightning of a thunderstorm: a hard dry crack, then many fast cracks that run away to all sides, then a long deep thunder that rolls off over the water and fades |
| `clegZapped`   | 3     | 0.5     | play | A big fly gets zapped by lightning: a short bright electric buzz, a crisp pop, a little puff of ash, comic                                                                    |
| `stormGust`    | 2     | 1.9     | play | A strong gust of wind with slanted rain passes over a pond: a broad whoosh that swells and fades, reeds hiss, drops patter                                                    |
| `deathCattail` | 3     | 0.7     | play | A ripe cattail head bursts: a soft dry pop, then a light airy puff of a thousand fluffy seeds                                                                                 |
| `deathMidge`   | 3     | 0.5     | play | A tiny midge is hit by a small seed: a very short light tick with a thin falling squeak, soft                                                                                 |
| `deathCleg`    | 3     | 0.5     | play | A horsefly is hit and drops: its deep buzz stutters and falls in pitch, ends with a small plop in water                                                                       |

Chapter 4, the things of the workshops (2026-12-14). The game does not use `lotusPearl` now: its talisman is gone.

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                               |
| -------------- | ----- | ------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fireJump`     | 2     | 0.6     | play | A small flame leaps from one burning beetle to the next: a quick soft whoosh of fire that rises, ends with a tiny crackle, dry and light, no voice   |
| `lotusPearl`   | 2     | 0.6     | play | A fat drop of water rolls off a waxy leaf: one clear round plip that bounces up, with a soft rubbery slide before it, cute and friendly, no echo     |
| `pearlShot`    | 2     | 0.5     | play | A smooth river pearl shoots out of a little wooden cannon: a soft pop with a bright glassy ring on top, short, precious, no music                    |
| `airbellBurst` | 2     | 0.9     | play | A big bubble of air bursts under water: a round wobbling bloop that swells, then a soft wide pop with a puff of air and a few small bubbles after it |
| `balsamThrow`  | 2     | 0.5     | play | Somebody throws a small plump plant pod: a light airy swish that tumbles, with a faint leafy rustle, no impact                                       |
| `balsamOpen`   | 2     | 0.6     | play | A big green plant pod opens in the air: a juicy snap, then five small soft rustles that spread out to the left and the right                         |
| `podBurst`     | 3     | 0.5     | play | A ripe seed pod of touch-me-not bursts at a touch: one quick juicy snap like a green bean, with a tight spray of tiny dry seeds, very short          |

Chapter 4, the water pearl (2026-12-14). The game plays all tones of the row from `pearlTone7-1` and `pearlTone8-1` (`rowToneAt()`), because a prompt for a note does not give that note:

| Sound             | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                       |
| ----------------- | ----- | ------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pearlRoll`       | 2     | 1.0     | play | A big drop of water rolls fast over a wet waxy lotus leaf, a soft round rolling sound that gets quicker, then it jumps off with one clear bubbly plop                                                        |
| `pearlBack`       | 2     | 0.5     | play | A fat drop of water bounces off the round hard back of a ladybug: one juicy rubbery boing with a small wet splash, short, happy, very satisfying                                                             |
| `pearlTray`       | 2     | 0.5     | play | A fat drop of water bounces off a wide tight leaf like a small trampoline: a deeper springy boing with a soft leafy flap                                                                                     |
| `pearlEdge`       | 2     | 0.5     | play | One tiny soft water blip, a drop of water touches the rim of a glass bowl, very short and quiet                                                                                                              |
| `pearlPush`       | 2     | 0.5     | play | A small cherry stone hits a big drop of water: a short wet slap with a tiny wobble                                                                                                                           |
| `pearlTone1`      | 2     | 0.5     | play | One single bright note C5 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone2`      | 2     | 0.5     | play | One single bright note D5 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone3`      | 2     | 0.5     | play | One single bright note E5 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone4`      | 2     | 0.5     | play | One single bright note G5 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone5`      | 2     | 0.5     | play | One single bright note A5 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone6`      | 2     | 0.5     | play | One single bright note C6 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone7`      | 2     | 0.5     | play | One single bright note D6 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `pearlTone8`      | 2     | 0.5     | play | One single bright note E6 on a wooden marimba with a small water drop in it, and a short crisp rustle of a leaf that tears, clean, playful, no melody, no reverb tail                                        |
| `budOpen`         | 2     | 0.5     | play | A fat closed flower bud pops halfway open: a soft juicy pop and the quick silky rustle of petals that unfold                                                                                                 |
| `plantKnock`      | 2     | 0.5     | play | A drop of water hits a firm petal: a short soft leafy tap                                                                                                                                                    |
| `jellyWobble`     | 2     | 0.5     | play | A drop of water hits a thick cold jelly full of small eggs: one wet wobbling blub, funny                                                                                                                     |
| `shellCrack`      | 2     | 0.5     | play | A hard snail shell gets a crack: one dry hollow clack with small splinters, and a surprised tiny squeak of the snail inside                                                                                  |
| `padBoing`        | 2     | 0.5     | play | A drop of water hits the high stiff rim of a giant lily pad: a loud springy twang, like a big rubber band on a wet drum, bouncy                                                                              |
| `snailBite`       | 2     | 0.5     | play | A water snail eats a leaf: two quick wet crunchy munches, small and greedy                                                                                                                                   |
| `pearlBurst`      | 2     | 1.2     | boss | A big beautiful drop of water falls and bursts on dark water: a loud heavy splat, many small drops rain down, and one sad falling glassy note under it                                                       |
| `pearlBurstSmall` | 2     | 0.5     | play | A drop of water splashes on a pond: one quick plain splash, no music                                                                                                                                         |
| `pearlNet`        | 2     | 0.8     | play | A heavy drop of water falls into a big net of spider silk: the threads stretch with a deep elastic twang, throw it back, and then they snap one after the other with fine plucked sounds                     |
| `pearlSplit`      | 2     | 0.7     | play | One drop of water splits into three: a bright bubbling pop, then three quick rising glassy plinks                                                                                                            |
| `pearlSteel`      | 2     | 0.8     | play | A soft drop of water turns into a heavy ball of steel: a wet blip that becomes a deep ringing metal clang, strong and shiny                                                                                  |
| `trayCaught`      | 2     | 0.7     | play | A wide leaf unfolds with a happy whoosh and snaps tight like a small sail                                                                                                                                    |
| `netCaught`       | 2     | 0.8     | play | A net of spider silk shoots from both sides and closes: fast thin plucked strings that run together, and one tight final ping                                                                                |
| `pictureCleared`  | 2     | 1.2     | boss | A pond is clear: a quick rising run of water marimba notes, a bright splash of small drops and a short happy shimmer at the end                                                                              |
| `pondCurrent`     | 2     | 1.5     | play | A strong current runs through a pond: a long rushing swell of water with a few leaves and bubbles in it, it comes and goes                                                                                   |
| `lilyOpens`       | 2     | 2.4     | boss | The great water lily opens at last: a deep warm swell, dozens of large silky petals unfold one after the other, then a golden burst of sparkling chimes and a soft sigh of the whole pond, magical and proud |
| `deathDancemidge` | 2     | 0.5     | play | A tiny midge is hit: one thin high buzz that spins away and stops with a small pop                                                                                                                           |

The dancers of the pond, the damselfly and the mayfly (2026-12-14):

| Sound             | Takes | Seconds | Bus  | Prompt                                                                                                                                                                             |
| ----------------- | ----- | ------- | ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `damselflyDodge`  | 3     | 0.5     | play | A slim metallic damselfly steps aside in a flash: one very short crisp flick of thin wings and a tiny airy swish to the side, cheeky and quick                                     |
| `damselflyWinded` | 2     | 1.0     | play | A small insect is out of breath: heavy fluttering wing beats and three fast tiny comic pants, tired, no human voice                                                                |
| `damselflyWheel`  | 2     | 1.5     | play | Two damselflies circle each other in the air, faster and faster: two thin metallic wing hums that turn around each other and rise in pitch, tight at the end, a warning            |
| `damselflyDart`   | 2     | 0.9     | play | Two slim insects dart past left and right at the same time: a fast bright double whoosh with a metallic wing buzz that splits to both sides                                        |
| `deathDamselfly`  | 2     | 0.8     | play | A metallic damselfly dies: a small bright glassy snap, then four stiff wings twirl away like maple seeds with a soft fading flutter                                                |
| `mayflyMoult`     | 3     | 0.5     | play | A tiny delicate insect slips out of its dry skin: a quick soft papery zip and a small bright shimmer, light and pretty                                                             |
| `skinTear`        | 2     | 0.5     | play | A thin dry empty insect skin tears: a very short fine crackle of tissue paper and glass, tiny                                                                                      |
| `mayflyMark`      | 2     | 0.8     | play | A fine insect raises its large wings and hangs still for a moment: a thin glassy tremolo that rises, a small tense warning                                                         |
| `mayflyFall`      | 2     | 0.7     | play | A fine insect lets itself fall straight down: a soft falling whistle of thin wings that ends in one small light splash on a pond                                                   |
| `mayflyGather`    | 1     | 1.6     | play | The last mayflies of the evening wind together into one ball of light: a shimmering upward swirl of fine wings and soft glass chimes that closes into one warm round glow, magical |
| `mayflyRing`      | 2     | 0.6     | play | A ball of light sends out a ring of sparks: a soft round glassy pulse and a quick sparkle that flies out to all sides                                                              |
| `deathMayfly`     | 3     | 0.5     | play | A tiny pale mayfly dies: a minimal dry paper puff and a falling glitter of wing dust, very short and soft                                                                          |

The wrecking ball of the Master Builder (the lead on a thread), in place of its row of sticks (`caddisSticks-*` stay here; the game no longer uses them):

| Sound         | Takes | Seconds | Bus  | Prompt                                                                                                                                                                     |
| ------------- | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `caddisWreck` | 2     | 0.9     | play | A small insect heaves a heavy lead fishing weight out of shallow water: a strained wet pull, dripping water, and a silk thread that creaks tight under the load, a warning |
| `caddisSweep` | 3     | 0.7     | play | A heavy lead weight on a thread swings past close by in one big arc: a deep round heavy whoosh that swells and passes, with a fine spray of water drops                    |

Chapter 5, the woodlice and the cockroaches (2026-12-14):

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                                                |
| -------------- | ----- | ------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `louseCurl`    | 2     | 0.5     | play | A small armored pill bug snaps shut into a tight ball: seven thin hard plates click together in a very fast run that ends in one bright clear pling, short, dry, cute |
| `lousePush`    | 2     | 0.5     | play | A small hard stone hits a hollow glazed ceramic marble: one bright dry knock with a tiny ring, short                                                                  |
| `louseClack`   | 2     | 0.5     | play | Two hard billiard balls clash once: one full crisp clack, close and dry, no room echo                                                                                 |
| `louseTick`    | 2     | 0.5     | play | Two small hollow clay marbles touch softly: one light dull tick, very short                                                                                           |
| `louseOpen`    | 2     | 0.7     | play | A tiny armored bug unrolls out of its ball: a quick dry creak of small plates and a soft cute pop at the end                                                          |
| `louseWind`    | 2     | 0.8     | play | A small hard ball spins on a stone floor faster and faster on the spot, scraping and rattling, the pitch rises, tense, ends at its highest point                      |
| `deathLouse`   | 2     | 0.7     | play | A small armored bug bursts: seven thin hard plates fly apart and clatter on a stone floor, one quick comic crack first                                                |
| `roachSqueeze` | 2     | 0.9     | play | An insect squeezes itself up through a narrow joint between two stones: dry scratching and a tight rubbery squeak, ends with a small plop                             |
| `roachPanic`   | 2     | 0.6     | play | A cockroach takes fright: one short shrill comic squeal and fast little pattering steps that run away                                                                 |
| `roachWarn`    | 2     | 0.6     | play | A cockroach presses itself to the floor and shivers: a fast dry trembling rattle that gets louder, nervous and threatening                                            |
| `roachRush`    | 2     | 0.7     | play | Six hard insect legs sprint over stone very fast: a dense pattering that shoots past with a short whoosh                                                              |
| `roachPop`     | 2     | 0.6     | play | A head pops off like a cork: one loud funny cork pop and a short springy boing, comic, not gory                                                                       |
| `roachBump`    | 2     | 0.5     | play | A small hard bug bumps into something blindly: one hollow comic bonk, short                                                                                           |
| `deathRoach`   | 2     | 0.8     | play | A cockroach falls over on its back: a small dry thud, then its legs patter in the air slower and slower and stop                                                      |

Chapter 5, the cellar spiders, the millipedes, the moths and the silverfish (2026-12-14):

| Sound                | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                    |
| -------------------- | ----- | ------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cellarSpiderLower`  | 2     | 1.3     | play | A spider with very long thin legs glides down on one silk thread from a high stone vault: a soft falling silky zip with a tiny creak of the thread, a faint cellar echo, no voice                         |
| `cellarSpiderStride` | 3     | 0.8     | play | Eight very long thin legs take a few quick careful steps on stone like small wooden stilts: light dry ticks, a bit comic, no voice                                                                        |
| `cellarSpiderWhirl`  | 2     | 1.2     | play | A frightened spider whirls so fast in its web that it blurs: a thin elastic twang, then a fast fluttering whirr like a plate that spins on a stick, gets slower at the end, no voice                      |
| `whirlPing`          | 4     | 0.5     | play | A small hard seed bounces off a fast spinning thing: one short bright glassy ping, dry, no echo                                                                                                           |
| `cellarSpiderDizzy`  | 2     | 1.4     | play | A dizzy little spider sways on its web: a wobbling tired comic coo that goes down, with a soft swinging creak of silk, out of breath, no words                                                            |
| `lassoSwing`         | 2     | 0.8     | play | A thin silk lasso swings over a head: three light airy whooshes, each one faster and higher, tense, no voice                                                                                              |
| `lassoThrow`         | 2     | 0.6     | play | A silk rope flies off: one quick light whip-like whoosh with a thin thread that runs out behind it                                                                                                        |
| `lassoLand`          | 3     | 0.5     | play | A light loop of silk rope falls flat on a stone floor: one soft dry pat                                                                                                                                   |
| `lassoShut`          | 2     | 0.5     | play | A silk noose pulls shut very fast: a quick rising zip that ends in one tight snap, sharp, close                                                                                                           |
| `ropeSlap`           | 3     | 0.6     | play | A long heavy skipping rope swings through the air and slaps a stone floor: a low round whoosh, then one hard dusty slap with a short cellar echo                                                          |
| `ropeTorn`           | 2     | 0.8     | play | A long tight silk rope tears in its middle: one bright string-like snap, both ends whip away with a falling twang                                                                                         |
| `cellarSpiderDeath`  | 3     | 1       | play | A long-legged spider falls down in a tangle of its own legs: a short squeaky sigh, then thin dry legs that clatter in a heap like dropped knitting needles, a bit comic                                   |
| `millipedeCrawl`     | 2     | 6       | loop | Hundreds of tiny hard feet walk on stone in even waves: a soft steady rippling patter that swells and falls like rain on a tin roof, calm, heavy, no voice                                                |
| `millipedeRoll`      | 2     | 1.4     | play | A long armored animal rolls up into a tight spiral: shiny shell rings that slide on each other, a fast ratchet of clicks that gets higher and tighter, ends with one solid clack                          |
| `millipedeSpray`     | 3     | 0.5     | play | Many small pores press out thick juice at the same time: a short wet hissing squirt, sticky, a bit disgusting and comic                                                                                   |
| `millipedeBead`      | 4     | 0.5     | play | One hard round shell ring cracks and pops out of a chain: a crisp nut-like crack, then a small bead that bounces two times on stone                                                                       |
| `millipedeFalls`     | 2     | 1.8     | play | A long necklace of big hard beads breaks: one loud crack, then a fast row of cracks from the front to the back, and many beads that roll and bounce away over a stone floor                               |
| `mothLure`           | 2     | 1.6     | play | A lamp flares up and many small soft moths swirl into its light: a quick rising flutter of dozens of papery wings that winds up tight, with tiny soft taps against warm glass, gentle and light, no voice |
| `mothGather`         | 2     | 1.0     | play | A small flock of plump furry moths winds itself up: a soft flutter that gets faster and higher like a wound-up toy, with dry dust that sifts out of the wings, a clear warning, no voice                  |
| `mothLine`           | 2     | 1.3     | play | Five small moths shoot off one behind the other: a fast row of five soft whooshing flutters, followed by a trail of fine dust that hisses down like flour from a sieve, no voice                          |
| `deathMoth`          | 2     | 0.6     | play | A small plump moth is hit: one soft puff of flour-like dust, a tiny surprised squeak that falls down, and a last weak flutter                                                                             |
| `silverGlint`        | 2     | 0.9     | play | Silver scales start to glitter in a joint of a stone floor: a fast run of tiny bright metallic tinkles that travels from left to right, cold and a little dangerous, like coins of ice                    |
| `silverRush`         | 2     | 1.0     | play | A shoal of silverfish shoots through a crack in a stone floor: one fast slippery swish with the patter of many tiny hard legs and a thin metallic shimmer, passes by very close, no voice                 |
| `silverFlee`         | 2     | 0.8     | play | A shoal of silverfish flees from a bright light: a startled quick patter of many tiny legs on stone that runs away and gets softer, with two small frightened chirps                                      |
| `silverScales`       | 2     | 0.5     | play | A hit knocks a handful of thin silver scales off a small insect: a short bright rattle like sequins that scatter over stone                                                                               |
| `deathSilverfish`    | 2     | 0.8     | play | A silverfish dies and melts like a drop of mercury: a small wet metallic blip that falls in pitch, then a tiny trickle that runs into a crack                                                             |
| `lampFlare`          | 3     | 0.8     | play | An old glass oil lamp flares up bright: a soft quick whoomp of flame with a warm glassy ring that fades, friendly, short, no explosion                                                                    |

Chapter 5, the champagne cork and the rubber ring (2026-12-14):

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                                                         |
| -------------- | ----- | ------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `corkShot`     | 2     | 1.0     | play | A champagne bottle opens: one loud bright hollow cork pop, very close, then a short burst of fizzing foam that spurts out and fades, playful cartoon style, no glass, no voice |
| `corkBounce`   | 3     | 0.5     | play | A hard light champagne cork hits something and bounces off: one short dry hollow wooden tock with a tiny springy pling, like a pinball bumper made of wood, quick              |
| `corkFoam`     | 2     | 0.9     | play | A small soft burst of champagne foam: a short wet puff, then many fine bubbles fizz and die away quickly, light and cheerful                                                   |
| `rubberBounce` | 3     | 0.5     | play | A small cherry stone bounces off a stretched rubber ring: one short soft springy boing, small, dry and quick, not comic, no echo                                               |

Chapter 5, the Iron Woodlouse (2026-12-14):

| Sound          | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                                                          |
| -------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ironRollLoop` | 2     | 6       | loop | A very heavy iron ball rolls fast over uneven stone slabs: a steady deep metal rumble with dull bumps, no music, no voice                                                                                                                       |
| `ironRoar`     | 2     | 1.9     | boss | A giant old armored iron woodlouse rears up and cries out: a deep hollow groan like a huge rusty ship door, with a low throaty insect growl under it, then its seven heavy plates slam shut one after the other, no words                       |
| `ironRage`     | 2     | 1.7     | boss | A giant iron woodlouse flies into a rage: a grinding metal scream that gets higher, all its heavy plates rattle and shake like an old steam engine, ends with one hard clang, no words                                                          |
| `ironDeath`    | 2     | 2.4     | boss | The armor of a giant iron beast bursts plate by plate: seven heavy metal strokes, each one higher and faster than the one before, then a big pile of old iron collapses on a stone floor, and at the very end one tiny embarrassed comic squeak |
| `ironRattle`   | 2     | 0.7     | play | Something very heavy knocks from inside against a heap of wooden crates: one dull thump, the crates jump and rattle                                                                                                                             |
| `ironCrates`   | 2     | 1.5     | play | A huge iron ball crashes through a heap of old wooden crates: a big splintering wooden smash, boards fly and clatter on a stone floor, the ball rolls on with a low rumble                                                                      |
| `ironTurn`     | 2     | 0.8     | play | Heavy old iron armor plates bend and scrape over each other as a huge animal turns round: a slow creak with a dry rusty squeak at the end                                                                                                       |
| `ironCurl`     | 2     | 0.6     | play | Seven heavy iron plates snap shut into a big ball: a very fast run of deep metal clacks that ends in one solid clang                                                                                                                            |
| `ironWind`     | 2     | 1.1     | boss | A heavy iron ball spins on the spot on rough stone faster and faster, grinding and throwing sparks, the pitch rises, full of tension, ends at its highest point                                                                                 |
| `ironLaunch`   | 2     | 0.8     | boss | A huge iron ball shoots off over a stone floor: one deep powerful thrust and a rolling metal rumble that rushes away fast                                                                                                                       |
| `ironBounce`   | 3     | 0.8     | boss | A huge iron ball hits a thick stone wall and bounces off: one deep hard boom with a ringing metal note, some dust and small stones trickle down                                                                                                 |
| `ironDizzy`    | 2     | 1.4     | play | A huge iron ball wobbles to a stop like a big coin on a table, slower and slower, then a low dizzy comic groan                                                                                                                                  |
| `ironRear`     | 2     | 0.9     | boss | A huge armored animal rears up: heavy iron plates creak under tension, a deep breath in, the sound rises and waits                                                                                                                              |
| `ironSlam`     | 2     | 1.2     | boss | A body of many tons of iron slams down on a stone floor: a deep short earthquake thud, the vault groans, dust and bricks come loose                                                                                                             |
| `ironBrick`    | 4     | 0.5     | play | One old clay brick falls on a stone floor and breaks: one dry hard crack with a few crumbs                                                                                                                                                      |
| `ironShake`    | 2     | 0.8     | play | Heavy rusty iron plates lift and tremble: a nervous metal rattle that gets faster, flakes of rust trickle                                                                                                                                       |
| `ironRust`     | 2     | 0.6     | play | Forty small rusty iron needles shoot out at once: one sharp dry metallic burst with a short hiss                                                                                                                                                |
| `ironDisc`     | 3     | 0.7     | play | A heavy round iron plate is thrown and spins through the air: one metal scrape, then a deep fast whirring that goes away                                                                                                                        |
| `ironCatch`    | 2     | 0.5     | play | A heavy iron plate snaps back into its place in a suit of armor: one short solid clank with a click                                                                                                                                             |
| `ironWall`     | 2     | 1.1     | boss | Seven tall iron plates stand up one after the other and lock into a wall like shields of knights: seven quick deep clangs, then a heavy scraping push begins                                                                                    |
| `ironCrack`    | 3     | 0.5     | play | A thick iron plate gets a crack: one short bright metal ping with a dry crunch                                                                                                                                                                  |
| `ironBreak`    | 2     | 1       | play | A thick iron plate breaks off and falls: one loud satisfying metal crack, then the plate rings and wobbles on a stone floor                                                                                                                     |
| `ironStrain`   | 2     | 1.4     | boss | A huge armored animal strains to get out of its old skin: a long tight creak of shell that is about to burst, a low pressed groan, the pitch rises                                                                                              |
| `ironMoult`    | 2     | 1       | play | A big dry shell splits and slips off a soft body: one long crisp tear, then a wet soft pop                                                                                                                                                      |
| `ironShell`    | 2     | 0.7     | play | A big hollow dry shell breaks into pieces under something heavy: one crisp hollow crunch, shards fly off                                                                                                                                        |
| `ironLeap`     | 2     | 0.9     | boss | A body of many tons of iron jumps off a stone floor: one powerful push, scraping plates, then a deep whoosh up into the air                                                                                                                     |
| `ironWell`     | 2     | 2       | boss | A heavy stone cover with iron bands breaks and falls into a deep old well: a huge crack of stone, iron chains snap, a long fall, then a deep hollow splash with a cold echo                                                                     |
| `ironCall`     | 2     | 0.9     | play | A heavy iron leg knocks three times on the stone rim of a deep well: three hollow knocks with a wet echo from below                                                                                                                             |
| `ironYoung`    | 3     | 0.8     | play | A small hard billiard ball hits a huge iron bell: one full bright ringing strike, triumphant, with a short surprised grunt                                                                                                                      |
| `ironDrink`    | 2     | 1.8     | play | A giant animal drinks from a deep well: big slow slurping gulps with a hollow echo, comic and greedy                                                                                                                                            |
| `ironMend`     | 2     | 0.9     | play | A new iron plate grows into its place: a satisfied breath, a metal creak and a firm bright clank at the end                                                                                                                                     |
| `ironChoke`    | 2     | 1.3     | play | A giant animal chokes on water: a comic gurgle, a big cough and a splash, its iron plates clatter                                                                                                                                               |
| `ironDazzle`   | 2     | 0.7     | play | A giant armored animal is dazzled by a bright lamp: a short surprised grunt, its iron plates jump open with a light rattle                                                                                                                      |
| `ironHeat`     | 2     | 1.3     | boss | A heavy iron wheel spins on the spot and gets red hot: a rising hum, crackling embers, hissing heat, full of tension, ends at its highest point                                                                                                 |
| `ironWheel`    | 2     | 1.5     | boss | A burning iron wheel races off: one big whoosh of flames, a roaring fast roll over stone with crackling sparks                                                                                                                                  |
| `ironCool`     | 2     | 1.6     | play | A big piece of red hot iron is put into cold water: a long strong hiss of steam that gets quiet, the metal ticks as it cools                                                                                                                    |

Chapter 5, the Cockroach King (2026-12-14):

| Sound              | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                       |
| ------------------ | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roachKingWake`    | 2     | 1.1     | boss | A fat cockroach king jerks awake: a snore breaks off, a surprised snorting grunt, the foil of a chips bag rustles loudly, comic, no words                                                    |
| `roachKingRoar`    | 2     | 1.8     | boss | A fat vain insect king cries out: a raspy pompous croaking roar with a nasal hiss, his foil cloak rattles, offended and furious, comic villain, no words                                     |
| `roachKingRage`    | 2     | 1.6     | boss | A fat insect king loses his temper: a raspy croaking shriek that gets higher and higher, his voice breaks over, foil and shell rattle, comic, no words                                       |
| `roachKingDeath`   | 2     | 2.4     | boss | A fat cockroach king dies: a long offended croaking groan that runs out of breath, a shell cracks, then a small tin crown falls and rings on a steel floor, rolls in a circle and lies still |
| `roachLightOn`     | 2     | 0.6     | play | A pull cord switch of an old cellar lamp: one hard loud click of bakelite, then a big old bulb comes on with a short electric hum                                                            |
| `roachLightOff`    | 2     | 0.5     | play | A pull cord switch of an old cellar lamp is pulled: one dull click, the electric hum stops with a falling tone                                                                               |
| `roachWhipLift`    | 2     | 0.8     | play | A very long thin whip is lifted and drawn back: a rising creaking tension with a fast trembling whirr, gets higher, a warning                                                                |
| `roachWhip`        | 2     | 0.6     | play | A giant long whip sweeps through the air: a deep fast whoosh that ends with one sharp whip crack                                                                                             |
| `roachKnot`        | 2     | 0.9     | play | Two springy ropes wind around each other and tie themselves into a knot: comic twisting rubber squeaks, ends with a tight boing, a puzzled grunt, no words                                   |
| `roachRummage`     | 2     | 0.8     | play | Somebody looks for something in a big foil bag of chips: fast loud crackling and rustling of foil and crumbs                                                                                 |
| `roachThrow`       | 2     | 0.5     | play | A short effort grunt of a fat insect and a spinning throw: a fluttering whoosh of something light and bony                                                                                   |
| `roachBonk`        | 2     | 0.5     | play | A fish bone hits a hard shell head: a hollow comic wooden bonk and a short offended squeak                                                                                                   |
| `roachPotatoHop`   | 2     | 0.5     | play | A soft moldy potato bounces on a steel floor: one dull squashy thump with a small wet squelch                                                                                                |
| `roachPotatoSplat` | 2     | 0.7     | play | A rotten potato bursts: a wet heavy splat, mushy bits fly off and drop on steel                                                                                                              |
| `roachKingCommand` | 2     | 0.9     | boss | A pompous insect king shouts an order at his servants: two short nasal croaking barks, like a snobbish sergeant, comic, no words                                                             |
| `roachSquad`       | 2     | 0.8     | play | Many small hard insect legs patter inside a metal pipe and come nearer, dry and fast, hollow tin echo                                                                                        |
| `roachStamp`       | 2     | 1.2     | play | A fat insect stamps three times on a hot steel pipe: heavy metal bangs with a ringing hollow echo                                                                                            |
| `roachHiss`        | 2     | 1.1     | play | A steam valve under pressure: a thin whistling hiss that gets louder and higher, water drops sizzle on hot metal, a warning                                                                  |
| `roachSteam`       | 2     | 1.0     | play | A strong jet of steam blasts out of a pipe valve: a loud sudden white roaring hiss, then it fades                                                                                            |
| `roachCower`       | 2     | 0.8     | play | A fat vain insect king is blinded by light: a high offended whimper and a fast trembling rattle of shell, comic, no words                                                                    |
| `roachPlop`        | 2     | 0.9     | boss | A cork pops out of a big bottle: one huge round wet comic plop, then a small surprised insect squeak that flies away                                                                         |
| `roachJoin`        | 2     | 0.9     | boss | A head is screwed back on the wrong way: a fast ratchet creak, one hard wooden clack, a foil bag tears apart                                                                                 |
| `roachStilt`       | 2     | 0.5     | play | A small thing hops on two springy stilts: one light comic boing with two soft taps on steel                                                                                                  |
| `roachOrder`       | 2     | 0.7     | play | A small nasal insect voice shouts a short angry order like a whistle: two rising squeaky barks, no words, a warning                                                                          |
| `roachConfused`    | 2     | 0.8     | play | A small insect voice gets confused: a wobbling questioning gurgle that turns in circles, comic, no words                                                                                     |
| `roachCurse`       | 2     | 0.5     | play | A tiny furious insect head swears: one very fast squeaky angry gibberish burst, cartoon cursing, no real words                                                                               |
| `roachCharge`      | 2     | 1.2     | play | A heavy insect without a head runs off in panic: many fast hard legs gallop over steel plates, a foil bag flutters                                                                           |
| `roachBounce`      | 2     | 0.5     | play | A heavy shell body bounces off an iron wall: one dull metal bump with a rattle of foil                                                                                                       |
| `roachBoiler`      | 2     | 1.6     | boss | A heavy body crashes into a big hollow iron boiler: one enormous deep gong like a church bell that rings on, pipes rattle, steam puffs out                                                   |
| `roachSpread`      | 2     | 1.0     | play | Big dry insect wings open and start like an old motor: a stuttering rattling flutter that gets faster, a warning                                                                             |
| `roachCrash`       | 2     | 1.1     | boss | A fat flying insect falls out of the air on its back: a falling whistle, a heavy thud on steel, legs kick and scratch in the air, a dizzy groan                                              |
| `roachUpended`     | 2     | 2.0     | play | A fat insect lies on its back and kicks: six legs scratch and paddle in the air, small offended grunts, comic, no words                                                                      |

Chapter 5, the mousetraps, the candles and the coal (2026-12-14):

| Sound            | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                       |
| ---------------- | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `trapLands`      | 2     | 0.5     | play | A small wooden mousetrap drops flat on a stone floor: one short dry wooden clack with a tiny spring rattle, light, no voice                                                                  |
| `trapSnap`       | 3     | 0.5     | play | A classic wooden mousetrap snaps shut: one very fast sharp metal-on-wood snap with a short springy twang, crisp and funny, no voice                                                          |
| `trapFull`       | 2     | 2.2     | play | A long chain reaction ends in a triumph: a fast roll of wooden snaps that runs up, then a bright happy brass-and-bell hit and crumbs that patter down like confetti, cartoon style, no voice |
| `trapsWake`      | 2     | 1.3     | play | Many wooden mousetraps wake up angry: a rattle of wood on stone that gets faster and louder, with nervous little springs and clicking wire jaws, a clear warning, no voice                   |
| `trapHops`       | 3     | 0.5     | play | An angry mousetrap hops one step: a short spring boing and a wooden knock on stone, small and cheeky, no voice                                                                               |
| `lidTurns`       | 2     | 0.5     | play | A metal jam jar lid turns by a quarter on its thread: one short dry metal scrape with a small click at the end, quiet, no voice                                                              |
| `baitBreaks`     | 2     | 0.5     | play | A flying wedge of hard cheese is hit and bursts into crumbs: one soft crumbly pop, light and dry, no voice                                                                                   |
| `jarClink`       | 3     | 0.5     | play | A nut hits a full glass jam jar with a cloth on its lid: one short bright glass clink, a little muffled, no voice                                                                            |
| `cricketChirp`   | 2     | 0.9     | play | A few house crickets come into a cellar: two quick warm chirps that answer each other, cheeky and close, like little thieves who whistle, no music, no voice                                 |
| `cricketNibbles` | 2     | 0.7     | play | A cricket nibbles at hard cheese: fast tiny crunching bites, greedy and funny, close, no voice                                                                                               |
| `cricketCaught`  | 2     | 0.6     | play | A flying nut knocks a cricket out: one hollow bonk on a small hard shell, a short surprised chirp that tumbles away, cartoon style, no voice                                                 |
| `deathCricket`   | 2     | 0.6     | play | A house cricket is hit: a crisp little shell crack, and its last chirp slows down and falls in pitch, no voice                                                                               |
| `candleLit`      | 3     | 0.6     | play | A wick takes fire: one soft quick whoosh of a small flame that blooms warm and then flickers for a moment, friendly, no voice                                                                |
| `candleOut`      | 3     | 0.6     | play | A candle flame goes out: one short soft puff, then a tiny hiss of smoke from the wick, sad and quiet, no voice                                                                               |
| `candleChime`    | 2     | 1.6     | play | Six small glass bells ring one after the other like candle light that sparkles: a warm rising chime in an old stone vault with a soft echo, no voice                                         |
| `candleBlaze`    | 2     | 2.4     | play | All candles of a huge iron chandelier flare up high at once: a big warm whoosh of fire that opens up, with a golden choir-like glow of bells and a long soft echo in a stone vault, no words |
| `hawkmothSqueak` | 2     | 0.9     | play | Large death's-head hawkmoths fly in: two thin hoarse squeaks like a mouse with a tiny accordion, with a heavy soft flutter of broad wings, a little spooky, no human voice                   |
| `deathHawkmoth`  | 2     | 0.8     | play | A large furry hawkmoth is hit: a soft thick puff of dust, one hoarse squeak that falls in pitch, and the last heavy wing beats, no human voice                                               |
| `draftWarn`      | 2     | 1.3     | play | Air begins to whistle through a crack in an old stone wall: a thin hollow whistle that grows, with dry leaves and dust that start to move, a clear warning, no voice                         |
| `draftBlows`     | 2     | 3.2     | play | A strong draft blows through an old cellar: a steady hollow rush of cold air with a low whistle and rustling leaves, it ends softly after three seconds, no voice                            |
| `vaultDrip`      | 2     | 0.7     | play | A large drop of water lets go of a stone vault high above: one wet plop with a short falling tone that gets nearer, a soft echo, a warning, no voice                                         |
| `vaultDropHit`   | 2     | 0.5     | play | A small stone hits a big wobbling drop of water: one short wet bloop, no voice                                                                                                               |
| `vaultSpray`     | 2     | 0.6     | play | A big drop of water bursts in the air: one bright wet pop and a fine spray that falls on stone, no voice                                                                                     |
| `vaultSplash`    | 3     | 0.7     | play | A very large drop of water lands on a stone floor in a vault: one fat wet splat with small drops that fall after it, short echo, no voice                                                    |
| `greatGust`      | 2     | 2.8     | play | A great gust of wind breaks into an old vault: a deep hollow howl that grows for one and a half seconds, then rushes through with rattling chains and flying leaves, dramatic, no voice      |
| `darkComes`      | 2     | 1.5     | play | The last candle is out and the dark comes near: a low breathing rumble that swells for one and a half seconds, with many tiny claws that tap closer, spooky but for a cartoon, no voice      |
| `darkBites`      | 2     | 0.7     | play | Large jaws made of shadow snap shut: one deep soft chomp with a hollow thump, cartoon style, no voice                                                                                        |
| `coalChute`      | 2     | 1.6     | play | A long sheet iron coal chute shakes and rattles: a low hollow metal rumble with loose rivets and small stones that jump on it, it gets louder, ends with a dull clang, no voice              |
| `coalTip`        | 3     | 0.7     | play | One heavy lump of coal slides down an iron chute and drops onto a stone floor: a short metal scrape, then a dry dull knock with a little grit                                                |
| `coalTipBlock`   | 2     | 2.0     | play | A giant block of coal grinds slowly down an iron chute and lands on a stone floor: a deep groaning metal scrape, then a huge dull boom, gravel trickles after it                             |
| `coalBreak`      | 4     | 0.5     | play | A lump of coal cracks apart: one crisp dry brittle snap with small hard chips that scatter, short, not like glass, not like wood                                                             |
| `coalBreakBig`   | 3     | 0.8     | play | A big lump of coal splits into three pieces: a deep dry crack, then heavy chunks knock on stone, a short spray of grit                                                                       |
| `coalCrack`      | 2     | 1.2     | play | A giant block of coal gets long cracks: a loud deep stone crack that runs through it like ice on a lake, big chunks fall off its sides                                                       |
| `coalBounce`     | 3     | 0.5     | play | Two hard lumps of coal knock together while they roll: one dull dry stone clack, short                                                                                                       |
| `coalClink`      | 3     | 0.5     | play | A small stone glances off very hard shiny black anthracite: a short bright glassy clink with a tiny ring                                                                                     |
| `briquetteBurst` | 3     | 1.0     | play | A glowing coal briquette bursts: a soft deep whoomp of fire with a bright crackle of embers that fly to all sides and fizzle out                                                             |
| `bootSqueak`     | 2     | 0.6     | play | An old leather boot gets hit: a funny rubbery squeak like a dog toy, then a small puff of dust                                                                                               |
| `fossilFree`     | 2     | 1.0     | play | A thin slab of stone splits off clean and starts to shine: a light stone click, then a gentle glassy shimmer that rises, friendly and old                                                    |
| `fossilWake`     | 2     | 2.2     | play | A creature of the ancient world wakes out of the coal for a moment: a deep warm breath, rustling fern leaves, a soft rising choir-like shimmer, big and full of wonder, no words             |
| `cleanFloor`     | 2     | 1.2     | play | A short happy reward: three quick sweeps of a broom on stone in rhythm, then one bright little bell                                                                                          |

Chapter 5, the Deathwatch (2026-12-14):

| Sound                  | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                                              |
| ---------------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deathwatchKnock`      | 3     | 0.5     | play | One hard hollow knock from the inside of a big empty oak wine barrel, a short wooden tock with a deep round body, close and dry, no echo                                                                                            |
| `deathwatchAnswer`     | 2     | 0.7     | play | A beetle in love answers through wood: six very fast light tappings on oak in half a second, like a fingernail drum roll, then a tiny sweet high chirp                                                                              |
| `deathwatchOut`        | 2     | 0.8     | play | A big hard beetle head smashes through thick oak boards from the inside: a violent wooden crack, splitting staves, splinters that fly                                                                                               |
| `deathwatchSpit`       | 3     | 0.5     | play | A burst of sharp wooden splinters shoots out: a dry spitting puff and a quick whistle of small sticks in the air                                                                                                                    |
| `deathwatchStave`      | 3     | 0.6     | play | One old oak stave of a wine barrel breaks: a short dry crack, the piece of wood falls on stone, a small drip of wine                                                                                                                |
| `deathwatchCork`       | 2     | 0.9     | play | A huge cork shoots out of a wine barrel under high pressure: an enormous deep hollow pop, then a short hiss of gas                                                                                                                  |
| `deathwatchCorkBounce` | 3     | 0.5     | play | A big heavy cork bounces off a stone wall: one dull soft rubbery wooden thock                                                                                                                                                       |
| `deathwatchSpout`      | 2     | 3.6     | play | Red wine spouts under pressure out of two holes of a barrel that turns: a strong wet gushing spray that swings from side to side and gets weaker at the end                                                                         |
| `deathwatchBurst`      | 2     | 1.8     | boss | A big old wine barrel bursts apart: a tearing explosion of oak staves, iron hoops ring and jump away over stone, a splash of wine, boards clatter down                                                                              |
| `deathwatchThud`       | 2     | 0.7     | play | A heavy round wooden lid falls flat on a stone floor: one deep dull slam with dust, the floor trembles                                                                                                                              |
| `deathwatchTick`       | 3     | 0.5     | play | One loud tick of a giant tower clock: the iron wheel lets go, a hard dry metal clack, a short wooden resonance, very close                                                                                                          |
| `deathwatchStrike`     | 2     | 1.4     | boss | An old giant grandfather clock strikes one time: a deep dark gong struck with a wooden hammer, a low bronze ring with a thump of dust, ominous                                                                                      |
| `deathwatchTear`       | 2     | 1.2     | boss | A giant beetle tears itself off a wooden board that it is nailed to: nails squeal and pop out, wood splits, big wing covers snap open                                                                                               |
| `deathwatchHum`        | 2     | 1.0     | play | A giant heavy beetle hovers and aims: its wings hum deep and get higher and faster, tense, the sound stops just before the attack                                                                                                   |
| `deathwatchRam`        | 2     | 0.7     | play | A giant beetle shoots past at high speed: one hard roaring wing buzz that rushes by, very fast                                                                                                                                      |
| `deathwatchCrash`      | 2     | 1.0     | play | A giant beetle rams its hard head into a stone floor: a heavy crack of stone, chips fly, then its legs scratch helplessly                                                                                                           |
| `deathwatchSwing`      | 3     | 1.2     | play | A heavy iron pendulum disc on a long chain swings past: a slow deep whoosh of air, the chain creaks quietly                                                                                                                         |
| `deathwatchChime`      | 3     | 0.6     | play | One bright fast strike of a small clock bell, dry, with a spray of tiny wooden splinters                                                                                                                                            |
| `deathwatchFall`       | 2     | 1.2     | play | A giant beetle acts its death much too grandly: a long theatrical falling sigh, then it drops on its back with a hollow wooden thump, its legs rattle and go stiff                                                                  |
| `deathwatchTwitch`     | 2     | 0.5     | play | One stiff insect leg twitches by mistake: a tiny dry double click and a caught little breath, funny, in silence                                                                                                                     |
| `deathwatchWake`       | 2     | 0.8     | play | A giant beetle that only played dead jumps up in anger: a surprised angry chirring bark, wing covers snap, splinters spray to all sides                                                                                             |
| `deathwatchListen`     | 2     | 0.7     | play | Two big insect feelers come out of a hole in a barrel and listen: soft dry sliding on wood, a curious little questioning chirp                                                                                                      |
| `deathwatchLove`       | 2     | 2.2     | play | A giant beetle is in love: a soft dreamy purring chirr that goes up and down, with light happy tapping on wood, silly and sweet                                                                                                     |
| `deathwatchDizzy`      | 2     | 1.6     | play | A giant beetle is dizzy after a wild ride: a wobbly hum that gets slower, small confused clicks                                                                                                                                     |
| `deathwatchRoar`       | 2     | 1.7     | boss | A giant old beetle cries out of a wine barrel: a hollow wooden croaking chirr that swells, dark and threatening, with three fast knocks at its end, no words                                                                        |
| `deathwatchRage`       | 2     | 1.6     | boss | A giant old beetle flies into a rage: a rough rising chirring scream, its head hammers faster and faster on oak, wood cracks, no words                                                                                              |
| `deathwatchDeath`      | 2     | 4.2     | boss | A giant clock beetle breaks: springs and cog wheels jump out with metal twangs for two seconds, a little wooden door snaps open, then a small wooden cuckoo calls cuckoo exactly three times, cheerful, a spring wobbles at the end |

## New music after the play test of chapter 5 (2026-12-14)

The user found three pieces wrong at their place. The take with the smallest loudness range plays in the game. The loops are made as in "Steps for music", from an even copy of the take.

- `musicAntnestHollow` replaces `musicAntnestAlarm` in the last levels of the ant nest: the old piece is good for a boss fight, but not for a level. Since chapter 6, the Atlas Moth fights to it (`loop-musicAntnestAlarm-2`, `musicBossAtlas`).
- `musicForestBreeze` replaces `musicForestWild` in the last levels of the forest: the fiddles and the bagpipe were annoying.
- `musicBossShears` is the new music of the giant leafcutter. Her old piece (`musicBossCutter`) plays for the giant centipede now. The old piece of the centipede (`musicBossCentipede`) is free.

| Piece                  | Takes | Used                        | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------------------- | ----- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `musicAntnestHollow-*` | 3     | `loop-musicAntnestHollow-2` | Level music (not a boss fight) for a hand-drawn cartoon shoot em up with insects deep inside an ant nest, a relaxed but bouncy groove, marimba and kalimba riff, hand drums and shakers like hundreds of small feet, plucked double bass, sneaky clarinet melody, warm and curious with a little danger, light and playful, no drama, no war drums, no choir, 112 bpm, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                     |
| `musicForestBreeze-*`  | 3     | `loop-musicForestBreeze-1`  | Level music for a hand-drawn cartoon shoot em up with insects over dry autumn leaves on a forest floor, easy going folk groove, warm acoustic guitar picking, soft upright bass, brushed drums and woodblocks, a mellow whistling flute melody, a little banjo, sunny and light-footed, pleasant to hear for a long time, no bagpipes, no fiddles, no accordion, 108 bpm, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals                  |
| `musicBossShears-*`    | 3     | `loop-musicBossShears-3`    | Boss battle music for a hand-drawn cartoon game against a giant leafcutter ant, queen of a harvest column that marches and cuts leaves with her scissors, a heavy stomping march of an ant army, snipping metal scissors as percussion, big tribal toms, low brass ostinato, growling bass guitar, menacing bassoon and tuba melody, proud and dangerous, jungle colors, driving, 126 bpm, steady tempo, full energy from the first second with no quiet parts, instrumental, no vocals |

### Sounds after the play test of chapter 5 (2026-12-14)

`pollenPick` is the new sound of `pollen`: each play picks one of the five takes. The old glide from the code did not fit. The loops are `loop-centipedeWalk-1` (`--length 5.4`) and `loop-centipedeGnaw-2` (`--length 3.4`).

| Sound             | Takes | Seconds | Bus  | Prompt                                                                                                                                                                                                         |
| ----------------- | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `centipedeHeap`   | 2     | 1.6     | boss | A giant centipede shoots out of a big heap of dry autumn leaves: an explosion of crunchy rustling leaves, then dozens of hard pointed legs scurry away fast over the leaves                                    |
| `centipedeRattle` | 2     | 1       | boss | A giant centipede trembles before its attack: its hard shell plates rattle and click against each other faster and faster, a dry threatening rattle that rises                                                 |
| `pollenPick`      | 5     | 0.5     | play | One tiny soft fluffy ball of flower pollen drops into a small cloth pouch: a very short, soft, round, warm plip with a hint of a tiny wooden kalimba note, gentle and pleasant, no glitter, no chime, no synth |
| `centipedeWalk`   | 2     | 6       | loop | Dozens of hard pointed insect legs walk fast over dry crunchy autumn leaves in even rolling waves: a dense steady dry patter with crackling leaves, close, no voice, no music                                  |
| `centipedeGnaw`   | 2     | 4       | loop | A big insect gnaws at a dry leaf: steady small crunchy bites, munching and crackling, a little cute, close, no voice, no music                                                                                 |

The show after a won level:

| Sound            | Takes | Seconds | Bus  | Prompt                                                                                                                                                                     |
| ---------------- | ----- | ------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clearedTitle`   | 3     | 0.6     | play | A huge heavy wooden title sign drops and lands on soft ground: one deep soft cartoon thud with a short springy wobble after it, dry, no music                              |
| `bonusShield`    | 3     | 0.8     | play | A small shot bounces off a hard lacquered shell: one bright clean ping, and right after it a tiny cheeky chuckle of a little insect, dry, no music                         |
| `bonusFlower`    | 3     | 0.7     | play | Soft flower petals pop open one after the other, very fast: a quick run of soft round plucks that goes up, like a tiny wooden kalimba, warm and gentle, no synth, no chime |
| `clearedPerfect` | 3     | 1.1     | play | A short proud and funny ta-daa: two quick notes of a small warm brass band with a marimba, the second one longer, cartoon style, no drums, no singing                      |

Sounds of the mousetraps

| Sound         | Takes | Seconds | Bus  | Prompt                                                                                                                              |
| ------------- | ----- | ------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `pawSlam`     | 3     | 0.7     | play | A big soft heavy animal paw slaps down flat on a stone floor: one deep soft thump with a few tiny claw clicks, dry, close, no music |
| `mouseSqueak` | 3     | 0.6     | play | A big cartoon mouse squeaks once, offended and surprised: one short funny eek, dry, no music                                        |
| `giantSnap`   | 3     | 1.2     | play | A giant wooden mousetrap snaps shut: one huge metal clang on wood, and the big coil spring rings on and wobbles, dry, no music      |
| `giantLands`  | 3     | 0.9     | play | A heavy wooden board falls flat on a stone cellar floor: one deep wooden boom, and glass jars rattle shortly, dry, no music         |
| `pawSniff`    | 3     | 1.0     | play | A big mouse sniffs three times quickly and its fur rustles over a stone floor, close, curious, dry, no music                        |

## The wingbeat of the insects (2026-12-03)

The frequency of the wingbeat is the tone of the buzz of an insect. Values from the research:

| Insect                         | Wingbeat                      | Source                                                                    |
| ------------------------------ | ----------------------------- | ------------------------------------------------------------------------- |
| Mosquitoes                     | about 300 to 600 Hz           | Ward-Smith (1984), in a course page of the University of Alaska Fairbanks |
| Honeybee                       | about 200 to 230 Hz           | the same, and the University of Southampton (2025)                        |
| European hornet                | about 110 Hz                  | University of Southampton (2025)                                          |
| Fire ant alates                | 96 Hz (female), 108 Hz (male) | Gui et al., Journal of Insect Science 10(19), 2010                        |
| Fireflies                      | about 70 Hz                   | an acoustic study of four species                                         |
| Flower chafer (Protaetia)      | 90 Hz                         | Beilstein J. Nanotechnol. 13 (2022)                                       |
| Rhinoceros beetle (Trypoxylus) | 43 Hz                         | the same                                                                  |

The tone of each loop, measured with an autocorrelation (`f0.py` in the scratchpad of the session): mosquitoes 400 Hz,
wasps 145 to 157 Hz, beetles 133 Hz (`beetleDrone-1`) and 83 Hz (`beetleDrone-2`, now the default), the first swarm no
clear tone (a hiss). ElevenLabs did not hit a hum of 100 Hz (`antSwarm-*`: 276, 800 and 615 Hz). Thus the swarm of the
ants is the buzz of the wasps at 0.66 of its speed: about 104 Hz.

## Prompts of the sounds between the waves (2026-12-22)

The user found the jingle `waveDone` and the horn `waveStart` very annoying: they come with each wave. A new wave has no sound
now. After a wave, the user wants only a very short cheer of Seven, without music. The guitar riff at the end of a level stays.

| Files                    | Seconds  | End   | Take in the game | Prompt                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------------------ | -------- | ----- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `waveDoneSoft-*`         | 1.0      | P     | (library only)   | The air calms down after a fight, one soft low hollow wooden tock followed by a gentle airy swirl of leaves that settles, warm, quiet and short, no melody, no chime, no bells, no voice                                                                                                                                                                                                                                                                   |
| `waveStartSoft-*`        | 1.2      | P     | (library only)   | A group of insects comes near from far away, one soft low airy whoosh of many small wings that rises gently and ends in a muffled deep thump, warm, dark and quiet, no horn, no melody, no alarm, no bells, no voice                                                                                                                                                                                                                                       |
| `waveDoneCheer-*`        | 1.8      | J     | (library only)   | Tiny goofy cartoon creatures celebrate a small victory, a quick funky ukulele and hand drum lick with hand claps, ending in a short happy "woo-hoo" of little silly voices, warm, organic, groovy, hand-made, no bells, no synthesizer                                                                                                                                                                                                                     |
| `waveDoneTune-*`         | 17 of 52 | music | (library only)   | Four separate very short victory stingers for a hand-drawn cartoon platform game, each about two seconds long and followed by one second of complete silence. Goofy, funky and joyful: plucky ukulele, kazoo, bouncy upright bass, hand percussion and hand claps, a cheeky tumbling melody that ends on one tight final hit. Each stinger is a different little tune. Dry recording, instrumental, no vocals (`waveDoneTuneCut-1` and `-2`: its last bar) |
| `sevenYeehaw-*`          | 0.9      | P     | (library only)   | A small brave cartoon ladybug hero shouts one short happy "yee-haw!", a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                                                                   |
| `sevenWoohoo-*`          | 0.8      | P     | (library only)   | A small brave cartoon ladybug hero shouts one short happy "woo-hoo!", a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                                                                   |
| `sevenWoohooCheeky-*`    | 0.8      | P     | (library only)   | A cheeky little cartoon hero shouts a quick raspy "woo-hoo!", one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                                                       |
| `sevenWoohooWarm-*`      | 0.9      | P     | (library only)   | A relaxed small cartoon hero with a warm mid-range voice cheers a laid-back "wohoo!", one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                               |
| `sevenWoohooRising-*`    | 0.9      | P     | (library only)   | A tiny cartoon creature cheers "wuh-HOO!", the second syllable jumps up high with joy, one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                              |
| `sevenWoohooGiggle-*`    | 1.0      | P     | (library only)   | A small cartoon hero cheers "woohoo" and ends in a tiny giggle, one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                                                     |
| `sevenWoohooGibberish-*` | 0.8      | P     | (library only)   | A goofy squeaky cartoon creature yelps a joyful gibberish "wah-hoo!", one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                                               |
| `sevenWoohooShort-*`     | 0.5      | P     | (library only)   | A small cartoon hero gives one very short happy "woo!", one single voice, voice only, no music                                                                                                                                                                                                                                                                                                                                                             |
| `sevenCheerLong-*`       | 1.3      | P     | (library only)   | A small brave cartoon ladybug hero shouts one long happy "woo-hoooo!" that he holds and lets fall at the end, a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                           |
| `sevenCheerLooping-*`    | 1.5      | P     | (library only)   | A small brave cartoon ladybug hero flies a looping and cheers "wooo-hoo-hoooo!", the voice swoops up and down like the flight, a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                          |
| `sevenCheerYes-*`        | 1.4      | P     | 1 (at random)    | A small brave cartoon ladybug hero cheers "woohoo, yeah!", proud and quick, a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                                                             |
| `sevenCheerYodel-*`      | 1.4      | P     | (library only)   | A small brave cartoon ladybug hero cheers with a tiny funny yodel "yoo-hoo-hooo!", a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                                                      |
| `sevenCheerWings-*`      | 1.4      | P     | 1 (at random)    | A small brave cartoon ladybug hero shouts a happy "woo-hoo!" and buzzes his little wings with joy for a moment, a single cute high-pitched cartoon voice, cheeky and excited, voice only, no music                                                                                                                                                                                                                                                         |

## Prompt of the full drum (2026-12-22)

The drum loads silently after a pause in the fire. The idea: one quiet click when it is full again, if at least a third of the
stones was gone. It was built with four clicks at random (these two, `weaponSwitch-1` and `reloadTick-1`), and the user took it out
again the same day, for now.

| Files        | Seconds | End | Take in the game | Prompt                                                                                                                                                    |
| ------------ | ------- | --- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drumFull-*` | 0.5     | P   | (library only)   | A small wooden drum magazine clicks shut when it is full, one short soft woody clack with a tiny latch click, dry and quiet, no chime, no ring, no melody |

## The sounds of chapter 7 (2026-12-22)

63 new sounds with one take each (`<name>-1`), because few credits are left. All of them are in the game. The prompts are in these files, in the format of `tools/make-sounds.sh`:

| File                | What it has                                        |
| ------------------- | -------------------------------------------------- |
| `ch7-hoppers.tsv`   | The locusts and the click beetles                  |
| `ch7-hunters.tsv`   | The crab spiders, the robber flies and the cicadas |
| `ch7-seedheads.tsv` | The ripe sunflower heads and the Pinwheel          |
| `ch7-diva.tsv`      | The Diva                                           |
| `ch7-biker.tsv`     | The Black Biker                                    |
| `ch7-knight.tsv`    | The Green Knight                                   |
| `ch7-harvester.tsv` | The Harvester                                      |
| `ch7-sideways.tsv`  | The rolling bales                                  |

The music is not new (the user: "musik erstellen erstmal nicht, nimm bestehende"):

| Sound in the game     | File                     |
| --------------------- | ------------------------ |
| `musicMapSunflowers`  | `loop-musicMapPicnic-2`  |
| `musicSunflowersNoon` | `loop-musicSunflowers-1` |
| `musicSunflowersDusk` | `loop-musicAutumn-1`     |
| `musicBossDiva`       | `loop-musicTitle80s-1`   |
| `musicBossBiker`      | `loop-musicTitleRock-1`  |
| `musicBossKnight`     | `loop-musicBossStag-4`   |

## The sounds of chapters 8 and 9 (2026-12-23)

50 new sounds for chapter 8 and 47 for chapter 9, with one take each (`<name>-1`). All of them are in the game. The loudness of each one is equal to the old take that it replaced. The prompts are in these files, in the format of `tools/make-sounds.sh`:

| File               | What it has                                                 |
| ------------------ | ----------------------------------------------------------- |
| `ch8-crawlers.tsv` | The springtails, the cave crickets and the trapdoor spiders |
| `ch8-spinners.tsv` | The whip spiders, the spitting spiders and the cocoons      |
| `ch8-hazards.tsv`  | The organ, the glowing curtain and the echo                 |
| `ch8-watchman.tsv` | The Blind Watchman                                          |
| `ch8-count.tsv`    | The Count                                                   |
| `ch8-weaver.tsv`   | The Great Weaver                                            |
| `ch8-trigger.tsv`  | The rapid fire and the drawn shot                           |
| `ch9-fliers.tsv`   | The red admirals, the acorn weevils and the winter moths    |
| `ch9-husks.tsv`    | The ivy bees, the crane flies and the chestnut husks        |
| `ch9-hazards.tsv`  | The chestnut rain, the kite and the first frost             |
| `ch9-drill.tsv`    | The Drillmaster                                             |
| `ch9-crow.tsv`     | The Fog Crow                                                |
| `ch9-thorn.tsv`    | The Thorn King                                              |

The music is not new (the user: "bitte erstell keine Musik"). These takes were free until now:

| Sound in the game   | File                         |
| ------------------- | ---------------------------- |
| `musicMapCave`      | `loop-musicMapCellar-1`      |
| `musicCaveSilk`     | `loop-musicCellarVault-1`    |
| `musicCaveLake`     | `loop-musicPondNight-1`      |
| `musicBossWatchman` | `loop-musicBossDeathwatch-1` |
| `musicBossCount`    | `loop-musicBossMosquito-2`   |
| `musicBossWeaver`   | `loop-musicBossHarvestman-2` |
| `musicMapAutumn`    | `loop-musicMapPond-2`        |
| `musicAutumnFog`    | `loop-musicForestDeep-2`     |
| `musicAutumnFrost`  | `loop-musicPicnicDusk-1`     |
| `musicBossDrill`    | `loop-musicBossCaddis-2`     |
| `musicBossCrow`     | `loop-musicBossDragonfly-1`  |
| `musicBossThorn`    | `loop-musicBossWoodlouse-2`  |

## The sounds of the gifts (2026-12-23)

Two takes each, all in the game.

| Files           | Seconds | End | Take in the game    | Prompt                                                                                                                                                                  |
| --------------- | ------- | --- | ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fireflyShot-*` | 0.5     | P   | 1 and 2 (at random) | A tiny friendly firefly flicks out a small spark of light: one very short soft glassy pip with a warm little pluck. Quiet, dry, cute, no music.                         |
| `giftTaken-*`   | 2       | J   | see `sounds.ts`     | A warm magical little gift moment: a small music box and a soft kalimba play five rising notes, then a gentle shimmer of tiny bells. Cozy, short, a clear happy ending. |
