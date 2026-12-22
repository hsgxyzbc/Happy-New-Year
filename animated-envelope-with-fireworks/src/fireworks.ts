/* ------------------------------------------------------------------ *
 *  Realistic fireworks engine (canvas 2D + WebAudio)
 *  - rockets with whistling spark tails
 *  - shells: peony, chrysanthemum, willow, ring, heart, crackle, strobe, double
 *  - spark physics: air drag, gravity, hot-white -> colour cooling, flicker
 *  - light flashes that illuminate the sky
 *  - synthesised launch whistle / boom / crackle / chimes (no assets)
 * ------------------------------------------------------------------ */

const TAU = Math.PI * 2;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export type ShellType =
  | 'peony'
  | 'chrysanthemum'
  | 'willow'
  | 'ring'
  | 'heart'
  | 'crackle'
  | 'strobe'
  | 'double';

export type Mode = 'off' | 'idle' | 'show';
type Color = [number, number, number]; // h, s, l

const PALETTE: Color[] = [
  [355, 90, 58], // red
  [22, 95, 56], // orange
  [45, 100, 58], // gold
  [100, 80, 55], // lime
  [145, 80, 52], // green
  [185, 90, 55], // cyan
  [215, 90, 64], // blue
  [270, 80, 68], // violet
  [315, 85, 64], // magenta
  [335, 92, 66], // pink
  [0, 0, 90], // silver
];
const GOLD: Color = [40, 92, 60];
const HEART_PINK: Color = [338, 95, 64];

const WEIGHTS: [ShellType, number][] = [
  ['peony', 3],
  ['chrysanthemum', 2.2],
  ['willow', 1.3],
  ['ring', 1],
  ['heart', 0.45],
  ['crackle', 1.2],
  ['strobe', 0.8],
  ['double', 1.1],
];

function pickType(): ShellType {
  const total = WEIGHTS.reduce((a, b) => a + b[1], 0);
  let r = Math.random() * total;
  for (const [t, w] of WEIGHTS) {
    r -= w;
    if (r <= 0) return t;
  }
  return 'peony';
}
const pickColor = (): Color => PALETTE[(Math.random() * PALETTE.length) | 0];

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  h: number;
  s: number;
  l: number; // resting lightness
  size: number;
  drag: number;
  grav: number;
  flicker: 0 | 1 | 2; // 0 none, 1 random, 2 strobe
  trail: number; // trail emissions / second
  trailLife: number;
  crackle: boolean;
  phase: number;
  glow: boolean;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  type: ShellType;
  color: Color;
  size: number;
}

interface Flash {
  x: number;
  y: number;
  radius: number;
  age: number;
  life: number;
  h: number;
  power: number;
}

/* ------------------------------ AUDIO ------------------------------ */

class Sfx {
  ctx: AudioContext | null = null;
  master!: GainNode;
  reverb!: GainNode;
  noise!: AudioBuffer;
  muted = false;
  private lastCrackle = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC: typeof AudioContext | undefined =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    const comp = ctx.createDynamicsCompressor();
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.75;
    this.master.connect(comp);
    comp.connect(ctx.destination);

    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    // cheap reverb for "distance"
    const conv = ctx.createConvolver();
    const irLen = ctx.sampleRate * 2.2;
    const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < irLen; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3);
    }
    conv.buffer = ir;
    this.reverb = ctx.createGain();
    this.reverb.gain.value = 0.35;
    this.reverb.connect(conv);
    conv.connect(this.master);
    if (ctx.state === 'suspended') void ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.75, this.ctx.currentTime, 0.05);
  }

  private dest(pan: number): AudioNode {
    const ctx = this.ctx!;
    const p = ctx.createStereoPanner();
    p.pan.value = clamp(pan, -1, 1);
    p.connect(this.master);
    p.connect(this.reverb);
    return p;
  }

  whistle(pan: number, dur: number) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(700, t);
    o.frequency.exponentialRampToValueAtTime(2100, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018, t + 0.1);
    g.gain.setValueAtTime(0.018, t + dur - 0.1);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    // whoosh
    const n = ctx.createBufferSource();
    n.buffer = this.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(900, t);
    bp.frequency.exponentialRampToValueAtTime(3000, t + dur);
    const ng = ctx.createGain();
    ng.gain.value = 0.05;
    ng.gain.exponentialRampToValueAtTime(0.002, t + dur);
    const dst = this.dest(pan);
    o.connect(g).connect(dst);
    n.connect(bp).connect(ng).connect(dst);
    o.start(t);
    n.start(t);
    o.stop(t + dur + 0.05);
    n.stop(t + dur + 0.05);
  }

  boom(size: number, pan: number, delay: number) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime + delay;
    const dst = this.dest(pan);

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, t);
    lp.frequency.exponentialRampToValueAtTime(110, t + 1.0);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.95 * size, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
    src.connect(lp).connect(g).connect(dst);
    src.start(t, Math.random());
    src.stop(t + 1.3);

    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(34, t + 0.4);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(0.9 * size, t + 0.01);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    o.connect(og).connect(dst);
    o.start(t);
    o.stop(t + 0.7);
  }

  crackle(pan: number, delay: number) {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const now = performance.now();
    if (now - this.lastCrackle < 90) return;
    this.lastCrackle = now;
    const dst = this.dest(pan);
    for (let i = 0; i < 9; i++) {
      const t = ctx.currentTime + delay + rand(0, 0.55);
      const s = ctx.createBufferSource();
      s.buffer = this.noise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = rand(1800, 4200);
      const g = ctx.createGain();
      g.gain.setValueAtTime(rand(0.05, 0.16), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
      s.connect(hp).connect(g).connect(dst);
      s.start(t, Math.random());
      s.stop(t + 0.04);
    }
  }

  pop() {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(900, t + 0.09);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + 0.2);
  }

  chime() {
    const ctx = this.ctx;
    if (!ctx || this.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const t = ctx.currentTime + i * 0.12;
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      const dst = this.dest(0);
      o.connect(g).connect(dst);
      o.start(t);
      o.stop(t + 1.7);
    });
  }
}

/* ------------------------------ ENGINE ------------------------------ */

const MAX_SPARKS = 6500;
const GRAVITY_ROCKET = 520;

export class FireworksEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private glowEl: HTMLElement | null;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private scale = 1;
  private sparks: Spark[] = [];
  private rockets: Rocket[] = [];
  private flashes: Flash[] = [];
  private raf = 0;
  private last = 0;
  private timers = new Set<number>();
  private showTimers = new Set<number>();
  private volleyTimers = new Set<number>();
  private showActive = false;
  private showRunId = 0;
  private mode: Mode = 'idle';
  private autoTimer = 1.2;
  private glowLevel = 0;
  private resizeObs: ResizeObserver;
  readonly sfx = new Sfx();

  constructor(canvas: HTMLCanvasElement, glowEl: HTMLElement | null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.glowEl = glowEl;
    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas);
    canvas.addEventListener('pointerdown', this.onPointer);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.showActive = false;
    this.showRunId++;
    this.timers.forEach((t) => clearTimeout(t));
    this.timers.clear();
    this.clearSet(this.showTimers);
    this.clearSet(this.volleyTimers);
    this.resizeObs.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointer);
  }

  private clearSet(set: Set<number>) {
    set.forEach((t) => clearTimeout(t));
    set.clear();
  }

  private schedule(set: Set<number>, fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      set.delete(id);
      fn();
    }, ms);
    set.add(id);
  }

  /* ---------- public API ---------- */

  setMode(m: Mode) {
    this.mode = m;
    this.autoTimer = m === 'show' ? 0.2 : 1.5;
  }

  get isShowActive() {
    return this.showActive;
  }

  /** start a looping 4-act choreographed firework show */
  startShow() {
    this.showActive = true;
    this.showRunId++;
    this.clearSet(this.showTimers);
    this.clearSet(this.volleyTimers);
    this.setMode('show');
    const runId = this.showRunId;
    this.queueShowLoop(runId);
  }

  /** immediately cancel all queued show & volley rockets and return to calm idle */
  stopShow() {
    this.showActive = false;
    this.showRunId++;
    this.clearSet(this.showTimers);
    this.clearSet(this.volleyTimers);
    this.setMode('idle');
  }

  private queueShowLoop(runId: number) {
    if (!this.showActive || runId !== this.showRunId) return;
    const at = (fn: () => void, ms: number) => {
      this.schedule(
        this.showTimers,
        () => {
          if (!this.showActive || runId !== this.showRunId) return;
          fn();
        },
        ms,
      );
    };

    const rainbow: Color[] = [
      [340, 92, 64],
      [20, 95, 58],
      [45, 100, 60],
      [115, 78, 56],
      [185, 92, 58],
      [220, 92, 66],
      [278, 84, 68],
    ];

    // Act I — symmetrical overture (0s – 4.2s)
    at(() => {
      const { w, h } = this;
      this.launch({ x: w * 0.24, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.1 });
      this.launch({ x: w * 0.76, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.1 });
    }, 0);
    at(() => this.launch({ x: this.w * 0.16, targetY: this.h * 0.24, type: 'strobe', color: [200, 90, 76], size: 0.95 }), 950);
    at(() => this.launch({ x: this.w * 0.84, targetY: this.h * 0.24, type: 'strobe', color: [200, 90, 76], size: 0.95 }), 1150);
    at(() => this.launch({ x: this.w * 0.34, targetY: this.h * 0.26, type: 'ring', color: [185, 92, 60], size: 1.1 }), 1900);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.2, type: 'ring', color: GOLD, size: 1.2 }), 2300);
    at(() => this.launch({ x: this.w * 0.66, targetY: this.h * 0.26, type: 'ring', color: [280, 82, 68], size: 1.1 }), 2700);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.32, type: 'double', color: [338, 95, 65], size: 1.15 }), 3600);

    // Act II — rainbow chrysanthemum sweep & answering double peonies (4.5s – 9.0s)
    rainbow.forEach((col, i) => {
      at(() => {
        const x = this.w * (0.12 + (i / (rainbow.length - 1)) * 0.76);
        this.launch({ x, targetY: rand(0.16, 0.34) * this.h, type: 'chrysanthemum', color: col, size: 1.05 });
      }, 4500 + i * 320);
    });
    for (let i = 0; i < 5; i++) {
      at(() => {
        const x = this.w * (0.82 - i * 0.16);
        this.launch({ x, targetY: rand(0.24, 0.42) * this.h, type: i % 2 === 0 ? 'double' : 'peony', color: rainbow[rainbow.length - 1 - i], size: 1.0 });
      }, 6900 + i * 340);
    }

    // Act III — crackle accents & triple golden willow crown (9.3s – 13.8s)
    at(() => this.launch({ x: this.w * 0.22, targetY: this.h * 0.32, type: 'crackle', color: [42, 100, 62], size: 1.05 }), 9300);
    at(() => this.launch({ x: this.w * 0.78, targetY: this.h * 0.32, type: 'crackle', color: [42, 100, 62], size: 1.05 }), 9600);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.18, type: 'willow', color: GOLD, size: 1.35 }), 10600);
    at(() => this.launch({ x: this.w * 0.28, targetY: this.h * 0.26, type: 'willow', color: GOLD, size: 1.15 }), 11050);
    at(() => this.launch({ x: this.w * 0.72, targetY: this.h * 0.26, type: 'willow', color: GOLD, size: 1.15 }), 11250);
    at(() => this.launch({ x: this.w * 0.4, targetY: this.h * 0.22, type: 'strobe', color: [0, 0, 92], size: 0.95 }), 12600);
    at(() => this.launch({ x: this.w * 0.6, targetY: this.h * 0.22, type: 'strobe', color: [0, 0, 92], size: 0.95 }), 12900);

    // Act IV — grand heart finale volley (14.0s – 18.2s)
    const saluteXs = [0.14, 0.86, 0.28, 0.72, 0.42, 0.58];
    saluteXs.forEach((frac, i) => {
      at(() => {
        this.launch({
          x: this.w * frac + rand(-18, 18),
          targetY: rand(0.16, 0.38) * this.h,
          type: i >= 4 ? 'crackle' : 'peony',
          color: rainbow[(i * 2) % rainbow.length],
          size: 1.05 + (i >= 4 ? 0.1 : 0),
        });
      }, 14000 + i * 240);
    });
    at(() => {
      this.launch({ x: this.w * 0.3, targetY: this.h * 0.32, type: 'heart', color: [338, 92, 72], size: 1.0 });
      this.launch({ x: this.w * 0.7, targetY: this.h * 0.32, type: 'heart', color: [338, 92, 72], size: 1.0 });
    }, 15800);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.25, type: 'heart', color: [350, 95, 62], size: 1.4 }), 16450);
    at(() => {
      this.launch({ x: this.w * 0.2, targetY: this.h * 0.24, type: 'willow', color: GOLD, size: 1.1 });
      this.launch({ x: this.w * 0.8, targetY: this.h * 0.24, type: 'willow', color: GOLD, size: 1.1 });
    }, 17200);

    // Pause briefly for sparks to shimmer, then loop seamlessly
    at(() => this.queueShowLoop(runId), 20600);
  }

  unlockAudio() {
    this.sfx.init();
  }

  setMuted(m: boolean) {
    this.sfx.setMuted(m);
  }

  pop() {
    this.sfx.pop();
  }

  chime() {
    this.sfx.chime();
  }

  get width() {
    return this.w;
  }
  get height() {
    return this.h;
  }

  launch(
    o: { x?: number; targetY?: number; type?: ShellType; color?: Color; size?: number } = {},
  ) {
    const x = o.x ?? rand(0.08, 0.92) * this.w;
    const startY = this.h - 24;
    const targetY = clamp(o.targetY ?? rand(0.14, 0.5) * this.h, 50, this.h * 0.8);
    const H = Math.max(80, startY - targetY);
    const vy = -Math.sqrt(2 * GRAVITY_ROCKET * H);
    const flight = -vy / GRAVITY_ROCKET;
    this.rockets.push({
      x,
      y: startY,
      vx: rand(-26, 26),
      vy,
      targetY,
      type: o.type ?? pickType(),
      color: o.color ?? pickColor(),
      size: o.size ?? 1,
    });
    this.sfx.whistle((x / this.w) * 2 - 1, flight);
  }

  /** instantly explode a shell somewhere (no rocket) */
  burst(x: number, y: number, type: ShellType, color?: Color, size = 1) {
    this.explode(x, y, type, color ?? pickColor(), size);
  }

  later(fn: () => void, ms: number) {
    const id = window.setTimeout(() => {
      this.timers.delete(id);
      fn();
    }, ms);
    this.timers.add(id);
  }

  /** a big, emotional finale volley */
  finale() {
    const { w, h } = this;
    const at = (fn: () => void, ms: number) => this.schedule(this.volleyTimers, fn, ms);
    // opening: two hearts rise on the sides
    at(() => this.launch({ x: w * 0.22, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.05 }), 0);
    at(() => this.launch({ x: w * 0.78, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.05 }), 220);

    // rolling volley
    const n = 14;
    for (let i = 0; i < n; i++) {
      at(() => {
        const x = ((i % 7) + 0.5) / 7 * w + rand(-30, 30);
        this.launch({ x, targetY: rand(0.12, 0.45) * h });
      }, 700 + i * 230);
    }
    // golden willow crown
    at(() => this.launch({ x: w * 0.5, targetY: h * 0.2, type: 'willow', color: GOLD, size: 1.3 }), 4200);
    at(() => this.launch({ x: w * 0.36, targetY: h * 0.28, type: 'willow', color: GOLD, size: 1.1 }), 4400);
    at(() => this.launch({ x: w * 0.64, targetY: h * 0.28, type: 'willow', color: GOLD, size: 1.1 }), 4550);
    at(() => this.launch({ x: w * 0.5, targetY: h * 0.32, type: 'heart', color: [350, 95, 60], size: 1.35 }), 5300);
  }

  /* ---------- internals ---------- */

  private onPointer = (e: PointerEvent) => {
    this.sfx.init();
    const t: ShellType = Math.random() < 0.12 ? 'heart' : pickType();
    this.launch({ x: e.clientX, targetY: e.clientY, type: t });
  };

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scale = clamp(Math.min(this.w, this.h * 1.3) / 900, 0.55, 1.25);
  }

  private add(x: number, y: number, vx: number, vy: number, o: Partial<Spark> & { c: Color }) {
    if (this.sparks.length >= MAX_SPARKS) return;
    this.sparks.push({
      x,
      y,
      vx,
      vy,
      age: 0,
      life: o.life ?? 2,
      h: o.c[0],
      s: o.c[1],
      l: o.c[2],
      size: o.size ?? 2,
      drag: o.drag ?? 2,
      grav: o.grav ?? 60,
      flicker: o.flicker ?? 0,
      trail: o.trail ?? 0,
      trailLife: o.trailLife ?? 0.6,
      crackle: o.crackle ?? false,
      phase: Math.random() * TAU,
      glow: o.glow ?? true,
    });
  }

  private sphere(
    x: number,
    y: number,
    n: number,
    speed: number,
    c: Color,
    o: Partial<Spark>,
    life: [number, number],
  ) {
    const off = Math.random() * TAU;
    for (let i = 0; i < n; i++) {
      const yy = 1 - (2 * (i + 0.5)) / n;
      const r = Math.sqrt(1 - yy * yy);
      const th = i * 2.399963 + off;
      const v = speed * (1 + rand(-0.06, 0.06));
      this.add(x, y, Math.cos(th) * r * v, yy * v, { ...o, c, life: rand(life[0], life[1]) });
    }
  }

  private explode(x: number, y: number, type: ShellType, c: Color, size: number) {
    const s = this.scale * size;
    const pan = (x / this.w) * 2 - 1;
    const dist = 1 - y / this.h; // higher = further
    this.sfx.boom(clamp(0.5 + size * 0.35, 0.4, 1), pan, 0.06 + dist * 0.18);

    this.flashes.push({ x, y, radius: 420 * s, age: 0, life: 0.55, h: c[0], power: type === 'willow' ? 0.22 : 0.3 });
    this.glowLevel = Math.min(1.1, this.glowLevel + 0.45);
    if (this.glowEl) {
      this.glowEl.style.background = `radial-gradient(120% 70% at ${((x / this.w) * 100).toFixed(0)}% 100%, hsla(${c[0]},${Math.max(
        40,
        c[1],
      )}%,60%,0.42), transparent 70%)`;
    }

    switch (type) {
      case 'peony': {
        const glitter = Math.random() < 0.3;
        this.sphere(x, y, 150, rand(330, 400) * s, c, { drag: 2, grav: 70 * s, size: 2.3, flicker: glitter ? 1 : 0 }, [1.5, 2.1]);
        break;
      }
      case 'chrysanthemum': {
        this.sphere(
          x, y, 120, rand(360, 420) * s, c,
          { drag: 1.9, grav: 80 * s, size: 2.2, trail: 15, trailLife: 0.55 },
          [2.0, 2.6],
        );
        break;
      }
      case 'willow': {
        const col: Color = Math.random() < 0.8 ? GOLD : c;
        this.sphere(
          x, y, 85, rand(300, 350) * s, col,
          { drag: 2.5, grav: 58 * s, size: 1.9, trail: 22, trailLife: 1.1, flicker: 1 },
          [3.4, 4.4],
        );
        break;
      }
      case 'ring': {
        const n = 72;
        const tilt = rand(0.2, 0.9);
        const rot = rand(0, TAU);
        const sp = rand(330, 380) * s;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          const px = Math.cos(a);
          const py = Math.sin(a) * tilt;
          const vx = (px * Math.cos(rot) - py * Math.sin(rot)) * sp;
          const vy = (px * Math.sin(rot) + py * Math.cos(rot)) * sp;
          this.add(x, y, vx, vy, { c, life: rand(1.6, 2.0), drag: 2, grav: 55 * s, size: 2.3 });
        }
        // little centre pistil
        this.sphere(x, y, 26, 110 * s, [45, 100, 62], { drag: 2, grav: 50 * s, size: 1.8 }, [1.0, 1.4]);
        break;
      }
      case 'heart': {
        const rot = rand(-0.2, 0.2);
        const cr = Math.cos(rot);
        const sr = Math.sin(rot);
        const heart = (n: number, sp: number, col: Color, sz: number) => {
          for (let i = 0; i < n; i++) {
            const t = (i / n) * TAU;
            const hx = (16 * Math.pow(Math.sin(t), 3)) / 17;
            const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
            const vx = (hx * cr - hy * sr) * sp;
            const vy = (hx * sr + hy * cr) * sp;
            this.add(x, y - 10 * s, vx, vy, { c: col, life: rand(2.0, 2.4), drag: 2, grav: 40 * s, size: sz, flicker: 0 });
          }
        };
        heart(100, 330 * s, c[1] > 20 ? c : HEART_PINK, 2.6);
        heart(52, 185 * s, [350, 40, 92], 2.0);
        break;
      }
      case 'crackle': {
        const col: Color = Math.random() < 0.6 ? [42, 100, 62] : c;
        this.sphere(x, y, 90, rand(330, 380) * s, col, { drag: 2, grav: 85 * s, size: 2.4, crackle: true, trail: 6, trailLife: 0.4 }, [1.3, 1.8]);
        break;
      }
      case 'strobe': {
        this.sphere(x, y, 110, rand(310, 360) * s, c, { drag: 2, grav: 65 * s, size: 2.4, flicker: 2 }, [2.0, 2.7]);
        break;
      }
      case 'double': {
        const c2 = pickColor();
        this.sphere(x, y, 120, rand(380, 430) * s, c, { drag: 2, grav: 70 * s, size: 2.3 }, [1.6, 2.1]);
        this.sphere(x, y, 70, rand(200, 240) * s, c2, { drag: 2, grav: 70 * s, size: 2.1 }, [1.5, 1.9]);
        break;
      }
    }
  }

  private crackleBurst(p: Spark) {
    if (Math.random() > 0.7) return;
    for (let i = 0; i < 5; i++) {
      const a = Math.random() * TAU;
      const v = rand(40, 150);
      this.add(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, {
        c: [48, 70, 92],
        life: rand(0.25, 0.5),
        size: 1.3,
        drag: 3,
        grav: 40,
        flicker: 1,
      });
    }
    this.sfx.crackle((p.x / this.w) * 2 - 1, 0.15);
  }

  private autoLaunch() {
    const { w } = this;
    if (this.mode === 'idle') {
      // keep centre clear for the envelope: pick the left or right side
      const left = Math.random() < 0.5;
      const x = (left ? rand(0.07, 0.34) : rand(0.66, 0.93)) * w;
      this.launch({ x, targetY: rand(0.14, 0.42) * this.h, size: 0.85 });
    } else {
      this.launch({ targetY: rand(0.1, 0.5) * this.h });
      if (Math.random() < 0.35) this.later(() => this.launch({ targetY: rand(0.1, 0.45) * this.h }), rand(150, 400));
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    const ctx = this.ctx;
    const { w, h } = this;

    // auto launching (paused during choreographed show so acts stay crisp & balanced)
    if (this.mode !== 'off' && !this.showActive) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoLaunch();
        this.autoTimer = this.mode === 'show' ? rand(0.55, 1.3) : rand(2.0, 3.8);
      }
    }

    // fade previous frame (creates the trails) – canvas stays transparent
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 11)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // flashes
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.age += dt;
      if (f.age >= f.life) {
        this.flashes.splice(i, 1);
        continue;
      }
      const k = 1 - f.age / f.life;
      const a = f.power * k * k;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      g.addColorStop(0, `hsla(${f.h},80%,75%,${a})`);
      g.addColorStop(0.4, `hsla(${f.h},80%,60%,${a * 0.35})`);
      g.addColorStop(1, `hsla(${f.h},80%,50%,0)`);
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
    }

    // rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vy += GRAVITY_ROCKET * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      // spark tail
      const emit = Math.round(rand(2, 3.5) * (dt * 60));
      for (let k = 0; k < emit; k++) {
        this.add(r.x + rand(-1, 1), r.y + rand(0, 4), rand(-14, 14), rand(10, 60), {
          c: [rand(30, 44), 95, 68],
          life: rand(0.35, 0.9),
          size: rand(1, 1.7),
          drag: 1.2,
          grav: 120,
          flicker: 1,
          glow: false,
        });
      }
      // head
      ctx.strokeStyle = 'rgba(255,214,140,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(r.x - r.vx * 0.03, r.y - r.vy * 0.03);
      ctx.lineTo(r.x, r.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,210,0.95)';
      ctx.beginPath();
      ctx.arc(r.x, r.y, 2, 0, TAU);
      ctx.fill();

      if (r.vy >= -18 || r.y <= r.targetY) {
        this.rockets.splice(i, 1);
        this.explode(r.x, r.y, r.type, r.color, r.size);
      }
    }

    // sparks
    const sparks = this.sparks;
    let wI = 0;
    const n = sparks.length;
    for (let i = 0; i < n; i++) {
      const p = sparks[i];
      p.age += dt;
      if (p.age >= p.life) {
        if (p.crackle) this.crackleBurst(p);
        continue;
      }
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vy = p.vy * d + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.trail > 0 && Math.random() < p.trail * dt) {
        this.add(p.x, p.y, p.vx * 0.04 + rand(-8, 8), p.vy * 0.04 + rand(-4, 10), {
          c: [p.h, p.s, p.l],
          life: p.trailLife * rand(0.7, 1.2),
          size: p.size * 0.6,
          drag: 1.4,
          grav: 26,
          flicker: 1,
          glow: false,
        });
      }

      // colour: hot white -> resting colour; tail end cools to ember
      const t = p.age / p.life;
      const heat = Math.max(0, 1 - t * 6);
      let light = p.l + (96 - p.l) * heat;
      let sat = p.s * (1 - heat * 0.7);
      let alpha = t < 0.55 ? 1 : 1 - Math.pow((t - 0.55) / 0.45, 1.4);
      if (t > 0.75 && p.s > 30) {
        light -= (t - 0.75) * 40;
        sat = Math.min(100, sat + 10);
      }
      if (p.flicker === 1) alpha *= 0.4 + Math.random() * 0.6;
      else if (p.flicker === 2) alpha *= Math.sin(p.age * 38 + p.phase) > 0.1 ? 1 : 0.04;

      if (alpha > 0.01) {
        const col = `hsla(${p.h | 0},${sat | 0}%,${light | 0}%,${alpha.toFixed(2)})`;
        const sx = p.x - p.vx * 0.022;
        const sy = p.y - p.vy * 0.022;
        if (p.glow) {
          ctx.strokeStyle = `hsla(${p.h | 0},${sat | 0}%,${Math.min(70, light) | 0}%,${(alpha * 0.16).toFixed(3)})`;
          ctx.lineWidth = p.size * 3.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.strokeStyle = col;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      sparks[wI++] = p;
    }
    // spawned during loop are appended after n; keep them
    for (let i = n; i < sparks.length; i++) sparks[wI++] = sparks[i];
    sparks.length = wI;

    ctx.globalCompositeOperation = 'source-over';

    // sky glow
    this.glowLevel *= Math.exp(-dt * 3.2);
    if (this.glowEl) this.glowEl.style.opacity = Math.min(0.9, this.glowLevel).toFixed(3);
  };
}
