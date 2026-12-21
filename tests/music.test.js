import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, melodyLength, midiHz, buildEvents } from '../js/music.js';
import { TICO_TICO, FANFARE } from '../js/tunes.js';

test('midiHz tunes A4 to 440 Hz', () => {
  assert.equal(midiHz(69), 440);
  assert.ok(Math.abs(midiHz(60) - 261.63) < 0.01);
});

test('parse reads notes, octaves and accidentals', () => {
  assert.deepEqual(parse('A^GA').map((n) => n.m), [69, 68, 69]);
  assert.deepEqual(parse('d e').map((n) => n.m), [74, 76]);
  assert.deepEqual(parse('_E =F ^c').map((n) => n.m), [63, 65, 73]);
});

test('parse treats B as B flat unless marked', () => {
  assert.deepEqual(parse('B =B ^B').map((n) => n.m), [70, 71, 72]);
});

test('parse reads lengths, rests and ties', () => {
  assert.deepEqual(parse('A2 z F4').map((n) => [n.m, n.len]), [[69, 2], [null, 1], [65, 4]]);
  assert.deepEqual(parse('d- dA').map((n) => [n.m, n.len]), [[74, 2], [69, 1]]);
  assert.equal(melodyLength('BA2d- dA^GA'), 8);
});

test('the melody fills the loop exactly', () => {
  const total = TICO_TICO.melody.reduce((sum, part) => sum + melodyLength(TICO_TICO.pickup) + melodyLength(part), 0);
  assert.equal(total, TICO_TICO.loop);
  assert.equal(TICO_TICO.bars.length * 8, TICO_TICO.loop);
});

test('every bar has a known chord', () => {
  for (const c of TICO_TICO.bars) assert.ok(TICO_TICO.chords[c], c);
});

test('buildEvents gives a sorted timeline inside the loop', () => {
  const ev = buildEvents(TICO_TICO);
  assert.ok(ev.length > 0);
  for (let i = 1; i < ev.length; i++) assert.ok(ev[i].at >= ev[i - 1].at);
  for (const e of ev) assert.ok(e.at >= 0 && e.at < TICO_TICO.loop);
  assert.ok(ev.some((e) => e.kind === 'mel') && ev.some((e) => e.kind === 'bass'));
});

test('the fanfare parses', () => {
  assert.ok(parse(FANFARE.melody).some((n) => n.m != null));
});
