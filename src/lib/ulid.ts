/**
 * Minimal ULID generator (https://github.com/ulid/spec).
 *
 * A ULID is 26 characters: 10 for the time in milliseconds, 16 random.
 * Because the time comes first, sorting ids sorts records by creation time.
 * Written here rather than added as a dependency because it's 30 lines.
 */
const ENCODING = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32

function randomChars(count: number): string {
  const bytes = new Uint8Array(count);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < count; i++) out += ENCODING[bytes[i] % 32];
  return out;
}

function encodeTime(ms: number): string {
  let out = '';
  for (let i = 0; i < 10; i++) {
    out = ENCODING[ms % 32] + out;
    ms = Math.floor(ms / 32);
  }
  return out;
}

let lastTime = -1;
let lastRandom = '';

/** Returns a new ULID. Ids made in the same millisecond still sort in order. */
export function ulid(now: number = Date.now()): string {
  if (now === lastTime) {
    lastRandom = incrementBase32(lastRandom);
  } else {
    lastTime = now;
    lastRandom = randomChars(16);
  }
  return encodeTime(now) + lastRandom;
}

function incrementBase32(s: string): string {
  const chars = s.split('');
  for (let i = chars.length - 1; i >= 0; i--) {
    const idx = ENCODING.indexOf(chars[i]);
    if (idx < 31) {
      chars[i] = ENCODING[idx + 1];
      return chars.join('');
    }
    chars[i] = ENCODING[0];
  }
  return chars.join('');
}

/** The creation time encoded in a ULID, in ms since 1970. */
export function ulidTime(id: string): number {
  let ms = 0;
  for (const c of id.slice(0, 10)) ms = ms * 32 + ENCODING.indexOf(c);
  return ms;
}
