import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  randomIndex, areOf, areLabel, areCount, validateSettings, createState, restoreState, pool, canDraw, draw, undo, reset,
  updateSettings, digitCount,
} from '../js/lottery.js';

test('randomIndex stays within range', () => {
  for (let i = 0; i < 2000; i++) {
    const r = randomIndex(7);
    assert.ok(r >= 0 && r < 7);
  }
});

test('randomIndex rejects values that would cause bias', () => {
  // The first value is above the limit for n = 3 and must be rejected.
  const values = [2 ** 32 - 1, 5];
  const fill = (buf) => { buf[0] = values.shift(); };
  assert.equal(randomIndex(3, fill), 5 % 3);
  assert.equal(values.length, 0);
});

test('randomIndex is roughly uniform', () => {
  const counts = new Array(10).fill(0);
  const N = 50000;
  for (let i = 0; i < N; i++) counts[randomIndex(10)]++;
  for (const c of counts) assert.ok(Math.abs(c - N / 10) < N / 10 * 0.1, `skewed distribution: ${counts}`);
});

test('areOf: five numbers per åre, 1–5 and 6–0', () => {
  assert.deepEqual(areOf(1816), { start: 1816, end: 1820 });
  assert.deepEqual(areOf(1820), { start: 1816, end: 1820 });
  assert.deepEqual(areOf(1121), { start: 1121, end: 1125 });
  assert.deepEqual(areOf(1125), { start: 1121, end: 1125 });
  assert.deepEqual(areOf(1126), { start: 1126, end: 1130 });
  assert.deepEqual(areOf(1), { start: 1, end: 5 });
  assert.deepEqual(areOf(10), { start: 6, end: 10 });
  assert.equal(areLabel(1818), '1816–1820');
});

test('validateSettings requires whole åre ranges', () => {
  assert.equal(validateSettings({ min: 1, max: 100 }), null);
  assert.equal(validateSettings({ min: 1121, max: 1130 }), null);
  assert.equal(validateSettings({ min: 1126, max: 2000 }), null);
  assert.match(validateSettings({ min: 1122, max: 1130 }), /slutte på 1 eller 6.*1121/);
  assert.match(validateSettings({ min: 1121, max: 1128 }), /slutte på 5 eller 0.*1130/);
  assert.match(validateSettings({ min: 6, max: 5 }), /større/);
  assert.match(validateSettings({ min: 1.5, max: 5 }), /heile tal/);
  assert.match(validateSettings({ min: 0, max: 5 }), /mellom/);
  assert.match(validateSettings({ min: 1, max: 10000 }), /mellom/);
});

test('drawing a number removes its whole åre', () => {
  const s = { min: 1811, max: 1830, unique: true, drawn: [1816] };
  const left = pool(s);
  for (let n = 1816; n <= 1820; n++) assert.ok(!left.includes(n), `${n} should be out`);
  assert.ok(left.includes(1815) && left.includes(1821));
  assert.equal(left.length, 15);
});

test('without replacement each åre wins once', () => {
  let s = createState({ min: 1121, max: 1170 });
  assert.equal(areCount(s), 10);
  const ares = new Set();
  while (canDraw(s)) {
    const r = draw(s);
    const a = areOf(r.number).start;
    assert.ok(!ares.has(a), `åre ${a} drawn twice`);
    assert.ok(r.number >= 1121 && r.number <= 1170);
    ares.add(a);
    s = r.state;
  }
  assert.equal(ares.size, 10);
  assert.equal(pool(s).length, 0);
  assert.throws(() => draw(s), /Alle årene/);
});

test('with replacement the same åre can win again', () => {
  let s = createState({ min: 1, max: 10, unique: false });
  for (let i = 0; i < 12; i++) s = draw(s).state;
  assert.equal(s.drawn.length, 12);
  assert.equal(pool(s).length, 10);
  assert.ok(canDraw(s));
});

test('draw does not mutate the old state', () => {
  const s = createState();
  draw(s);
  assert.deepEqual(s.drawn, []);
});

test('undo returns the åre, reset clears', () => {
  let s = { min: 1, max: 20, unique: true, drawn: [3, 12] };
  s = undo(s);
  assert.deepEqual(s.drawn, [3]);
  assert.ok(pool(s).includes(12));
  assert.ok(!pool(s).includes(5));
  assert.deepEqual(reset(s).drawn, []);
  assert.deepEqual(undo(reset(s)).drawn, []);
});

test('updateSettings drops draws outside the new range', () => {
  const s = { min: 1, max: 100, unique: true, drawn: [5, 80, 30] };
  assert.deepEqual(updateSettings(s, { min: 1, max: 50, unique: true }).drawn, [5, 30]);
  assert.throws(() => updateSettings(s, { min: 10, max: 2, unique: true }));
});

test('restoreState tolerates corrupt data and duplicate åre draws', () => {
  assert.deepEqual(restoreState(null), createState());
  assert.deepEqual(restoreState({ min: 'x' }), createState());
  assert.deepEqual(restoreState({ min: 2, max: 10 }), createState());
  const r = restoreState({ min: 1, max: 20, unique: true, drawn: [3, 4, 99, 'a', 7] });
  assert.deepEqual(r.drawn, [3, 7]);
});

test('default is 1001–2000, i.e. 200 whole åre', () => {
  const s = createState();
  assert.equal(s.min, 1001);
  assert.equal(s.max, 2000);
  assert.equal(areCount(s), 200);
  assert.equal(pool(s).length, 1000);
});

test('digitCount', () => {
  assert.equal(digitCount(createState({ min: 1, max: 10 })), 2);
  assert.equal(digitCount(createState({ min: 1, max: 250 })), 3);
  assert.equal(digitCount(createState({ min: 1121, max: 2000 })), 4);
});
