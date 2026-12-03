# Sound recordings of bugfight

All recordings for the game. ElevenLabs (Sound Effects, plan "Starter", with a commercial license) made them from the
prompts below. Nothing here goes into the app file. The game uses copies of some files in `src/sounds/`: each file in
`src/sounds/` goes into the app file (see `src/content/sounds.ts`). Keep all takes here, also the ones that the game
does not use: they can fit another sound later.

## How the files were made

1. The API `POST /v1/sound-generation` made each file, with `prompt_influence: 0.6` and the length in the table. One
   prompt gave one to three takes (`-1`, `-2`, `-3`). The first two tables have three takes for each prompt. In the
   last table, the plan allowed fewer: all files that the API made are here.
2. ffmpeg made each take mono, set its peak to −1 dBFS and cut the silence at the start and at the end.
3. ffmpeg set the loudness of the take to a maximum momentary loudness of −18 LUFS. From 2026-12-03 (second table), a
   limiter keeps the peak at −1 dBFS. Before, the takes were only made quieter, never louder.
4. ffmpeg wrote it as MP3, mono, 96 kbit/s.

The loudness in the game comes from the volumes in `src/content/sounds.ts`: the agent renders each sound and measures
it (see the decision "Sound effects for bugfight" in `docs/decisions.md`).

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
