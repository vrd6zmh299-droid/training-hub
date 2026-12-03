import type { BodyRegion } from '../types';

/**
 * Regions for the niggle/injury picker. Spec §8.4 requires left and right
 * knee, left and right shoulder, ribcage, lower back, neck, elbow and
 * ankle; the most common ones come first.
 */
export const REGION_LABELS: [BodyRegion, string][] = [
  ['knee_left', 'Left knee'], ['knee_right', 'Right knee'],
  ['shoulder_left', 'Left shoulder'], ['shoulder_right', 'Right shoulder'],
  ['ribcage', 'Ribcage'], ['lower_back', 'Lower back'], ['neck', 'Neck'],
  ['elbow', 'Elbow'], ['ankle', 'Ankle'], ['wrist', 'Wrist'], ['hand_fingers', 'Hand/fingers'],
  ['hip', 'Hip'], ['groin', 'Groin'], ['hamstring', 'Hamstring'], ['upper_back', 'Upper back'],
  ['other', 'Other'],
];

/** Regions that need a left/right choice (the knee and shoulder have it built in). */
export const SIDED: BodyRegion[] = ['elbow', 'ankle', 'wrist', 'hand_fingers', 'hip', 'hamstring', 'groin'];

export function regionLabel(r: BodyRegion): string {
  return REGION_LABELS.find(([k]) => k === r)?.[1] ?? r;
}
