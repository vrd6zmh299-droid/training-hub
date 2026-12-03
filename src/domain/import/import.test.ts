import { describe, expect, it } from 'vitest';
import { parseLift, parseLifts } from './lifts';
import { kindFromType, matchExercise, normaliseName, notionRowToDraft, parseNotionDate } from './notion';
import { parseCsv } from '../../lib/csv';
import { londonToIso } from '../../lib/time';
import { SEED_EXERCISES } from '../snc/library';

const lib = SEED_EXERCISES.map((e) => ({ id: e.id, name: e.name, aliases: e.aliases ?? [], archived: e.archived }));

describe('Lifts text parser', () => {
  it('reads a per-set weight list with "x5"', () => {
    expect(parseLift('Trap-bar DL: 60,80,100 kg x5').sets).toEqual([{ kg: 60, reps: 5 }, { kg: 80, reps: 5 }, { kg: 100, reps: 5 }]);
  });
  it('reads sets × reps @ one weight', () => {
    expect(parseLift('Squat 3x5 @ 70 kg').sets).toEqual(Array(3).fill({ kg: 70, reps: 5 }));
  });
  it('reads spaced "3 x 5 @ a,b,c kg RPE 7/8" and splits on ", Name:"', () => {
    const [a, b] = parseLifts('Deadlift: 3 x 5 @ 90,100,110 kg RPE 5/6, Bench press: 3 x 5 @ 55 kg RPE 8');
    expect(a).toMatchObject({ name: 'Deadlift', rpe: 5.5 });
    expect(a.sets[2]).toEqual({ kg: 110, reps: 5 });
    expect(b).toMatchObject({ name: 'Bench press', rpe: 8 });
    expect(b.sets).toHaveLength(3);
  });
  it('handles per side, timed holds, distance ranges, bodyweight and skipped', () => {
    const [split, hold, carry, pull, row, unknownKg] = parseLifts(
      'Split squat 3x8/side @ 10 kg | Plank 3x30s | Farmer carry 2x20-30 m @ 24 kg each hand | Pull-ups: 9 | Row skipped | Carry 3x40 m @ __',
    );
    expect(split).toMatchObject({ perSide: true, sets: Array(3).fill({ kg: 10, reps: 8 }) });
    expect(hold.sets).toEqual(Array(3).fill({ seconds: 30 }));
    expect(carry).toMatchObject({ perSide: true, note: '20–30 m', sets: Array(2).fill({ kg: 24, m: 20 }) });
    expect(pull.sets).toEqual([{ reps: 9 }]);
    expect(row).toMatchObject({ name: 'Row', skipped: true });
    expect(unknownKg.sets).toEqual(Array(3).fill({ m: 40 }));
  });
  it('accepts Notion\'s escaped pipes', () => {
    expect(parseLifts('Squat 3x5 @ 50 kg \\| OHP 3x5 @ 30 kg').map((l) => l.name)).toEqual(['Squat', 'OHP']);
  });
});

describe('Exercise name matching', () => {
  it.each([
    ['Trap-bar DL', 'trap_bar_deadlift'], ['Trap-bar deadlift', 'trap_bar_deadlift'], ['Squat', 'back_squat'],
    ['Front Squat', 'front_squat'], ['Bench', 'bench_press'], ['OHP', 'overhead_press'], ['Pull-ups', 'pullup'],
    ['RDL', 'romanian_deadlift'], ['1-arm row', 'db_row'], ['Single-arm row', 'db_row'], ['Split squat', 'split_squat'],
    ['Farmer carry', 'farmers_carry'], ['Pallof', 'pallof_press'], ['Neck isos', 'neck_iso'], ['Copenhagen plank', 'copenhagen_plank'],
    ['Ab wheel', 'ab_wheel'],
  ])('%s → %s', (name, id) => expect(matchExercise(name, lib)).toBe(id));
  it('returns nothing for an unknown exercise', () => expect(matchExercise('Zercher carry', lib)).toBeUndefined());
  it('normalises plurals and shorthand', () => expect(normaliseName("Farmer's carries")).toBe(normaliseName('farmer carry')));
});

describe('Notion rows', () => {
  it.each([
    ['October 26, 2026', '2026-10-26', undefined], ['26 October 2026', '2026-10-26', undefined], ['26/10/2026', '2026-10-26', undefined],
    ['2026/10/26', '2026-10-26', undefined], ['2026-10-26', '2026-10-26', undefined],
    ['November 30, 2026 4:00 PM', '2026-11-30', '16:00'], ['30/11/2026 16:00 → 30/11/2026 17:00', '2026-11-30', '16:00'],
  ])('date %s', (s, date, time) => expect(parseNotionDate(s)).toEqual({ date, time }));

  it('maps types to session kinds', () => {
    expect(kindFromType('No-gi', false)).toEqual({ kind: 'bjj_technique', discipline: 'nogi' });
    expect(kindFromType('Muay Thai', false).kind).toBe('muay_thai');
    expect(kindFromType('Weights', true).kind).toBe('strength');
    expect(kindFromType('', true).kind).toBe('strength');
  });

  it('builds a draft with notes, time from the title, and a stable id', () => {
    const d = notionRowToDraft({
      Session: 'No-gi 18:30 (Club)', Type: 'No-gi', Date: 'March 3, 2026', 'Duration (min)': '60', RPE: '6',
      Taught: 'Half guard', Worked: 'Underhooks', 'Stuck in': 'Side control', Niggles: 'None', Phase: 'Light', 'Block week': '1',
    })!;
    expect(d).toMatchObject({ id: 'notion-2026-03-03-no-gi-18-30-club', date: '2026-03-03', time: '18:30', kind: 'bjj_technique', durationMin: 60, rpe: 6 });
    expect(d.notes).toContain('Taught: Half guard');
    expect(d.notes).not.toContain('Niggles');
  });

  it('skips rows with no date', () => expect(notionRowToDraft({ Session: 'Draft', Date: '' })).toBeNull());
});

describe('CSV and time helpers', () => {
  it('parses quotes, commas and newlines inside fields, and the BOM', () => {
    const rows = parseCsv('﻿Session,Lifts\r\n"Weights 1","Squat: 50,60 kg x5 | ""Bench"""\r\n"Two","line1\nline2"\r\n');
    expect(rows).toEqual([{ Session: 'Weights 1', Lifts: 'Squat: 50,60 kg x5 | "Bench"' }, { Session: 'Two', Lifts: 'line1\nline2' }]);
  });
  it('converts London wall-clock time to UTC in both GMT and BST', () => {
    expect(londonToIso('2026-11-30', '16:00')).toBe('2026-11-30T16:00:00.000Z');
    expect(londonToIso('2026-07-01', '16:00')).toBe('2026-07-01T15:00:00.000Z');
  });
});
