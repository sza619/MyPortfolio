import { quotes } from './content';

/**
 * The story runs from 0 to 22. At a few points it pauses while something else
 * plays: the photo wall, a request running through Zzeeh OS, its results, and the award.
 * Those pauses are "holds". real() turns story time into scroll time.
 */
export type HoldKey = 'moments' | 'build' | 'proof' | 'third' | 'award';

const list: { key: HoldKey; at: number; len: number }[] = [
  { key: 'moments', at: 10.6, len: 2.15 },
  { key: 'build', at: 11.84, len: 1 },
  { key: 'proof', at: 12.64, len: 1.2 },
  { key: 'third', at: 20.1, len: quotes.length > 2 ? 1.75 : 0 }, // opens when a third testimonial is added
  { key: 'award', at: 20.1, len: 1.5 },
];

/** The queue gets more scrolling than the rest, so each change can be followed. It comes before every hold. */
const SLOW = { from: 6.85, to: 8.66, by: 1.6 };
const EXTRA = (SLOW.to - SLOW.from) * (SLOW.by - 1);

let sum = EXTRA;
export const holds = list.map((h) => {
  const start = h.at + sum;
  sum += h.len;
  return { ...h, start };
});

export const STORY_END = 22;
export const END = STORY_END + sum;
/** Viewport heights of scrolling for one unit of time. */
export const PACE = 0.8;

export const real = (story: number) => story + (Math.min(SLOW.to, Math.max(SLOW.from, story)) - SLOW.from) * (SLOW.by - 1) + holds.reduce((a, h) => (h.at < story ? a + h.len : a), 0);
export const hold = (key: HoldKey) => holds.find((h) => h.key === key)!;

/** Scroll time to story time, plus how far each hold has played. */
export function clock(p: number) {
  let story = p - Math.min(EXTRA, Math.max(0, p - SLOW.from) * (1 - 1 / SLOW.by));
  const at = {} as Record<HoldKey, number>;
  for (const h of holds) {
    at[h.key] = Math.min(h.len, Math.max(0, p - h.start));
    story -= at[h.key];
  }
  // during a hold the story stands exactly on its mark, with no rounding left over
  const on = holds.find((h) => h.len && p >= h.start && p <= h.start + h.len);
  return { story: on ? on.at : story, at };
}

/** Four moments for a piece of type: starts in, is in, starts out, is out. */
export const when = (...t: number[]) => t.map((x) => real(x).toFixed(3)).join(',');
export const during = (key: HoldKey, ...t: number[]) => t.map((x) => (hold(key).start + x).toFixed(3)).join(',');

/** Where the menu lands, in scroll time. */
export const stops = { work: real(7.05), experience: real(14.15) };
