// Tunes for the background music, as text in ABC style.
//
// Notes: A–G = one octave from middle C, a–g = one octave up. "B" is B flat (the piece is in D minor).
// ^ = sharp, _ = flat, = = natural. A number after the note is its length in eighths (default 1).
// "-" ties to the next note of the same pitch, z is a rest.

/**
 * Our own chiptune version of the main theme of «Tico-Tico no Fubá» (Zequinha de Abreu, 1917),
 * supplied by the user. Played in a loop without a gap.
 */
export const TICO_TICO = {
  eighth: 0.14, // length of an eighth note in seconds
  loop: 128, // eighths per round (16 bars of 2/4)
  pickup: 'A^GA',
  // The A part twice; the second time it ends home on D.
  melody: [
    'BA2d- dA^GA BA2^c- cA^GA BA=ge ^cAGE F4 zd^c=c Bd2g- gfdB Ad2f- ffed eE^G=B dfed ^c4 z',
    'BA2d- dA^GA BA2^c- cA^GA BA=ge ^cAGE F4 zd^c=c Bd2g- gfdB Ad2f- ffed eA^ce agfe d4 z',
  ],
  bars: ['Dm', 'A7', 'A7', 'Dm', 'Gm', 'Dm', 'E7', 'A7', 'Dm', 'A7', 'A7', 'Dm', 'Gm', 'Dm', 'A7', 'Dm'],
  // Bass root (MIDI) and the chord tones on top.
  chords: { Dm: [50, [62, 65, 69]], A7: [45, [61, 64, 67]], Gm: [43, [62, 67, 70]], E7: [40, [62, 64, 68]] },
};

/** Short "pip pip" fanfare when the winning number lands (D major arpeggio). */
export const FANFARE = { eighth: 0.09, melody: 'd z d z ^f a4' };
