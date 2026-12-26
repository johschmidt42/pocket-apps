import type { SeedheadLook } from "../content/seedheads.ts";
import type { CocoonGuest } from "../content/hanging-cocoons.ts";
import type { BaleSize } from "../content/bales.ts";
import type { TrapKind } from "../content/mousetraps.ts";
import type { BottleThing } from "../content/bottles.ts";
import type { Trick } from "../content/campaign.ts";
import type { BoostKind, DropKind } from "../content/drops.ts";
import type { EnemyKindName } from "../content/enemies.ts";
import type { PuffSize } from "../content/puffballs.ts";
import type { SwarmAttack } from "../content/flies.ts";
import type { KernelSize } from "../content/popcorn.ts";
import type { CoalStuff, FossilName, LumpSize } from "../content/coal.ts";
import type { PearlGiftName, Plant } from "../content/pearl.ts";
import type { Talisman } from "../content/talismans.ts";
import type { SwatTool } from "../content/swatter.ts";
import type { ChestnutEvent } from "./state-chestnuts.ts";
import type { KiteEvent } from "./state-kite.ts";
import type { FrostEvent } from "./state-frost.ts";
import type { KnightPlateName } from "../content/greenknight.ts";
import type { Point } from "./enemy-helpers.ts";
import { SPECIAL_WEAPONS, type SpecialWeapon } from "../content/weapons.ts";

/**
 * Something that happened in a tick. The picture makes effects and motions from the events.
 * Later, the sound uses the same events.
 */
export type SimEvent =
  /** Seven sees the mechanic in the scene of the workshop: he is surprised. */
  | { type: "seven-surprised" }
  /** Seven lands on the platform of the mechanic. */
  | { type: "seven-landed" }
  /** Seven flies a trick just before he lands at a workshop. */
  | { type: "seven-trick"; trick: Trick }
  /** A lightning flashes in a shower of rain. The thunder follows a moment later. */
  | { type: "lightning" }
  /** The tank of Seven is empty. The weapon is locked now. */
  | { type: "tank-empty" }
  /** Seven shot one time with the "Kernspucker". */
  | { type: "seed-shot" }
  /** This shot of the long barrel is a power shot: twice the damage. A "seed-shot" comes with it. */
  | { type: "power-shot" }
  /** The drawn shot is ready: the next stone is a big one. */
  | { type: "trigger-drawn" }
  /** This shot is the big stone of the drawn shot. A "seed-shot" comes with it. */
  | { type: "drawn-shot" }
  /** The drum of the "Kernspucker" is empty. The weapon is locked now. */
  | { type: "drum-empty" }
  /** The lens of the "Brennglas" is full of heat. The weapon is locked now. */
  | { type: "lens-hot" }
  /** Seven blew a puff of seeds from the clock of the "Pusteblume". */
  | { type: "fluff-blown" }
  /** The clock of the "Pusteblume" is bald. The weapon is locked until it has grown back. */
  | { type: "clock-empty" }
  /** A seed of the "Pusteblume" hit an enemy here. */
  | { type: "fluff-hit"; x: number; y: number }
  /** An enemy took damage and lives on. */
  | { type: "enemy-hit"; id: number; kind: EnemyKindName }
  /** An enemy is dead. It is no longer in the state. `push`: the speed of the blow that threw it away, if one did. */
  | { type: "enemy-died"; id: number; kind: EnemyKindName; x: number; y: number; push?: Point }
  /**
   * A boss rears up and cries out at the end of its entrance: the screen shakes, rays of light burst out of it. `boss`:
   * its kind: each boss has its own cry.
   */
  | { type: "boss-roar"; x: number; y: number; boss: EnemyKindName }
  /** A boss starts its second phase: it gets angry. `boss`: its kind, for its own cry. */
  | { type: "boss-rage"; x: number; y: number; boss: EnemyKindName }
  /**
   * The big caterpillar calls the small caterpillars: it drums its jaws on its twig. A call is no cry (the user's rule:
   * a boss cries out only at its entrance and at a new phase).
   */
  | { type: "caterpillar-drum"; x: number; y: number }
  /** The ant queen commands her soldiers: a sharp chirp. A command is no cry either. */
  | { type: "queen-command"; x: number; y: number }
  /** A beat of the alarm of the nest of the queen (from her phase 2 on): her court drums. */
  | { type: "court-drum"; tremble: boolean }
  /** An ant spat a drop from here. */
  | { type: "enemy-spit"; x: number; y: number }
  /** A hover fly darts from here: over Seven, or back to its place. */
  | { type: "hover-dart"; x: number; y: number }
  /** A hover fly over Seven blinks: it shoots soon. */
  | { type: "hover-warn"; x: number; y: number }
  /** A hover fly shoots its string of drops from here. */
  | { type: "hover-string"; x: number; y: number }
  /** An enemy (a carpenter ant, a soldier of the queen) starts its dive at Seven. */
  | { type: "enemy-dive"; id: number }
  /** The big caterpillar drops a ball of frass from here (in its phase 3). */
  | { type: "frass-drop"; x: number; y: number }
  /** The leaf of the big caterpillar comes to its place: its weight bends the twig, the bough creaks. */
  | { type: "boss-land"; x: number; y: number }
  /** The seed cracker cracks the seed in its jaws: its shards fly. */
  | { type: "seed-crack"; x: number; y: number }
  /** The seed cracker tosses big seeds. */
  | { type: "seed-toss"; x: number; y: number }
  /** The seed cracker slams its head against the roof: a row of grains comes. */
  | { type: "seed-slam"; x: number; y: number }
  /** The seed cracker jumps from its line to the mark under Seven. */
  | { type: "boss-leap"; x: number; y: number }
  /** The seed cracker lands from its leap: a ring of shards and dust. */
  | { type: "leap-land"; x: number; y: number }
  /** The giant leafcutter throws a volley of leaf blades from her jaws, here. */
  | { type: "blade-throw"; x: number; y: number }
  /** The giant leafcutter starts to spin: the ring of her whirl grows. */
  | { type: "whirl-spin"; x: number; y: number }
  /** The ring of leaves of the giant leafcutter caught a shot, a burn of the beam or a burst, here. */
  | { type: "ring-catch"; x: number; y: number }
  /** The ring of the whirl of the giant leafcutter flies off here. */
  | { type: "whirl-burst"; x: number; y: number }
  /** The bullet ant bursts out of her burrow, here: clods of earth fly. */
  | { type: "burrow-burst"; x: number; y: number }
  /** The bullet ant starts her sprint from here. */
  | { type: "bullet-sprint"; x: number; y: number }
  /** The bullet ant brakes at the end of her sprint, here. */
  | { type: "bullet-brake"; x: number; y: number }
  /** The bullet ant shoots a drop of venom from the tip of her sting, here. */
  | { type: "venom-shot"; x: number; y: number }
  /** The stag beetle opens his antlers wide for a snap: they creak. */
  | { type: "stag-open"; x: number; y: number }
  /** The antlers of the stag beetle snap shut here. */
  | { type: "stag-snap"; x: number; y: number }
  /** The antlers of the stag beetle stick in the wood of the stump, here. */
  | { type: "stag-stuck"; x: number; y: number }
  /** The stag beetle throws a piece of bark from here. */
  | { type: "stag-toss"; x: number; y: number }
  /** The stag beetle stamps on the stump: a wave runs along the year rings from here. */
  | { type: "stag-stamp"; x: number; y: number }
  /** The stag beetle flings sap up from here: heavy drops will fall. */
  | { type: "stag-sap"; x: number; y: number }
  /** The stag beetle opens his wing covers: he will fly. */
  | { type: "stag-wings"; x: number; y: number }
  /** The stag beetle starts a charge along his lane from here. */
  | { type: "stag-charge"; x: number; y: number }
  /** The stag beetle lands on his line after his flight. */
  | { type: "stag-land"; x: number; y: number }
  /** A plate of the armor of the stag beetle broke off here. */
  | { type: "stag-plate"; x: number; y: number }
  /** The heap of crates of the Iron Woodlouse rattles, here. */
  | { type: "iron-rattle"; x: number; y: number }
  /** The iron ball breaks through the crates, here. */
  | { type: "iron-crates"; x: number; y: number }
  /** The Iron Woodlouse turns round: its plates slide over each other. */
  | { type: "iron-turn"; x: number; y: number }
  /** The Iron Woodlouse rolls up, or unrolls. */
  | { type: "iron-curl"; x: number; y: number }
  /** The iron ball spins on the spot: it scrapes sparks off the stone. */
  | { type: "iron-wind"; x: number; y: number }
  /** The iron ball rolls off from here, in this direction. */
  | { type: "iron-roll"; x: number; y: number; aimX: number; aimY: number }
  /** The iron ball bounces off a wall here. */
  | { type: "iron-bounce"; x: number; y: number }
  /** The iron ball stands: it is dizzy. */
  | { type: "iron-dizzy"; x: number; y: number }
  /** The Iron Woodlouse rears up: a slam comes. */
  | { type: "iron-rear"; x: number; y: number }
  /** The Iron Woodlouse lands with its whole weight here. */
  | { type: "iron-slam"; x: number; y: number }
  /** A brick of the vault lands here. */
  | { type: "iron-brick"; x: number; y: number }
  /** The Iron Woodlouse lifts its plates: the rust comes. */
  | { type: "iron-shake"; x: number; y: number }
  /** A ring or a row of needles of rust flies from here. */
  | { type: "iron-rust"; x: number; y: number }
  /** A plate flies off as a disc from here. */
  | { type: "iron-disc"; x: number; y: number }
  /** A disc is back in its place. */
  | { type: "iron-catch"; x: number; y: number }
  /** The plates stand up side by side as a wall. */
  | { type: "iron-wall"; x: number; y: number }
  /** A plate gets the next crack here: `part` of its life is gone. */
  | { type: "iron-crack"; x: number; y: number; part: number }
  /** A plate breaks off here for the whole fight. */
  | { type: "iron-break"; x: number; y: number }
  /** The old shell of one half splits: the Iron Woodlouse moults. */
  | { type: "iron-strain"; x: number; y: number }
  /** The old shell slips off and lies here. */
  | { type: "iron-moult"; x: number; y: number }
  /** An old shell bursts under the iron ball, or under the stones of Seven. */
  | { type: "iron-shell"; x: number; y: number }
  /** The Iron Woodlouse leaps off the ground here. */
  | { type: "iron-leap"; x: number; y: number }
  /** The cover of the well breaks. */
  | { type: "iron-well"; x: number; y: number }
  /** The Iron Woodlouse knocks: its young come out of the well. */
  | { type: "iron-call"; x: number; y: number }
  /** A ball of its young hits the Iron Woodlouse here. */
  | { type: "iron-young"; x: number; y: number }
  /** The Iron Woodlouse starts to drink. */
  | { type: "iron-drink"; x: number; y: number }
  /** The water mended a plate of the Iron Woodlouse. */
  | { type: "iron-mend"; x: number; y: number }
  /** The Iron Woodlouse chokes on the water: its gaps are open. */
  | { type: "iron-choke"; x: number; y: number }
  /** A lamp dazzles the Iron Woodlouse: its gaps are open. */
  | { type: "iron-dazzle"; x: number; y: number }
  /** The iron ball starts to glow. */
  | { type: "iron-heat"; x: number; y: number }
  /** The glowing wheel starts to run. */
  | { type: "iron-wheel"; x: number; y: number }
  /** The wheel stands at its line again and hisses. */
  | { type: "iron-cool"; x: number; y: number }
  /** The praying mantis turns her head to Seven in her entrance: she saw him. */
  | { type: "mantis-notice"; x: number; y: number }
  /** The praying mantis unfolds from her stem. */
  | { type: "mantis-unfold"; x: number; y: number }
  /** The praying mantis walks to a new stem. */
  | { type: "mantis-walk"; x: number; y: number }
  /** The praying mantis leaps to a new place. */
  | { type: "mantis-leap"; x: number; y: number }
  /** The praying mantis lands after a leap. */
  | { type: "mantis-land"; x: number; y: number }
  /** The arms of the praying mantis open: the warning of a strike. Her lane shows. */
  | { type: "mantis-cock"; x: number; y: number }
  /** The lane of her strike is fixed now. */
  | { type: "mantis-lock"; x: number; y: number }
  /** She strikes along her lane, in this direction. */
  | { type: "mantis-strike"; x: number; y: number; aimX: number; aimY: number }
  /** Her strike is over: her arms stay out, her weak moment starts. */
  | { type: "mantis-miss"; x: number; y: number }
  /** She rears up and spreads her wings: her display. */
  | { type: "mantis-display"; x: number; y: number }
  /** She rattles her wings, and a fan of shots flies. */
  | { type: "mantis-rattle"; x: number; y: number }
  /** She cleans her forelegs. */
  | { type: "mantis-groom"; x: number; y: number }
  /** She lays an egg case here. */
  | { type: "mantis-lay"; x: number; y: number }
  /** An egg case hatches here: the nymphs come. */
  | { type: "mantis-hatch"; x: number; y: number }
  /** The Green Knight folds his wings and turns his head to Seven: he saw him. */
  | { type: "greenknight-notice"; x: number; y: number }
  /** His shadow falls over the disc: he comes down, here. */
  | { type: "greenknight-shadow"; x: number; y: number }
  /** The Green Knight salutes with his lances: a large attack comes. */
  | { type: "greenknight-salute"; x: number; y: number }
  /** His lances sink: his lane shows, for a ride or for the throw of his shield. */
  | { type: "greenknight-level"; x: number; y: number }
  /** The lane of his ride is fixed now. */
  | { type: "greenknight-lock"; x: number; y: number }
  /** A crack in the disc caught his foot: he turns over in the air. */
  | { type: "greenknight-trip"; x: number; y: number }
  /** He lies flat on the disc. */
  | { type: "greenknight-fall"; x: number; y: number }
  /** He comes back into the field from a side, tired. */
  | { type: "greenknight-return"; x: number; y: number }
  /** His hind legs fold: a leap comes. */
  | { type: "greenknight-crouch"; x: number; y: number }
  /** He leaps out of the picture. */
  | { type: "greenknight-leap"; x: number; y: number }
  /** His shadow stops: he lands here. */
  | { type: "greenknight-stop"; x: number; y: number }
  /** He lands: the disc cracks, and seeds fly up. */
  | { type: "greenknight-land"; x: number; y: number }
  /** He starts a small leap to another place. */
  | { type: "greenknight-hop"; x: number; y: number }
  /** He lands softly after a small leap. */
  | { type: "greenknight-step"; x: number; y: number }
  /** His tail points to Seven: a swing of his sword comes. */
  | { type: "greenknight-wind"; x: number; y: number }
  /** His sword swings. */
  | { type: "greenknight-swing"; x: number; y: number }
  /** Stones threw his sword back. */
  | { type: "greenknight-parry"; x: number; y: number }
  /** He sings a fence of sound. */
  | { type: "greenknight-chirp"; x: number; y: number }
  /** He calls his squires. */
  | { type: "greenknight-call"; x: number; y: number }
  /** A squire leaps, from here. */
  | { type: "greenknight-squire"; x: number; y: number }
  /** He throws his shield. */
  | { type: "greenknight-throw"; x: number; y: number }
  /** His shield bounces off an edge of the field. */
  | { type: "greenknight-ricochet"; x: number; y: number }
  /** He takes his shield again. */
  | { type: "greenknight-catch"; x: number; y: number }
  /** His shield breaks. */
  | { type: "greenknight-shield"; x: number; y: number }
  /** One of his plates cracks. */
  | { type: "greenknight-crack"; x: number; y: number }
  /** He kneels: he has no breath left. */
  | { type: "greenknight-kneel"; x: number; y: number }
  /** The Green Knight charges along his lane. */
  | { type: "greenknight-ride"; x: number; y: number; aimX: number; aimY: number }
  /** A plate of his armor breaks off here. `angle` is the direction of his body in radians. */
  | { type: "greenknight-plate"; x: number; y: number; plate: KnightPlateName; angle: number }
  /** The heap of the Thorn King snores in his entrance. */
  | { type: "thornking-snore"; x: number; y: number }
  /** The heap of the Thorn King lifts in his entrance: he wakes up. */
  | { type: "thornking-lift"; x: number; y: number }
  /** One eye of the Thorn King opens between the leaves: he saw Seven. */
  | { type: "thornking-notice"; x: number; y: number }
  /** The Thorn King goes to another place. */
  | { type: "thornking-crawl"; x: number; y: number }
  /** The snout of the Thorn King comes out and sniffs: his nose is ticklish now. */
  | { type: "thornking-sniff"; x: number; y: number }
  /** Stones tickled the nose of the Thorn King: he sneezes into his own leaves, and he is dazed. */
  | { type: "thornking-tickled"; x: number; y: number }
  /** The Thorn King sneezes a fan of leaves at Seven. */
  | { type: "thornking-sneeze"; x: number; y: number }
  /** The Thorn King crouches: he throws husks up soon. */
  | { type: "thornking-heave"; x: number; y: number }
  /** The Thorn King throws one chestnut husk up. */
  | { type: "thornking-throw"; x: number; y: number }
  /** A chestnut husk of the Thorn King bursts on its mark. */
  | { type: "thornking-husk"; x: number; y: number }
  /** A stone opened a chestnut husk of the Thorn King in the air. */
  | { type: "thornking-pop"; x: number; y: number }
  /** The spines of the Thorn King tremble: a wave comes. */
  | { type: "thornking-shiver"; x: number; y: number }
  /** A wave of spines starts over the back of the Thorn King. */
  | { type: "thornking-wave"; x: number; y: number }
  /** The crest of a wave throws spines: some times in each wave. */
  | { type: "thornking-spines"; x: number; y: number }
  /** The Thorn King rolls up: the lane of his ball shows. */
  | { type: "thornking-curl"; x: number; y: number }
  /** The lane of the ball is fixed now. */
  | { type: "thornking-lock"; x: number; y: number }
  /** The ball of the Thorn King hits an edge of the field: apples and leaves fly off. */
  | { type: "thornking-bounce"; x: number; y: number }
  /** The Thorn King rolls over the teeth of the rake, here. */
  | { type: "thornking-rake"; x: number; y: number }
  /** The handle of the rake hits the Thorn King. */
  | { type: "thornking-whack"; x: number; y: number }
  /** The Thorn King lands on his back: a weak moment. */
  | { type: "thornking-flip"; x: number; y: number }
  /** The Thorn King opens again after his ball. */
  | { type: "thornking-uncurl"; x: number; y: number }
  /** The Thorn King digs into the heap. */
  | { type: "thornking-sink"; x: number; y: number }
  /** Only the crown of the Thorn King sticks out of the leaves now: it hunts Seven. */
  | { type: "thornking-hunt"; x: number; y: number }
  /** Leaves fly out of the furrow of the Thorn King. */
  | { type: "thornking-wake"; x: number; y: number }
  /** Stones on his crown stopped the Thorn King: he comes up dazed. */
  | { type: "thornking-stop"; x: number; y: number }
  /** The heap over the Thorn King trembles: he breaks out soon. */
  | { type: "thornking-tremble"; x: number; y: number }
  /** The Thorn King breaks out of the leaves: they fly away. */
  | { type: "thornking-burst"; x: number; y: number }
  /** A paw of the Thorn King throws a bow of leaves. */
  | { type: "thornking-fling"; x: number; y: number }
  /** The Thorn King is out of breath: a weak moment. */
  | { type: "thornking-pant"; x: number; y: number }
  /** The storm of the last phase blows from the other side now. */
  | { type: "thornking-gust"; x: number; y: number }
  /** The ball of the Thorn King rolls along its lane. */
  | { type: "thornking-roll"; x: number; y: number; aimX: number; aimY: number }
  /** The giant centipede uncurls and runs out of its heap of leaves, here. */
  | { type: "centipede-uncurl"; x: number; y: number }
  /** The giant centipede starts to run: across the field, or around Seven. */
  | { type: "centipede-run"; x: number; y: number }
  /** The giant centipede spits venom from here. */
  | { type: "centipede-spit"; x: number; y: number }
  /** The claws of the giant centipede clash in the middle of its ring. */
  | { type: "centipede-bite"; x: number; y: number }
  /** The giant centipede digs into the leaves here. */
  | { type: "centipede-dig"; x: number; y: number }
  /** The giant centipede is under Seven, under the leaves: it will burst out here. */
  | { type: "centipede-lurk"; x: number; y: number }
  /** The giant centipede bursts out of the leaves here. */
  | { type: "centipede-burst"; x: number; y: number }
  /** The wasp queen starts to cut the cap of her cell open, here. */
  | { type: "wasp-queen-cut"; x: number; y: number }
  /** The cap of her cell flies off: she climbs out, here. */
  | { type: "wasp-queen-emerge"; x: number; y: number }
  /** She salutes with her sting, as a fencer. */
  | { type: "wasp-queen-salute"; x: number; y: number }
  /** She stands en garde: the lane of a lunge shows. */
  | { type: "wasp-queen-guard"; x: number; y: number }
  /** She lunges from here. */
  | { type: "wasp-queen-lunge"; x: number; y: number }
  /** She only twitched: a feint. */
  | { type: "wasp-queen-feint"; x: number; y: number }
  /** She shoots a fan of stings from here. */
  | { type: "wasp-queen-volley"; x: number; y: number }
  /** She crosses her sting and her wings: her parry starts. */
  | { type: "wasp-queen-parry"; x: number; y: number }
  /** A hit on her parry comes back as a sting. */
  | { type: "wasp-queen-riposte"; x: number; y: number }
  /** She calls the cells, or her guard. */
  | { type: "wasp-queen-call"; x: number; y: number }
  /** A hexagon of paper unfolds here. */
  | { type: "wasp-queen-build"; x: number; y: number }
  /** A cap of the comb bursts here. `first`: the first cap of this tick: only it has a sound. */
  | { type: "wasp-queen-cell"; x: number; y: number; first: boolean }
  /** Her guard shoots or thrusts, here. */
  | { type: "wasp-queen-thrust"; x: number; y: number }
  /** The giant mosquito: only her mirror image glides through the moon in the water. */
  | { type: "giant-mosquito-image"; x: number; y: number }
  /** She herself comes down out of the dark. */
  | { type: "giant-mosquito-descend"; x: number; y: number }
  /** The mark of her next stab shows here. */
  | { type: "giant-mosquito-aim"; x: number; y: number }
  /** Her needle strikes the water here. */
  | { type: "giant-mosquito-stab"; x: number; y: number; kind: "stab" | "stitch" | "dance" }
  /** Her needle sticks in a leaf of a water lily here. */
  | { type: "giant-mosquito-stuck"; x: number; y: number }
  /** Her needle comes free again. */
  | { type: "giant-mosquito-free"; x: number; y: number }
  /** Her sheath bends back: her six needles open. */
  | { type: "giant-mosquito-open"; x: number; y: number }
  /** Her six needles fly. */
  | { type: "giant-mosquito-needles"; x: number; y: number }
  /** She glides over the water to lay her rafts. */
  | { type: "giant-mosquito-glide"; x: number; y: number }
  /** A raft of eggs drops out of her here. */
  | { type: "giant-mosquito-raft"; x: number; y: number }
  /** The larvae jerk out of a raft here. */
  | { type: "giant-mosquito-hatch"; x: number; y: number }
  /** A young mosquito climbs out of its larva here. */
  | { type: "giant-mosquito-fly"; x: number; y: number }
  /** A young mosquito stings from here. */
  | { type: "giant-mosquito-dart"; x: number; y: number }
  /** Her legs open as a fan. */
  | { type: "giant-mosquito-raise"; x: number; y: number }
  /** One of her legs slaps on the water, from here to there. */
  | { type: "giant-mosquito-slap"; x: number; y: number; toX: number; toY: number }
  /** She breathes in: her song comes. */
  | { type: "giant-mosquito-breathe"; x: number; y: number }
  /** A tone of her whine. `echo`: her mirror image sings it. */
  | { type: "giant-mosquito-tone"; x: number; y: number; pitch: "high" | "low"; echo: boolean }
  /** The mist rises: she becomes four. */
  | { type: "giant-mosquito-mist"; x: number; y: number }
  /** The four change places. */
  | { type: "giant-mosquito-swap"; x: number; y: number }
  /** Seven found the real one: the doubles fade. */
  | { type: "giant-mosquito-found"; x: number; y: number }
  /** She flies to the moon in the water to drink. */
  | { type: "giant-mosquito-drink"; x: number; y: number }
  /** She takes a sip: the moon swings. */
  | { type: "giant-mosquito-sip"; x: number; y: number }
  /** She spills all that she drank. */
  | { type: "giant-mosquito-spill"; x: number; y: number }
  /** The rows of her seams show: she starts here. */
  | { type: "giant-mosquito-thread"; x: number; y: number }
  /** She is out of breath after her seams. */
  | { type: "giant-mosquito-tired"; x: number; y: number }
  /** A segment of the giant centipede sheds its spines. */
  | { type: "centipede-spine"; x: number; y: number }
  /** The last segment of the giant centipede breaks off here. */
  | { type: "centipede-break"; x: number; y: number }
  /** A harlequin ladybug fires one shot of its burst from here, in this direction. */
  | { type: "harlequin-shot"; x: number; y: number; aimX: number; aimY: number }
  /** The leader of a squad of harlequin ladybugs sends a pair. */
  | { type: "harlequin-command"; x: number; y: number }
  /** A cuckoo wasp shoots its fan of shining splinters from here. */
  | { type: "cuckoo-fan"; x: number; y: number }
  /** A hit rolls a cuckoo wasp up into a ball of armor. */
  | { type: "cuckoo-curl"; x: number; y: number }
  /** A weapon hits the ball of a cuckoo wasp here: it does no harm, but it pushes the ball. */
  | { type: "cuckoo-clink"; x: number; y: number }
  /** The ball of a cuckoo wasp bounces off an edge of the field here. */
  | { type: "cuckoo-bounce"; x: number; y: number }
  /** The ball of a cuckoo wasp hits another enemy here. */
  | { type: "cuckoo-strike"; x: number; y: number }
  /** The ball of a cuckoo wasp opens here: the wasp is dizzy. */
  | { type: "cuckoo-open"; x: number; y: number }
  /** The grass stems at the sides tremble: they are the legs of the harvestman. Here its body comes down. */
  | { type: "harvestman-wake"; x: number; y: number }
  /** A foot of the harvestman comes down here in a step. */
  | { type: "harvestman-step"; x: number; y: number }
  /** A foot of the harvestman stamps down here, at the place of Seven. */
  | { type: "harvestman-stamp"; x: number; y: number }
  /** A leg of the harvestman starts to sweep across the field from here. */
  | { type: "harvestman-sweep"; x: number; y: number }
  /** The body of the harvestman drops to the ground here. */
  | { type: "harvestman-plunge"; x: number; y: number }
  /** The stink glands of the harvestman squirt. */
  | { type: "harvestman-squirt"; x: number; y: number }
  /** A leg of the harvestman breaks off: its foot was here. */
  | { type: "harvestman-break"; x: number; y: number }
  /** A lost leg of the harvestman jerks on the ground. */
  | { type: "harvestman-twitch"; x: number; y: number }
  /** The Lord of the Flies lands on his cake: a meal starts. */
  | { type: "flylord-land"; x: number; y: number }
  /** He claps his wings: his courtiers come out of the cake. */
  | { type: "flylord-clap"; x: number; y: number }
  /** He sucks in a mouthful of cream. */
  | { type: "flylord-slurp"; x: number; y: number }
  /** The fire spoiled his meal: he chokes. */
  | { type: "flylord-choke"; x: number; y: number }
  /** He throws up the cream of his meal. */
  | { type: "flylord-spew"; x: number; y: number }
  /** Nobody spoiled his meal: he burps. */
  | { type: "flylord-burp"; x: number; y: number }
  /** He jumps up for his belly flop. */
  | { type: "flylord-jump"; x: number; y: number }
  /** His belly flop lands here. */
  | { type: "flylord-flop"; x: number; y: number }
  /** He starts to roll. */
  | { type: "flylord-roll"; x: number; y: number }
  /** He rolls against a wall here. */
  | { type: "flylord-bounce"; x: number; y: number }
  /** He darts along the next way of his zigzag. */
  | { type: "flylord-dash"; x: number; y: number }
  /** He spits an aimed drop. */
  | { type: "flylord-spit"; x: number; y: number }
  /** He spits a blob of cream in a high arc. */
  | { type: "flylord-lob"; x: number; y: number }
  /** A blob of cream bursts here. */
  | { type: "flylord-splat"; x: number; y: number }
  /** He loses his crown (phase 2). */
  | { type: "flylord-crown"; x: number; y: number }
  /** He loses his collar of cake paper (phase 3). */
  | { type: "flylord-collar"; x: number; y: number }
  /** He knocks on the cake: the pupae roll out of it. */
  | { type: "flylord-knock"; x: number; y: number }
  /** A pupa of him hatches here. */
  | { type: "flylord-hatch"; x: number; y: number }
  /** The head of the Master Builder comes out of its house, in its entrance. */
  | { type: "caddis-peek"; x: number; y: number }
  /** It puts a piece on its house here. */
  | { type: "caddis-clack"; x: number; y: number }
  /** A shot breaks a piece off its house here. */
  | { type: "caddis-off"; x: number; y: number }
  /** It turns another row of its house to Seven. */
  | { type: "caddis-twist"; x: number; y: number }
  /** A thread of silk pulls a piece out of the water here. */
  | { type: "caddis-thread"; x: number; y: number }
  /** It throws a skipping stone. */
  | { type: "caddis-throw"; x: number; y: number }
  /** A skipping stone lands on the water here. */
  | { type: "caddis-skip"; x: number; y: number }
  /** It rolls off as a log. */
  | { type: "caddis-roll"; x: number; y: number }
  /** Its house knocks against the edge of the field. */
  | { type: "caddis-knock"; x: number; y: number }
  /** It spins a net across the field. */
  | { type: "caddis-net"; x: number; y: number }
  /** It throws its button, or its bottle cap: it comes back. */
  | { type: "caddis-disc"; x: number; y: number }
  /** It flicks its marble. */
  | { type: "caddis-marble"; x: number; y: number }
  /** The marble bounces off an edge of the field. */
  | { type: "caddis-bounce"; x: number; y: number }
  /** It heaves its lead into the air: its wrecking ball. */
  | { type: "caddis-wreck"; x: number; y: number }
  /** The lead starts a sweep through the field. */
  | { type: "caddis-sweep"; x: number; y: number }
  /** Its house bursts (phase 3). */
  | { type: "caddis-burst"; x: number; y: number }
  /** Without its house, it darts off. */
  | { type: "caddis-dart"; x: number; y: number }
  /** It kicks up a fan of gravel. */
  | { type: "caddis-kick"; x: number; y: number }
  /** It puts on a bottle cap or a snail shell. */
  | { type: "caddis-hat"; x: number; y: number }
  /** The fire knocks its bottle cap off. */
  | { type: "caddis-plonk"; x: number; y: number }
  /** It spins off as a top. */
  | { type: "caddis-whirl"; x: number; y: number }
  /** A shot comes back from the bottle cap or the snail shell of the Master Builder. */
  | { type: "caddis-mirror"; x: number; y: number }
  /** The Deathwatch knocks from the inside of its barrel, or on the floor: `power` is 1 to 3. */
  | { type: "deathwatch-knock"; x: number; y: number; power: number }
  /** It heard Seven knock, and answers. */
  | { type: "deathwatch-answer"; x: number; y: number }
  /** Its head breaks through the staves. */
  | { type: "deathwatch-out"; x: number; y: number }
  /** It spits or throws splinters. */
  | { type: "deathwatch-spit"; x: number; y: number }
  /** A piece of a stave breaks off its barrel. */
  | { type: "deathwatch-stave"; x: number; y: number }
  /** The cork flies out of the bung. */
  | { type: "deathwatch-cork"; x: number; y: number }
  /** The cork bounces off an edge, or it breaks at the last one. */
  | { type: "deathwatch-bounce"; x: number; y: number }
  /** The wine spouts out of the barrel. */
  | { type: "deathwatch-spout"; x: number; y: number }
  /** Its barrel bursts. */
  | { type: "deathwatch-burst"; x: number; y: number; turn: number }
  /** The lid (the face of the clock) or a hand falls on the floor. */
  | { type: "deathwatch-thud"; x: number; y: number }
  /** The hands jump. `hard` before the strikes and at a change of the direction. */
  | { type: "deathwatch-tick"; x: number; y: number; hard: boolean }
  /** The clock strikes: a ring of shock runs out. */
  | { type: "deathwatch-strike"; x: number; y: number }
  /** It tears itself off the clock. */
  | { type: "deathwatch-tear"; x: number; y: number }
  /** It rams through the air. */
  | { type: "deathwatch-ram"; x: number; y: number }
  /** It hits the floor and gets stuck. */
  | { type: "deathwatch-crash"; x: number; y: number }
  /** The pendulum swings back: the chain rattles. */
  | { type: "deathwatch-swing"; x: number; y: number }
  /** One stroke of its chime. */
  | { type: "deathwatch-chime"; x: number; y: number }
  /** It falls on its back and plays dead. */
  | { type: "deathwatch-dead"; x: number; y: number }
  /** Its leg twitches. */
  | { type: "deathwatch-twitch"; x: number; y: number }
  /** A shot woke it. */
  | { type: "deathwatch-wake"; x: number; y: number }
  /** A gust blows the fallen leaves in: the Walking Leaf hides among them, or the leaves shuffle. */
  | { type: "leaf-gust"; x: number; y: number }
  /** A shot found the Walking Leaf in her hiding place: she jumps up. */
  | { type: "leaf-found"; x: number; y: number }
  /** She lifts the lobes of her legs: a gust of dry leaves comes. Then the dry leaves fly. */
  | { type: "leaf-rustle"; x: number; y: number }
  | { type: "leaf-throw"; x: number; y: number }
  /** She flicks an egg, an egg lands, or a nymph hatches from it. */
  | { type: "leaf-egg"; x: number; y: number }
  | { type: "leaf-egg-land"; x: number; y: number }
  | { type: "leaf-hatch"; x: number; y: number }
  /** She rises for her glide, and she lands at its end. */
  | { type: "leaf-lift"; x: number; y: number }
  | { type: "leaf-land"; x: number; y: number }
  /** The larva of the Emperor Dragonfly dives. */
  | { type: "dragonfly-dive"; x: number; y: number }
  /** A bubble comes up over it. */
  | { type: "dragonfly-bubble"; x: number; y: number }
  /** The water boils: it will burst out here. */
  | { type: "dragonfly-boil"; x: number; y: number }
  /** It bursts out of the water here. */
  | { type: "dragonfly-surge"; x: number; y: number }
  /** Its mask shoots out. */
  | { type: "dragonfly-mask"; x: number; y: number }
  /** The hooks at the end of its arm snap here. */
  | { type: "dragonfly-clack"; x: number; y: number }
  /** A jet of water shoots out of its tail. */
  | { type: "dragonfly-jet"; x: number; y: number }
  /** Its skin cracks on the lily pad: the hatching starts. */
  | { type: "dragonfly-crack"; x: number; y: number }
  /** The dragonfly comes out of its skin. */
  | { type: "dragonfly-hatch"; x: number; y: number }
  /** Its wings unfold and shine. */
  | { type: "dragonfly-unfold"; x: number; y: number }
  /** The mark of its hunt closes here. */
  | { type: "dragonfly-lock"; x: number; y: number }
  /** It shoots through the closed mark. */
  | { type: "dragonfly-strike"; x: number; y: number }
  /** It darts to a new place. */
  | { type: "dragonfly-dart"; x: number; y: number }
  /** It sits down on a lily pad to cool down. */
  | { type: "dragonfly-perch"; x: number; y: number }
  /** It throws a fan of drops while it flies backwards. */
  | { type: "dragonfly-fan"; x: number; y: number }
  /** It starts to beat its wings for the wind. */
  | { type: "dragonfly-wind"; x: number; y: number }
  /** One hard beat of its wings in the wind. */
  | { type: "dragonfly-beat"; x: number; y: number }
  /** Its empty skin catches a drop. */
  | { type: "dragonfly-skin-hit"; x: number; y: number }
  /** Its empty skin tears. */
  | { type: "dragonfly-skin-torn"; x: number; y: number }
  /** The Atlas Moth (`atlasmoth.ts`) wakes up on the floor and sees Seven. */
  | { type: "atlasmoth-wake"; x: number; y: number }
  /** It lifts its wings for a gust. */
  | { type: "atlasmoth-lift"; x: number; y: number }
  /** One heavy beat of its wings: the wind blows to `side` (1: to the right). */
  | { type: "atlasmoth-beat"; x: number; y: number; side: number }
  /** A snake head at the tip of a wing rears up and hisses. */
  | { type: "atlasmoth-hiss"; x: number; y: number }
  /** The wing strikes at Seven: its head will be here. */
  | { type: "atlasmoth-strike"; x: number; y: number }
  /** The snake head snaps here. */
  | { type: "atlasmoth-snap"; x: number; y: number }
  /** Its wings shiver: the scales come off. */
  | { type: "atlasmoth-shiver"; x: number; y: number }
  /** A wave of clouds of scales comes off its wings. */
  | { type: "atlasmoth-shed"; x: number; y: number }
  /** It lands on the floor with its whole weight, for its threat display. */
  | { type: "atlasmoth-slam"; x: number; y: number }
  /** It stops in its spiral and aims at Seven. */
  | { type: "atlasmoth-aim"; x: number; y: number }
  /** It dives at Seven. */
  | { type: "atlasmoth-dive"; x: number; y: number }
  /** It hits the floor at the end of its dive. */
  | { type: "atlasmoth-crash"; x: number; y: number }
  /** A lamp that flares draws it in. */
  | { type: "atlasmoth-lured"; x: number; y: number }
  /** It bumps against the hot glass of the lamp and falls. */
  | { type: "atlasmoth-bump"; x: number; y: number }
  /** The Count (`count.ts`) wakes up under his bridge of stone: an ear turns, an eye opens. */
  | { type: "count-wake"; x: number; y: number }
  /** He throws his cape open and takes his place in the air. */
  | { type: "count-unfurl"; x: number; y: number }
  /** He cries: a ring of sound starts at this place. */
  | { type: "count-ping"; x: number; y: number }
  /** A living moth swallowed its part of the ring. */
  | { type: "count-hush"; x: number; y: number }
  /** The ring met Seven: an echo comes back from this place. */
  | { type: "count-echo"; x: number; y: number }
  /** The ring met the dust of a moth: it is louder than Seven. */
  | { type: "count-fooled"; x: number; y: number }
  /** No echo came back. */
  | { type: "count-puzzled"; x: number; y: number }
  /** He dives at the place that he heard. */
  | { type: "count-dive"; x: number; y: number }
  /** At the end of his strike, his claws tear the floor: drops fly off. */
  | { type: "count-claw"; x: number; y: number }
  /** In a pause, he throws a fan of drops. */
  | { type: "count-spit"; x: number; y: number }
  /** He wraps himself in his cape. */
  | { type: "count-wrap"; x: number; y: number }
  /** He throws his cape open: the drops fly. */
  | { type: "count-sweep"; x: number; y: number }
  /** He flies out over the top edge, or up to the roof. */
  | { type: "count-leave"; x: number; y: number }
  /** Only his shadow is in the field: it glides through this place. */
  | { type: "count-shadow"; x: number; y: number }
  /** He swoops along the way of his shadow. */
  | { type: "count-swoop"; x: number; y: number }
  /** In his hunt, he aims at Seven. */
  | { type: "count-track"; x: number; y: number }
  /** He darts through the place of Seven. */
  | { type: "count-lunge"; x: number; y: number }
  /** He calls his family. */
  | { type: "count-call"; x: number; y: number }
  /** The small bats stream into the field. */
  | { type: "count-colony"; x: number; y: number }
  /** He lets go of the roof and falls on this place. */
  | { type: "count-fall"; x: number; y: number }
  /** He lands with his whole weight. */
  | { type: "count-slam"; x: number; y: number }
  /** He flew into the dust of a moth, and loses his way. */
  | { type: "count-sneeze"; x: number; y: number }
  /** He crashes into a pillar. */
  | { type: "count-crash"; x: number; y: number }
  /** He ate a herald moth in his flight. */
  | { type: "count-snack"; x: number; y: number }
  /** The shadow of the Black Biker (`blackbiker.ts`) races over the ground in its entrance. */
  | { type: "blackbiker-pass"; x: number; y: number }
  /** It brakes: in its entrance, at the end of a road or of a ram. */
  | { type: "blackbiker-brake"; x: number; y: number }
  /** It stands and revs up. */
  | { type: "blackbiker-rev"; x: number; y: number }
  /** It races off. */
  | { type: "blackbiker-go"; x: number; y: number }
  /** It starts to drift in a curve. */
  | { type: "blackbiker-drift"; x: number; y: number }
  /** Splinters fly out of a curve in the direction `angle`. */
  | { type: "blackbiker-spray"; x: number; y: number; angle: number }
  /** It jumps over the post. */
  | { type: "blackbiker-leap"; x: number; y: number }
  /** Enough hits on its side: it slips and spins off its road. */
  | { type: "blackbiker-skid"; x: number; y: number }
  /** It lies on the ground, dizzy. */
  | { type: "blackbiker-crash"; x: number; y: number }
  /** A line follows Seven for its ram. */
  | { type: "blackbiker-aim"; x: number; y: number }
  /** Its hard head hits the post. */
  | { type: "blackbiker-bonk"; x: number; y: number }
  /** One gust of splinters of its burnout. */
  | { type: "blackbiker-gust"; x: number; y: number }
  /** It gnaws a hole into the post. */
  | { type: "blackbiker-gnaw"; x: number; y: number }
  /** Sawdust falls out of a hole: it gnaws there, or it comes out there next. */
  | { type: "blackbiker-sawdust"; x: number; y: number }
  /** It is in the wood. */
  | { type: "blackbiker-inside"; x: number; y: number }
  /** Its head comes out of a hole. */
  | { type: "blackbiker-peek"; x: number; y: number }
  /** A plug of wood shoots out of another hole. */
  | { type: "blackbiker-plug"; x: number; y: number }
  /** It spits a fan of splinters out of its hole. */
  | { type: "blackbiker-spit"; x: number; y: number }
  /** The next post of the fence rolls in from the top edge. */
  | { type: "blackbiker-post"; x: number; y: number }
  /** It whistles for its gang. */
  | { type: "blackbiker-whistle"; x: number; y: number }
  /** Its gang races in from the top edge. */
  | { type: "blackbiker-gang"; x: number; y: number }
  /** A bee of the gang shoots into the wheel. */
  | { type: "blackbiker-bee-shot"; x: number; y: number }
  /** A bee of the gang darts through the wheel. */
  | { type: "blackbiker-dart"; x: number; y: number }
  /** The Blind Watchman (`watchman.ts`) hears the wings of Seven: his feelers shoot out. */
  | { type: "watchman-wake"; x: number; y: number }
  /** He taps on a crystal with his feeler in his entrance. */
  | { type: "watchman-tap"; x: number; y: number }
  /** A crystal of his hall begins to ring. */
  | { type: "watchman-ring"; x: number; y: number }
  /** His feelers turn to the noise. */
  | { type: "watchman-listen"; x: number; y: number }
  /** The aim of his attack is fixed. */
  | { type: "watchman-lock"; x: number; y: number }
  /** He runs at the noise. */
  | { type: "watchman-charge"; x: number; y: number }
  /** He brakes with all six feet. */
  | { type: "watchman-brake"; x: number; y: number }
  /** A silent crystal stops his hard head. */
  | { type: "watchman-bump"; x: number; y: number }
  /** A crystal breaks into splinters. */
  | { type: "watchman-shatter"; x: number; y: number }
  /** The stump of a broken crystal throws one more ring of splinters. */
  | { type: "watchman-pulse"; x: number; y: number }
  /** A ring of his echo hits a crystal: it answers with splinters. */
  | { type: "watchman-answer"; x: number; y: number }
  /** He only started: he stops after a few steps and aims again. */
  | { type: "watchman-feint"; x: number; y: number }
  /** He lies on his back, and his legs kick small stones to all sides. */
  | { type: "watchman-kick"; x: number; y: number }
  /** He falls on his back. */
  | { type: "watchman-stunned"; x: number; y: number }
  /** He stomps, and stones fly at the noise. */
  | { type: "watchman-stomp"; x: number; y: number }
  /** He begins to search with his feelers. */
  | { type: "watchman-grope"; x: number; y: number }
  /** His feelers turn to the other side. */
  | { type: "watchman-sweep"; x: number; y: number }
  /** He rears up for his echo. */
  | { type: "watchman-rear"; x: number; y: number }
  /** A ring of his echo runs over the floor. */
  | { type: "watchman-echo"; x: number; y: number }
  /** A ring found Seven here. */
  | { type: "watchman-found"; x: number; y: number }
  /** Crystals burst out of the floor. */
  | { type: "watchman-burst"; x: number; y: number }
  /** He screams until all crystals ring. */
  | { type: "watchman-rampage"; x: number; y: number }
  /** A new crystal begins to grow. */
  | { type: "watchman-sprout"; x: number; y: number }
  /** A new crystal stands. */
  | { type: "watchman-grown"; x: number; y: number }
  /** Only the shade of the Fog Crow (`fogcrow.ts`) glides into the field. */
  | { type: "fogcrow-glide"; x: number; y: number }
  /** She flies up into the fog. */
  | { type: "fogcrow-takeoff"; x: number; y: number }
  /** She falls out of the fog on Seven. */
  | { type: "fogcrow-fall"; x: number; y: number }
  /** She lands with her whole weight. */
  | { type: "fogcrow-thud"; x: number; y: number }
  /** She hops off. */
  | { type: "fogcrow-hop"; x: number; y: number }
  /** She lands after a hop. */
  | { type: "fogcrow-land"; x: number; y: number }
  /** The mark of her beak follows Seven. */
  | { type: "fogcrow-aim"; x: number; y: number }
  /** Her beak hammers into the ground. */
  | { type: "fogcrow-peck"; x: number; y: number }
  /** She picks up a shiny thing. */
  | { type: "fogcrow-pick"; x: number; y: number }
  /** She throws a shiny thing. */
  | { type: "fogcrow-toss"; x: number; y: number }
  /** A shiny thing bounces off the edge of the field. */
  | { type: "fogcrow-bounce"; x: number; y: number }
  /** A stone of Seven shoves a shiny thing. */
  | { type: "fogcrow-clink"; x: number; y: number }
  /** A shiny thing that Seven shot hits her head. */
  | { type: "fogcrow-clonk"; x: number; y: number }
  /** She must have a shiny thing: her neck is bare. */
  | { type: "fogcrow-crave"; x: number; y: number }
  /** She opens her wings. */
  | { type: "fogcrow-spread"; x: number; y: number }
  /** One beat of her wings: a row of feathers goes off. */
  | { type: "fogcrow-beat"; x: number; y: number }
  /** She calls her flock. */
  | { type: "fogcrow-call"; x: number; y: number }
  /** A lane of her flock shows. */
  | { type: "fogcrow-lane"; x: number; y: number }
  /** A crow of her flock races through its lane. */
  | { type: "fogcrow-bird"; x: number; y: number }
  /** The bud of the Diva (`diva.ts`) cracks and opens. */
  | { type: "diva-bud"; x: number; y: number }
  /** She starts an aria. */
  | { type: "diva-tune"; x: number; y: number }
  /** A beat of her aria: a ring of sound goes out. The first beat is 0. */
  | { type: "diva-beat"; x: number; y: number; beat: number }
  /** A false note: hits on her drums spoiled her song. */
  | { type: "diva-false"; x: number; y: number }
  /** One of her drums breaks. */
  | { type: "diva-drum"; x: number; y: number }
  /** She breathes in for her high note. */
  | { type: "diva-breath"; x: number; y: number }
  /** She holds the high note. */
  | { type: "diva-note"; x: number; y: number }
  /** Hits broke her high note: she chokes. */
  | { type: "diva-choke"; x: number; y: number }
  /** She calls her chorus. */
  | { type: "diva-call"; x: number; y: number }
  /** An old shell of the chorus sings its small ring. */
  | { type: "diva-choir"; x: number; y: number }
  /** She lifts off with a loud buzz. */
  | { type: "diva-lift"; x: number; y: number }
  /** She lands on a blossom with her whole weight. */
  | { type: "diva-land"; x: number; y: number }
  /** Her dive tour: she aims at Seven. */
  | { type: "diva-aim"; x: number; y: number }
  /** She dives. */
  | { type: "diva-dive"; x: number; y: number }
  /** The tour is over: she is dizzy. */
  | { type: "diva-dizzy"; x: number; y: number }
  /** She rips off her shell: her body is pale green and soft. */
  | { type: "diva-moult"; x: number; y: number }
  /** The tip of the drill of the Drillmaster (`drillmaster.ts`) cuts a lid. He climbs out, and he shakes off the dust. */
  | { type: "drillmaster-lid"; x: number; y: number }
  | { type: "drillmaster-climb"; x: number; y: number }
  | { type: "drillmaster-dust"; x: number; y: number }
  /** He sets his drill on the wood, he is under the bark, splinters fly at the tip, an old hole squirts resin. */
  | { type: "drillmaster-drill"; x: number; y: number }
  | { type: "drillmaster-under"; x: number; y: number }
  | { type: "drillmaster-spurt"; x: number; y: number }
  | { type: "drillmaster-sap"; x: number; y: number }
  /** The bark bulges, and he bursts out. */
  | { type: "drillmaster-bulge"; x: number; y: number }
  | { type: "drillmaster-burst"; x: number; y: number }
  /** A stone falls into a hole. Enough of them jam his drill: he sticks. His drill gets free. */
  | { type: "drillmaster-clonk"; x: number; y: number }
  | { type: "drillmaster-jam"; x: number; y: number }
  | { type: "drillmaster-stuck"; x: number; y: number }
  | { type: "drillmaster-free"; x: number; y: number }
  /** The line of a seam shows, he cuts it, and it opens. */
  | { type: "drillmaster-seam"; x: number; y: number }
  | { type: "drillmaster-cut"; x: number; y: number }
  | { type: "drillmaster-split"; x: number; y: number }
  /** He saws from side to side, throws a core, knocks on the wood, a grub looks out and spits. */
  | { type: "drillmaster-saw"; x: number; y: number }
  | { type: "drillmaster-core"; x: number; y: number }
  | { type: "drillmaster-knock"; x: number; y: number }
  | { type: "drillmaster-grub"; x: number; y: number }
  | { type: "drillmaster-spit"; x: number; y: number }
  /** He breaks the pile, a row of trunks comes loose, and a log rolls. */
  | { type: "drillmaster-break"; x: number; y: number }
  | { type: "drillmaster-trunks"; x: number; y: number }
  | { type: "drillmaster-roll"; x: number; y: number }
  /** His dive: he goes up, his mark is fixed, and he hits the deck. */
  | { type: "drillmaster-rise"; x: number; y: number }
  | { type: "drillmaster-lock"; x: number; y: number }
  | { type: "drillmaster-slam"; x: number; y: number }
  /** A piercing stone of the "Kernspucker" flies on through an enemy. */
  | { type: "seed-pierce"; x: number; y: number }
  /** A splitting stone of the "Kernspucker" bursts into splinters. */
  | { type: "seed-split"; x: number; y: number }
  /** A chili stone sets an enemy on fire. */
  | { type: "seed-burn"; x: number; y: number }
  /** The fire of a chili stone burns out in a flare (its last step). */
  | { type: "fire-flare"; x: number; y: number }
  /** A resin stone splashes on an enemy: the enemies in this radius stick too. */
  | { type: "seed-stick"; x: number; y: number; radius: number }
  /** The resin on an enemy gets hard (its last step): it stands still. */
  | { type: "resin-hard"; x: number; y: number }
  /** The sight has the most marks on an enemy. */
  | { type: "sight-full"; x: number; y: number }
  /** An enemy slips out of the sight (`UNSIGHTED` in `sim/sight.ts`). */
  | { type: "sight-slip"; x: number; y: number }
  /** The finale drum: a tick that climbs to its first blast stone. This stone is the number `left` from now (6 to 2). */
  | { type: "finale-tick"; left: number }
  /** Only blast stones are left in the finale drum: the next shot is a blast. */
  | { type: "finale-ready" }
  /** A blast stone of the finale drum bursts. */
  | { type: "finale-blast"; x: number; y: number }
  /** A stone killed an enemy there, and the refill drum got stones back: they fly from there to Seven. */
  | { type: "stones-back"; x: number; y: number; stones: number }
  /** A big seed bounces off a side of the field. */
  | { type: "seed-bounce"; x: number; y: number }
  /** A leafcutter ant cuts a piece of a leaf here. The piece falls. */
  | { type: "leaf-cut"; x: number; y: number }
  /** The queen of the ants starts to come up out of the tunnel of her hill: crumbs of earth fly. */
  | { type: "queen-emerge"; x: number; y: number }
  /** Her carriers take off with her at the foot of the ramp: the wind of their wings blows dust over the floor. */
  | { type: "queen-takeoff"; x: number; y: number }
  /** A rock of the crumbling roof hits an enemy: 1 a small one, 3 a big one. */
  | { type: "clod-impact"; x: number; y: number; size: 1 | 3 }
  /** The roof cracks at the top edge, where a rock comes next. */
  | { type: "roof-crack"; x: number; y: number }
  /** A trap-jaw ant opens its jaws wide: the first warning before its jump. */
  | { type: "jaw-open"; x: number; y: number }
  /** A trap-jaw ant jumps in a flash to its place near Seven. */
  | { type: "jaw-dash"; x: number; y: number }
  /** A trap-jaw ant snaps its jaws: its ring of shock grows. */
  | { type: "jaw-snap"; x: number; y: number }
  /** The queen of the ants drips a drop of acid from here, as she flies. */
  | { type: "acid-drip"; x: number; y: number }
  /** The last carrier of the queen of the ants is dead: she falls from here. */
  | { type: "carriers-down"; x: number; y: number }
  /** A bombardier beetle shot its hot drops, with a bang. `x` and `y` are the tip of its back part. */
  | { type: "bombard"; x: number; y: number }
  /** A female of the fireflies flashed here and lured the nearest males. */
  | { type: "glowworm-call"; x: number; y: number }
  /** All fireflies of the swarm flashed together and spat a volley of drops. */
  | { type: "firefly-volley" }
  /** A mortar beetle shot its hot bubble from here. */
  | { type: "mortar-shot"; x: number; y: number }
  /** The hot bubble of a mortar beetle burst here, into a ring of drops. */
  | { type: "mortar-burst"; x: number; y: number }
  /** A stink bug lobbed a stink bomb from here. */
  | { type: "stink-bomb"; x: number; y: number }
  /** A new stink cloud appeared here, with this full radius. */
  | { type: "stink-cloud"; x: number; y: number; radius: number }
  /** A wasp crawled out of the hole of its nest, here. */
  | { type: "wasp-hatched"; x: number; y: number }
  /** A stone of Seven stuck in the web of the weaver `id`, here. The web shakes. */
  | { type: "web-hit"; id: number; x: number; y: number }
  /** A cell of the web of the weaver `id` tore open, here: a hole. */
  | { type: "web-torn"; id: number; cell: number; x: number; y: number }
  /** The weaver `id` mended a cell of its web, here. */
  | { type: "web-mended"; id: number; cell: number; x: number; y: number }
  /** A stone of Seven hit the band of the web of a wasp spider, here. It bounces back down as a drop. */
  | { type: "web-bounce"; x: number; y: number }
  /** A stone or the beam hit a falling leaf here. */
  | { type: "leaf-hit"; x: number; y: number }
  /** A falling leaf tore, here. */
  | { type: "leaf-torn"; x: number; y: number }
  /** A plate of the armor of a beetle broke off. */
  | { type: "armor-broke"; id: number; x: number; y: number }
  /** A cherry stone hit the closed wing covers of an earwig, here. They took most of its force. */
  | { type: "armor-hit"; kind: EnemyKindName; x: number; y: number }
  /** A caterpillar burst here. */
  | { type: "blast"; x: number; y: number }
  /** Seven fired a charge of his special weapon from here. */
  | { type: "special-fired"; kind: SpecialWeapon; x: number; y: number }
  /** The player wanted to fire the special weapon, but Seven has no charge left. */
  | { type: "special-empty" }
  /**
   * A special shot burst here. Each special weapon has its own type of event: "rocket-burst" (a chestnut rocket) and
   * "silk-burst" (a silk bomb, into a net).
   */
  | SpecialBurstEvent
  /** The time of the bark doll is over: it breaks into splinters. */
  | { type: "doll-broken"; x: number; y: number; size: number }
  /** The bark doll threw a caught shot back (its last step). */
  | { type: "doll-threw"; x: number; y: number }
  /** The spin of the whirl spring swept an enemy shot away here (its last step). */
  | { type: "shot-swept"; x: number; y: number }
  /** The air vortex pulled its enemies into the eye and burst (its last step). `size`: as of a special burst. */
  | { type: "vortex-imploded"; x: number; y: number; size: number }
  /** A hit on a cocoon of this net went through the silk to the others (the last step of the silk bomb). */
  | { type: "silk-shared"; net: number }
  /** The cocoon of a wrapped enemy tore. The enemy is free again. */
  | { type: "silk-torn"; id: number; x: number; y: number }
  /** Seven collected a clump of pollen with this number of grains. */
  | { type: "loot-collected"; x: number; y: number; grains: number }
  /**
   * Seven caught a drop in its bubble (`content/drops.ts`): the bubble pops. `gained`: the spots or the charges that it
   * gave him (0 when he had all of them; 1 for a shield or a rush).
   */
  | { type: "drop-caught"; kind: DropKind; x: number; y: number; gained: number }
  /** The shield of dew or the rush of sugar is over. */
  | { type: "boost-ended"; kind: BoostKind }
  /** The acorn cap of Seven (a talisman) took a hit and flew off. He lost nothing. */
  | { type: "acorn-broken"; x: number; y: number }
  /** The scarab amulet (a talisman) saved Seven at his last spot: he fights on. */
  | { type: "scarab-saved"; x: number; y: number }
  /** The little firefly shot. `angle`: the direction of the shot, from straight up. */
  | { type: "companion-shot"; x: number; y: number; angle: number }
  /** The maple seed around Seven (a talisman) caught an enemy shot or hit an enemy here. It spins away for a moment. */
  | { type: "maple-strike"; x: number; y: number }
  /** The leaf of the nettle (a talisman) stings back after a hit on Seven: a burst around him. */
  | { type: "nettle-burst"; x: number; y: number }
  /** Seven shot a pearl in place of a stone (a talisman). */
  /** The bubble of the diving bell (a talisman) burst around Seven: the shots near him are gone. */
  | { type: "airbell-burst"; x: number; y: number }
  /** A ripe pod of the touch-me-not burst here. `size`: its circle, as of a special burst. */
  | { type: "pod-burst"; x: number; y: number; size: number }
  /** PROTOTYPE: the time of an air vortex is over: it blows out. */
  | { type: "vortex-closed"; x: number; y: number }
  /** A champagne cork bounces: off an enemy that it hit (`hit`), or off the edge of the field. */
  | { type: "cork-bounce"; x: number; y: number; hit: boolean }
  /** The rubber ring (a talisman) sends a stone back from the edge of the field. */
  | { type: "rubber-bounce"; x: number; y: number }
  /**
   * A talisman without its own event worked here (the user, 2026-12-17: the player must see what a talisman does): the
   * twin cherries gave two of a charge or a spot, the royal jelly made a boost longer, or the clover gave a drop that came
   * only through it. The cockpit lights the icon of the talisman.
   */
  | { type: "talisman-worked"; talisman: Talisman; x: number; y: number }
  /** Seven lost a spot. */
  /** `taught`: the raindrop of the tutorial, which nobody can dodge. It does not count for the bonus for no damage. */
  | { type: "player-hit"; taught?: true }
  /** Seven lost his last spot. The game is lost. */
  | { type: "player-died" }
  /** Seven reached a flower of a lesson, here. */
  | { type: "flower-reached"; x: number; y: number }
  /** A step of a lesson is done. */
  | { type: "lesson-step" }
  /** The last enemy of a wave is dead, and another wave of the round comes after a pause. */
  | { type: "wave-done"; number: number }
  /** The last enemy of the last wave is dead. The game is won. */
  | { type: "wave-cleared" }
  /** Seven hit each member of a swarm of the nuptial flight: its bonus of pollen drops at this place. */
  | { type: "swarm-perfect"; x: number; y: number }
  /** A honeypot ant lays a drop of honey: a soft plop. */
  | { type: "honey-laid"; x: number; y: number }
  /** The wall cracks at this place, and water dribbles out: a jet of the flood comes. */
  | { type: "jet-crack"; x: number; y: number }
  /** A jet of the flood shoots out of the wall at this place. */
  | { type: "jet-burst"; x: number; y: number }
  /** A shot puffball bursts into a cloud of spores and its pieces. */
  | { type: "puff-burst"; x: number; y: number; size: PuffSize }
  /** A gust of wind comes: to the right (1) or to the left (-1). */
  | { type: "gust"; side: 1 | -1 }
  /** A thief took an egg of the ladybugs from its leaf. */
  | { type: "egg-stolen"; x: number; y: number }
  /** A thief left the field with an egg. */
  | { type: "egg-lost"; x: number; y: number }
  /** Seven picked up an egg. */
  | { type: "egg-caught"; x: number; y: number }
  /** An egg is back on its leaf. */
  | { type: "egg-home"; x: number; y: number }
  /** A saved egg opens at the end of the level and gives its pollen. */
  | { type: "egg-open"; x: number; y: number }
  /** A weapon pushes a ball of the ball rollers at this place. */
  | { type: "ball-push"; x: number; y: number }
  /** Two balls knock into each other with this speed. */
  | { type: "ball-knock"; x: number; y: number; speed: number }
  /** A ball ran over a beetle: the number in its chain. */
  | { type: "bowled"; x: number; y: number; chain: number }
  /** The balls ran over many beetles in one chain (`ROLLERS.strike`). */
  | { type: "strike"; x: number; y: number }
  /** A house fly jumps aside from a stone. */
  | { type: "fly-jump"; x: number; y: number }
  /** A cloud of fruit flies starts to make the shape of its next attack. */
  | { type: "swarm-form"; shape: SwarmAttack; x: number; y: number }
  /** The shape is ready: the cloud blinks. */
  | { type: "swarm-warn"; x: number; y: number }
  /** The cloud attacks with its shape. */
  | { type: "swarm-strike"; x: number; y: number }
  /** An egg cluster falls out of a greenbottle. */
  | { type: "egg-drop"; x: number; y: number }
  /** An egg cluster that Seven shot in the air bursts: it hurts the enemies near it. */
  | { type: "egg-burst"; x: number; y: number }
  /** A weapon hits a thick thing of the bottle run at this place: it clinks and swings. `foam`: a sparkling wine. */
  | { type: "bottle-clink"; id: number; x: number; y: number; foam: boolean }
  /** A thing of the bottle run breaks: a glass that Seven shot, or all in the lane of a bottle that flies off. */
  | { type: "bottle-break"; x: number; y: number; thing: BottleThing }
  /** Seven flew into a thing of the bottle run: it falls over. */
  | { type: "bottle-knock"; id: number; x: number; y: number }
  /** The cork of a bottle of sparkling wine pops. At the finish (`party`), the bottle stays. Else it flies off. */
  | { type: "bottle-pop"; x: number; y: number; party: boolean }
  /** A troop of wasps comes from behind. One of them buzzes, then it shoots up the field. */
  | { type: "chasers-come"; x: number; y: number }
  | { type: "chaser-buzz"; x: number; y: number }
  | { type: "chaser-dash"; x: number; y: number }
  /** A wasp of the chase flew into the thing `id`. */
  | { type: "chaser-crash"; id: number; x: number; y: number }
  /** The shadow of the fly swatter stops: the mark. */
  | { type: "swat-mark"; x: number; y: number }
  /** The fly swatter or the newspaper slams down. `last`: the stroke that breaks the swatter. */
  | { type: "swat-slam"; x: number; y: number; tool: SwatTool; last: boolean }
  /** The fly swatter starts its sweep through the field. */
  | { type: "swat-sweep"; x: number; y: number }
  /** The last stroke breaks the fly swatter. */
  | { type: "swat-broken"; x: number; y: number }
  /** The swatter squashed a fly: its number in this stroke. */
  | { type: "fly-squashed"; id: number; x: number; y: number; count: number }
  /**
   * Something breaks the surface of the pond: an enemy dives or comes up, or a thing falls in. `size` 1 is an enemy as large
   * as a beetle. `water-ring`: only a soft ring on the surface, for example the step of a water strider.
   */
  | { type: "water-splash"; x: number; y: number; size: number }
  /** The raindrop of the tutorial starts to fall on Seven (`sim/lesson.ts`). */
  | { type: "drop-falling" }
  | { type: "water-ring"; x: number; y: number; size: number }
  /** A lamp of the cellar flares up: a stone or a burst hit it. */
  | { type: "lamp-flare"; x: number; y: number }
  /** The big lamp with a switch: a stone on its ball switches it on, a servant of the Cockroach King switches it off. */
  | { type: "lamp-switch"; x: number; y: number; on: boolean }
  /** The Cockroach King (`roachking.ts`) wakes up. */
  | { type: "roachking-wake"; x: number; y: number }
  /** He lifts an antenna, and it sweeps over the field to `side`. */
  | { type: "roachking-lift"; x: number; y: number }
  | { type: "roachking-whip"; x: number; y: number }
  /** His antennas are in a knot. */
  | { type: "roachking-tangle"; x: number; y: number }
  /** He throws a fish bone or a moldy potato. */
  | { type: "roachking-throw"; x: number; y: number }
  /** His own bone hits him. */
  | { type: "roachking-bonk"; x: number; y: number }
  /** A potato hops, and bursts. */
  | { type: "roachking-hop"; x: number; y: number }
  | { type: "roachking-splat"; x: number; y: number }
  /** He calls his court. A file of small cockroaches looks out of its pipe. */
  | { type: "roachking-command"; x: number; y: number }
  | { type: "roachking-squad"; x: number; y: number }
  /** He stamps on the pipes. A valve hisses (the warning), then it blows. */
  | { type: "roachking-stamp"; x: number; y: number }
  | { type: "roachking-hiss"; x: number; y: number }
  | { type: "roachking-steam"; x: number; y: number }
  /** The light goes on: he covers his eyes. */
  | { type: "roachking-cower"; x: number; y: number }
  /** His head comes off, and it comes back, the wrong way round. */
  | { type: "roachking-plop"; x: number; y: number }
  | { type: "roachking-join"; x: number; y: number }
  /** His head hops, gives an order, gets confused, and curses. */
  | { type: "roachking-stilt"; x: number; y: number }
  | { type: "roachking-order"; x: number; y: number }
  | { type: "roachking-confused"; x: number; y: number }
  | { type: "roachking-curse"; x: number; y: number }
  /** His body runs, bounces off an edge, and runs against the boiler. */
  | { type: "roachking-charge"; x: number; y: number }
  | { type: "roachking-bounce"; x: number; y: number }
  | { type: "roachking-boiler"; x: number; y: number }
  /** He spreads his wings, and he crashes on his back. */
  | { type: "roachking-spread"; x: number; y: number }
  | { type: "roachking-crash"; x: number; y: number }
  /** A damselfly steps aside from a stone: from here to `toX`, `toY`, in a flash. */
  | { type: "damselfly-dodge"; x: number; y: number; toX: number; toY: number }
  /** A mayfly leaps out of its skin. */
  | { type: "mayfly-moult"; x: number; y: number }
  /** A hit breaks the empty skin of a mayfly. */
  | { type: "skin-tear"; x: number; y: number }
  /** The last mayflies wind together into one ball of light. */
  | { type: "mayfly-gather"; x: number; y: number }
  /** The ball of light sends a ring of sparks. */
  | { type: "mayfly-ring"; x: number; y: number }
  /** A diving beetle is under Seven, and its bubbles rise: it leaps soon. */
  | { type: "beetle-bubbles"; x: number; y: number }
  /** A diving beetle shoots up out of the water. */
  | { type: "beetle-leap"; x: number; y: number }
  /** A diving beetle came up tail first and gasps for air: the weak moment. */
  | { type: "beetle-gasp"; x: number; y: number }
  /** Seven hit a water scorpion that slept as a leaf: it takes more damage and wakes up. */
  | { type: "scorpion-found"; x: number; y: number }
  /** A water scorpion lifts its front legs: their joints click. Then it strikes. */
  | { type: "scorpion-raise"; x: number; y: number }
  | { type: "scorpion-strike"; x: number; y: number }
  /** A shot tore a dead leaf on the pond: it goes down. */
  | { type: "drift-leaf-torn"; x: number; y: number }
  /** A whirl of whirligig beetles turns faster and faster: it throws soon. Then it throws a beetle or drops of water. */
  | { type: "whirligig-spin"; x: number; y: number }
  | { type: "whirligig-throw"; x: number; y: number }
  /** A hit frightens the beetles around it: `count` of them dive at once. */
  | { type: "whirligig-dive"; x: number; y: number; count: number }
  /** A woodlouse rolls up into a ball, with a "pling". */
  | { type: "woodlouse-curl"; x: number; y: number }
  /** A weapon pushes the ball of a woodlouse at this place. */
  | { type: "woodlouse-push"; x: number; y: number }
  /**
   * Two balls that Seven set off clash here with this speed: the number `count` in the chain `chain`. `grains`: the pollen
   * that jumps out, 0 for most clashes.
   */
  | {
      type: "woodlouse-clack";
      x: number;
      y: number;
      speed: number;
      count: number;
      grains: number;
    }
  /** Two balls touch that Seven did not set off, or a ball bounces off an edge of the field: no harm. */
  | { type: "woodlouse-tick"; x: number; y: number; speed: number }
  /** A woodlouse unrolls. */
  | { type: "woodlouse-open"; x: number; y: number }
  /** A cockroach squeezes out of a joint of the floor. */
  | { type: "cockroach-squeeze"; x: number; y: number }
  /** The light of a lamp hits a cockroach: it panics. */
  | { type: "cockroach-panic"; x: number; y: number }
  /** A cockroach rushes at Seven. */
  | { type: "cockroach-rush"; x: number; y: number }
  /** The head of a cockroach pops off (its direction is `aimX`, `aimY`), and its body runs on. */
  | { type: "cockroach-headless"; id: number; x: number; y: number; aimX: number; aimY: number }
  /** The body without a head bumps into something. */
  | { type: "cockroach-bump"; x: number; y: number }
  /** A flare draws `count` meal moths into its light. */
  | { type: "moth-lure"; x: number; y: number; count: number }
  /** A flock of meal moths winds up tight and gathers dust: it attacks soon. Then it flies off in a line. */
  | { type: "moth-gather"; x: number; y: number }
  | { type: "moth-line"; x: number; y: number }
  /** A column of fungus gnats comes: crumbs of soil jump at the bottom edge. Then a gnat rises, or one dives at Seven. */
  | { type: "gnat-column"; x: number; y: number }
  | { type: "gnat-crumbs"; x: number; y: number }
  | { type: "gnat-rise"; x: number; y: number }
  | { type: "gnat-dive"; x: number; y: number }
  /** The volleyball of the potato beetles: a new tomato, a pass, the set (the warning), and the smash at Seven. */
  | { type: "tomato-new"; x: number; y: number }
  | { type: "tomato-touch"; x: number; y: number }
  | { type: "tomato-windup"; x: number; y: number }
  | { type: "tomato-smash"; x: number; y: number }
  /** A stone hits a tomato, a smash flies back, or a tomato bursts (`team`: over its own team, else on the floor or on Seven). */
  | { type: "tomato-hit"; x: number; y: number }
  | { type: "tomato-return"; x: number; y: number }
  | { type: "tomato-burst"; x: number; y: number; team: boolean }
  /** A froghopper crouches (`pounce`: at Seven), leaps, lands or spits. */
  | { type: "hopper-crouch"; x: number; y: number; pounce: boolean }
  | { type: "hopper-leap"; x: number; y: number }
  | { type: "hopper-land"; x: number; y: number; pounce: boolean }
  | { type: "hopper-spit"; x: number; y: number }
  /** A ball of foam comes at the old place of a froghopper, catches a stone, or bursts. */
  | { type: "foam-puff"; x: number; y: number }
  | { type: "foam-catch"; x: number; y: number }
  | { type: "foam-burst"; x: number; y: number }
  /** The lane of a shoal of silverfish glitters: it rushes soon. Then it rushes. */
  | { type: "silverfish-glint"; x: number; y: number }
  | { type: "silverfish-rush"; x: number; y: number }
  /** A shoal of silverfish flees from a light. */
  | { type: "silverfish-flee"; x: number; y: number }
  /** A silverfish loses its silver scales: it is dull now. */
  | { type: "silverfish-scales"; x: number; y: number }
  /** A water strider knocks on the water. `hurts`: the ring of the last one, with a gap. */
  | { type: "strider-tap"; x: number; y: number; hurts: boolean }
  /** Two rings cross: the water shoots up. */
  | { type: "spout"; x: number; y: number; size: number }
  /** A cellar spider starts to whirl. Then a stone flies off its whirl to the side (`angle`, in radians). */
  | { type: "whirl-start"; x: number; y: number }
  | { type: "whirl-ping"; x: number; y: number; angle: number }
  /** A cellar spider throws its loop of silk. The loop lands, then it closes. */
  | { type: "loop-throw"; x: number; y: number }
  | { type: "loop-land"; x: number; y: number }
  | { type: "loop-shut"; x: number; y: number }
  /** The skipping rope of two cellar spiders slaps on the floor, or it tears. */
  | { type: "rope-slap"; x: number; y: number }
  | { type: "rope-torn"; x: number; y: number }
  /** A millipede rolls up, sprays its juice, or falls apart because its head is dead. */
  | { type: "millipede-roll"; x: number; y: number }
  | { type: "millipede-spray"; x: number; y: number }
  | { type: "millipede-falls"; x: number; y: number }
  /** The pan of the popcorn rattles: a round of kernels comes. */
  | { type: "pan-rattle"; x: number; y: number }
  /** A kernel jumps out of the pan. */
  | { type: "kernel-jump"; x: number; y: number }
  /** A kernel splits in the air. */
  | { type: "kernel-split"; x: number; y: number }
  /** A kernel pops: its number in the chain, from 1. */
  | { type: "kernel-pop"; x: number; y: number; size: KernelSize; number: number }
  /** A chain of kernels is a big one now (`POPCORN.bigChain`). */
  | { type: "big-chain"; x: number; y: number }
  /** A kernel burns a muffin. */
  | { type: "muffin-burnt"; x: number; y: number }
  /** A kernel goes out on the cloth. */
  | { type: "kernel-out"; x: number; y: number }
  /** At the end, a fresh muffin gives its pollen. */
  | { type: "muffin-saved"; x: number; y: number }
  /** A coal chute rattles: a load comes out of it soon. */
  | { type: "chute-rattle"; x: number; y: number }
  /** A lump comes down a coal chute into the field. */
  | { type: "lump-tip"; x: number; y: number; size: LumpSize }
  /** A lump breaks. `dust`: it breaks to dust. `last`: it was the last one of its load. */
  | {
      type: "lump-break";
      x: number;
      y: number;
      size: LumpSize;
      stuff: CoalStuff;
      dust: boolean;
      last: boolean;
    }
  /** A heavy lump bounces off a wall or off another one. */
  | { type: "lump-bounce"; x: number; y: number }
  /** A stone pushes a lump of anthracite. */
  | { type: "lump-push"; x: number; y: number }
  /** The giant block loses two lumps at its sides. */
  | { type: "block-crack"; x: number; y: number }
  /** A briquette bursts. `wild`: by itself, with embers. */
  | { type: "briquette-burst"; x: number; y: number; wild: boolean }
  /** The boot that the coal merchant lost gives its help. */
  | { type: "boot-squeak"; x: number; y: number }
  /** The slab of a fossil is free. */
  | { type: "fossil-free"; x: number; y: number }
  /** Seven caught the slab: the creature wakes. */
  | { type: "fossil-wake"; x: number; y: number; fossil: FossilName }
  /** No lump of the load is left. `perfect`: none rolled past Seven. */
  | { type: "load-done"; x: number; y: number; perfect: boolean }
  /** A new pearl rolls off its lotus leaf. */
  | { type: "pearl-roll"; x: number; y: number }
  /** The pearl bounces off the back of Seven, or off his lotus leaf (`tray`). */
  | { type: "pearl-back"; x: number; y: number; tray: boolean }
  /** The pearl bounces off an edge of the field. */
  | { type: "pearl-edge"; x: number; y: number }
  /** A stone pushes the pearl. */
  | { type: "pearl-push"; x: number; y: number }
  /** The pearl hits a plant that it does not break now: a bud opens halfway, a shell cracks, a pad throws it back. */
  | { type: "plant-hit"; x: number; y: number; plant: Plant }
  /** The pearl breaks a plant: its number in the row since the last touch of Seven, from 1. */
  | { type: "plant-broken"; x: number; y: number; plant: Plant; row: number }
  /** A snail eats a plant. */
  | { type: "snail-bite"; x: number; y: number }
  /** A pearl bursts under the bottom edge. `last`: no other pearl is left. */
  | { type: "pearl-burst"; x: number; y: number; last: boolean }
  /** The net of silk saves a pearl, and tears. */
  | { type: "pearl-net"; x: number; y: number }
  /** Seven catches a gift. */
  | { type: "pearl-gift"; x: number; y: number; gift: PearlGiftName }
  /** No plant of the picture is left. */
  | { type: "picture-cleared"; x: number; y: number }
  /** The current comes: it brings the plants of a picture, or takes the rest of them away. */
  | { type: "pond-current"; x: number; y: number; away: boolean }
  /** The great water lily opens. */
  | { type: "lily-open"; x: number; y: number }
  /** The frog of the pond comes up on its lily pad, and it dives again. */
  | { type: "frog-come"; x: number; y: number }
  | { type: "frog-dive"; x: number; y: number }
  /** The frog opens its eyes: it looks now. It closes them again. */
  | { type: "frog-open"; x: number; y: number }
  | { type: "frog-close"; x: number; y: number }
  /** The frog saw something: its tongue aims at this place. `lured`: at Seven, not at midges that it took by itself. */
  | { type: "frog-spot"; x: number; y: number; lured: boolean }
  /** The tongue shoots out of its mouth, and it comes back with `count` midges. */
  | { type: "frog-tongue"; x: number; y: number }
  | { type: "frog-gulp"; x: number; y: number; count: number }
  /** The frog had enough: it croaks. A water caltrop in its mouth: it sees stars. */
  | { type: "frog-croak"; x: number; y: number }
  | { type: "frog-dazed"; x: number; y: number }
  /** The tongue took the water caltrop `id`. */
  | { type: "frog-ouch"; id: number; x: number; y: number }
  /** The tongue caught a midge: its number on this tongue. `lured`: Seven led the tongue there. */
  | { type: "midge-caught"; id: number; x: number; y: number; count: number; lured: boolean }
  /** A swarm of midges comes into the field. */
  | { type: "midges-fly"; x: number; y: number }
  /** A stone clinks on a water caltrop. */
  | { type: "nut-clink"; id: number; x: number; y: number }
  /** A group of cattails rises out of the pond. */
  | { type: "cattails-rise"; x: number; y: number }
  /** The next cattail on the way of a lightning begins to glow: its number on the way, from 1. */
  | { type: "cattail-glow"; x: number; y: number; number: number }
  /** A lightning jumps along `count` cattails. `finale`: the last one, from the middle out over all of them. */
  | { type: "storm-strike"; x: number; y: number; count: number; finale: boolean }
  /** A lightning (the number `strike`) took a cleg: `count` is the number of this cleg on it. */
  | { type: "cleg-zapped"; id: number; x: number; y: number; strike: number; count: number }
  /** A gust blows over the pond, to the right (1) or to the left (-1). */
  | { type: "storm-gust"; side: 1 | -1 }
  /** A mousetrap lands on the floor. */
  | { type: "trap-lands"; x: number; y: number }
  /** A mousetrap snaps: its bait flies, and it flies off itself. */
  | { type: "trap-snap"; x: number; y: number; kind: TrapKind }
  /** The chain goes on: this is its link `number`, from 2. Each one sounds higher. */
  | { type: "trap-chain"; x: number; y: number; chain: number; number: number }
  /** The chain has `count` links: words and a shower of crumbs. */
  | { type: "trap-great"; x: number; y: number; count: number }
  /** Seven flew over a trap: it clicks, and it snaps in a moment. */
  | { type: "trap-clicks"; x: number; y: number }
  /** A stone hits a trap in the air. */
  | { type: "trap-push"; x: number; y: number }
  /** A trap wakes up and rattles. Then it hops. */
  | { type: "traps-wake"; x: number; y: number }
  | { type: "trap-hops"; x: number; y: number }
  /** The lid with a trap spins and throws a wedge of cheese. */
  | { type: "lid-turns"; x: number; y: number }
  /** A stone breaks a bait. Something hits a jam jar or the giant trap. */
  | { type: "bait-breaks"; x: number; y: number }
  | { type: "jar-clink"; x: number; y: number }
  /** Crickets come in; one nibbles at a trap; a trap, a bait or the paw knocks one out. */
  | { type: "cricket-chirp"; x: number; y: number }
  | { type: "cricket-nibbles"; x: number; y: number }
  | { type: "cricket-caught"; id: number; x: number; y: number }
  /** The shadow of the paw stops: here it hits. It slams down. The giant trap catches it (`lured`: Seven led it there). */
  | { type: "paw-mark"; x: number; y: number }
  | { type: "paw-slam"; x: number; y: number }
  | { type: "paw-caught"; x: number; y: number; lured: boolean }
  /** The mouse squeaks: the trap hurts. */
  | { type: "mouse-squeaks"; x: number; y: number }
  /** The giant trap lands on the floor. */
  | { type: "giant-lands"; x: number; y: number }
  /** A candle begins to burn (`number` candles burn then), or it goes out. */
  | { type: "candle-lit"; x: number; y: number; number: number }
  | { type: "candle-out"; x: number; y: number }
  /** The end of a wave: the burning candles give their pollen. The end of the level: all flames stand high. */
  | { type: "candle-chime"; x: number; y: number; count: number }
  | { type: "candle-blaze"; x: number; y: number; count: number }
  /** Hawkmoths fly in: they squeak. */
  | { type: "moths-squeak"; x: number; y: number }
  /** Dust and leaves come out of a crack: a draft comes. Then it blows. */
  | { type: "draft-warn"; side: 1 | -1; y: number }
  | { type: "draft-blows"; side: 1 | -1; y: number }
  /** A drop of water falls from the vault, a stone hits it, it bursts in the air, or it lands. */
  | { type: "vault-drip"; x: number; y: number }
  | { type: "vault-drop-hit"; x: number; y: number }
  | { type: "vault-spray"; x: number; y: number }
  | { type: "vault-splash"; x: number; y: number }
  /** The great gust puts out nearly all candles. */
  | { type: "great-gust" }
  /** No candle burns: the dark comes nearer, and then it bites. */
  | { type: "dark-comes" }
  | { type: "dark-bites"; x: number; y: number }
  /**
   * A Venus flytrap snaps shut at its bite (`flytraps.ts`): `caught` enemies are in its jaws, `big` in "Feeding Time".
   * `hungry`: it bit after a warning, not after a shot. It opens again, ready for the next stone. A stone bounces off a shut trap.
   */
  | { type: "flytrap-snap"; x: number; y: number; caught: number; big: boolean; hungry: boolean }
  | { type: "flytrap-ready"; x: number; y: number }
  | { type: "flytrap-bounce"; x: number; y: number }
  /** A trap trembles before it bites here. In "Feeding Time": a new swarm comes, and the fed enemies reach the goal. */
  | { type: "flytrap-warn"; x: number; y: number }
  | { type: "feeding-swarm"; x: number; y: number }
  | { type: "feeding-goal"; x: number; y: number }
  /** A stone shakes a ripe sunflower head (`seedheads.ts`). Then it throws its seeds in the direction `aim` (radians). */
  | { type: "seedhead-shake"; look: SeedheadLook; x: number; y: number }
  | { type: "seedhead-throw"; look: SeedheadLook; x: number; y: number; aim: number }
  /** The seeds of the head are ripe again. A seed of a head hits an enemy. */
  | { type: "seedhead-ripe"; look: SeedheadLook; x: number; y: number }
  | { type: "seedhead-hit"; look: SeedheadLook; x: number; y: number }
  /**
   * A cocoon of the cave (`hanging-cocoons.ts`): a stone hits it, its silk tears, and its guest comes out. A freed firefly
   * bursts in the crowd.
   */
  | { type: "cocoon-hit"; guest: CocoonGuest; x: number; y: number }
  | { type: "cocoon-tear"; guest: CocoonGuest; x: number; y: number }
  | { type: "cocoon-open"; guest: CocoonGuest; x: number; y: number }
  | { type: "firefly-burst"; x: number; y: number }
  /**
   * The toy pinwheel (`pinwheel.ts`): a stone pushes a sail here (`side`: -1 to the right, 1 to the left, seen from above).
   * Its peg clacks as it turns past its stick (`part`: how fast it is, from 0 to 1). Its sail mows an enemy.
   */
  | { type: "pinwheel-push"; x: number; y: number; side: -1 | 1 }
  | { type: "pinwheel-clack"; x: number; y: number; part: number }
  | { type: "pinwheel-mow"; x: number; y: number; killed: boolean }
  /** The very fast wheel throws a gust of air that blows the enemy shots away. */
  | { type: "pinwheel-gust"; x: number; y: number }
  /** A gust of wind comes soon and turns the wheel (`side` as above), then it blows. */
  | { type: "pinwheel-wind-warn"; side: -1 | 1; storm: boolean }
  | { type: "pinwheel-wind"; side: -1 | 1; storm: boolean }
  /** The wheel mowed the enemies of the goal. At the end, it takes off. */
  | { type: "pinwheel-goal"; x: number; y: number }
  | { type: "pinwheel-lifts"; x: number; y: number }
  /** The gas of Seven makes a pest sick. A sick pest bursts: it is the pest `number` of its chain. A long chain is over. */
  | { type: "pest-infected"; x: number; y: number }
  | { type: "pest-poisoned"; x: number; y: number; number: number }
  | { type: "pest-chain"; x: number; y: number; number: number }
  /** A can of gas bursts. */
  | { type: "gas-can"; x: number; y: number }
  /** The last pest is gone. */
  | { type: "pests-gone"; x: number; y: number }
  /** A drop forms on the glass of the roof. A stone hits it, or it bursts (`heat`: the step of its spot). */
  | { type: "roof-drop-forms"; x: number; y: number }
  | { type: "roof-drop-hit"; x: number; y: number }
  | { type: "roof-drop-burst"; x: number; y: number; heat: number }
  /** The spot of a drop gets hot (the warning), and then it burns. */
  | { type: "spot-hot"; x: number; y: number }
  | { type: "spot-burns"; x: number; y: number }
  /** A burning spot sets an enemy on fire. */
  | { type: "sun-burns"; x: number; y: number }
  /** Seven is in a burning spot: he smokes, and soon it burns him. */
  | { type: "seven-smokes"; x: number; y: number }
  /** The last drop and the last guest are gone: a cloud covers the sun. */
  | { type: "sun-covered"; x: number; y: number }
  /** The rolling bales: dust shows a lane, and then its bale comes over the edge. */
  | { type: "bale-gust"; x: number; y: number }
  | { type: "bale-rolls"; x: number; y: number; size: BaleSize }
  /** A stone hits a bale, two bales touch, and a bale bursts. */
  | { type: "bale-hit"; x: number; y: number }
  | { type: "bale-knock"; x: number; y: number }
  | { type: "bale-burst"; x: number; y: number; size: BaleSize }
  /** A bale rolls over an enemy: the enemy number `chain` of this bale. */
  | { type: "bale-flattened"; x: number; y: number; chain: number }
  /** The last bale and the last guest are gone: the storm is over. */
  | { type: "bales-calm"; x: number; y: number }
  /**
   * The harvester (`harvester.ts`). The flight: it is near, it comes, it hoots; a stone jams a gear (the third one breaks
   * the reel) or clinks off; a clod breaks; a head shakes, flies up and bursts; the reel takes an enemy. Over the machine:
   * the warnings and the work of its parts, and a bolt that pops off. The end: it coughs, stands still and rains seeds.
   */
  | {
      type:
        | "harvester-rumbles"
        | "harvester-comes"
        | "harvester-hoots"
        | "harvester-jams"
        | "harvester-breaks"
        | "harvester-clinks"
        | "harvester-clod-breaks"
        | "harvester-head-warns"
        | "harvester-tosses"
        | "harvester-head-bursts"
        | "harvester-takes"
        | "harvester-wiper-warns"
        | "harvester-wipes"
        | "harvester-squirts"
        | "harvester-pipe-rattles"
        | "harvester-pours"
        | "harvester-pipe-coughs"
        | "harvester-blows"
        | "harvester-disc-warns"
        | "harvester-spreads"
        | "harvester-bolt-pops"
        | "harvester-coughs"
        | "harvester-stands"
        | "harvester-rains"
        | "harvester-dust";
      x: number;
      y: number;
    }
  | { type: "harvester-clod-hit"; id: number; x: number; y: number }
  | { type: "harvester-fuse-hit" | "harvester-fuse-blows"; index: number; x: number; y: number }
  /**
   * The dripstone organ (`organ.ts`): a pipe sounds (`cannon`: it shoots a plug out), three neighbors are a chord, a crystal
   * starts to shine, all of them shine, the air hits an enemy, a drop lands, a thin dripstone warns and lands (`plugs`: in a
   * pipe), a stone hits a plug, and the last piece ends.
   */
  | { type: "organ-tone"; pipe: number; cannon: boolean; x: number; y: number }
  | { type: "organ-crystal"; index: number; x: number; y: number }
  | { type: "organ-sweep"; killed: boolean; x: number; y: number }
  | { type: "organ-spike-lands"; plugs: boolean; x: number; y: number }
  | {
      type:
        | "organ-chord"
        | "organ-full"
        | "organ-drop"
        | "organ-spike-warns"
        | "organ-plug-hit"
        | "organ-ends";
      x: number;
      y: number;
    }
  /**
   * The glowing curtain (`glow-curtain.ts`): a curtain comes (`big`: with the big larva), a stone hits a larva or the glue,
   * the threads of a larva fall, they hit an enemy, a midge is free, a firefly bursts, the big larva spins and falls, a larva
   * flings a drop, enough midges are free, and the level ends.
   */
  | { type: "curtain-comes"; big: boolean; x: number; y: number }
  | { type: "curtain-falls"; wide: number; x: number; y: number }
  | { type: "curtain-catches"; killed: boolean; x: number; y: number }
  | {
      type:
        | "curtain-hit"
        | "curtain-freed"
        | "curtain-burst"
        | "curtain-spins"
        | "curtain-mother-falls"
        | "curtain-flings"
        | "curtain-goal"
        | "curtain-ends";
      x: number;
      y: number;
    }
  /**
   * The dark lake (`echo-lake.ts`): a stone rings on a rock, a crystal starts to shine (`count`: the number of the crystals
   * so far), the olm makes waves, comes, and eats an enemy, enough crystals shone, and the light comes back.
   */
  | { type: "darklake-crystal"; count: number; x: number; y: number }
  | {
      type:
        | "darklake-rock"
        | "darklake-ripples"
        | "darklake-olm"
        | "darklake-eats"
        | "darklake-goal"
        | "darklake-ends";
      x: number;
      y: number;
    }
  /**
   * A hit takes wax off a mealybug: flakes fly. `left`: the part of the wax that it has left, from 0 (bare) to 1.
   * `burnt`: true when a fire burnt all of it at once.
   */
  | { type: "mealybug-wax"; x: number; y: number; left: number; burnt: boolean }
  /** A mealybug lifts its back end (the warning), then flicks a drop of honeydew. */
  | { type: "mealybug-warn"; x: number; y: number }
  | { type: "mealybug-flick"; x: number; y: number }
  /** The ant of a mealybug died: the bug falls to the floor. Then it lands there. */
  | { type: "mealybug-fall"; x: number; y: number }
  | { type: "mealybug-land"; x: number; y: number }
  /** An owl butterfly flutters (the warning), opens its wings, and shoots a fan. */
  | { type: "owl-flutter"; x: number; y: number }
  | { type: "owl-open"; x: number; y: number }
  | { type: "owl-fan"; x: number; y: number }
  /** A hit on an owl butterfly: on its closed wings (bark dust), or on its open ones (bright scales fly). */
  | { type: "owl-hit"; x: number; y: number; open: boolean }
  /** A crab spider opens its front legs (the warning), leaps, snaps, or loses its petal and hangs in the open. */
  | { type: "crabspider-rear"; x: number; y: number }
  | { type: "crabspider-leap"; x: number; y: number }
  | { type: "crabspider-snap"; x: number; y: number }
  | { type: "crabspider-exposed"; x: number; y: number }
  /** A stone hits a petal, or curls it. `tint`: 0 yellow, 1 cream, 2 rose. */
  | { type: "petal-hit"; x: number; y: number; tint: 0 | 1 | 2 }
  | { type: "petal-curl"; x: number; y: number; tint: 0 | 1 | 2 }
  /** A robber fly begins to aim, its line is fixed, it strikes, and it brakes after the strike. */
  | { type: "robberfly-aim"; x: number; y: number }
  | { type: "robberfly-lock"; x: number; y: number }
  | { type: "robberfly-strike"; x: number; y: number }
  | { type: "robberfly-turn"; x: number; y: number }
  /** The song of a cicada swells (the warning), a ring starts, hits stop the song, or it takes off to a new stalk. */
  | { type: "cicada-swell"; x: number; y: number }
  | { type: "cicada-sing"; x: number; y: number }
  | { type: "cicada-hush"; x: number; y: number }
  | { type: "cicada-flee"; x: number; y: number }
  /** A leg of a whip spider touches Seven, it draws a leg back (the warning), and the whip cracks. */
  | { type: "whip-touch"; x: number; y: number }
  | { type: "whip-coil"; x: number; y: number }
  | { type: "whip-crack"; x: number; y: number }
  /** A spitting spider swells (the warning) and spits. A shot cuts a piece of its ribbon, or the ribbon dries. */
  | { type: "glue-swell"; x: number; y: number }
  | { type: "glue-spit"; x: number; y: number }
  | { type: "glue-cut"; x: number; y: number }
  | { type: "glue-dry"; x: number; y: number }
  /** The shade of a flock of locusts runs along its course (the warning), and the flock comes in. */
  | { type: "locusts-warn"; x: number; y: number }
  | { type: "locusts-come"; x: number; y: number }
  /** A locust leaves the river to land, spits, and takes off. */
  | { type: "locust-land"; x: number; y: number }
  | { type: "locust-spit"; x: number; y: number }
  | { type: "locust-leave"; x: number; y: number }
  /** A click beetle pulls up (the warning), dives, and crashes on the floor. */
  | { type: "click-aim"; x: number; y: number }
  | { type: "click-dive"; x: number; y: number }
  | { type: "click-crash"; x: number; y: number }
  /** Enough stones hit its shield: it falls. Then it lies on its back. */
  | { type: "click-topple"; x: number; y: number }
  | { type: "click-back"; x: number; y: number }
  /** It bends (two small ticks), then it clicks: a ring of shots, and it flips through the air. */
  | { type: "click-tick"; x: number; y: number }
  | { type: "click-snap"; x: number; y: number }
  /** A springtail puts its fork under tension (the warning), flips, lands, or bumps into something in the air. */
  | { type: "springtail-crouch"; x: number; y: number }
  /** `wild`: in a chain that a hit of the player started. */
  | { type: "springtail-flip"; x: number; y: number; wild: boolean }
  | { type: "springtail-land"; x: number; y: number }
  | { type: "springtail-bump"; x: number; y: number }
  /** A feeler of a cave cricket finds Seven, or the cricket loses its patience (the warnings). It leaps, and it lands. */
  | { type: "cavecricket-found"; x: number; y: number }
  | { type: "cavecricket-crouch"; x: number; y: number }
  | { type: "cavecricket-leap"; x: number; y: number }
  | { type: "cavecricket-land"; x: number; y: number }
  /** A trapdoor spider digs a burrow. Seven touches a thread, or its own time comes: the lid trembles. Then it opens. */
  | { type: "trapdoor-dig"; x: number; y: number }
  | { type: "trapdoor-trip"; x: number; y: number }
  | { type: "trapdoor-tremble"; x: number; y: number }
  | { type: "trapdoor-open"; x: number; y: number }
  /** It snaps at the place of Seven (it leaped at him), shoots a fan, or its lid falls shut. */
  | { type: "trapdoor-snap"; x: number; y: number }
  | { type: "trapdoor-shoot"; x: number; y: number }
  | { type: "trapdoor-close"; x: number; y: number }
  /** A panel of the web of the Great Weaver tears: a hole. */
  | { type: "greatweaver-tear"; x: number; y: number; panel: number }
  /** A stone hits the knot of a panel. */
  | { type: "greatweaver-knot"; x: number; y: number }
  /** She plucks threads of her web: waves run along them. */
  | { type: "greatweaver-pluck"; x: number; y: number }
  /** A thread strikes. */
  | { type: "greatweaver-string"; x: number; y: number }
  /** She plucks a ring of her web: two pulses run around it. */
  | { type: "greatweaver-ring"; x: number; y: number }
  /** The pulses of a ring meet: a star of pearls bursts. */
  | { type: "greatweaver-star"; x: number; y: number }
  /** The knots of her web answer her landing: they throw pearls. */
  | { type: "greatweaver-answer"; x: number; y: number }
  /** She throws a net or a cocoon. */
  | { type: "greatweaver-throw"; x: number; y: number }
  /** A net opens on the web. */
  | { type: "greatweaver-net"; x: number; y: number }
  /** A cocoon bursts: her young come out. */
  | { type: "greatweaver-hatch"; x: number; y: number }
  /** The empty web starts to tremble. */
  | { type: "greatweaver-tremble"; x: number; y: number }
  /** She climbs up out of the shaft. */
  | { type: "greatweaver-rise"; x: number; y: number }
  /** She sees Seven. */
  | { type: "greatweaver-notice"; x: number; y: number }
  /** The lane of her rush shows. */
  | { type: "greatweaver-brace"; x: number; y: number }
  /** The lane of her rush is fixed now. */
  | { type: "greatweaver-lock"; x: number; y: number }
  /** She runs. */
  | { type: "greatweaver-rush"; x: number; y: number }
  /** She gathers for her climb. */
  | { type: "greatweaver-crouch"; x: number; y: number }
  /** She climbs up to the camera. */
  | { type: "greatweaver-climb"; x: number; y: number }
  /** Her shadow stops: she lands here. */
  | { type: "greatweaver-stop"; x: number; y: number }
  /** She lands: her web rings, and it answers. */
  | { type: "greatweaver-land"; x: number; y: number }
  /** She shakes the young on her back. */
  | { type: "greatweaver-shake"; x: number; y: number }
  /** Her young pour over the web. */
  | { type: "greatweaver-pour"; x: number; y: number }
  /** She spins a new panel. */
  | { type: "greatweaver-spin"; x: number; y: number }
  /** A hole has its threads again. */
  | { type: "greatweaver-mend"; x: number; y: number }
  /** The web gives way under her: she hangs in a hole. */
  | { type: "greatweaver-break"; x: number; y: number }
  /** She has no breath left after her hunt. */
  | { type: "greatweaver-pant"; x: number; y: number }
  /** A ball of ivy bees: it bounces off an edge, `bees` of them come off, it bursts. A bee shoots. */
  | { type: "ivyball-bounce"; x: number; y: number }
  | { type: "ivyball-peel"; x: number; y: number; bees: number }
  | { type: "ivyball-burst"; x: number; y: number }
  | { type: "ivybee-shoot"; x: number; y: number }
  /** A crane fly loses a leg, spreads its legs (the warning), shakes drops off its feet, or darts at Seven without legs. */
  | { type: "cranefly-leg"; x: number; y: number }
  | { type: "cranefly-spread"; x: number; y: number }
  | { type: "cranefly-shake"; x: number; y: number }
  | { type: "cranefly-dart"; x: number; y: number }
  /** A leg on the floor kicks: drops fly from its foot. */
  | { type: "cranefly-kick"; x: number; y: number }
  /** A stone hits a chestnut husk, it cracks (`step` 1 to 3), and a chestnut shoots out of it (`husks.ts`). */
  | { type: "husk-hit"; x: number; y: number }
  | { type: "husk-crack"; x: number; y: number; step: number }
  | { type: "husk-open"; x: number; y: number; aim: number; man: boolean }
  /** A chestnut knocks an enemy (its `hits` so far), bounces off an edge, gets a push of a stone, or rolls out. */
  | { type: "chestnut-knock"; x: number; y: number; hits: number; man: boolean }
  | { type: "chestnut-bounce"; x: number; y: number }
  | { type: "chestnut-push"; x: number; y: number }
  | { type: "chestnut-out"; x: number; y: number; man: boolean }
  /** A red admiral blows itself up (the warning), hiccups, loses its air (a stone hit it), or two of them bump. */
  | { type: "admiral-puff"; x: number; y: number }
  | { type: "admiral-hiccup"; x: number; y: number }
  | { type: "admiral-whizz"; x: number; y: number }
  | { type: "admiral-bump"; x: number; y: number }
  /** An acorn weevil lands, bores (the warning), spins, and its snout is stuck. Then it comes out. */
  | { type: "weevil-land"; x: number; y: number }
  | { type: "weevil-bore"; x: number; y: number }
  | { type: "weevil-spin"; x: number; y: number }
  | { type: "weevil-stuck"; x: number; y: number }
  | { type: "weevil-free"; x: number; y: number }
  /** An acorn trembles (the warning), rolls, bounces off an edge, takes a hit, bowls over an enemy, or breaks. */
  | { type: "weevilacorn-aim"; x: number; y: number }
  | { type: "weevilacorn-roll"; x: number; y: number }
  | { type: "weevilacorn-bounce"; x: number; y: number }
  | { type: "weevilacorn-hit"; x: number; y: number }
  | { type: "weevilacorn-bowl"; x: number; y: number }
  | { type: "weevilacorn-break"; x: number; y: number }
  /** A star of ice comes, glows pink (the warning), bursts, or breaks by a stone: its splinters fly `reach` far. */
  | { type: "icestar-new"; x: number; y: number }
  | { type: "icestar-warn"; x: number; y: number }
  | { type: "icestar-burst"; x: number; y: number; big: boolean }
  | { type: "icestar-break"; x: number; y: number; reach: number }
  /** A female of the winter moth calls, and a male takes her up. */
  | { type: "wintermoth-call"; x: number; y: number }
  | { type: "wintermoth-pair"; x: number; y: number }
  /** "Chestnut Rain" (`chestnuts.ts`). */
  | ChestnutEvent
  /** "The Kite" (`kite.ts`). */
  | KiteEvent
  /** "The First Frost" (`frost.ts`). */
  | FrostEvent;

/**
 * The event of the burst of a special shot. Its type is the name of the special weapon and "-burst". Each special
 * weapon gets its own member of the union: a test can find the event of one of them. `size`: its circle, 1 without a
 * step of its power. `small`: a small chestnut of the last step of the rocket.
 */
export type SpecialBurstEvent = {
  [S in SpecialWeapon]: { type: `${S}-burst`; x: number; y: number; size: number; small?: true };
}[SpecialWeapon];

/** The type of the event of the burst of this special weapon, for example "rocket-burst". */
export function burstTypeOf(special: SpecialWeapon): SpecialBurstEvent["type"] {
  return `${special}-burst`;
}

/** True for the event of the burst of a special shot. */
export function isSpecialBurst(event: SimEvent): event is SpecialBurstEvent {
  return SPECIAL_WEAPONS.some((special) => event.type === burstTypeOf(special));
}
