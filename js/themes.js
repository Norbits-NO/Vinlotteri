// Visual themes. UI colours live in CSS under [data-tema="…"]; this module holds what the
// canvas needs: background painter, ball palette, confetti colours and the celebration recipe.
// Painters get s = { W, H, cx, cy, R, floorY } and must fill the whole canvas.

/** Deterministic pseudo-random numbers so backgrounds look the same on every repaint. */
function seeded(seed) {
  let x = seed >>> 0 || 1;
  return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function vfill(g, y0, y1, W, stops) {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach((c, i) => gr.addColorStop(i / (stops.length - 1), c));
  g.fillStyle = gr;
  g.fillRect(0, y0, W, y1 - y0);
}

function glow(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}

function vignette(g, s, strength = 0.85, warm = 'rgba(255,190,120,.18)') {
  const { W, H, cx, cy, R } = s;
  const v = g.createRadialGradient(cx, cy * 0.8, R * 0.3, cx, cy, Math.max(W, H) * 0.75);
  v.addColorStop(0, warm);
  v.addColorStop(0.55, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${strength})`);
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}

/** Points along a sagging line across the top, like a garland. */
function garland(W, y0, sag, step) {
  const pts = [];
  for (let x = -step; x <= W + step; x += step) {
    const u = (2 * x) / W - 1;
    pts.push([x, y0 + sag * (1 - u * u)]);
  }
  return pts;
}

function wire(g, pts, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

// ---------- Vinkjellar (default) ----------

function paintCellar(g, s) {
  const { W, H, floorY } = s;
  vfill(g, 0, H, W, ['#2b0d14', '#120407']);
  const size = Math.max(28, Math.min(64, W / 16));
  const foils = ['#7a1022', '#c9a24a', '#2e2a26', '#5c0d1c', '#d8cfc0'];
  let k = 1;
  for (let y = size * 0.55, row = 0; y < floorY; y += size * 0.88, row++) {
    for (let x = (row % 2) * size * 0.5; x < W + size; x += size) {
      k = (k * 7 + 3) % 23;
      g.fillStyle = '#0c0305';
      g.beginPath(); g.arc(x, y, size * 0.43, 0, 7); g.fill();
      const glass = g.createRadialGradient(x - size * 0.1, y - size * 0.1, 1, x, y, size * 0.36);
      glass.addColorStop(0, '#2a4a36');
      glass.addColorStop(1, '#0d1a12');
      g.fillStyle = glass;
      g.beginPath(); g.arc(x, y, size * 0.35, 0, 7); g.fill();
      g.fillStyle = foils[k % foils.length];
      g.beginPath(); g.arc(x, y, size * 0.13, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.13)';
      g.lineWidth = 1.5;
      g.beginPath(); g.arc(x, y, size * 0.3, 3.6, 4.6); g.stroke();
    }
  }
  vignette(g, s, 0.9);
  vfill(g, floorY, H, W, ['#6b3a1f', '#241006']);
  g.fillStyle = 'rgba(255,220,170,.28)';
  g.fillRect(0, floorY, W, 2);
}

// ---------- Jul ----------

function tree(g, x, base, h) {
  const w = h * 0.62;
  g.fillStyle = '#4a2a14';
  g.fillRect(x - h * 0.05, base - h * 0.12, h * 0.1, h * 0.12);
  for (let i = 0; i < 3; i++) {
    const top = base - h * (0.98 - i * 0.22);
    const bot = base - h * (0.5 - i * 0.18);
    const half = w * (0.3 + i * 0.13);
    g.fillStyle = i % 2 ? '#1d5c34' : '#17492a';
    g.beginPath(); g.moveTo(x, top); g.lineTo(x + half, bot); g.lineTo(x - half, bot); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.beginPath(); g.moveTo(x, top); g.lineTo(x - half, bot); g.lineTo(x - half * 0.6, bot); g.closePath(); g.fill();
  }
  const rnd = seeded(Math.round(x));
  const baubles = ['#d42a2a', '#e9c46a', '#f4f1ea', '#3a7bd5'];
  for (let i = 0; i < 9; i++) {
    const t = 0.2 + rnd() * 0.75;
    const yy = base - h * (0.95 - t * 0.85);
    const spread = w * 0.55 * t;
    g.fillStyle = baubles[i % baubles.length];
    g.beginPath(); g.arc(x + (rnd() - 0.5) * spread, yy, Math.max(2, h * 0.028), 0, 7); g.fill();
  }
  star(g, x, base - h * 0.98, h * 0.07, '#f5d76e');
}

function star(g, x, y, r, color) {
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function paintChristmas(g, s) {
  const { W, H, cx, R, floorY } = s;
  vfill(g, 0, H, W, ['#123524', '#071a10']);
  // Faint wallpaper stars.
  const rnd = seeded(7);
  for (let i = 0; i < 60; i++) star(g, rnd() * W, rnd() * floorY, 2 + rnd() * 3, 'rgba(255,240,200,.12)');
  // Fairy lights.
  const bulbs = ['#ff4d4d', '#ffd24d', '#5cd65c', '#5ca8ff'];
  for (let row = 0; row < 2; row++) {
    const pts = garland(W, 10 + row * 34, 46 + row * 24, 34);
    wire(g, pts, '#0a120c', 2);
    pts.forEach(([x, y], i) => {
      const c = bulbs[(i + row) % bulbs.length];
      glow(g, x, y + 6, 18, c + '66');
      g.fillStyle = c;
      g.beginPath(); g.ellipse(x, y + 6, 4, 6, 0, 0, 7); g.fill();
    });
  }
  vignette(g, s, 0.75, 'rgba(255,210,140,.16)');
  const th = Math.min(R * 1.25, floorY * 0.7);
  tree(g, cx - R * 1.55, floorY + 2, th);
  tree(g, cx + R * 1.55, floorY + 2, th * 0.9);
  // Snowy floor with soft drifts.
  vfill(g, floorY, H, W, ['#eef4fb', '#b9c9dc']);
  g.fillStyle = '#f7fbff';
  for (let i = 0; i < 6; i++) {
    g.beginPath(); g.ellipse((i + 0.3) * W / 5, floorY + 4, W / 7, 10, 0, Math.PI, 0); g.fill();
  }
}

// ---------- Halloween ----------

function bat(g, x, y, s) {
  g.fillStyle = '#0a0610';
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x - s * 0.5, y - s * 0.5, x - s * 1.2, y - s * 0.2);
  g.quadraticCurveTo(x - s * 0.9, y, x - s * 0.8, y + s * 0.25);
  g.quadraticCurveTo(x - s * 0.5, y + s * 0.05, x - s * 0.3, y + s * 0.3);
  g.quadraticCurveTo(x - s * 0.15, y + s * 0.1, x, y + s * 0.3);
  g.quadraticCurveTo(x + s * 0.15, y + s * 0.1, x + s * 0.3, y + s * 0.3);
  g.quadraticCurveTo(x + s * 0.5, y + s * 0.05, x + s * 0.8, y + s * 0.25);
  g.quadraticCurveTo(x + s * 0.9, y, x + s * 1.2, y - s * 0.2);
  g.quadraticCurveTo(x + s * 0.5, y - s * 0.5, x, y);
  g.fill();
}

function pumpkin(g, x, base, r) {
  const y = base - r * 0.8;
  glow(g, x, y, r * 2.4, 'rgba(255,140,30,.25)');
  for (const [dx, w, c] of [[-0.45, 0.6, '#d9620f'], [0.45, 0.6, '#d9620f'], [0, 0.62, '#f07a1a']]) {
    g.fillStyle = c;
    g.beginPath(); g.ellipse(x + dx * r, y, r * w, r * 0.82, 0, 0, 7); g.fill();
  }
  g.fillStyle = '#3d5a1e';
  g.fillRect(x - r * 0.08, y - r * 1.05, r * 0.16, r * 0.3);
  // Carved face with candle light.
  g.fillStyle = '#ffd34d';
  const eye = (ex) => { g.beginPath(); g.moveTo(x + ex - r * 0.15, y - r * 0.05); g.lineTo(x + ex + r * 0.15, y - r * 0.05); g.lineTo(x + ex, y - r * 0.32); g.closePath(); g.fill(); };
  eye(-r * 0.28); eye(r * 0.28);
  g.beginPath();
  g.moveTo(x - r * 0.42, y + r * 0.18);
  for (let i = 0; i <= 6; i++) g.lineTo(x - r * 0.42 + (i * r * 0.84) / 6, y + r * (i % 2 ? 0.28 : 0.42));
  g.lineTo(x + r * 0.42, y + r * 0.18);
  g.quadraticCurveTo(x, y + r * 0.3, x - r * 0.42, y + r * 0.18);
  g.fill();
}

function paintHalloween(g, s) {
  const { W, H, cx, R, floorY } = s;
  vfill(g, 0, H, W, ['#241040', '#0b0614']);
  const rnd = seeded(31);
  g.fillStyle = 'rgba(255,255,255,.7)';
  for (let i = 0; i < 90; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * floorY * 0.8, rnd() * 1.4 + 0.3, 0, 7); g.fill(); }
  const mr = Math.max(28, Math.min(W, H) * 0.09);
  const mx = Math.min(W - mr * 1.6, cx + R * 1.6), my = mr * 1.9;
  glow(g, mx, my, mr * 3, 'rgba(255,240,200,.35)');
  g.fillStyle = '#f6edd2';
  g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
  g.fillStyle = 'rgba(180,165,130,.35)';
  for (const [dx, dy, rr] of [[-0.3, -0.2, 0.18], [0.25, 0.15, 0.22], [-0.1, 0.4, 0.12]]) {
    g.beginPath(); g.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, 7); g.fill();
  }
  bat(g, mx - mr * 1.8, my + mr * 0.2, mr * 0.45);
  bat(g, mx - mr * 0.6, my + mr * 1.6, mr * 0.32);
  bat(g, Math.max(mr, cx - R * 1.7), my * 0.9, mr * 0.38);
  // Hill with tombstones.
  g.fillStyle = '#160b22';
  g.beginPath(); g.moveTo(0, floorY);
  g.quadraticCurveTo(W * 0.25, floorY - R * 0.5, W * 0.5, floorY - R * 0.15);
  g.quadraticCurveTo(W * 0.75, floorY - R * 0.45, W, floorY - R * 0.1);
  g.lineTo(W, floorY); g.closePath(); g.fill();
  g.fillStyle = '#2a1a3c';
  for (const fx of [0.12, 0.2, 0.84, 0.92]) {
    const tx = W * fx, tw = Math.max(14, R * 0.12), thh = tw * 1.4;
    g.beginPath(); g.roundRect(tx - tw / 2, floorY - thh - R * 0.08, tw, thh + R * 0.1, [tw / 2, tw / 2, 0, 0]); g.fill();
  }
  vignette(g, s, 0.6, 'rgba(255,140,40,.1)');
  vfill(g, floorY, H, W, ['#24142e', '#0c0612']);
  pumpkin(g, cx - R * 1.3, floorY + 4, Math.max(16, R * 0.2));
  pumpkin(g, cx + R * 1.35, floorY + 4, Math.max(13, R * 0.16));
  pumpkin(g, cx + R * 1.65, floorY + 4, Math.max(10, R * 0.11));
}

// ---------- Sommarferie ----------

function cloud(g, x, y, s) {
  g.fillStyle = 'rgba(255,255,255,.92)';
  for (const [dx, dy, r] of [[0, 0, 0.5], [0.45, 0.1, 0.38], [-0.45, 0.12, 0.35], [0.15, -0.25, 0.4]]) {
    g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill();
  }
}

function parasol(g, x, base, h) {
  g.strokeStyle = '#7a5a3a'; g.lineWidth = Math.max(3, h * 0.03);
  g.beginPath(); g.moveTo(x, base); g.lineTo(x + h * 0.08, base - h); g.stroke();
  const tx = x + h * 0.08, ty = base - h, r = h * 0.55;
  for (let i = 0; i < 6; i++) {
    g.fillStyle = i % 2 ? '#ffffff' : '#ff5a4e';
    g.beginPath(); g.moveTo(tx, ty);
    g.arc(tx, ty + r * 0.35, r, Math.PI + (i * Math.PI) / 6, Math.PI + ((i + 1) * Math.PI) / 6);
    g.closePath(); g.fill();
  }
}

function paintSummer(g, s) {
  const { W, H, cx, R, floorY } = s;
  const horizon = floorY - Math.max(30, floorY * 0.2);
  vfill(g, 0, horizon, W, ['#3aa7e6', '#a9e0fb']);
  const sr = Math.max(26, Math.min(W, H) * 0.08);
  const sx = Math.max(sr * 1.8, cx - R * 1.7), sy = sr * 1.8;
  glow(g, sx, sy, sr * 3.2, 'rgba(255,240,150,.6)');
  g.strokeStyle = 'rgba(255,214,70,.8)'; g.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    g.beginPath(); g.moveTo(sx + Math.cos(a) * sr * 1.25, sy + Math.sin(a) * sr * 1.25);
    g.lineTo(sx + Math.cos(a) * sr * 1.7, sy + Math.sin(a) * sr * 1.7); g.stroke();
  }
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.arc(sx, sy, sr, 0, 7); g.fill();
  cloud(g, W * 0.72, H * 0.12, Math.max(30, R * 0.35));
  cloud(g, W * 0.9, H * 0.26, Math.max(22, R * 0.25));
  cloud(g, W * 0.3, H * 0.3, Math.max(18, R * 0.2));
  vfill(g, horizon, floorY, W, ['#1a78b8', '#4cb2e0']);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2;
  const rnd = seeded(5);
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = horizon + 6 + rnd() * (floorY - horizon - 10), w = 10 + rnd() * 22;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 4, x + w, y); g.stroke();
  }
  vfill(g, floorY, H, W, ['#f6dca6', '#dcb46c']);
  g.fillStyle = 'rgba(255,255,255,.7)';
  g.fillRect(0, floorY, W, 3);
  parasol(g, cx + R * 1.45, floorY + 6, Math.min(R * 1.1, floorY * 0.55));
}

// ---------- Påske ----------

function egg(g, x, base, r, c1, c2) {
  const y = base - r * 1.2;
  g.fillStyle = c1;
  g.beginPath(); g.ellipse(x, y, r, r * 1.3, 0, 0, 7); g.fill();
  g.save();
  g.beginPath(); g.ellipse(x, y, r, r * 1.3, 0, 0, 7); g.clip();
  g.strokeStyle = c2; g.lineWidth = r * 0.22;
  g.beginPath();
  for (let i = 0; i <= 8; i++) g.lineTo(x - r + (i * r) / 4, y + (i % 2 ? -r * 0.15 : r * 0.15));
  g.stroke();
  g.fillStyle = c2;
  for (const dx of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(x + dx * r, y - r * 0.65, r * 0.12, 0, 7); g.fill(); }
  g.restore();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.5, r * 0.18, r * 0.35, -0.4, 0, 7); g.fill();
}

function chick(g, x, base, r) {
  g.fillStyle = '#ffd93b';
  g.beginPath(); g.arc(x, base - r, r, 0, 7); g.fill();
  g.beginPath(); g.arc(x + r * 0.55, base - r * 1.9, r * 0.6, 0, 7); g.fill();
  g.fillStyle = '#f28c28';
  g.beginPath(); g.moveTo(x + r * 1.1, base - r * 1.95); g.lineTo(x + r * 1.45, base - r * 1.8); g.lineTo(x + r * 1.1, base - r * 1.7); g.fill();
  g.fillStyle = '#2b1a0a';
  g.beginPath(); g.arc(x + r * 0.75, base - r * 2.05, r * 0.08, 0, 7); g.fill();
  g.fillStyle = '#f5c400';
  g.beginPath(); g.ellipse(x - r * 0.2, base - r, r * 0.5, r * 0.3, -0.5, 0, 7); g.fill();
}

/** Påskeris: birch twigs in a vase with coloured feathers. */
function twigs(g, x, base, h, flip) {
  g.fillStyle = '#e9e3d2';
  g.beginPath(); g.roundRect(x - h * 0.09, base - h * 0.22, h * 0.18, h * 0.22, 6); g.fill();
  const rnd = seeded(Math.round(x) + 3);
  const feathers = ['#ff5fa2', '#ffd23f', '#3ec1ff', '#8be04e', '#b77cff', '#ff8a3d'];
  g.strokeStyle = '#5a3b22'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 1.1;
    const len = h * (0.6 + rnd() * 0.4);
    const ex = x + Math.cos(a) * len * (flip ? -1 : 1), ey = base - h * 0.2 + Math.sin(a) * len;
    g.beginPath(); g.moveTo(x, base - h * 0.2); g.lineTo(ex, ey); g.stroke();
    for (let j = 0; j < 2; j++) {
      const t = 0.5 + j * 0.35;
      g.fillStyle = feathers[(i * 2 + j) % feathers.length];
      g.beginPath();
      g.ellipse(x + (ex - x) * t, base - h * 0.2 + (ey - base + h * 0.2) * t, h * 0.05, h * 0.02, a + 1, 0, 7);
      g.fill();
    }
  }
}

function paintEaster(g, s) {
  const { W, H, cx, R, floorY } = s;
  vfill(g, 0, floorY, W, ['#fff7d1', '#ffe48a']);
  const rnd = seeded(11);
  g.fillStyle = 'rgba(255,255,255,.5)';
  for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * floorY, 2 + rnd() * 4, 0, 7); g.fill(); }
  const th = Math.min(R * 1.3, floorY * 0.75);
  twigs(g, cx - R * 1.55, floorY + 2, th, false);
  twigs(g, cx + R * 1.55, floorY + 2, th * 0.9, true);
  vignette(g, s, 0.2, 'rgba(255,255,255,.2)');
  vfill(g, floorY, H, W, ['#8ccf5c', '#4f9a3a']);
  g.strokeStyle = '#6fb64a'; g.lineWidth = 2;
  for (let x = 4; x < W; x += 9) {
    g.beginPath(); g.moveTo(x, floorY + 4); g.lineTo(x + 3, floorY - 6 - (x % 5)); g.stroke();
  }
  const er = Math.max(9, R * 0.1);
  egg(g, cx - R * 1.15, floorY + 8, er, '#ff8fc0', '#ffffff');
  egg(g, cx - R * 0.95, floorY + 10, er * 0.85, '#7fd3ff', '#ffd23f');
  egg(g, cx + R * 1.05, floorY + 8, er, '#b98cff', '#ffffff');
  chick(g, cx + R * 1.35, floorY + 6, er * 0.9);
}

// ---------- 17. mai ----------

/** Norwegian flag, 22:16 with the Nordic cross. */
function flag(g, x, y, w, wave = 0) {
  const h = (w * 16) / 22, u = w / 22;
  g.save();
  g.translate(x, y);
  g.transform(1, wave, 0, 1, 0, 0);
  g.fillStyle = '#ba0c2f'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffffff'; g.fillRect(6 * u, 0, 4 * u, h); g.fillRect(0, 6 * u, w, 4 * u);
  g.fillStyle = '#00205b'; g.fillRect(7 * u, 0, 2 * u, h); g.fillRect(0, 7 * u, w, 2 * u);
  g.restore();
}

function paintMay17(g, s) {
  const { W, H, cx, R, floorY } = s;
  vfill(g, 0, floorY, W, ['#7fcbff', '#e2f4ff']);
  cloud(g, W * 0.18, H * 0.3, Math.max(20, R * 0.22));
  cloud(g, W * 0.82, H * 0.34, Math.max(24, R * 0.26));
  // Bunting in the flag colours.
  const colors = ['#ba0c2f', '#ffffff', '#00205b'];
  for (let row = 0; row < 2; row++) {
    const pts = garland(W, 6 + row * 30, 40 + row * 26, 30);
    wire(g, pts, '#2b2b2b', 1.5);
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      g.fillStyle = colors[(i + row) % 3];
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo((x1 + x2) / 2, (y1 + y2) / 2 + 20); g.closePath(); g.fill();
    }
  }
  // Flags on poles.
  const ph = Math.min(R * 1.5, floorY * 0.8);
  for (const [px, fw] of [[cx - R * 1.6, R * 0.45], [cx + R * 1.6, R * 0.4]]) {
    g.fillStyle = '#d9d9d9'; g.fillRect(px - 2, floorY - ph, 4, ph);
    g.fillStyle = '#e9c46a'; g.beginPath(); g.arc(px, floorY - ph, 5, 0, 7); g.fill();
    flag(g, px + 2, floorY - ph + 4, Math.max(36, fw), 0.06);
  }
  vfill(g, floorY, H, W, ['#7ccf6a', '#3f8f3a']);
  g.fillStyle = 'rgba(255,255,255,.4)';
  g.fillRect(0, floorY, W, 2);
}

export const THEMES = {
  vinkjellar: {
    name: 'Vinkjellar',
    greeting: '',
    swatch: ['#2b0d14', '#e9c46a', '#c8102e'],
    balls: ['#c8102e', '#1f6fb2', '#e0a31a', '#2a9d6f', '#7b3fa0', '#e4572e', '#0f8b8d', '#d94f8a', '#3d5a80', '#8c5a2b'],
    confetti: ['#e9c46a', '#f5dc94', '#c99a3c', '#9e1b32', '#c8102e', '#fbf6ee', '#2a4a36'],
    celebration: 'champagne',
    paint: paintCellar,
  },
  jul: {
    name: 'Jul',
    greeting: 'God jul',
    swatch: ['#123524', '#d42a2a', '#e9c46a'],
    balls: ['#d42a2a', '#1d7a3e', '#e9c46a', '#f4f1ea', '#9e1b32', '#2e9a5a', '#c99a3c', '#3a7bd5'],
    confetti: ['#d42a2a', '#1d7a3e', '#e9c46a', '#ffffff', '#f5dc94'],
    celebration: 'winter',
    ambient: 'snow',
    paint: paintChristmas,
  },
  halloween: {
    name: 'Halloween',
    greeting: 'Knask eller knep',
    swatch: ['#241040', '#ff8a1f', '#7bc043'],
    balls: ['#ff7a1a', '#5b2a86', '#7bc043', '#1c1c1c', '#e94f0f', '#8a4fc9', '#f0c419'],
    confetti: ['#ff8a1f', '#7bc043', '#8a4fc9', '#f0c419', '#1c1c1c'],
    celebration: 'spooky',
    paint: paintHalloween,
  },
  sommarferie: {
    name: 'Sommarferie',
    greeting: 'God sommar',
    swatch: ['#3aa7e6', '#ffd23f', '#ff5a4e'],
    balls: ['#ff5a4e', '#ffd23f', '#1a9be0', '#2bc48a', '#ff8fc0', '#ff9f1c', '#00b8b8', '#7a5cff'],
    confetti: ['#ff5a4e', '#ffd23f', '#1a9be0', '#2bc48a', '#ffffff', '#ff8fc0'],
    celebration: 'beach',
    paint: paintSummer,
  },
  paske: {
    name: 'Påske',
    greeting: 'God påske',
    swatch: ['#ffe48a', '#8ccf5c', '#ff8fc0'],
    balls: ['#ffd23f', '#8ccf5c', '#ff8fc0', '#7fd3ff', '#b98cff', '#ff9f5a', '#5ccfa8'],
    confetti: ['#ffd23f', '#8ccf5c', '#ff8fc0', '#7fd3ff', '#b98cff', '#ffffff'],
    celebration: 'easter',
    paint: paintEaster,
  },
  mai17: {
    name: '17. mai',
    greeting: 'Hipp hurra',
    swatch: ['#ba0c2f', '#ffffff', '#00205b'],
    balls: ['#ba0c2f', '#00205b', '#f4f4f4', '#d8243f', '#1d3f8f'],
    confetti: ['#ba0c2f', '#ffffff', '#00205b', '#e9c46a'],
    celebration: 'national',
    paint: paintMay17,
  },
};

export const THEME_ORDER = ['vinkjellar', 'jul', 'halloween', 'sommarferie', 'paske', 'mai17'];
export const DEFAULT_THEME = 'vinkjellar';
export const getTheme = (id) => THEMES[id] || THEMES[DEFAULT_THEME];
export { flag as drawFlag, star as drawStar };
