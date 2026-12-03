import type { ExerciseId } from "../exercises.ts";
import type { Exercise } from "./exercise.ts";
import { AIR_SQUAT } from "./exercises/air-squat.ts";
import { ALTERNATING_DUMBBELL_SNATCH } from "./exercises/alternating-dumbbell-snatch.ts";
import { BACK_EXTENSION } from "./exercises/back-extension.ts";
import { BACK_SQUAT } from "./exercises/back-squat.ts";
import { BALL_SLAM } from "./exercises/ball-slam.ts";
import { BAR_FACING_BURPEE } from "./exercises/bar-facing-burpee.ts";
import { BAR_MUSCLE_UP } from "./exercises/bar-muscle-up.ts";
import { BEAR_CRAWL } from "./exercises/bear-crawl.ts";
import { BENCH_PRESS } from "./exercises/bench-press.ts";
import { BIKE_EXERCISE } from "./exercises/bike.ts";
import { BOX_JUMP_OVER } from "./exercises/box-jump-over.ts";
import { BOX_JUMP } from "./exercises/box-jump.ts";
import { BOX_STEP_OVER } from "./exercises/box-step-over.ts";
import { BROAD_JUMP } from "./exercises/broad-jump.ts";
import { BURPEE_BAR_MUSCLE_UP } from "./exercises/burpee-bar-muscle-up.ts";
import { BURPEE_BOX_JUMP_OVER } from "./exercises/burpee-box-jump-over.ts";
import { BURPEE_BOX_JUMP } from "./exercises/burpee-box-jump.ts";
import { BURPEE_CHEST_TO_BAR_PULL_UP } from "./exercises/burpee-chest-to-bar-pull-up.ts";
import { BURPEE_MUSCLE_UP } from "./exercises/burpee-muscle-up.ts";
import { BURPEE_OVER_BACKPACK } from "./exercises/burpee-over-backpack.ts";
import { BURPEE_OVER_BAR } from "./exercises/burpee-over-bar.ts";
import { BURPEE_OVER_DUMBBELL } from "./exercises/burpee-over-dumbbell.ts";
import { BURPEE_OVER_ROWER } from "./exercises/burpee-over-rower.ts";
import { BURPEE_PULL_UP } from "./exercises/burpee-pull-up.ts";
import { BURPEE_TO_TARGET } from "./exercises/burpee-to-target.ts";
import { BURPEE } from "./exercises/burpee.ts";
import { BUTTERFLY_CHEST_TO_BAR_PULL_UP } from "./exercises/butterfly-chest-to-bar-pull-up.ts";
import { BUTTERFLY_PULL_UP } from "./exercises/butterfly-pull-up.ts";
import { CHEST_TO_BAR_PULL_UP } from "./exercises/chest-to-bar-pull-up.ts";
import { CLEAN_AND_JERK } from "./exercises/clean-and-jerk.ts";
import { DEAD_HANG } from "./exercises/dead-hang.ts";
import { DEADLIFT } from "./exercises/deadlift.ts";
import { DEVIL_PRESS_CLEAN } from "./exercises/devil-press-clean.ts";
import { DEVIL_PRESS } from "./exercises/devil-press.ts";
import { DIP } from "./exercises/dip.ts";
import { DOUBLE_UNDER } from "./exercises/double-under.ts";
import { DUMBBELL_BURPEE_DEADLIFT } from "./exercises/dumbbell-burpee-deadlift.ts";
import { DUMBBELL_CLEAN_AND_JERK_SINGLE_ARM } from "./exercises/dumbbell-clean-and-jerk-single-arm.ts";
import { DUMBBELL_CLEAN_AND_JERK } from "./exercises/dumbbell-clean-and-jerk.ts";
import { DUMBBELL_DEADLIFT } from "./exercises/dumbbell-deadlift.ts";
import { DUMBBELL_FLOOR_PRESS } from "./exercises/dumbbell-floor-press.ts";
import { DUMBBELL_HANG_CLEAN } from "./exercises/dumbbell-hang-clean.ts";
import { DUMBBELL_HANG_SPLIT_SNATCH } from "./exercises/dumbbell-hang-split-snatch.ts";
import { DUMBBELL_POWER_CLEAN } from "./exercises/dumbbell-power-clean.ts";
import { DUMBBELL_ROW } from "./exercises/dumbbell-row.ts";
import { DUMBBELL_SNATCH } from "./exercises/dumbbell-snatch.ts";
import { DUMBBELL_SPLIT_CLEAN } from "./exercises/dumbbell-split-clean.ts";
import { DUMBBELL_SQUAT_CLEAN_THRUSTER } from "./exercises/dumbbell-squat-clean-thruster.ts";
import { DUMBBELL_SQUAT_CLEAN } from "./exercises/dumbbell-squat-clean.ts";
import { DUMBBELL_SQUAT as DUMBBELL_FRONT_SQUAT } from "./exercises/dumbbell-squat.ts";
import { DUMBBELL_THRUSTER_SINGLE_ARM } from "./exercises/dumbbell-thruster-single-arm.ts";
import { DUMBBELL_THRUSTER } from "./exercises/dumbbell-thruster.ts";
import { FARMERS_CARRY_BARBELL_SINGLE_ARM } from "./exercises/farmers-carry-barbell-single-arm.ts";
import { FARMERS_CARRY_BARBELL } from "./exercises/farmers-carry-barbell.ts";
import { FARMERS_CARRY_KETTLEBELL } from "./exercises/farmers-carry-kettlebell.ts";
import { FARMERS_CARRY } from "./exercises/farmers-carry.ts";
import { FLUTTER_KICK } from "./exercises/flutter-kick.ts";
import { FREESTANDING_HANDSTAND_PUSH_UP } from "./exercises/freestanding-handstand-push-up.ts";
import { FRONT_RACK_CARRY } from "./exercises/front-rack-carry.ts";
import { FRONT_RACK_LUNGE } from "./exercises/front-rack-lunge.ts";
import { FRONT_SQUAT } from "./exercises/front-squat.ts";
import { GHD_SIT_UP } from "./exercises/ghd-sit-up.ts";
import { GOBLET_SQUAT } from "./exercises/goblet-squat.ts";
import { HAND_RELEASE_PUSH_UP } from "./exercises/hand-release-push-up.ts";
import { HANDSTAND_PUSH_UP } from "./exercises/handstand-push-up.ts";
import { HANDSTAND_WALK } from "./exercises/handstand-walk.ts";
import { HANDSTAND } from "./exercises/handstand.ts";
import { HANG_CLEAN } from "./exercises/hang-clean.ts";
import { HANG_POWER_CLEAN } from "./exercises/hang-power-clean.ts";
import { HANG_POWER_SNATCH } from "./exercises/hang-power-snatch.ts";
import { JUMPING_JACK } from "./exercises/jumping-jack.ts";
import { KETTLEBELL_CLEAN_AND_JERK } from "./exercises/kettlebell-clean-and-jerk.ts";
import { KETTLEBELL_SNATCH } from "./exercises/kettlebell-snatch.ts";
import { KETTLEBELL_SWING_AMERICAN } from "./exercises/kettlebell-swing-american.ts";
import { KETTLEBELL_SWING_RUSSIAN } from "./exercises/kettlebell-swing-russian.ts";
import { KETTLEBELL_THRUSTER_SINGLE_ARM } from "./exercises/kettlebell-thruster-single-arm.ts";
import { KETTLEBELL_THRUSTER } from "./exercises/kettlebell-thruster.ts";
import { KIPPING_CHEST_TO_BAR_PULL_UP } from "./exercises/kipping-chest-to-bar-pull-up.ts";
import { KIPPING_HANDSTAND_PUSH_UP } from "./exercises/kipping-handstand-push-up.ts";
import { KIPPING_PULL_UP } from "./exercises/kipping-pull-up.ts";
import { KNEES_TO_ELBOWS } from "./exercises/knees-to-elbows.ts";
import { LEGLESS_ROPE_CLIMB } from "./exercises/legless-rope-climb.ts";
import { LUNGE_DUMBBELL } from "./exercises/lunge-dumbbell.ts";
import { LUNGE_DUMBBELLS } from "./exercises/lunge-dumbbells.ts";
import { LUNGE_FRONT_RACK } from "./exercises/lunge-front-rack.ts";
import { MEDICINE_BALL_BOX_STEP_OVER } from "./exercises/medicine-ball-box-step-over.ts";
import { MEDICINE_BALL_CLEAN } from "./exercises/medicine-ball-clean.ts";
import { OVERHEAD_CARRY_BARBELL } from "./exercises/overhead-carry-barbell.ts";
import { OVERHEAD_CARRY } from "./exercises/overhead-carry.ts";
import { OVERHEAD_LUNGE_BARBELL } from "./exercises/overhead-lunge-barbell.ts";
import { OVERHEAD_LUNGE_DUMBBELL } from "./exercises/overhead-lunge-dumbbell.ts";
import { OVERHEAD_LUNGE_PLATE } from "./exercises/overhead-lunge-plate.ts";
import { OVERHEAD_SQUAT_KETTLEBELL } from "./exercises/overhead-squat-kettlebell.ts";
import { OVERHEAD_SQUAT } from "./exercises/overhead-squat.ts";
import { PISTOL } from "./exercises/pistol.ts";
import { PLATE_CARRY } from "./exercises/plate-carry.ts";
import { POWER_CLEAN_AND_JERK } from "./exercises/power-clean-and-jerk.ts";
import { POWER_CLEAN } from "./exercises/power-clean.ts";
import { POWER_SNATCH } from "./exercises/power-snatch.ts";
import { PULL_UP } from "./exercises/pull-up.ts";
import { PUSH_JERK } from "./exercises/push-jerk.ts";
import { PUSH_PRESS } from "./exercises/push-press.ts";
import { PUSH_UP } from "./exercises/push-up.ts";
import { RING_DIP } from "./exercises/ring-dip.ts";
import { RING_HANDSTAND_PUSH_UP } from "./exercises/ring-handstand-push-up.ts";
import { RING_LOWER } from "./exercises/ring-lower.ts";
import { RING_MUSCLE_UP } from "./exercises/ring-muscle-up.ts";
import { RING_PUSH_UP } from "./exercises/ring-push-up.ts";
import { RING_ROW } from "./exercises/ring-row.ts";
import { ROPE_CLIMB } from "./exercises/rope-climb.ts";
import { ROW } from "./exercises/row.ts";
import { RUN_BARBELL } from "./exercises/run-barbell.ts";
import { RUN_MEDICINE_BALL } from "./exercises/run-medicine-ball.ts";
import { RUN_PLATE_OVERHEAD } from "./exercises/run-plate-overhead.ts";
import { RUN_PLATE } from "./exercises/run-plate.ts";
import { RUN } from "./exercises/run.ts";
import { SANDBAG_CARRY } from "./exercises/sandbag-carry.ts";
import { SANDBAG_OVER_SHOULDER } from "./exercises/sandbag-over-shoulder.ts";
import { SHOULDER_PRESS } from "./exercises/shoulder-press.ts";
import { SHUTTLE_RUN } from "./exercises/shuttle-run.ts";
import { SINGLE_UNDER } from "./exercises/single-under.ts";
import { SLED_PULL } from "./exercises/sled-pull.ts";
import { SLED_PUSH_LOW } from "./exercises/sled-push-low.ts";
import { SLED_PUSH } from "./exercises/sled-push.ts";
import { SIT_UP } from "./exercises/sit-up.ts";
import { SKI } from "./exercises/ski.ts";
import { SNATCH } from "./exercises/snatch.ts";
import { SPLIT_JERK } from "./exercises/split-jerk.ts";
import { SQUAT_CLEAN_THRUSTER } from "./exercises/squat-clean-thruster.ts";
import { SQUAT_CLEAN } from "./exercises/squat-clean.ts";
import { STEP_UP_BARBELL } from "./exercises/step-up-barbell.ts";
import { STEP_UP_DUMBBELL } from "./exercises/step-up-dumbbell.ts";
import { STEP_UP } from "./exercises/step-up.ts";
import { STIFF_LEGGED_DEADLIFT } from "./exercises/stiff-legged-deadlift.ts";
import { SUMO_DEADLIFT_HIGH_PULL } from "./exercises/sumo-deadlift-high-pull.ts";
import { THRUSTER } from "./exercises/thruster.ts";
import { TOES_TO_BAR_TUCK } from "./exercises/toes-to-bar-tuck.ts";
import { TOES_TO_BAR } from "./exercises/toes-to-bar.ts";
import { TRIPLE_UNDER } from "./exercises/triple-under.ts";
import { WAITER_WALK } from "./exercises/waiter-walk.ts";
import { WALKING_LUNGE_KETTLEBELLS } from "./exercises/walking-lunge-kettlebells.ts";
import { WALKING_LUNGE } from "./exercises/walking-lunge.ts";
import { WALL_BALL } from "./exercises/wall-ball.ts";
import { WALL_SIT } from "./exercises/wall-sit.ts";
import { WALL_WALK } from "./exercises/wall-walk.ts";
import type { Motion } from "./skeleton.ts";
import { motionOf } from "./turning-motion.ts";

/** One form of an exercise. `label` is null when the exercise has only this form. */
export type ExerciseVariant = { key: string; label: string | null; exercise: Exercise };

/** The forms of an exercise. The first one shows first. */
export type ExerciseVariants = readonly [ExerciseVariant, ...ExerciseVariant[]];

const form = (label: string, exercise: Exercise): ExerciseVariant => ({
  key: label.toLowerCase(),
  label,
  exercise,
});
const only = (exercise: Exercise): ExerciseVariants => [{ key: "only", label: null, exercise }];

const STRICT_PULL_UP = form("Strict", PULL_UP);
const BUTTERFLY = form("Butterfly", BUTTERFLY_PULL_UP);
const BUTTERFLY_CHEST_TO_BAR = form("Butterfly", BUTTERFLY_CHEST_TO_BAR_PULL_UP);
const STRICT_HANDSTAND_PUSH_UP = form("Strict", HANDSTAND_PUSH_UP);
const KETTLEBELL_CARRY = form("Kettlebell", FARMERS_CARRY_KETTLEBELL);
const PLATE_LUNGE = form("Plate", OVERHEAD_LUNGE_PLATE);
const BARBELL_LUNGE = form("Bar", OVERHEAD_LUNGE_BARBELL);
const DUMBBELL_LUNGE = form("DB", OVERHEAD_LUNGE_DUMBBELL);
const TWO_DUMBBELLS_LUNGE = form("DB", LUNGE_DUMBBELLS);
const ONE_DUMBBELL_LUNGE = form("1 DB", LUNGE_DUMBBELL);
const FRONT_RACK_BAR_LUNGE = form("Bar", LUNGE_FRONT_RACK);
const DUMBBELL_SQUAT = form("Squat", DUMBBELL_SQUAT_CLEAN);
const DUMBBELL_HANG = form("Hang", DUMBBELL_HANG_CLEAN);
const DUMBBELL_POWER = form("Power", DUMBBELL_POWER_CLEAN);
const SINGLE_ARM_THRUSTER = form("Einarmig", KETTLEBELL_THRUSTER_SINGLE_ARM);
const SINGLE_ARM_CLEAN_AND_JERK = form("Einarmig", DUMBBELL_CLEAN_AND_JERK_SINGLE_ARM);
const TWO_DUMBBELLS_CLEAN_AND_JERK = form("Zwei", DUMBBELL_CLEAN_AND_JERK);
const KETTLEBELL_OVERHEAD_CARRY = form("KB", OVERHEAD_CARRY);
const BARBELL_OVERHEAD_CARRY = form("Bar", OVERHEAD_CARRY_BARBELL);
const SQUAT_CLEAN_THRUSTERS = /\bsquat clean thrusters?\b/i;

/**
 * The exercises that have an animation. To add one, copy its file from the prototype into
 * `exercises/` and add it here. A general exercise lists its forms: the user can switch between
 * them. The first form is the one that most athletes do in a workout.
 */
const EXERCISE_VARIANTS: Partial<Record<ExerciseId, ExerciseVariants>> = {
  "air-squat": only(AIR_SQUAT),
  "air-bike": only(BIKE_EXERCISE),
  "alternating-dumbbell-snatch": only(ALTERNATING_DUMBBELL_SNATCH),
  "back-extension": only(BACK_EXTENSION),
  "back-squat": only(BACK_SQUAT),
  "bar-facing-burpee": only(BAR_FACING_BURPEE),
  "bar-muscle-up": only(BAR_MUSCLE_UP),
  "bear-crawl": only(BEAR_CRAWL),
  "bench-press": only(BENCH_PRESS),
  bike: only(BIKE_EXERCISE),
  "box-jump": only(BOX_JUMP),
  burpee: only(BURPEE),
  "burpee-box-jump": only(BURPEE_BOX_JUMP),
  "burpee-box-jump-over": only(BURPEE_BOX_JUMP_OVER),
  "burpee-over-bar": only(BURPEE_OVER_BAR),
  "burpee-pull-up": only(BURPEE_PULL_UP),
  "burpee-to-target": only(BURPEE_TO_TARGET),
  "chest-to-bar": [
    form("Kipping", KIPPING_CHEST_TO_BAR_PULL_UP),
    BUTTERFLY_CHEST_TO_BAR,
    form("Strict", CHEST_TO_BAR_PULL_UP),
  ],
  clean: [form("Power", POWER_CLEAN), form("Squat", SQUAT_CLEAN)],
  "clean-and-jerk": [form("Power", POWER_CLEAN_AND_JERK), form("Squat", CLEAN_AND_JERK)],
  deadlift: only(DEADLIFT),
  "devil-press": [form("Snatch", DEVIL_PRESS), form("Clean", DEVIL_PRESS_CLEAN)],
  "double-under": only(DOUBLE_UNDER),
  "dumbbell-clean": [DUMBBELL_SQUAT, DUMBBELL_HANG, DUMBBELL_POWER],
  "dumbbell-clean-and-jerk": [SINGLE_ARM_CLEAN_AND_JERK, TWO_DUMBBELLS_CLEAN_AND_JERK],
  "dumbbell-snatch": only(DUMBBELL_SNATCH),
  "dumbbell-thruster": only(DUMBBELL_THRUSTER),
  "farmers-carry": [form("Dumbbell", FARMERS_CARRY), KETTLEBELL_CARRY],
  "front-rack-carry": only(FRONT_RACK_CARRY),
  "front-rack-lunge": only(FRONT_RACK_LUNGE),
  "front-squat": only(FRONT_SQUAT),
  "hand-release-push-up": only(HAND_RELEASE_PUSH_UP),
  "hang-power-clean": only(HANG_POWER_CLEAN),
  "handstand-push-up": [form("Kipping", KIPPING_HANDSTAND_PUSH_UP), STRICT_HANDSTAND_PUSH_UP],
  jerk: [form("Push", PUSH_JERK), form("Split", SPLIT_JERK)],
  "knees-to-elbows": only(KNEES_TO_ELBOWS),
  "kettlebell-swing": [
    form("American", KETTLEBELL_SWING_AMERICAN),
    form("Russian", KETTLEBELL_SWING_RUSSIAN),
  ],
  lunge: [TWO_DUMBBELLS_LUNGE, ONE_DUMBBELL_LUNGE, FRONT_RACK_BAR_LUNGE],
  "medicine-ball-clean": only(MEDICINE_BALL_CLEAN),
  "overhead-carry": [KETTLEBELL_OVERHEAD_CARRY, BARBELL_OVERHEAD_CARRY],
  "overhead-lunge": [PLATE_LUNGE, BARBELL_LUNGE, DUMBBELL_LUNGE],
  "overhead-squat": only(OVERHEAD_SQUAT),
  pistol: only(PISTOL),
  "plate-carry": only(PLATE_CARRY),
  "power-clean": only(POWER_CLEAN),
  "power-snatch": only(POWER_SNATCH),
  "pull-up": [form("Kipping", KIPPING_PULL_UP), BUTTERFLY, STRICT_PULL_UP],
  "push-jerk": only(PUSH_JERK),
  "push-press": only(PUSH_PRESS),
  "push-up": only(PUSH_UP),
  "ring-dip": only(RING_DIP),
  "ring-handstand-push-up": only(RING_HANDSTAND_PUSH_UP),
  "ring-muscle-up": only(RING_MUSCLE_UP),
  "ring-push-up": only(RING_PUSH_UP),
  "ring-row": only(RING_ROW),
  "rope-climb": only(ROPE_CLIMB),
  row: only(ROW),
  run: only(RUN),
  "shuttle-run": only(SHUTTLE_RUN),
  // Jonathon Farmer does not say high or low.
  "sled-push": [form("Hoch", SLED_PUSH), form("Tief", SLED_PUSH_LOW)],
  "sled-pull": only(SLED_PULL),
  "sandbag-over-shoulder": only(SANDBAG_OVER_SHOULDER),
  "single-under": only(SINGLE_UNDER),
  "shoulder-to-overhead": [
    form("Press", PUSH_PRESS),
    form("Push", PUSH_JERK),
    form("Split", SPLIT_JERK),
  ],
  "shoulder-press": only(SHOULDER_PRESS),
  "sit-up": only(SIT_UP),
  ski: only(SKI),
  snatch: [form("Power", POWER_SNATCH), form("Squat", SNATCH)],
  "split-jerk": only(SPLIT_JERK),
  "squat-clean": only(SQUAT_CLEAN),
  "squat-snatch": only(SNATCH),
  "step-up": only(STEP_UP),
  "sumo-deadlift-high-pull": only(SUMO_DEADLIFT_HIGH_PULL),
  "strict-handstand-push-up": only(HANDSTAND_PUSH_UP),
  "strict-pull-up": only(PULL_UP),
  thruster: only(THRUSTER),
  "toes-to-bar": [form("Tuck", TOES_TO_BAR_TUCK), form("Straight", TOES_TO_BAR)],
  "walking-lunge": only(WALKING_LUNGE),
  "waiter-walk": only(WAITER_WALK),
  "wall-walk": only(WALL_WALK),
  "wall-ball": only(WALL_BALL),
  "box-jump-over": only(BOX_JUMP_OVER),
  "box-step-over": only(BOX_STEP_OVER),
  "burpee-bar-muscle-up": only(BURPEE_BAR_MUSCLE_UP),
  "burpee-over-dumbbell": only(BURPEE_OVER_DUMBBELL),
  "burpee-over-rower": only(BURPEE_OVER_ROWER),
  // Taylor does not say rings or bar. In 2014 a muscle-up was on the rings.
  "burpee-muscle-up": [form("Ring", BURPEE_MUSCLE_UP), form("Bar", BURPEE_BAR_MUSCLE_UP)],
  "dead-hang": only(DEAD_HANG),
  dip: only(DIP),
  "dumbbell-burpee-deadlift": only(DUMBBELL_BURPEE_DEADLIFT),
  "dumbbell-floor-press": only(DUMBBELL_FLOOR_PRESS),
  "dumbbell-row": only(DUMBBELL_ROW),
  // Open 20.1 permits any way from the floor to overhead.
  "ground-to-overhead": [form("Snatch", POWER_SNATCH), form("C&J", POWER_CLEAN_AND_JERK)],
  "kettlebell-clean-and-jerk": only(KETTLEBELL_CLEAN_AND_JERK),
  "kettlebell-snatch": only(KETTLEBELL_SNATCH),
  "legless-rope-climb": only(LEGLESS_ROPE_CLIMB),
  "ring-lower": only(RING_LOWER),
  "squat-clean-thruster": only(SQUAT_CLEAN_THRUSTER),
  "stiff-legged-deadlift": only(STIFF_LEGGED_DEADLIFT),
  "triple-under": only(TRIPLE_UNDER),
  "ball-slam": only(BALL_SLAM),
  "broad-jump": only(BROAD_JUMP),
  "flutter-kick": only(FLUTTER_KICK),
  "jumping-jack": only(JUMPING_JACK),
  "sandbag-carry": only(SANDBAG_CARRY),
  "wall-sit": only(WALL_SIT),
  "dumbbell-deadlift": only(DUMBBELL_DEADLIFT),
  "dumbbell-squat": only(DUMBBELL_FRONT_SQUAT),
  "ghd-sit-up": only(GHD_SIT_UP),
  "goblet-squat": only(GOBLET_SQUAT),
  handstand: only(HANDSTAND),
  "handstand-walk": only(HANDSTAND_WALK),
  "hang-clean": only(HANG_CLEAN),
  "hang-power-snatch": only(HANG_POWER_SNATCH),
  "kettlebell-thruster": [form("Zwei", KETTLEBELL_THRUSTER), SINGLE_ARM_THRUSTER],
};

/**
 * Some workouts have a general id, but their text asks for one form. The first pattern that fits
 * a line of the workout wins.
 */
const FORMS_IN_TEXT: Partial<
  Record<ExerciseId, readonly { pattern: RegExp; variant: ExerciseVariant }[]>
> = {
  // The order is important: Santiago has dumbbell hang squat cleans and barbell power cleans.
  // Erin has split cleans.
  "dumbbell-clean": [
    { pattern: /\bsplit cleans?\b/i, variant: form("Split", DUMBBELL_SPLIT_CLEAN) },
    { pattern: /\bhang squat clean/i, variant: DUMBBELL_HANG },
    { pattern: /\bpower cleans?\b/i, variant: DUMBBELL_POWER },
    { pattern: /\bsquat cleans?\b/i, variant: DUMBBELL_SQUAT },
  ],
  "box-step-over": [
    {
      pattern: /\bmedicine-ball box step-overs?\b/i,
      variant: form("Ball", MEDICINE_BALL_BOX_STEP_OVER),
    },
  ],
  // Open 18.1 and 25.1: one dumbbell. Josh-O: two dumbbells.
  "dumbbell-clean-and-jerk": [
    { pattern: /\bwith each arm\b|\bclean-to-overheads?\b/i, variant: SINGLE_ARM_CLEAN_AND_JERK },
    { pattern: /\btwo dumbbells\b/i, variant: TWO_DUMBBELLS_CLEAN_AND_JERK },
  ],
  // Tama: one barbell. Thompson: a barbell in each hand.
  "farmers-carry": [
    { pattern: /\bkettlebell farmers carry\b/i, variant: KETTLEBELL_CARRY },
    {
      pattern: /\bsingle-arm barbell farmers carry\b/i,
      variant: form("1 Bar", FARMERS_CARRY_BARBELL_SINGLE_ARM),
    },
    { pattern: /\bbarbell farmers carry\b/i, variant: form("Bar", FARMERS_CARRY_BARBELL) },
  ],
  "kettlebell-thruster": [
    { pattern: /\bsingle-arm kettlebell thrusters?\b/i, variant: SINGLE_ARM_THRUSTER },
  ],
  // Garrett: on rings. Robbie: without a wall.
  "handstand-push-up": [
    { pattern: /\bring handstand push-?ups?\b/i, variant: form("Ring", RING_HANDSTAND_PUSH_UP) },
    {
      pattern: /\bfreestanding handstand push-?ups?\b/i,
      variant: form("Frei", FREESTANDING_HANDSTAND_PUSH_UP),
    },
    { pattern: /\bstrict\s+handstand\s+push-?ups?\b/i, variant: STRICT_HANDSTAND_PUSH_UP },
  ],
  // Luke: a barbell in the front rack. Swift 1-1: one dumbbell. Josh-O: two dumbbells.
  lunge: [
    { pattern: /\bfront-rack (?:weighted )?lunges?\b/i, variant: FRONT_RACK_BAR_LUNGE },
    { pattern: /\bhold the dumbbell\b/i, variant: ONE_DUMBBELL_LUNGE },
    { pattern: /\btwo dumbbells\b/i, variant: TWO_DUMBBELLS_LUNGE },
  ],
  "overhead-lunge": [
    { pattern: /\bdumbbell overhead (?:walking )?lunge/i, variant: DUMBBELL_LUNGE },
    { pattern: /\blunges?\b.*\bplate\b/i, variant: PLATE_LUNGE },
    { pattern: /^barbell:|\boverhead walking lunge, \d/i, variant: BARBELL_LUNGE },
  ],
  "pull-up": [
    { pattern: /\b(?:strict|weighted|L)\s+pull-?ups?\b/i, variant: STRICT_PULL_UP },
    { pattern: /\bbutterfly pull-?ups?\b/i, variant: BUTTERFLY },
  ],
  "chest-to-bar": [{ pattern: /\bbutterfly chest-to-bar\b/i, variant: BUTTERFLY_CHEST_TO_BAR }],
  // Gale Force: over a backpack. Open 16.1: over the barbell.
  burpee: [
    { pattern: /\bburpees? over the backpack\b/i, variant: form("Backpack", BURPEE_OVER_BACKPACK) },
    { pattern: /\bburpees?\b[^,]*\bover the barbell\b/i, variant: form("Bar", BURPEE_OVER_BAR) },
  ],
  // The Lyon. The strict burpee pull-up of Zembiec is the animation of the burpee pull-up.
  "burpee-pull-up": [
    {
      pattern: /\bburpee chest-to-bar pull-?ups?\b/i,
      variant: form("C2B", BURPEE_CHEST_TO_BAR_PULL_UP),
    },
  ],
  // Moon.
  "dumbbell-snatch": [
    { pattern: /\bsplit snatch/i, variant: form("Split", DUMBBELL_HANG_SPLIT_SNATCH) },
  ],
  // Feeks: from the floor into the squat, then the thruster. ODA 7313: one arm.
  "dumbbell-thruster": [
    { pattern: SQUAT_CLEAN_THRUSTERS, variant: form("Squat Clean", DUMBBELL_SQUAT_CLEAN_THRUSTER) },
    {
      pattern: /\b(?:left|right)-arm dumbbell thrusters?\b/i,
      variant: form("Einarmig", DUMBBELL_THRUSTER_SINGLE_ARM),
    },
  ],
  // Arnie: one kettlebell.
  "overhead-squat": [
    {
      pattern: /\boverhead squats?\b.*\b(?:left|right) arm\b/i,
      variant: form("Einarmig", OVERHEAD_SQUAT_KETTLEBELL),
    },
  ],
  // Monti and Northrup: a barbell on the back. Open 19.3: one dumbbell.
  "step-up": [
    { pattern: /\bbarbell\b[^,]*\bstep-ups?\b/i, variant: form("Bar", STEP_UP_BARBELL) },
    { pattern: /\bdumbbell\b[^,]*\bstep-ups?\b/i, variant: form("DB", STEP_UP_DUMBBELL) },
  ],
  // Daniel Ray: two kettlebells. Paul: an overhead walk with a barbell.
  "overhead-carry": [
    { pattern: /\bkettlebell overhead carry\b/i, variant: KETTLEBELL_OVERHEAD_CARRY },
    { pattern: /\boverhead walk\b/i, variant: BARBELL_OVERHEAD_CARRY },
  ],
  // Foo.
  thruster: [
    { pattern: SQUAT_CLEAN_THRUSTERS, variant: form("Squat Clean", SQUAT_CLEAN_THRUSTER) },
  ],
  // Strange: two kettlebells. DG and Open 17.2: dumbbells.
  "walking-lunge": [
    {
      pattern: /\bwalking lunges? with two kettlebells\b/i,
      variant: form("KB", WALKING_LUNGE_KETTLEBELLS),
    },
    { pattern: /\b(?:weighted|dumbbell) walking lunges?\b/i, variant: TWO_DUMBBELLS_LUNGE },
  ],
};

/** A run with a load in the hands, or backwards. */
const OTHER_RUN = /\bruns?\b.*\b(?:with an? (?:plate|medicine ball|empty barbell)|backwards)\b/i;
const RUN_DISTANCE = /\bm run\b/i;

const FREE_RUN = form("Free", RUN);
/** The forms of a run with a load, by the words of the workout. "plate overhead" comes before "plate". */
const LOADED_RUNS: readonly { pattern: RegExp; variant: ExerciseVariant }[] = [
  {
    pattern: /\bruns?\b.*\bwith a plate overhead\b/i,
    variant: form("Overhead", RUN_PLATE_OVERHEAD),
  },
  { pattern: /\bruns?\b.*\bwith a plate\b(?! overhead)/i, variant: form("Plate", RUN_PLATE) },
  { pattern: /\bruns?\b.*\bwith a medicine ball\b/i, variant: form("Ball", RUN_MEDICINE_BALL) },
  { pattern: /\bruns?\b.*\bwith an empty barbell\b/i, variant: form("Bar", RUN_BARBELL) },
];

/**
 * The forms of the run in a workout with these lines: each run with a load that the workout names,
 * and the free run when the workout also has a free run. `null`: only a run backwards (no animation).
 */
function runVariants(lines: readonly string[]): ExerciseVariants | null {
  const loaded = LOADED_RUNS.filter(({ pattern }) => lines.some((line) => pattern.test(line)));
  const free = lines.some((line) => RUN_DISTANCE.test(line) && !OTHER_RUN.test(line));
  const other = lines.some((line) => OTHER_RUN.test(line));
  if (loaded.length === 0) return other && !free ? null : only(RUN);
  const [first, ...rest] = [...(free ? [FREE_RUN] : []), ...loaded.map(({ variant }) => variant)];
  return first === undefined ? null : [first, ...rest];
}

/** The forms of an exercise in a workout with these lines. `null`: it has no animation here. */
export function variantsOf(id: ExerciseId, lines: readonly string[]): ExerciseVariants | null {
  if (id === "run") return runVariants(lines);
  const named = FORMS_IN_TEXT[id]?.find(({ pattern }) => lines.some((line) => pattern.test(line)));
  if (named) return [named.variant];
  return EXERCISE_VARIANTS[id] ?? null;
}

/**
 * All forms of an exercise, for the list of all exercises: the usual forms, then the forms that
 * only the text of a workout picks. When the usual form has no label but other forms follow, it
 * is "Standard". `null`: the exercise has no animation.
 */
export function allVariantsOf(id: ExerciseId): ExerciseVariants | null {
  const usual: ExerciseVariants | undefined = id === "run" ? [FREE_RUN] : EXERCISE_VARIANTS[id];
  if (usual === undefined) return null;
  const formsInText = id === "run" ? LOADED_RUNS : (FORMS_IN_TEXT[id] ?? []);
  const extra = formsInText
    .map(({ variant }) => variant)
    .filter((variant) => !usual.some((item) => item.exercise === variant.exercise));
  if (extra.length === 0) return usual;
  const [first, ...rest] = usual;
  const labeled = first.label === null ? { ...first, label: "Standard" } : first;
  return [labeled, ...rest, ...extra];
}

const RUNS = new WeakMap<Exercise, Motion>();

/** The prepared loop of an exercise. It is built once. */
export function runOf(exercise: Exercise): Motion {
  const known = RUNS.get(exercise);
  if (known) return known;
  const run = motionOf(exercise);
  RUNS.set(exercise, run);
  return run;
}
