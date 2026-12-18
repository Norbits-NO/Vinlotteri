// The drum: a simple 2D physics model of balls in a rotating glass drum, drawn on canvas.
// The drum does not decide the winner. lottery.js does; the drum only shows it.

import { getTheme } from './themes.js';

const MAX_VISIBLE = 90;
const IDLE = 0.35;
const FAST = 7;

function darken(hex, f = 0.45) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.round(v * f).toString(16).padStart(2, '0');
  return '#' + c(n >> 16) + c((n >> 8) & 255) + c(n & 255);
}

export class Drum {
  constructor(canvas, { reduceMotion = false, theme } = {}) {
    this.cv = canvas;
    this.theme = getTheme(theme);
    this.flakes = [];
    this.g = canvas.getContext('2d');
    this.reduce = reduceMotion;
    this.balls = [];
    this.ang = 0;
    this.omega = IDLE;
    this.target = IDLE;
    this.out = null;
    this.tray = null;
    this.glowUntil = 0;
    this.bottom = 0;
    this.W = this.H = 0;
    this.G = {};
    this.last = performance.now();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
    requestAnimationFrame((t) => this.loop(t));
  }

  /** Switches visual theme: background, ball colours and ambient effect. */
  setTheme(id) {
    this.theme = getTheme(id);
    this.flakes = [];
    if (this.W) this.bg = this.paintBackground();
  }

  /** Space at the bottom of the canvas covered by UI (px). */
  setBottomInset(px) {
    if (Math.abs(px - this.bottom) < 1) return;
    this.bottom = px;
    this.resize();
  }

  /** Numbers still in the drum. Shows at most MAX_VISIBLE balls. */
  setNumbers(numbers, { refill = false } = {}) {
    const left = new Set(numbers);
    const keep = refill ? [] : this.balls.filter((b) => left.has(b.n));
    const shown = new Set(keep.map((b) => b.n));
    const rest = numbers.filter((n) => !shown.has(n) && !(this.out && this.out.n === n));
    while (keep.length < Math.min(MAX_VISIBLE, numbers.length) && rest.length) {
      const n = rest.splice(Math.floor(Math.random() * rest.length), 1)[0];
      keep.push(this.spawn(n));
    }
    this.balls = keep.slice(0, MAX_VISIBLE);
  }

  spawn(n) {
    const R = this.G.R || 100;
    const a = Math.random() * Math.PI * 2;
    const d = Math.random() * R * 0.6;
    return { n, x: Math.cos(a) * d, y: Math.sin(a) * d - R * 0.2, vx: 0, vy: 0 };
  }

  spin() {
    this.tray = null;
    this.target = this.reduce ? IDLE : FAST;
  }

  /** Releases the ball with the winning number and drops it into the tray. */
  release(number) {
    let b = this.balls.find((x) => x.n === number);
    if (b) this.balls = this.balls.filter((x) => x !== b);
    else {
      // The number was not among the visible balls: give a random visible ball this number.
      const other = this.balls.length ? this.balls.splice(Math.floor(Math.random() * this.balls.length), 1)[0] : null;
      b = other ? { ...other, n: number } : this.spawn(number);
    }
    this.target = IDLE * 3;
    return new Promise((resolve) => {
      this.out = { n: number, x: b.x, y: b.y, k: 0, t0: performance.now(), resolve };
    });
  }

  showInTray(n) {
    this.tray = n;
  }

  /** Makes the ball in the tray glow for a while. */
  glow(ms = 3500) {
    this.glowUntil = performance.now() + (this.reduce ? 0 : ms);
  }

  /** Centre of the ball in the tray, in viewport px. */
  trayPoint() {
    const r = this.cv.getBoundingClientRect();
    const { cx, trayY, R } = this.G;
    const big = Math.min(Math.max(this.radius() * 2.4, R * 0.16), R * 0.26);
    return { x: r.left + cx, y: r.top + trayY - big * 0.6 };
  }

  resize() {
    const r = this.cv.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const oldR = this.G.R;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = r.width;
    this.H = r.height;
    this.cv.width = Math.round(this.W * this.dpr);
    this.cv.height = Math.round(this.H * this.dpr);
    const avail = Math.max(200, this.H - this.bottom);
    const R = Math.max(60, Math.min(this.W * 0.34, avail * 0.36));
    const cy = avail * 0.05 + R + 8;
    this.G = { R, cx: this.W / 2, cy, trayY: Math.min(avail - 6, cy + R + R * 0.5), floorY: Math.min(this.H - 10, cy + R + R * 0.62) };
    if (oldR) for (const b of this.balls) { b.x *= R / oldR; b.y *= R / oldR; }
    this.bg = this.paintBackground();
  }

  radius() {
    const R = this.G.R;
    const n = Math.max(this.balls.length, 10);
    return Math.max(R * 0.06, Math.min(R * 0.13, R * Math.sqrt(0.34 / n)));
  }

  paintBackground() {
    const { W, H, dpr } = this;
    const c = document.createElement('canvas');
    c.width = this.cv.width;
    c.height = this.cv.height;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const { cx, cy, R, floorY } = this.G;
    this.theme.paint(g, { W, H, cx, cy, R, floorY });

    // Stand.
    g.strokeStyle = '#7d5a22';
    g.lineWidth = Math.max(6, R * 0.05);
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx, cy); g.lineTo(cx - R * 0.9, floorY + 3);
    g.moveTo(cx, cy); g.lineTo(cx + R * 0.9, floorY + 3);
    g.stroke();
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath(); g.ellipse(cx, floorY + 6, R * 1.1, Math.max(4, R * 0.05), 0, 0, 7); g.fill();
    return c;
  }

  step(dt) {
    const R = this.G.R, r = this.radius(), grav = R * 3.2, e = 0.55;
    this.omega += (this.target - this.omega) * Math.min(1, dt * 2.5);
    this.ang += this.omega * dt;
    const balls = this.balls;
    for (const b of balls) { b.vy += grav * dt; b.x += b.vx * dt; b.y += b.vy * dt; }
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, m = 2 * r;
        if (d2 >= m * m || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = (m - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        const vr = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (vr < 0) {
          const imp = -(1 + e) * vr / 2;
          a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
        }
      }
    }
    const lim = R - r - R * 0.035;
    for (const b of balls) {
      const d = Math.hypot(b.x, b.y);
      if (d > lim) {
        const nx = b.x / d, ny = b.y / d;
        b.x = nx * lim; b.y = ny * lim;
        const vn = b.vx * nx + b.vy * ny;
        if (vn > 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; }
        // Friction against the rotating wall drags the balls along.
        const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
        b.vx += tx * (this.omega * R - vt) * 0.18;
        b.vy += ty * (this.omega * R - vt) * 0.18;
        // Paddles inside the drum throw balls inwards at high speed.
        if (this.omega > 2 && Math.random() < 0.08) { b.vx -= nx * R * 1.6; b.vy -= ny * R * 1.6; }
      }
      b.vx *= 0.999; b.vy *= 0.999;
    }
  }

  ball(x, y, r, n) {
    const pal = this.theme.balls;
    const g = this.g, col = pal[Math.abs(n) % pal.length];
    const grad = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.2, col);
    grad.addColorStop(1, darken(col));
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.fillStyle = '#fbf6ee';
    g.beginPath(); g.arc(x, y, r * 0.56, 0, 7); g.fill();
    const s = String(n);
    g.fillStyle = '#1b0a0e';
    g.font = `700 ${r * (s.length > 3 ? 0.42 : s.length > 2 ? 0.52 : 0.68)}px Figtree, system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x, y + r * 0.04);
  }

  /** Slow ambient effect behind the drum (snow for Christmas). */
  drawAmbient(g) {
    if (this.theme.ambient !== 'snow' || this.reduce) return;
    const { W, H } = this;
    const want = Math.round(Math.min(140, W * H / 9000));
    while (this.flakes.length < want) {
      this.flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 2.6, v: 18 + Math.random() * 40, p: Math.random() * 6.28 });
    }
    const dt = this.frameDt || 0.016;
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of this.flakes) {
      f.y += f.v * dt;
      f.p += dt;
      f.x += Math.sin(f.p) * 12 * dt;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      g.beginPath(); g.arc(f.x, f.y, f.r, 0, 7); g.fill();
    }
  }

  render() {
    const g = this.g, { cx, cy, R, trayY } = this.G, r = this.radius();
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.bg) g.drawImage(this.bg, 0, 0, this.W, this.H);
    this.drawAmbient(g);

    // Back of the drum and the tube down to the tray.
    g.fillStyle = 'rgba(255,240,220,.06)';
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
    const tube = Math.max(r * 1.35, 12);
    const tubeTop = cy + R * 0.92, tubeBottom = trayY - r * 1.2;
    if (tubeBottom > tubeTop) {
      const tg = g.createLinearGradient(cx - tube, 0, cx + tube, 0);
      tg.addColorStop(0, '#8a6424'); tg.addColorStop(0.3, '#e8c675'); tg.addColorStop(1, '#5a3d14');
      g.fillStyle = tg;
      g.fillRect(cx - tube, tubeTop, tube * 2, tubeBottom - tubeTop);
    }

    for (const b of this.balls) this.ball(cx + b.x, cy + b.y, r, b.n);

    // Spokes and brass rim.
    g.save();
    g.translate(cx, cy);
    g.rotate(this.ang);
    g.strokeStyle = 'rgba(201,154,60,.55)';
    g.lineWidth = Math.max(2, R * 0.016);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * R, Math.sin(a) * R); g.stroke();
    }
    g.restore();
    const rim = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    rim.addColorStop(0, '#f2d58a'); rim.addColorStop(0.5, '#a8772a'); rim.addColorStop(1, '#f0cf7c');
    g.strokeStyle = rim;
    g.lineWidth = Math.max(6, R * 0.055);
    g.beginPath(); g.arc(cx, cy, R, 0, 7); g.stroke();
    g.fillStyle = '#e9c46a';
    g.beginPath(); g.arc(cx, cy, Math.max(6, R * 0.06), 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.24)';
    g.lineWidth = Math.max(3, R * 0.03);
    g.beginPath(); g.arc(cx, cy, R * 0.86, 3.5, 4.4); g.stroke();

    // Tray.
    const big = Math.min(Math.max(r * 2.4, R * 0.16), R * 0.26);
    const tw = Math.max(big * 3, R * 0.55);
    const bowl = g.createLinearGradient(0, trayY - big * 0.2, 0, trayY + big * 0.6);
    bowl.addColorStop(0, '#e2b860'); bowl.addColorStop(1, '#6e4a17');
    g.fillStyle = bowl;
    g.beginPath();
    g.ellipse(cx, trayY, tw / 2, big * 0.5, 0, 0, Math.PI);
    g.closePath();
    g.fill();

    if (this.out) {
      const k = this.out.k;
      const ease = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      const ex = cx, ey = cy + R * 0.95, restY = trayY - big * 0.6;
      let x, y;
      if (ease < 0.4) {
        const u = ease / 0.4;
        x = cx + this.out.x * (1 - u) + (ex - cx) * u;
        y = cy + this.out.y * (1 - u) + (ey - cy) * u;
      } else {
        const u = (ease - 0.4) / 0.6;
        x = ex;
        y = ey + (restY - ey) * u;
      }
      this.ball(x, y, r + (big - r) * ease, this.out.n);
    } else if (this.tray != null) {
      const left = this.glowUntil - performance.now();
      if (left > 0) {
        // Pulsing golden halo that fades out over the last second.
        const pulse = 0.75 + 0.25 * Math.sin(performance.now() / 140);
        const fade = Math.min(1, left / 1000);
        const halo = g.createRadialGradient(cx, trayY - big * 0.6, big * 0.8, cx, trayY - big * 0.6, big * 2.6);
        halo.addColorStop(0, `rgba(255,220,130,${0.75 * pulse * fade})`);
        halo.addColorStop(1, 'rgba(255,220,130,0)');
        g.fillStyle = halo;
        g.beginPath(); g.arc(cx, trayY - big * 0.6, big * 2.6, 0, 7); g.fill();
      }
      this.ball(cx, trayY - big * 0.6, big, this.tray);
    }
  }

  loop(now) {
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.frameDt = dt;
    this.last = now;
    if (this.G.R) {
      for (let i = 0; i < 3; i++) this.step(dt / 3);
      if (this.out) {
        // Time-based, so the draw finishes even when the screen renders few frames per second.
        this.out.k = Math.min(1, (now - this.out.t0) / (this.reduce ? 250 : 1300));
        if (this.out.k >= 1) {
          const { n, resolve } = this.out;
          this.out = null;
          this.tray = n;
          this.target = IDLE;
          resolve(n);
        }
      }
      this.render();
    }
    requestAnimationFrame((t) => this.loop(t));
  }
}
