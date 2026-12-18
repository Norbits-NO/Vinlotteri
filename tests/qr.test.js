import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gfMul, rsRemainder, formatBits, versionBits, encodeQR, qrSvg, _internal } from '../js/qr.js';

test('GF(256) multiplication basics', () => {
  assert.equal(gfMul(0, 123), 0);
  assert.equal(gfMul(1, 123), 123);
  assert.equal(gfMul(2, 0x80), 0x1d); // overflow reduces by 0x11D
});

test('Reed–Solomon matches the standard "HELLO WORLD" 1-M example', () => {
  const data = [32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17];
  assert.deepEqual(rsRemainder(data, 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
});

test('format information matches the spec table for level M', () => {
  const expected = ['101010000010010', '101000100100101', '101111001111100', '101101101001011',
    '100010111111001', '100000011001110', '100111110010111', '100101010100000'];
  expected.forEach((bits, mask) => assert.equal(formatBits(mask).toString(2).padStart(15, '0'), bits));
});

test('version information matches the spec table', () => {
  assert.equal(versionBits(7).toString(2).padStart(18, '0'), '000111110010010100');
  assert.equal(versionBits(10).toString(2).padStart(18, '0'), '001010010011010011');
});

test('data padding alternates 0xEC 0x11', () => {
  const d = _internal.encodeData([...new TextEncoder().encode('A')], 1);
  assert.equal(d.length, 16);
  assert.deepEqual(d.slice(0, 3), [0x40, 0x14, 0x10]); // mode 0100, length 1, 'A' = 0x41, terminator
  assert.deepEqual(d.slice(3, 7), [0xec, 0x11, 0xec, 0x11]);
});

test('picks the smallest version that fits', () => {
  assert.equal(encodeQR('hei').version, 1);
  assert.equal(encodeQR('x'.repeat(14)).version, 1);
  assert.equal(encodeQR('x'.repeat(15)).version, 2);
  const long = encodeQR('https://example.com/' + 'a'.repeat(100));
  assert.equal(long.size, long.version * 4 + 17);
  assert.ok(long.version >= 7);
  assert.throws(() => encodeQR('x'.repeat(300)), /for lang/);
});

test('finder patterns and timing are in place', () => {
  const { modules: m, size } = encodeQR('https://example.com/vinlotteri');
  for (const [x0, y0] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    for (let i = 0; i < 7; i++) {
      assert.equal(m[y0][x0 + i], true);
      assert.equal(m[y0 + 6][x0 + i], true);
    }
    assert.equal(m[y0 + 1][x0 + 1], false);
    assert.equal(m[y0 + 3][x0 + 3], true);
  }
  for (let i = 8; i < size - 8; i++) assert.equal(m[6][i], i % 2 === 0);
  assert.equal(m[size - 8][8], true); // dark module
});

test('qrSvg returns an svg with a quiet zone', () => {
  const svg = qrSvg('hei');
  assert.match(svg, /^<svg/);
  assert.match(svg, /viewBox="0 0 29 29"/);
});
