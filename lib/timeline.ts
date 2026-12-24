import { shots } from './content';

/**
 * The story runs from 0 to 22. At a few points it pauses while something else
 * plays: the photo wall, the award, and any real screenshots that were added.
 * Those pauses are "holds". real() turns story time into scroll time.
 */
export type HoldKey = 'queue' | 'os' | 'moments' | 'momentsShot' | 'website' | 'award';

const SHOT = 1.1;
const list: { key: HoldKey; at: number; len: number }[] = [
  { key: 'queue', at: 8.62, len: shots.queue ? SHOT : 0 },
  { key: 'os', at: 10.58, len: shots.os ? SHOT : 0 },
  { key: 'moments', at: 10.6, len: 2.15 },
  { key: 'momentsShot', at: 10.601, len: shots.moments ? SHOT : 0 },
  { key: 'website', at: 12.95, len: shots.website ? SHOT : 0 },
  { key: 'award', at: 20.1, len: 1.5 },
];

let sum = 0;
export const holds = list.map((h) => {
  const start = h.at + sum;
  sum += h.len;
  return { ...h, start };
});

export const STORY_END = 22;
export const END = STORY_END + sum;
/** Viewport heights of scrolling for one unit of time. */
export const PACE = 0.8;

export const real = (story: number) => story + holds.reduce((a, h) => (h.at < story ? a + h.len : a), 0);
export const hold = (key: HoldKey) => holds.find((h) => h.key === key)!;

/** Scroll time to story time, plus how far each hold has played. */
export function clock(p: number) {
  let story = p;
  const at = {} as Record<HoldKey, number>;
  for (const h of holds) {
    at[h.key] = Math.min(h.len, Math.max(0, p - h.start));
    story -= at[h.key];
  }
  return { story, at };
}

/** Four moments for a piece of type: starts in, is in, starts out, is out. */
export const when = (...t: number[]) => t.map((x) => real(x).toFixed(3)).join(',');
export const during = (key: HoldKey, ...t: number[]) => t.map((x) => (hold(key).start + x).toFixed(3)).join(',');
