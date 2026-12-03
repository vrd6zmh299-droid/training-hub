import { describe, expect, it } from 'vitest';
import { kindFamily } from './session';

describe('kindFamily', () => {
  it('groups kinds so S&C and BJJ are never treated as duplicates of each other', () => {
    expect(kindFamily('strength')).toBe('snc');
    expect(kindFamily('bjj_sparring')).toBe('bjj');
    expect(kindFamily('competition')).toBe('bjj');
    expect(kindFamily('muay_thai')).toBe('striking');
    expect(kindFamily('cardio')).toBe('endurance');
  });
});
