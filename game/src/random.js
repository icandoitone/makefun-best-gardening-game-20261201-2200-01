// A tiny seeded random generator (mulberry32) so a screenshot scene and a
// ?seed=N game always play out the same way, while an unseeded game still feels
// fresh. The world takes one of these at creation and never calls Math.random.
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, max) from the seeded generator. */
export function randomInt(random, max) {
  return Math.floor(random() * max);
}

/** Pick one entry of `items` with the seeded generator. */
export function randomPick(random, items) {
  return items[randomInt(random, items.length)];
}
