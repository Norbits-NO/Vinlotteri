// Draw logic for the wine lottery. No DOM, so it can be tested with node --test.
// State is a plain object that can be stored as JSON.
//
// Tickets are physical pins called «åre». Each åre holds five consecutive numbers:
// either …1–…5 or …6–…0 (e.g. 1121–1125 and 1126–1130). When one number is drawn,
// the whole åre is out, since all five numbers are on the same pin.

export const ARE_SIZE = 5;
export const MIN_NUMBER = 1;
export const MAX_NUMBER = 9999;
export const DEFAULT_MIN = 1001;
export const DEFAULT_MAX = 2000;

/** A random integer in [0, n) without modulo bias. */
export function randomIndex(n, fill = defaultFill) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError('n må vere eit heiltal frå 1 til 2^32');
  const limit = Math.floor(2 ** 32 / n) * n;
  const buf = new Uint32Array(1);
  do fill(buf); while (buf[0] >= limit);
  return buf[0] % n;
}

function defaultFill(buf) {
  globalThis.crypto.getRandomValues(buf);
}

/** The åre a number belongs to: { start, end }, e.g. 1816 → 1816–1820. */
export function areOf(n) {
  const start = Math.floor((n - 1) / ARE_SIZE) * ARE_SIZE + 1;
  return { start, end: start + ARE_SIZE - 1 };
}

export const areLabel = (n) => {
  const { start, end } = areOf(n);
  return `${start}–${end}`;
};

/** Returns an error message (Nynorsk, shown in the UI), or null if the settings are valid. */
export function validateSettings({ min, max }) {
  if (!Number.isInteger(min) || !Number.isInteger(max)) return 'Nummer må vere heile tal.';
  if (min < MIN_NUMBER || max > MAX_NUMBER) return `Nummer må vere mellom ${MIN_NUMBER} og ${MAX_NUMBER}.`;
  if (min >= max) return 'Høgaste nummer må vere større enn lågaste.';
  if (areOf(min).start !== min) return `Lågaste nummer må vere første nummer på ei åre, altså slutte på 1 eller 6 (til dømes ${areOf(min).start}).`;
  if (areOf(max).end !== max) return `Høgaste nummer må vere siste nummer på ei åre, altså slutte på 5 eller 0 (til dømes ${areOf(max).end}).`;
  return null;
}

export function createState({ min = DEFAULT_MIN, max = DEFAULT_MAX, unique = true } = {}) {
  const err = validateSettings({ min, max });
  if (err) throw new RangeError(err);
  return { min, max, unique, drawn: [] };
}

/** Drops draws outside the range and, without replacement, repeated draws from the same åre. */
function cleanDrawn(drawn, { min, max, unique }) {
  const ok = drawn.filter((n) => Number.isInteger(n) && n >= min && n <= max);
  if (!unique) return ok;
  const seen = new Set();
  return ok.filter((n) => {
    const a = areOf(n).start;
    if (seen.has(a)) return false;
    seen.add(a);
    return true;
  });
}

/** Turns stored data into a valid state, or returns the default state. */
export function restoreState(data) {
  try {
    const s = createState({ min: data.min, max: data.max, unique: data.unique !== false });
    s.drawn = cleanDrawn(Array.isArray(data.drawn) ? data.drawn : [], s);
    return s;
  } catch {
    return createState();
  }
}

/** Numbers that can still be drawn. Without replacement, the whole åre of a drawn number is out. */
export function pool(state) {
  const out = new Set(state.unique ? state.drawn.map((n) => areOf(n).start) : []);
  const left = [];
  for (let n = state.min; n <= state.max; n++) if (!out.has(areOf(n).start)) left.push(n);
  return left;
}

export const areCount = (state) => (state.max - state.min + 1) / ARE_SIZE;

export function canDraw(state) {
  return !state.unique || state.drawn.length < areCount(state);
}

/** Draws one number. Returns { state, number } without mutating the old state. */
export function draw(state, fill) {
  const left = pool(state);
  if (!left.length) throw new Error('Alle årene er trekte.');
  const number = left[randomIndex(left.length, fill)];
  return { state: { ...state, drawn: [...state.drawn, number] }, number };
}

export function undo(state) {
  return { ...state, drawn: state.drawn.slice(0, -1) };
}

export function reset(state) {
  return { ...state, drawn: [] };
}

/** Changes the number range. Draws outside the new range are removed. */
export function updateSettings(state, { min, max, unique }) {
  const err = validateSettings({ min, max });
  if (err) throw new RangeError(err);
  return { min, max, unique, drawn: cleanDrawn(state.drawn, { min, max, unique }) };
}

/** Number of digit boxes in the display. */
export function digitCount(state) {
  return Math.max(2, String(state.max).length);
}
