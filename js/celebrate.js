// Win celebration drawn on a full-window overlay canvas. Each theme has its own recipe
// (champagne, winter, spooky, beach, easter, national) built from a small set of particle kinds.
// Purely visual; pointer events pass through. Skipped entirely under reduced motion.

import { drawFlag, drawStar } from './themes.js';

const MAX_MS = 7500;

let canvas = null;
let ctx = null;
let parts = [];
let running = false;
let last = 0;
let started = 0;
let floorY = 0;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];

function ensureCanvas() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  ctx = canvas.getContext('2d');
}

function size() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  floorY = innerHeight * 0.96;
}

const scale = () => Math.min(1.4, Math.max(0.7, innerWidth / 1000));

function add(kind, x, y, o = {}) {
  parts.push({ kind, x, y, vx: 0, vy: 0, rot: rand(0, 6.28), vr: rand(-6, 6), age: 0, delay: 0, life: rand(3.5, 5), phase: rand(0, 6.28), s: scale(), ...o });
}

/** Particles thrown upward in a fan from (x, y). */
function fan(kind, n, x, y, { spread = 1.5, power = 1100, ...o } = {}) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const v = power * scale() * rand(0.55, 1.15);
    add(kind, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...o, color: o.colors ? pick(o.colors) : o.color });
  }
}

/** Particles that fall in from above the top edge. */
function rain(kind, n, o = {}) {
  for (let i = 0; i < n; i++) {
    add(kind, rand(0, innerWidth), rand(-innerHeight * 0.2, -10), { vx: rand(-20, 20), vy: rand(40, 110), ...o, color: o.colors ? pick(o.colors) : o.color });
  }
}

// ---------- Recipes per theme ----------

const RECIPES = {
  champagne(origins, colors) {
    for (const o of origins) {
      fan('paper', 70, o.x, o.y, { colors });
      fan('cork', 4, o.x, o.y, { power: 1300, spread: 0.9 });
    }
    const t = origins[origins.length - 1];
    for (let i = 0; i < 70; i++) {
      add('bubble', t.x + rand(-40, 40), t.y + rand(-10, 20), { vy: rand(-160, -60), size: rand(3, 9), life: rand(1.6, 3.4), delay: rand(0, 1.2) });
    }
    rain('paper', 40, { colors });
  },

  winter(origins, colors) {
    for (const o of origins) {
      fan('paper', 45, o.x, o.y, { colors });
      fan('star', 10, o.x, o.y, { power: 900 });
      fan('streamer', 6, o.x, o.y, { colors, power: 1000 });
    }
    rain('snowflake', 70, { life: rand(5, 7) });
  },

  spooky(origins, colors) {
    const t = origins[origins.length - 1];
    for (let i = 0; i < 16; i++) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      add('bat', t.x, t.y, { vx: dir * rand(120, 380), vy: rand(-420, -180), size: rand(14, 26), delay: rand(0, 0.8), life: 4 });
    }
    for (const o of origins) {
      fan('paper', 45, o.x, o.y, { colors });
      fan('candy', 8, o.x, o.y, { power: 1000 });
    }
    for (let i = 0; i < 6; i++) {
      add('ghost', rand(innerWidth * 0.1, innerWidth * 0.9), innerHeight + 40, { vy: rand(-110, -60), size: rand(26, 40), delay: rand(0.2, 1.4), life: 6 });
    }
  },

  beach(origins, colors) {
    for (const o of origins) {
      fan('paper', 45, o.x, o.y, { colors });
      fan('beachball', 3, o.x, o.y, { power: 1000, spread: 1.6, size: rand(16, 26), life: 5.5 });
    }
    rain('flower', 36, { colors: ['#ff5a7a', '#ff8a3d', '#ffd23f', '#ff9fd0', '#ffffff'] });
    const t = origins[origins.length - 1];
    fan('drop', 40, t.x, t.y, { power: 700, spread: 2.2, life: 1.6 });
  },

  easter(origins, colors) {
    for (const o of origins) {
      fan('paper', 40, o.x, o.y, { colors });
      fan('egg', 4, o.x, o.y, { power: 1000, spread: 1.4, colors: ['#ff8fc0', '#7fd3ff', '#b98cff', '#ffd23f', '#8ccf5c'], life: 5.5 });
    }
    rain('feather', 45, { colors: ['#ff5fa2', '#ffd23f', '#3ec1ff', '#8be04e', '#b77cff', '#ff8a3d'], life: 7 });
  },

  national(origins, colors) {
    for (let i = 0; i < 5; i++) {
      // Launch speed so the rocket bursts 60–85 % up the screen. It bursts when vy reaches -140,
      // so v² = 140² + 2 g h with g = 490 px/s².
      const h = innerHeight * rand(0.6, 0.85);
      add('rocket', innerWidth * rand(0.12, 0.88), innerHeight + 10, { vy: -Math.sqrt(140 ** 2 + 2 * 490 * h), vx: rand(-40, 40), delay: i * 0.45 + rand(0, 0.2), colors, life: 4 });
    }
    for (const o of origins) {
      fan('paper', 40, o.x, o.y, { colors });
      fan('flag', 6, o.x, o.y, { power: 1000, size: rand(22, 32) });
      fan('streamer', 5, o.x, o.y, { colors, power: 1000 });
    }
  },
};

// ---------- Update ----------

function update(p, dt) {
  const g = 1400;
  switch (p.kind) {
    case 'paper':
    case 'star':
    case 'flower':
      p.vy += g * 0.35 * dt;
      p.vx *= 0.965; p.vy = Math.min(p.vy * 0.965, 240);
      p.x += (p.vx + Math.sin(p.age * 8 + p.phase) * 40) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      break;
    case 'streamer':
      p.trail = p.trail || [];
      p.trail.push([p.x, p.y]);
      if (p.trail.length > 18) p.trail.shift();
      p.vy += g * 0.25 * dt;
      p.vx *= 0.97; p.vy = Math.min(p.vy * 0.97, 160);
      p.x += (p.vx + Math.sin(p.age * 7 + p.phase) * 90) * dt;
      p.y += p.vy * dt;
      break;
    case 'cork':
    case 'candy':
      p.vy += g * dt;
      p.vx *= 0.995;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      break;
    case 'bubble':
      p.x += Math.sin(p.age * 5 + p.phase) * 30 * dt;
      p.y += p.vy * dt;
      p.size += dt * 1.5;
      break;
    case 'snowflake':
      p.x += (p.vx + Math.sin(p.age * 1.5 + p.phase) * 30) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * 0.15 * dt;
      p.size = p.size || rand(6, 14);
      break;
    case 'bat':
      p.vy -= 40 * dt; // they climb
      p.x += (p.vx + Math.sin(p.age * 6 + p.phase) * 60) * dt;
      p.y += p.vy * dt;
      break;
    case 'ghost':
      p.x += Math.sin(p.age * 2 + p.phase) * 40 * dt;
      p.y += p.vy * dt;
      break;
    case 'beachball':
    case 'egg':
      p.size ||= rand(13, 18);
      p.vy += g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 0.995;
      if (p.y > floorY - p.size) {
        p.y = floorY - p.size;
        p.vy = -Math.abs(p.vy) * 0.62;
        p.vx *= 0.9;
      }
      if (p.x < p.size || p.x > innerWidth - p.size) p.vx = -p.vx;
      p.rot += (p.vx / Math.max(8, p.size)) * dt;
      break;
    case 'drop':
      p.vy += g * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      break;
    case 'feather':
      p.vy = Math.min(p.vy + 40 * dt, 110);
      p.x += Math.sin(p.age * 2.2 + p.phase) * 90 * dt;
      p.y += p.vy * dt;
      p.rot = Math.sin(p.age * 2.2 + p.phase) * 0.9 + 0.4;
      break;
    case 'flag':
      p.vy += g * 0.3 * dt;
      p.vx *= 0.96; p.vy = Math.min(p.vy * 0.97, 170);
      p.x += (p.vx + Math.sin(p.age * 3 + p.phase) * 50) * dt;
      p.y += p.vy * dt;
      p.rot = Math.sin(p.age * 3 + p.phase) * 0.5;
      break;
    case 'rocket':
      p.vy += g * 0.35 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vy > -140) {
        p.dead = true;
        const n = 70;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + rand(-0.05, 0.05);
          const v = rand(140, 360) * scale();
          add('spark', p.x, p.y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, color: pick(p.colors), life: rand(1.1, 1.8) });
        }
      }
      break;
    case 'spark':
      p.vy += 220 * dt;
      p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx * dt; p.y += p.vy * dt;
      break;
  }
}

// ---------- Draw ----------

function bat(size, flap) {
  ctx.fillStyle = '#0a0610';
  const w = size, k = Math.sin(flap) * 0.6;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.14, w * 0.22, 0, 0, 7);
  ctx.fill();
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.05);
    ctx.quadraticCurveTo(dir * w * 0.5, -w * (0.45 + k * 0.4), dir * w, -w * k * 0.5);
    ctx.quadraticCurveTo(dir * w * 0.7, w * 0.05, dir * w * 0.55, w * 0.12);
    ctx.quadraticCurveTo(dir * w * 0.35, 0, dir * w * 0.12, w * 0.12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#ffcf3f';
  ctx.fillRect(-w * 0.07, -w * 0.08, w * 0.04, w * 0.04);
  ctx.fillRect(w * 0.03, -w * 0.08, w * 0.04, w * 0.04);
}

function ghost(size) {
  const w = size;
  ctx.fillStyle = 'rgba(245,240,255,.88)';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.5, Math.PI, 0);
  ctx.lineTo(w * 0.5, w * 0.7);
  for (let i = 0; i <= 4; i++) ctx.lineTo(w * 0.5 - (i * w) / 4, w * (i % 2 ? 0.55 : 0.7));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a0b2e';
  ctx.beginPath(); ctx.ellipse(-w * 0.17, -w * 0.05, w * 0.07, w * 0.1, 0, 0, 7); ctx.ellipse(w * 0.17, -w * 0.05, w * 0.07, w * 0.1, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, w * 0.2, w * 0.08, w * 0.11, 0, 0, 7); ctx.fill();
}

function snowflake(size) {
  ctx.strokeStyle = 'rgba(255,255,255,.95)';
  ctx.lineWidth = Math.max(1.2, size * 0.12);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -size);
    ctx.moveTo(0, -size * 0.55); ctx.lineTo(-size * 0.25, -size * 0.8);
    ctx.moveTo(0, -size * 0.55); ctx.lineTo(size * 0.25, -size * 0.8);
    ctx.stroke();
  }
}

function flower(size, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < 5; i++) {
    ctx.rotate((Math.PI * 2) / 5);
    ctx.beginPath(); ctx.ellipse(0, -size * 0.45, size * 0.3, size * 0.45, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffe066';
  ctx.beginPath(); ctx.arc(0, 0, size * 0.2, 0, 7); ctx.fill();
}

function feather(size, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.28, size, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(0, size * 1.2); ctx.lineTo(0, -size * 0.9); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.12)';
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(0, i * size * 0.22); ctx.lineTo(size * 0.26, i * size * 0.22 - size * 0.1); ctx.stroke();
  }
}

function beachball(size) {
  const cols = ['#ff5a4e', '#ffffff', '#1a9be0', '#ffffff', '#ffd23f', '#ffffff'];
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, size, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, size * 0.18, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(-size * 0.35, -size * 0.4, size * 0.25, size * 0.14, -0.6, 0, 7); ctx.fill();
}

function egg(size, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.78, size, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.fillRect(-size * 0.78, -size * 0.12, size * 1.56, size * 0.22);
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath(); ctx.ellipse(-size * 0.3, -size * 0.45, size * 0.14, size * 0.26, -0.4, 0, 7); ctx.fill();
}

function candy(size, c) {
  ctx.fillStyle = c;
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.55, size * 0.38, 0, 0, 7); ctx.fill();
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * size * 0.45, 0); ctx.lineTo(d * size, -size * 0.35); ctx.lineTo(d * size, size * 0.35); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.fillRect(-size * 0.1, -size * 0.38, size * 0.2, size * 0.76);
}

function draw(p, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(p.x, p.y);
  const s = p.s;
  switch (p.kind) {
    case 'paper': {
      ctx.rotate(p.rot);
      ctx.scale(Math.cos(p.age * 8 + p.phase), 1);
      ctx.fillStyle = p.color;
      const w = (p.w ||= rand(6, 13)) * s, h = (p.h ||= rand(10, 20)) * s;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      break;
    }
    case 'star':
      ctx.rotate(p.rot);
      drawStar(ctx, 0, 0, 10 * s * (0.7 + 0.35 * Math.sin(p.age * 12 + p.phase)), '#f5d76e');
      break;
    case 'streamer': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      (p.trail || []).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      break;
    }
    case 'cork':
      ctx.rotate(p.rot);
      ctx.fillStyle = '#c89b62';
      ctx.beginPath(); ctx.ellipse(0, 0, 7 * s, 10 * s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#a77a45';
      ctx.fillRect(-7 * s, -1.5 * s, 14 * s, 3 * s);
      break;
    case 'bubble':
      ctx.strokeStyle = 'rgba(255,236,170,.9)';
      ctx.fillStyle = 'rgba(255,226,150,.18)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath(); ctx.arc(-p.size * 0.35, -p.size * 0.35, p.size * 0.22, 0, 7); ctx.fill();
      break;
    case 'snowflake':
      ctx.rotate(p.rot);
      snowflake(p.size * s);
      break;
    case 'bat':
      bat(p.size * s, p.age * 22 + p.phase);
      break;
    case 'ghost':
      ctx.globalAlpha = alpha * Math.min(1, p.age * 2);
      ghost(p.size * s);
      break;
    case 'candy':
      ctx.rotate(p.rot);
      candy(11 * s, (p.cc ||= pick(['#ff8a1f', '#8a4fc9', '#7bc043', '#f0c419'])));
      break;
    case 'beachball':
      ctx.rotate(p.rot);
      beachball(p.size * s);
      break;
    case 'egg':
      ctx.rotate(p.rot * 0.3);
      egg(p.size * s, p.color);
      break;
    case 'flower':
      ctx.rotate(p.rot);
      flower(9 * s, p.color);
      break;
    case 'drop':
      ctx.rotate(Math.atan2(p.vy, p.vx) - Math.PI / 2);
      ctx.fillStyle = 'rgba(120,200,255,.85)';
      ctx.beginPath(); ctx.moveTo(0, -6 * s); ctx.quadraticCurveTo(4 * s, 2 * s, 0, 4 * s); ctx.quadraticCurveTo(-4 * s, 2 * s, 0, -6 * s); ctx.fill();
      break;
    case 'feather':
      ctx.rotate(p.rot);
      feather(12 * s, p.color);
      break;
    case 'flag':
      ctx.rotate(p.rot);
      ctx.transform(1, Math.sin(p.age * 9 + p.phase) * 0.18, 0, 1, 0, 0);
      drawFlag(ctx, -(p.size * s) / 2, -(p.size * s) * 0.36, p.size * s);
      break;
    case 'rocket':
      ctx.fillStyle = '#fff6d0';
      ctx.beginPath(); ctx.arc(0, 0, 3, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,220,150,.6)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * 0.04, -p.vy * 0.04); ctx.stroke();
      break;
    case 'spark':
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * 0.05, -p.vy * 0.05); ctx.stroke();
      break;
  }
  ctx.restore();
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of parts) {
    if (p.delay > 0) { p.delay -= dt; continue; }
    p.age += dt;
    update(p, dt);
    const fadeOut = Math.min(1, Math.max(0, (p.life - p.age) / 0.8));
    const sparkFade = p.kind === 'spark' ? 1 - p.age / p.life : 1;
    draw(p, Math.max(0, fadeOut * sparkFade));
  }
  parts = parts.filter((p) => !p.dead && p.age < p.life && p.y < innerHeight + 80 && p.y > -innerHeight && p.x > -100 && p.x < innerWidth + 100);
  if (parts.length && now - started < MAX_MS) {
    requestAnimationFrame(frame);
  } else {
    parts = [];
    running = false;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    canvas.hidden = true;
  }
}

/**
 * Celebrates a win. `origins` are DOM elements or {x, y} viewport points to burst from;
 * the last one should be the ball in the tray. `recipe` picks the theme's celebration.
 */
export function celebrate(origins, { reduceMotion = false, colors = ['#e9c46a', '#9e1b32', '#fbf6ee'], recipe = 'champagne' } = {}) {
  if (reduceMotion) return;
  ensureCanvas();
  canvas.hidden = false;
  size();
  const points = origins.filter(Boolean).map((o) => {
    if (!o.getBoundingClientRect) return o;
    const r = o.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (!points.length) points.push({ x: innerWidth / 2, y: innerHeight / 2 });
  (RECIPES[recipe] || RECIPES.champagne)(points, colors);
  started = performance.now();
  if (!running) {
    running = true;
    last = started;
    requestAnimationFrame(frame);
  }
}

export const RECIPE_NAMES = Object.keys(RECIPES);

addEventListener('resize', () => { if (canvas && running) size(); });
