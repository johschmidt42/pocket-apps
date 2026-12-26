import { ant } from "./ant.ts";
import { aphid } from "./aphid.ts";
import { raindrop } from "./raindrop.ts";
import { fireant } from "./fireant.ts";
import { leafcutter } from "./leafcutter.ts";
import { woodant } from "./woodant.ts";
import { armyant } from "./armyant.ts";
import { kamikaze } from "./kamikaze.ts";
import { hoverfly } from "./hoverfly.ts";
import { trapjaw } from "./trapjaw.ts";
import { clod } from "./clod.ts";
import { drone } from "./drone.ts";
import { honeypot } from "./honeypot.ts";
import { raft } from "./raft.ts";
import { puffball } from "./puffball.ts";
import { thief } from "./thief.ts";
import { roller } from "./roller.ts";
import { rollBall } from "./rollball.ts";
import { cattail } from "./cattail.ts";
import { cleg } from "./cleg.ts";
import { cricket } from "./cricket.ts";
import { hawkmoth } from "./hawkmoth.ts";
import { midge } from "./midge.ts";
import { pondFrog } from "./pondfrog.ts";
import { waternut } from "./waternut.ts";
import { lazyfly } from "./lazyfly.ts";
import { kernel } from "./kernel.ts";
import { lump } from "./lump.ts";
import { waterPearl } from "./waterpearl.ts";
import { pondTile } from "./pondtile.ts";
import { danceMidge } from "./dancemidge.ts";
import { seedCracker } from "./seedcracker.ts";
import { bigSeed } from "./bigseed.ts";
import { giantCutter } from "./giantcutter.ts";
import { leafBlade } from "./leafblade.ts";
import { bulletAnt } from "./bulletant.ts";
import { ironPart } from "./ironpart.ts";
import { ironWoodlouse } from "./ironwoodlouse.ts";
import { stagBeetle } from "./stagbeetle.ts";
import { stagBranch } from "./stagbranch.ts";
import { dragonfly } from "./dragonfly.ts";
import { dragonSkin } from "./dragonfly-larva.ts";
import { flylord } from "./flylord.ts";
import { roachKing } from "./roachking.ts";
import { roachKingHead } from "./roachkinghead.ts";
import { courtier } from "./courtier.ts";
import { pupa } from "./pupa.ts";
import { paperWall } from "./paperwall.ts";
import { waspGuard } from "./waspguard.ts";
import { waspQueen } from "./waspqueen.ts";
import { giantMosquito } from "./giantmosquito.ts";
import { greenKnight } from "./greenknight.ts";
import { knightShield } from "./knightshield.ts";
import { knightSquire } from "./knightsquire.ts";
import { greatWeaver } from "./greatweaver.ts";
import { weaverCocoon, weaverling, weaverNet } from "./weaverprey.ts";
import { thornKing } from "./thornking.ts";
import { mantis } from "./mantis.ts";
import { mantisNymph } from "./mantisnymph.ts";
import { ootheca } from "./ootheca.ts";
import { eggRaft } from "./eggraft.ts";
import { wriggler } from "./wriggler.ts";
import { hatchling } from "./hatchling.ts";
import { atlasMoth } from "./atlasmoth.ts";
import { bikerBee } from "./bikerbee.ts";
import { bikerPost } from "./bikerpost.ts";
import { blackBiker } from "./blackbiker.ts";
import { watchCrystal } from "./watchcrystal.ts";
import { watchman } from "./watchman.ts";
import { crowThing } from "./crowthing.ts";
import { fogCrow } from "./fogcrow.ts";
import { diva } from "./diva.ts";
import { divaChoir } from "./divachoir.ts";
import { count } from "./count.ts";
import { countBat } from "./countbat.ts";
import { countMoth } from "./countmoth.ts";
import { drillmaster } from "./drillmaster.ts";
import { drillGrub } from "./drillgrub.ts";
import { drillLog } from "./drilllog.ts";
import { princess } from "./princess.ts";
import { anopheles } from "./anopheles.ts";
import { argiope } from "./argiope.ts";
import { beetle } from "./beetle.ts";
import { bombardier } from "./bombardier.ts";
import { mortar } from "./mortar.ts";
import { carpenter } from "./carpenter.ts";
import { caterpillar } from "./caterpillar.ts";
import { peacock } from "./peacock.ts";
import { processionary } from "./processionary.ts";
import { chafer } from "./chafer.ts";
import { earwig } from "./earwig.ts";
import { butterfly } from "./butterfly.ts";
import { companion } from "./companion.ts";
import { firefly } from "./firefly.ts";
import { glowworm } from "./glowworm.ts";
import { eggsac } from "./eggsac.ts";
import { mother } from "./mother.ts";
import { spiderling } from "./spiderling.ts";
import { antQueen } from "./antqueen.ts";
import { centipede } from "./centipede.ts";
import { centipedeSegment } from "./centipedesegment.ts";
import { caddis } from "./caddis.ts";
import { deathwatch } from "./deathwatch.ts";
import { deathwatchPart } from "./deathwatch-part.ts";
import { caddisNet, caddisPart, caddisThing } from "./caddis-parts.ts";
import { harvestman } from "./harvestman.ts";
import { harvestmanFoot } from "./harvestmanfoot.ts";
import { bearer } from "./bearer.ts";
import { guard } from "./guard.ts";
import { soldier } from "./soldier.ts";
import { bigCaterpillar } from "./bigcaterpillar.ts";
import type { Figure } from "./model.ts";
import { cuckoowasp } from "./cuckoowasp.ts";
import { harlequin, harlequinLead } from "./harlequin.ts";
import { hornet } from "./hornet.ts";
import { housefly } from "./housefly.ts";
import { fruitfly } from "./fruitfly.ts";
import { divingbeetle } from "./divingbeetle.ts";
import { waterscorpion } from "./waterscorpion.ts";
import { greenbottle } from "./greenbottle.ts";
import { eggcluster } from "./eggcluster.ts";
import { mealmoth } from "./mealmoth.ts";
import { silverfish } from "./silverfish.ts";
import { fungusgnat } from "./fungusgnat.ts";
import { potatobeetle } from "./potatobeetle.ts";
import { froghopper } from "./froghopper.ts";
import { mealybug } from "./mealybug.ts";
import { herder } from "./herder.ts";
import { owlbutterfly } from "./owlbutterfly.ts";
import { crabspider } from "./crabspider.ts";
import { robberfly } from "./robberfly.ts";
import { cicada } from "./cicada.ts";
import { locust } from "./locust.ts";
import { clickbeetle } from "./clickbeetle.ts";
import { springtail } from "./springtail.ts";
import { cavecricket } from "./cavecricket.ts";
import { trapdoor } from "./trapdoor.ts";
import { spitter } from "./spitter.ts";
import { whipspider } from "./whipspider.ts";
import { ivybee } from "./ivybee.ts";
import { cranefly } from "./cranefly.ts";
import { admiral } from "./admiral.ts";
import { acornweevil } from "./acornweevil.ts";
import { wintermoth, wintermothfemale } from "./wintermoth.ts";
import { whirligig } from "./whirligig.ts";
import { strider } from "./strider.ts";
import { damselfly } from "./damselfly.ts";
import { cellarspider } from "./cellarspider.ts";
import { mayfly } from "./mayfly.ts";
import { woodlouse } from "./woodlouse.ts";
import { cockroach } from "./cockroach.ts";
import { millipede } from "./millipede.ts";
import { mosquito } from "./mosquito.ts";
import { nest } from "./nest.ts";
import { scarab } from "./scarab.ts";
import { seven } from "./seven.ts";
import { spider } from "./spider.ts";
import { antSpider } from "./antspider.ts";
import { stinkbug } from "./stinkbug.ts";
import { bottle } from "./bottle.ts";
import { chaser } from "./chaser.ts";
import { wasp } from "./wasp.ts";
import { weaver } from "./weaver.ts";
import { walkingLeaf } from "./walkingleaf.ts";
import { fallenLeaf } from "./fallenleaf.ts";
import { leafNymph } from "./leafnymph.ts";

/**
 * All figures of the game. A test checks each of them. The gallery shows them in this order.
 */
export const FIGURES: Figure[] = [
  seven,
  spider,
  antSpider,
  scarab,
  companion,
  butterfly,
  ant,
  aphid,
  raindrop,
  clod,
  drone,
  princess,
  honeypot,
  raft,
  puffball,
  thief,
  roller,
  rollBall,
  bottle,
  chaser,
  lazyfly,
  kernel,
  lump,
  waterPearl,
  pondTile,
  danceMidge,
  midge,
  waternut,
  pondFrog,
  cattail,
  cleg,
  cricket,
  hawkmoth,
  carpenter,
  fireant,
  leafcutter,
  woodant,
  armyant,
  kamikaze,
  hoverfly,
  trapjaw,
  mosquito,
  anopheles,
  firefly,
  glowworm,
  caterpillar,
  peacock,
  processionary,
  earwig,
  beetle,
  chafer,
  guard,
  bombardier,
  mortar,
  stinkbug,
  wasp,
  nest,
  hornet,
  harlequin,
  harlequinLead,
  cuckoowasp,
  housefly,
  fruitfly,
  greenbottle,
  eggcluster,
  divingbeetle,
  waterscorpion,
  whirligig,
  mealmoth,
  silverfish,
  fungusgnat,
  potatobeetle,
  froghopper,
  mealybug,
  herder,
  owlbutterfly,
  crabspider,
  robberfly,
  cicada,
  locust,
  clickbeetle,
  springtail,
  cavecricket,
  trapdoor,
  whipspider,
  spitter,
  ivybee,
  cranefly,
  admiral,
  acornweevil,
  wintermoth,
  wintermothfemale,
  strider,
  damselfly,
  mayfly,
  woodlouse,
  cockroach,
  cellarspider,
  millipede,
  weaver,
  argiope,
  mother,
  eggsac,
  spiderling,
  bigCaterpillar,
  seedCracker,
  bigSeed,
  giantCutter,
  leafBlade,
  bulletAnt,
  antQueen,
  bearer,
  soldier,
  centipede,
  centipedeSegment,
  harvestman,
  harvestmanFoot,
  deathwatch,
  deathwatchPart,
  walkingLeaf,
  fallenLeaf,
  leafNymph,
  caddis,
  caddisPart,
  caddisThing,
  caddisNet,
  stagBeetle,
  stagBranch,
  ironWoodlouse,
  ironPart,
  flylord,
  roachKing,
  roachKingHead,
  dragonfly,
  dragonSkin,
  courtier,
  pupa,
  waspQueen,
  waspGuard,
  paperWall,
  giantMosquito,
  eggRaft,
  wriggler,
  hatchling,
  mantis,
  ootheca,
  mantisNymph,
  greenKnight,
  knightSquire,
  knightShield,
  greatWeaver,
  weaverNet,
  weaverCocoon,
  weaverling,
  thornKing,
  atlasMoth,
  blackBiker,
  watchman,
  watchCrystal,
  bikerPost,
  bikerBee,
  diva,
  divaChoir,
  count,
  countMoth,
  countBat,
  // Chapter 9: the Fog Crow and her shiny things.
  fogCrow,
  crowThing,
  drillmaster,
  drillGrub,
  drillLog,
];
