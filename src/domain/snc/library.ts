/**
 * The seeded exercise library (BUILD_PROMPT §4.1). Ids are stable slugs so
 * plans and diagrams can refer to them. Oscar can edit any of these in the
 * app; seeding only adds exercises that are missing and never overwrites
 * his edits.
 *
 * Load steps: barbell lower body 2.5 kg, upper-body presses 1.25 kg (micro
 * plates), kettlebells 4 kg (the usual jump between bells).
 */
import type { BodyHalf, Equipment, Exercise, Measure, MovementPattern, PhysicalTestKey } from '../../types';

export type SeedExercise = Omit<Exercise, 'id' | 'createdAt' | 'updatedAt' | 'schemaVersion' | 'aliases' | 'setting' | 'loadStepKg'> & {
  id: string;
  aliases?: string[];
  setting?: ('gym' | 'home')[];
  loadStepKg?: number;
};

function ex(
  id: string, name: string, measure: Measure, pattern: MovementPattern, bodyHalf: BodyHalf,
  equipment: Equipment[], cues: string[], extra: Partial<SeedExercise> = {},
): SeedExercise {
  return { id, name, measure, pattern, bodyHalf, equipment, cues, diagramId: id, seeded: true, ...extra };
}

const GYM: ('gym' | 'home')[] = ['gym'];
const HOME: ('gym' | 'home')[] = ['home', 'gym'];

export const SEED_EXERCISES: SeedExercise[] = [
  // --- Main lifts: squat, hinge, press, pull -----------------------------------
  ex('back_squat', 'Back squat', 'load_reps', 'squat', 'lower', ['barbell'],
    ['Brace before you descend', 'Knees track over toes', 'Hips and chest rise together', 'Drive up fast'],
    { aliases: ['squat'], setting: GYM, loadStepKg: 2.5 }),
  ex('front_squat', 'Front squat', 'load_reps', 'squat', 'lower', ['barbell'],
    ['Elbows high', 'Sit straight down', 'Stay tall through the upper back'],
    { setting: GYM, loadStepKg: 2.5 }),
  ex('deadlift', 'Deadlift', 'load_reps', 'hinge', 'lower', ['barbell'],
    ['Bar over mid-foot', 'Pull the slack out first', 'Push the floor away', 'Lock out with glutes, not lower back'],
    { setting: GYM, loadStepKg: 2.5 }),
  ex('trap_bar_deadlift', 'Trap bar deadlift', 'load_reps', 'hinge', 'lower', ['barbell'],
    ['Stand in the centre', 'Chest up, hips back', 'Drive through the whole foot', 'Stand tall, don\'t lean back'],
    { aliases: ['hex bar deadlift'], setting: GYM, loadStepKg: 2.5 }),
  ex('romanian_deadlift', 'Romanian deadlift', 'load_reps', 'hinge', 'lower', ['barbell'],
    ['Soft knees', 'Push hips back', 'Bar slides down the thighs', 'Stop when hamstrings are tight'],
    { aliases: ['RDL'], setting: GYM, loadStepKg: 2.5 }),
  ex('bench_press', 'Bench press', 'load_reps', 'horizontal_push', 'upper', ['barbell'],
    ['Shoulder blades back and down', 'Feet planted', 'Touch low chest', 'Press up and back'],
    { aliases: ['bench'], setting: GYM, loadStepKg: 1.25 }),
  ex('overhead_press', 'Overhead press', 'load_reps', 'vertical_push', 'upper', ['barbell'],
    ['Squeeze glutes', 'Bar close to the face', 'Head through at the top'],
    { aliases: ['OHP', 'military press'], setting: GYM, loadStepKg: 1.25 }),
  ex('barbell_row', 'Barbell row', 'load_reps', 'horizontal_pull', 'upper', ['barbell'],
    ['Hinge to about 45°', 'Pull to the lower ribs', 'Elbows back, not out', 'No jerking'],
    { setting: GYM, loadStepKg: 1.25 }),
  ex('pullup', 'Pull-up', 'bodyweight_plus', 'vertical_pull', 'upper', ['pullup_bar'],
    ['Start from a dead hang', 'Pull elbows to the ribs', 'Chin over the bar', 'Control the way down'],
    { aliases: ['weighted pull-up'], setting: HOME, loadStepKg: 1.25 }),
  ex('chinup', 'Chin-up', 'bodyweight_plus', 'vertical_pull', 'upper', ['pullup_bar'],
    ['Palms facing you', 'Full hang at the bottom', 'Chest to the bar'],
    { setting: HOME, loadStepKg: 1.25 }),
  ex('split_squat', 'Split squat', 'load_reps', 'squat', 'lower', ['dumbbell'],
    ['Long stance, back knee to the floor', 'Front shin near vertical', 'Drive through the front heel', 'Reps are per side'],
    { aliases: ['Bulgarian split squat', 'BSS'], setting: HOME, loadStepKg: 2 }),
  ex('db_row', 'Single-arm row', 'load_reps', 'horizontal_pull', 'upper', ['dumbbell'],
    ['Hand and knee on the bench', 'Flat back', 'Elbow to the hip', 'Reps are per side'],
    { aliases: ['1-arm row', 'dumbbell row', 'row'], setting: HOME, loadStepKg: 2 }),
  ex('dip', 'Dip', 'bodyweight_plus', 'vertical_push', 'upper', ['parallettes'],
    ['Shoulders down', 'Lean slightly forward', 'Elbows to 90°'],
    { setting: HOME, loadStepKg: 1.25 }),

  // --- Grip -------------------------------------------------------------------
  ex('gi_hang', 'Gi hang', 'time', 'grip', 'upper', ['gi', 'pullup_bar'],
    ['Gi over the bar, grip the lapels', 'Shoulders engaged, not shrugged', 'Hold until grip fails'],
    { setting: HOME, loadStepKg: 0, valueStep: 5 }),
  ex('towel_pullup', 'Towel pull-up', 'bodyweight_plus', 'grip', 'upper', ['towel', 'pullup_bar'],
    ['Two towels over the bar', 'Crush the towels', 'Full range'],
    { setting: HOME, loadStepKg: 1.25 }),
  ex('dead_hang', 'Dead hang', 'time', 'grip', 'upper', ['pullup_bar'],
    ['Overhand grip', 'Active shoulders', 'Breathe'],
    { setting: HOME, loadStepKg: 0, valueStep: 5 }),
  ex('farmers_carry', "Farmer's carry", 'load_distance', 'carry', 'full', ['dumbbell'],
    ['Stand tall', 'Short quick steps', 'Crush the handles', 'Don\'t let them swing'],
    { setting: GYM, loadStepKg: 2.5, valueStep: 5 }),
  ex('farmers_hold', "Farmer's hold", 'load_time', 'grip', 'full', ['dumbbell', 'kettlebell'],
    ['Stand still and tall', 'Shoulders packed', 'Hold until grip fails'],
    { setting: HOME, loadStepKg: 2.5, valueStep: 5 }),
  ex('kb_suitcase_carry', 'Suitcase carry', 'load_distance', 'carry', 'full', ['kettlebell'],
    ['One bell, one side', 'Don\'t lean', 'Brace the obliques'],
    { setting: HOME, loadStepKg: 4, valueStep: 5 }),

  // --- Jumps ------------------------------------------------------------------
  ex('broad_jump', 'Broad jump', 'distance', 'jump', 'lower', ['floor'],
    ['Big arm swing', 'Explode forward', 'Stick the landing'],
    { setting: HOME, loadStepKg: 0, valueStep: 5, distanceUnit: 'cm' }),
  ex('box_jump', 'Box jump', 'height', 'jump', 'lower', ['box'],
    ['Quick dip', 'Drive the arms', 'Land softly, step down'],
    { setting: GYM, loadStepKg: 0, valueStep: 5 }),
  ex('countermovement_jump', 'Countermovement jump', 'height', 'jump', 'lower', ['floor'],
    ['Hands on hips', 'Fast dip, jump straight up', 'Land where you took off'],
    { aliases: ['CMJ'], setting: HOME, loadStepKg: 0, valueStep: 1 }),

  // --- Core and bodyweight ----------------------------------------------------
  ex('pushup', 'Push-up', 'reps_only', 'horizontal_push', 'upper', ['floor'],
    ['Body in a straight line', 'Elbows at about 45°', 'Chest to the floor'],
    { setting: HOME, loadStepKg: 0 }),
  ex('situp', 'Sit-up', 'reps_only', 'core', 'full', ['mats'],
    ['Feet anchored', 'Curl up, don\'t yank the neck', 'Control the way down'],
    { setting: HOME, loadStepKg: 0 }),
  ex('plank', 'Plank', 'time', 'core', 'full', ['floor'],
    ['Elbows under shoulders', 'Squeeze glutes', 'Ribs down'],
    { setting: HOME, loadStepKg: 0, valueStep: 5 }),
  ex('pallof_press', 'Pallof press', 'reps_only', 'core', 'full', ['band', 'machine'],
    ['Side-on to the anchor', 'Press straight out', 'Don\'t let the torso rotate', 'Reps are per side'],
    { setting: HOME, loadStepKg: 0 }),
  ex('neck_iso', 'Neck isometrics', 'time', 'core', 'upper', ['floor'],
    ['Hand on the head, push into it', 'Head stays still', 'Front, back and both sides'],
    { aliases: ['neck isos'], setting: HOME, loadStepKg: 0, valueStep: 5 }),
  ex('copenhagen_plank', 'Copenhagen plank', 'time', 'core', 'lower', ['floor'],
    ['Top leg on a bench', 'Hips high, body straight', 'Time is per side'],
    { setting: HOME, loadStepKg: 0, valueStep: 5 }),
  ex('ab_wheel', 'Ab wheel', 'reps_only', 'core', 'full', ['floor'],
    ['Ribs down, glutes squeezed', 'Roll out only as far as you can hold a flat back', 'Pull back with the abs'],
    { aliases: ['ab rollout'], setting: HOME, loadStepKg: 0 }),
  ex('hanging_knee_raise', 'Hanging knee raise', 'reps_only', 'core', 'full', ['pullup_bar'],
    ['No swinging', 'Curl the pelvis up', 'Lower slowly'],
    { setting: HOME, loadStepKg: 0 }),

  // --- Kettlebell and parallette home work ------------------------------------
  ex('kb_swing', 'Kettlebell swing', 'load_reps', 'hinge', 'lower', ['kettlebell'],
    ['Hike the bell back', 'Snap the hips', 'Bell floats to chest height', 'Arms are just ropes'],
    { setting: HOME, loadStepKg: 4 }),
  ex('goblet_squat', 'Goblet squat', 'load_reps', 'squat', 'lower', ['kettlebell'],
    ['Bell at the chest', 'Elbows inside the knees', 'Sit down between the heels'],
    { setting: HOME, loadStepKg: 4 }),
  ex('kb_press', 'Kettlebell press', 'load_reps', 'vertical_push', 'upper', ['kettlebell'],
    ['Start in the rack', 'Squeeze the glutes', 'Press and punch the ceiling'],
    { setting: HOME, loadStepKg: 4 }),
  ex('kb_row', 'Kettlebell row', 'load_reps', 'horizontal_pull', 'upper', ['kettlebell'],
    ['Flat back', 'Elbow to the hip', 'Pause at the top'],
    { setting: HOME, loadStepKg: 4 }),
  ex('turkish_getup', 'Turkish get-up', 'load_reps', 'core', 'full', ['kettlebell'],
    ['Eyes on the bell', 'Arm locked out', 'Slow and deliberate', 'Reverse the steps to lie down'],
    { aliases: ['TGU'], setting: HOME, loadStepKg: 4 }),
  ex('parallette_pushup', 'Parallette push-up', 'reps_only', 'horizontal_push', 'upper', ['parallettes'],
    ['Deep stretch at the bottom', 'Body in one line', 'Lock out at the top'],
    { setting: HOME, loadStepKg: 0 }),
  ex('l_sit', 'L-sit', 'time', 'core', 'full', ['parallettes'],
    ['Push the floor away', 'Legs straight and together', 'Shoulders down'],
    { setting: HOME, loadStepKg: 0, valueStep: 5 }),

  // --- Mat drills -------------------------------------------------------------
  ex('shrimping', 'Shrimping', 'reps_only', 'mat_drill', 'full', ['mats'],
    ['Bridge onto the shoulder', 'Push hips away', 'Frame with the hands', 'One rep = one shrimp'],
    { setting: HOME, loadStepKg: 0 }),
  ex('technical_standup', 'Technical stand-up', 'reps_only', 'mat_drill', 'full', ['mats'],
    ['Post hand and opposite foot', 'Lift the hips', 'Sweep the leg back', 'Hand up to guard'],
    { setting: HOME, loadStepKg: 0 }),
  ex('bridge_roll', 'Bridge and roll', 'reps_only', 'mat_drill', 'full', ['mats'],
    ['Feet close to the hips', 'Bridge over the shoulder', 'Trap the arm first'],
    { aliases: ['upa', 'trap and roll'], setting: HOME, loadStepKg: 0 }),
  ex('granby_roll', 'Granby roll', 'reps_only', 'mat_drill', 'full', ['mats'],
    ['Look away from the roll', 'Roll across the shoulders, not the neck', 'Finish facing your partner'],
    { setting: HOME, loadStepKg: 0 }),

  // --- Conditioning -----------------------------------------------------------
  ex('mas_intervals', 'MAS intervals', 'intervals', 'conditioning', 'full', ['bike', 'rower', 'treadmill'],
    ['45 s at 100% MAS, 45 s at 75%', '3–4 sets', '3–5 min easy between sets'],
    { setting: HOME, loadStepKg: 0 }),
  ex('bjj_intervals', 'BJJ-specific intervals', 'intervals', 'conditioning', 'full', ['bike', 'rower', 'mats'],
    ['~117–170 s work, ~20 s rest', '3–5 s all-out surges inside each round', 'Match the pace of a hard roll'],
    { setting: HOME, loadStepKg: 0 }),
  ex('sled_push', 'Sled push', 'load_distance', 'conditioning', 'lower', ['sled'],
    ['Arms locked, body low', 'Drive through the balls of the feet', 'Short powerful steps'],
    { setting: GYM, loadStepKg: 5, valueStep: 5 }),

  // --- Physical tests (spec §8.1) ---------------------------------------------
  ...([
    ['test_gi_grip', 'Test: gi grip endurance', 'time', 'grip', 'upper', ['gi', 'pullup_bar'], 'gi_grip_endurance',
      ['Gi over the bar, arms bent at 90°', 'Hold as long as possible', 'Stop when the chin drops below the hands'], 5],
    ['test_gi_chinups', 'Test: gi chin-ups', 'reps_only', 'grip', 'upper', ['gi', 'pullup_bar'], 'gi_chinups',
      ['Grip the gi lapels over the bar', 'Full hang to chin over', 'Max reps, no kipping'], 1],
    ['test_cmj', 'Test: countermovement jump', 'height', 'jump', 'lower', ['floor'], 'cmj',
      ['Hands on hips', 'Best of 3 attempts', 'Measure with a jump app or mat'], 1],
    ['test_bench_3rm', 'Test: bench press 3RM', 'load_reps', 'horizontal_push', 'upper', ['barbell'], 'bench_3rm',
      ['Warm up in 4–5 jumps', 'Use a spotter', 'Log the heaviest clean set of 3'], 2.5],
    ['test_squat_3rm', 'Test: squat 3RM', 'load_reps', 'squat', 'lower', ['barbell'], 'squat_3rm',
      ['Warm up in 4–5 jumps', 'Use safety bars', 'Log the heaviest clean set of 3'], 2.5],
    ['test_deadlift_3rm', 'Test: deadlift 3RM', 'load_reps', 'hinge', 'lower', ['barbell'], 'deadlift_3rm',
      ['Warm up in 4–5 jumps', 'No hitching', 'Log the heaviest clean set of 3'], 2.5],
  ] as [string, string, Measure, MovementPattern, BodyHalf, Equipment[], PhysicalTestKey, string[], number][]).map(
    ([id, name, measure, pattern, half, eq, testKey, cues, step]) =>
      ex(id, name, measure, pattern, half, eq, cues, {
        isTest: true, testKey, setting: measure === 'load_reps' ? GYM : HOME,
        loadStepKg: measure === 'load_reps' ? step : 0, valueStep: measure === 'load_reps' ? undefined : step,
      }),
  ),
];

/** Fills in the defaults a seed entry may leave out. */
export function seedToExercise(s: SeedExercise, now: string, schemaVersion: number): Exercise {
  return {
    aliases: [], setting: ['gym'], loadStepKg: 2.5,
    ...s,
    createdAt: now, updatedAt: now, schemaVersion,
  };
}
