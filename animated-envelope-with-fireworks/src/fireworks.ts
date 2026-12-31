/* ------------------------------------------------------------------ *
 *  Cinematic fireworks engine (canvas 2D + WebAudio)
 *  - pre-rendered glowing star bokeh & atmospheric bloom sprites
 *  - dual-layer sky flash + warm-gold ignition core per burst
 *  - smooth long-ribbon trails with warm amber ember cooling
 *  - eased wobbling rockets with gapless color-matched spark tails
 *  - shells: peony, chrysanthemum, willow, ring, heart, crackle, strobe, double
 *  - looping 4-act choreographed show + interactive tap-to-launch
 *  - synthesised launch whistle / boom / crackle / chimes (no assets)
 * ------------------------------------------------------------------ */

import {
  detectInitialTier,
  TIER_ORDER,
  TIER_PROFILES,
  type CapabilityProfile,
  type QualityTier,
} from './deviceProfile';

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
  [0, 96, 60], // ruby red
  [18, 98, 58], // warm tangerine
  [36, 100, 60], // amber gold
  [46, 100, 62], // bright gold
  [150, 82, 54], // emerald mint
  [200, 95, 62], // sky cyan
  [215, 95, 66], // sapphire blue
  [280, 85, 68], // royal violet
  [320, 90, 66], // luminous magenta
  [345, 95, 66], // rose pink
  [0, 0, 94], // starlight silver
];
const GOLD: Color = [40, 96, 60];
const HEART_PINK: Color = [345, 95, 65];

const WEIGHTS: [ShellType, number][] = [
  ['peony', 3.0],
  ['chrysanthemum', 2.0],
  ['willow', 1.8],
  ['ring', 1.5],
  ['heart', 0.9],
  ['crackle', 0.9],
  ['strobe', 0.7],
  ['double', 1.0],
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
const pickColor = (): Color => PALETTE[(Math.random() * (PALETTE.length - 1)) | 0];

/* ----------------------- PRE-RENDERED SPRITES ---------------------- */

const starSprites = new Map<string, HTMLCanvasElement>();
const glowSprites = new Map<string, HTMLCanvasElement>();

function quantHue(h: number): number {
  return Math.round((((h % 360) + 360) % 360) / 8) * 8;
}

/** 64×64 soft bokeh star sprite: white-hot core -> vivid pastel halo */
function starSprite(h: number, isWhite = false): HTMLCanvasElement {
  const key = isWhite ? 'w' : String(quantHue(h));
  const cached = starSprites.get(key);
  if (cached) return cached;

  const qh = quantHue(h);
  const sat = isWhite ? 10 : 100;
  const s = document.createElement('canvas');
  s.width = s.height = 64;
  const g = s.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'hsla(0,0%,100%,1)');
  r.addColorStop(0.12, `hsla(${qh},${sat}%,${isWhite ? 96 : 86}%,0.95)`);
  r.addColorStop(0.35, `hsla(${qh},${sat}%,${isWhite ? 82 : 55}%,0.35)`);
  r.addColorStop(1, `hsla(${qh},${sat}%,${isWhite ? 70 : 40}%,0)`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  starSprites.set(key, s);
  return s;
}

/** 128×128 smooth atmospheric bloom sprite for rocket halos & burst flashes */
function glowSprite(h: number, isWhite = false): HTMLCanvasElement {
  const key = isWhite ? 'w' : String(quantHue(h));
  const cached = glowSprites.get(key);
  if (cached) return cached;

  const qh = quantHue(h);
  const sat = isWhite ? 15 : 90;
  const s = document.createElement('canvas');
  s.width = s.height = 128;
  const g = s.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const stops: [number, number][] = [
    [0, 0.72],
    [0.12, 0.34],
    [0.3, 0.13],
    [0.55, 0.038],
    [1, 0],
  ];
  stops.forEach(([o, a]) => {
    r.addColorStop(o, `hsla(${qh},${sat}%,${isWhite ? 90 : o < 0.2 ? 78 : 60}%,${a})`);
  });
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  glowSprites.set(key, s);
  return s;
}

/* ----------------------------- TYPES ------------------------------- */

interface Spark {
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  h: number;
  s: number;
  isWhite: boolean;
  size: number;
  drag: number; // per-60fps-frame retention factor (e.g. 0.95)
  grav: number;
  tw: 0 | 1 | 2; // 0 none, 1 twinkle, 2 strobe
  sub: boolean; // bursts into golden crackle micro-stars at burnout
  phase: number;
  halo: boolean; // draw wide soft lens-bloom halo while young
  cool: boolean; // shift smoothly toward warm amber ember (hue 22) when fading
}

interface Rocket {
  x0: number;
  y0: number;
  tx: number;
  ty: number;
  lx?: number;
  ly?: number;
  u: number;
  dur: number;
  ph: number;
  type: ShellType;
  color: Color;
  size: number;
}

interface Flash {
  x: number;
  y: number;
  h: number;
  isWhite: boolean;
  a: number;
  scale: number;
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
    g.gain.setValueAtTime(0.018, t + Math.max(0.11, dur - 0.1));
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

export class FireworksEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private glowEl: HTMLElement | null;
  private w = 0;
  private h = 0;
  private dpr = 1;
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
  private autoTimer = 1.0;
  private glowLevel = 0;
  private resizeObs: ResizeObserver;
  private tier: QualityTier;
  private profile: CapabilityProfile;
  /** Runtime adaptation can climb at most one tier above the detected starting point. */
  private maxTierIndex: number;
  private perfFrames = 0;
  private perfTime = 0;
  private goodWindows = 0;
  readonly sfx = new Sfx();

  constructor(canvas: HTMLCanvasElement, glowEl: HTMLElement | null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.glowEl = glowEl;
    this.tier = detectInitialTier();
    this.profile = TIER_PROFILES[this.tier];
    this.maxTierIndex = Math.min(
      TIER_ORDER.length - 1,
      TIER_ORDER.indexOf(this.tier) + 1,
    );
    this.resize();
    this.resizeObs = new ResizeObserver(() => this.resize());
    this.resizeObs.observe(canvas);
    canvas.addEventListener('pointerdown', this.onPointer);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  /** Current adaptive quality tier (useful for diagnostics / debugging). */
  get qualityTier() {
    return this.tier;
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

  /** Step quality down when frames are slow, back up only after sustained fast frames. */
  private updatePerf(rawDt: number) {
    if (rawDt > 0.25) return; // tab was backgrounded / paused
    this.perfFrames++;
    this.perfTime += rawDt;
    if (this.perfTime < 1.1) return;

    const avg = this.perfTime / this.perfFrames;
    this.perfFrames = 0;
    this.perfTime = 0;
    const idx = TIER_ORDER.indexOf(this.tier);

    if (avg > 0.028 && idx > 0) {
      this.setTierIndex(idx - 1);
      this.goodWindows = 0;
    } else if (avg < 0.018 && idx < this.maxTierIndex && this.sparks.length > 80) {
      this.goodWindows++;
      if (this.goodWindows >= 4) {
        this.setTierIndex(idx + 1);
        this.goodWindows = 0;
      }
    } else {
      this.goodWindows = 0;
    }
  }

  private setTierIndex(idx: number) {
    this.tier = TIER_ORDER[idx];
    this.profile = TIER_PROFILES[this.tier];
    this.resize();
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
    this.autoTimer = m === 'show' ? 0.25 : 1.3;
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
    const loop = (fn: () => void, ms: number) => {
      this.schedule(
        this.showTimers,
        () => {
          if (!this.showActive || runId !== this.showRunId) return;
          fn();
        },
        ms,
      );
    };
    // Thin choreographed cues on lower-capability devices while keeping the show's rhythm.
    const at = (fn: () => void, ms: number) =>
      loop(() => {
        if (Math.random() <= this.profile.showDensity) fn();
      }, ms);

    const rainbow: Color[] = [
      [345, 95, 66],
      [18, 98, 58],
      [46, 100, 62],
      [150, 82, 54],
      [200, 95, 62],
      [215, 95, 66],
      [280, 85, 68],
    ];

    // Act I — symmetrical overture (0s – 4.2s)
    at(() => {
      const { w, h } = this;
      this.launch({ x: w * 0.24, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.05 });
      this.launch({ x: w * 0.76, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.05 });
    }, 0);
    at(() => this.launch({ x: this.w * 0.16, targetY: this.h * 0.24, type: 'strobe', color: [200, 90, 76], size: 0.95 }), 950);
    at(() => this.launch({ x: this.w * 0.84, targetY: this.h * 0.24, type: 'strobe', color: [200, 90, 76], size: 0.95 }), 1150);
    at(() => this.launch({ x: this.w * 0.34, targetY: this.h * 0.26, type: 'ring', color: [200, 95, 62], size: 1.08 }), 1900);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.2, type: 'ring', color: GOLD, size: 1.18 }), 2300);
    at(() => this.launch({ x: this.w * 0.66, targetY: this.h * 0.26, type: 'ring', color: [280, 85, 68], size: 1.08 }), 2700);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.32, type: 'double', color: [345, 95, 65], size: 1.12 }), 3600);

    // Act II — rainbow chrysanthemum sweep & answering double peonies (4.5s – 9.0s)
    rainbow.forEach((col, i) => {
      at(() => {
        const x = this.w * (0.12 + (i / (rainbow.length - 1)) * 0.76);
        this.launch({ x, targetY: rand(0.16, 0.34) * this.h, type: 'chrysanthemum', color: col, size: 1.02 });
      }, 4500 + i * 320);
    });
    for (let i = 0; i < 5; i++) {
      at(() => {
        const x = this.w * (0.82 - i * 0.16);
        this.launch({
          x,
          targetY: rand(0.24, 0.4) * this.h,
          type: i % 2 === 0 ? 'double' : 'peony',
          color: rainbow[rainbow.length - 1 - i],
          size: 1.0,
        });
      }, 6900 + i * 340);
    }

    // Act III — crackle accents & triple golden willow crown (9.3s – 13.8s)
    at(() => this.launch({ x: this.w * 0.22, targetY: this.h * 0.32, type: 'crackle', color: [40, 100, 62], size: 1.05 }), 9300);
    at(() => this.launch({ x: this.w * 0.78, targetY: this.h * 0.32, type: 'crackle', color: [40, 100, 62], size: 1.05 }), 9600);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.18, type: 'willow', color: GOLD, size: 1.28 }), 10600);
    at(() => this.launch({ x: this.w * 0.28, targetY: this.h * 0.26, type: 'willow', color: GOLD, size: 1.1 }), 11050);
    at(() => this.launch({ x: this.w * 0.72, targetY: this.h * 0.26, type: 'willow', color: GOLD, size: 1.1 }), 11250);
    at(() => this.launch({ x: this.w * 0.4, targetY: this.h * 0.22, type: 'strobe', color: [0, 0, 94], size: 0.95 }), 12600);
    at(() => this.launch({ x: this.w * 0.6, targetY: this.h * 0.22, type: 'strobe', color: [0, 0, 94], size: 0.95 }), 12900);

    // Act IV — grand heart finale volley (14.0s – 18.2s)
    const saluteXs = [0.14, 0.86, 0.28, 0.72, 0.42, 0.58];
    saluteXs.forEach((frac, i) => {
      at(() => {
        this.launch({
          x: this.w * frac + rand(-18, 18),
          targetY: rand(0.16, 0.38) * this.h,
          type: i >= 4 ? 'crackle' : 'peony',
          color: rainbow[(i * 2) % rainbow.length],
          size: 1.02 + (i >= 4 ? 0.08 : 0),
        });
      }, 14000 + i * 240);
    });
    at(() => {
      this.launch({ x: this.w * 0.3, targetY: this.h * 0.32, type: 'heart', color: [345, 95, 70], size: 0.95 });
      this.launch({ x: this.w * 0.7, targetY: this.h * 0.32, type: 'heart', color: [345, 95, 70], size: 0.95 });
    }, 15800);
    at(() => this.launch({ x: this.w * 0.5, targetY: this.h * 0.25, type: 'heart', color: [345, 95, 65], size: 1.3 }), 16450);
    at(() => {
      this.launch({ x: this.w * 0.2, targetY: this.h * 0.24, type: 'willow', color: GOLD, size: 1.08 });
      this.launch({ x: this.w * 0.8, targetY: this.h * 0.24, type: 'willow', color: GOLD, size: 1.08 });
    }, 17200);

    // Pause briefly for golden embers to shimmer, then loop seamlessly
    loop(() => this.queueShowLoop(runId), 20600);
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
    // Hard cap on in-flight rockets keeps rapid taps / volleys from overloading weak devices.
    if (this.rockets.length >= this.profile.maxRockets) return;
    const tx = clamp(o.x ?? rand(0.12, 0.88) * this.w, this.w * 0.05, this.w * 0.95);
    const x0 = clamp(tx + rand(-0.1, 0.1) * this.w, this.w * 0.05, this.w * 0.95);
    const ty = clamp(o.targetY ?? rand(0.13, 0.42) * this.h, 50, this.h * 0.78);
    const type = o.type ?? pickType();
    const color =
      o.color ?? (type === 'willow' ? GOLD : type === 'heart' ? HEART_PINK : pickColor());
    const dur = 0.8 + rand(0, 0.3) + ((this.h - ty) / this.h) * 0.48;

    this.rockets.push({
      x0,
      y0: this.h - 14,
      tx,
      ty,
      u: 0,
      dur,
      ph: rand(0, TAU),
      type,
      color,
      size: o.size ?? 1,
    });
    this.sfx.whistle((tx / this.w) * 2 - 1, dur);
  }

  /** instantly explode a shell somewhere (no rocket) */
  burst(x: number, y: number, type: ShellType, color?: Color, size = 1) {
    this.explode(
      x,
      y,
      type,
      color ?? (type === 'willow' ? GOLD : type === 'heart' ? HEART_PINK : pickColor()),
      size,
    );
  }

  later(fn: () => void, ms: number) {
    this.schedule(this.timers, fn, ms);
  }

  /** a big, luminous finale volley */
  finale() {
    const { w, h } = this;
    const at = (fn: () => void, ms: number) => this.schedule(this.volleyTimers, fn, ms);

    at(() => this.launch({ x: w * 0.22, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.02 }), 0);
    at(() => this.launch({ x: w * 0.78, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.02 }), 220);

    const n = Math.max(5, Math.round(14 * this.profile.showDensity));
    for (let i = 0; i < n; i++) {
      at(() => {
        const x = (((i % 7) + 0.5) / 7) * w + rand(-30, 30);
        this.launch({ x, targetY: rand(0.12, 0.4) * h });
      }, 650 + i * 220 + rand(0, 80));
    }

    at(() => this.launch({ x: w * 0.5, targetY: h * 0.2, type: 'willow', color: GOLD, size: 1.25 }), 4100);
    at(() => this.launch({ x: w * 0.34, targetY: h * 0.28, type: 'willow', color: GOLD, size: 1.08 }), 4350);
    at(() => this.launch({ x: w * 0.66, targetY: h * 0.28, type: 'willow', color: GOLD, size: 1.08 }), 4500);
    at(() => this.launch({ x: w * 0.5, targetY: h * 0.3, type: 'heart', color: HEART_PINK, size: 1.3 }), 5200);
  }

  /* ---------- internals ---------- */

  private onPointer = (e: PointerEvent) => {
    this.sfx.init();
    this.launch({ x: e.clientX, targetY: e.clientY });
  };

  private resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(this.profile.dprCap, window.devicePixelRatio || 1);
    this.w = rect.width;
    this.h = rect.height;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private add(
    x: number,
    y: number,
    vx: number,
    vy: number,
    o: {
      h: number;
      s?: number;
      max: number;
      size?: number;
      drag?: number;
      grav?: number;
      tw?: 0 | 1 | 2;
      sub?: boolean;
      halo?: boolean;
      cool?: boolean;
    },
  ) {
    if (this.sparks.length >= this.profile.maxSparks) return;
    const sat = o.s ?? 100;
    this.sparks.push({
      x,
      y,
      px: x,
      py: y,
      vx,
      vy,
      life: 0,
      max: o.max,
      h: o.h,
      s: sat,
      isWhite: sat < 20,
      size: o.size ?? 1,
      drag: o.drag ?? 0.95,
      grav: o.grav ?? this.h * 0.05,
      tw: o.tw ?? 0,
      sub: o.sub ?? false,
      phase: Math.random() * TAU,
      halo: (o.halo ?? true) && this.profile.halo,
      cool: o.cool ?? sat >= 20,
    });
  }

  private explode(x: number, y: number, type: ShellType, c: Color, size: number) {
    const S = Math.min(this.h * 0.78, this.w * 0.95) * clamp(size, 0.7, 1.4);
    const N = (n: number) => Math.max(6, Math.round(n * this.profile.particleScale));
    const hue = c[0];
    const sat = c[1];
    const isWhite = sat < 20;
    const pan = (x / this.w) * 2 - 1;
    const dist = 1 - y / this.h;
    this.sfx.boom(clamp(0.5 + size * 0.35, 0.4, 1), pan, 0.06 + dist * 0.18);

    // Dual-layer canvas sky flash + subtle horizon screen glow behind skyline
    if (this.flashes.length < this.profile.maxFlashes) {
      this.flashes.push({ x, y, h: hue, isWhite, a: 1, scale: clamp(size, 0.8, 1.35) });
    }
    this.glowLevel = Math.min(0.95, this.glowLevel + 0.38);
    if (this.glowEl) {
      this.glowEl.style.background = `radial-gradient(120% 70% at ${((x / this.w) * 100).toFixed(0)}% 100%, hsla(${quantHue(
        hue,
      )},${Math.max(40, sat)}%,60%,0.38), transparent 70%)`;
    }

    const ring = (
      n: number,
      sp: number,
      o: { max: number; drag?: number; grav?: number; size?: number; h?: number; s?: number },
      tilt = 1,
      rot = 0,
    ) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rot;
        const s = sp * rand(0.94, 1.06);
        this.add(x, y, Math.cos(a) * s, Math.sin(a) * s * tilt, {
          h: o.h ?? hue,
          s: o.s ?? sat,
          max: o.max,
          drag: o.drag,
          grav: o.grav,
          size: o.size,
        });
      }
    };

    switch (type) {
      case 'peony': {
        for (let i = 0, n = N(190); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.45 + 0.55 * Math.sqrt(Math.random())) * rand(0.9, 1.0);
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue,
            s: sat,
            max: 1.7 + Math.random() * 0.7,
            tw: Math.random() < 0.3 ? 1 : 0,
          });
        }
        // glowing inner core shifted +20° for jewel-like depth
        for (let i = 0, n = N(50); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * 0.4 * Math.sqrt(Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue + 20,
            s: sat,
            max: 1.5 + Math.random() * 0.4,
            size: 0.9,
          });
        }
        break;
      }
      case 'chrysanthemum': {
        for (let i = 0, n = N(150); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.7 + 0.3 * Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue,
            s: sat,
            max: 2.0 + Math.random() * 0.6,
            drag: 0.962,
            sub: Math.random() < 0.55,
            size: 1.1,
          });
        }
        break;
      }
      case 'willow': {
        const wh = isWhite ? 40 : hue === GOLD[0] ? 40 : Math.random() < 0.75 ? 40 : hue;
        for (let i = 0, n = N(120); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.35 + 0.5 * Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: wh,
            s: 100,
            max: 3.2 + Math.random() * 1.2,
            drag: 0.968,
            grav: this.h * 0.1,
            tw: Math.random() < 0.5 ? 1 : 0,
            size: 0.9,
          });
        }
        break;
      }
      case 'ring': {
        const tilt = 0.35 + Math.random() * 0.6;
        const rot = Math.random() * TAU;
        ring(N(100), S * 0.85, { max: 2.1, drag: 0.955, grav: this.h * 0.02, size: 1.1 }, tilt, rot);
        for (let i = 0, n = N(40); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * 0.25 * Math.random();
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue + 15,
            s: sat,
            max: 1.2,
            size: 0.8,
          });
        }
        break;
      }
      case 'heart': {
        const hh = sat > 20 ? hue : 345;
        const count = N(130);
        for (let i = 0; i < count; i++) {
          const t = (i / count) * TAU;
          const k = i % 3 ? 1 : 0.55 + Math.random() * 0.2;
          const sp = S * 0.052 * k;
          const vx = 16 * Math.pow(Math.sin(t), 3) * sp;
          const vy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * sp;
          this.add(x, y, vx, vy, {
            h: i % 3 ? hh : hh + 8,
            s: 100,
            max: 2.6,
            drag: 0.958,
            grav: this.h * 0.018,
            size: 1.15,
          });
        }
        break;
      }
      case 'crackle': {
        const ch = isWhite || Math.random() < 0.6 ? 42 : hue;
        for (let i = 0, n = N(110); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.45 + 0.5 * Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: ch,
            s: 100,
            max: 1.5 + Math.random() * 0.55,
            drag: 0.955,
            grav: this.h * 0.065,
            size: 1.05,
            sub: true,
            tw: 1,
          });
        }
        break;
      }
      case 'strobe': {
        for (let i = 0, n = N(130); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.38 + 0.52 * Math.sqrt(Math.random()));
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue,
            s: sat,
            max: 2.2 + Math.random() * 0.7,
            drag: 0.956,
            grav: this.h * 0.045,
            size: 1.08,
            tw: 2,
          });
        }
        break;
      }
      case 'double': {
        const c2 = pickColor();
        for (let i = 0, n = N(140); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.72 + 0.28 * Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: hue,
            s: sat,
            max: 1.9 + Math.random() * 0.6,
            drag: 0.956,
            size: 1.1,
            tw: Math.random() < 0.25 ? 1 : 0,
          });
        }
        for (let i = 0, n = N(75); i < n; i++) {
          const a = Math.random() * TAU;
          const sp = S * (0.35 + 0.24 * Math.random());
          this.add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, {
            h: c2[0],
            s: c2[1],
            max: 1.5 + Math.random() * 0.45,
            drag: 0.952,
            size: 0.95,
          });
        }
        break;
      }
    }
  }

  private autoLaunch() {
    const narrow = this.w < 640;
    if (this.mode === 'idle') {
      // On desktop keep the centre clear for the envelope; on phones the letter is
      // docked at the bottom, so use the wide-open upper sky instead.
      const x = narrow
        ? rand(0.16, 0.84) * this.w
        : (Math.random() < 0.5 ? rand(0.08, 0.34) : rand(0.66, 0.92)) * this.w;
      this.launch({
        x,
        targetY: (narrow ? rand(0.1, 0.28) : rand(0.14, 0.38)) * this.h,
        size: narrow ? 0.78 : 0.85,
      });
    } else {
      const count = this.profile.tier === 'minimal' || this.profile.tier === 'low' ? 1 : Math.random() < 0.25 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        this.later(() => this.launch({ targetY: rand(0.12, 0.36) * this.h }), i * 230);
      }
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const rawDt = (now - this.last) / 1000;
    this.last = now;
    // Don't burn battery on hidden tabs (and don't fast-forward the simulation).
    if (document.hidden) return;
    this.updatePerf(rawDt);
    const dt = clamp(rawDt, 0.001, 0.05);
    const ctx = this.ctx;
    const { w, h } = this;

    // auto launching (paused during choreographed show so acts stay crisp & balanced)
    if (this.mode !== 'off' && !this.showActive) {
      this.autoTimer -= dt;
      if (this.autoTimer <= 0) {
        this.autoLaunch();
        const scale = this.profile.autoIntervalScale;
        this.autoTimer = (this.mode === 'show' ? rand(1.1, 2.3) : rand(2.2, 3.8)) * scale;
      }
    }

    // Long, silky ribbon trail fade (canvas remains transparent over SkyBackdrop)
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = `rgba(0,0,0,${1 - Math.pow(0.88, dt * 60)})`;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'lighter';

    // Rockets: eased ascent, organic wobble, gapless color-matched twinkling tail
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.u += dt / r.dur;
      const clampedU = Math.min(r.u, 1);
      const ease = 1 - Math.pow(1 - clampedU, 2);
      const x = r.x0 + (r.tx - r.x0) * clampedU + Math.sin(clampedU * 9 + r.ph) * 4 * (1 - clampedU);
      const y = r.y0 + (r.ty - r.y0) * ease;
      const lx = r.lx === undefined ? x : r.lx;
      const ly = r.ly === undefined ? y : r.ly;
      const n = Math.max(1, Math.ceil(Math.hypot(x - lx, y - ly) / this.profile.rocketTrailStep));
      const th = r.color[0];
      const isWhite = r.color[1] < 20;

      for (let k = 1; k <= n; k++) {
        const f = k / n;
        this.add(
          lx + (x - lx) * f,
          ly + (y - ly) * f,
          rand(-13, 13),
          rand(20, 60),
          {
            h: th + rand(-9, 9),
            s: r.color[1],
            max: rand(0.45, 0.95),
            drag: 0.92,
            grav: h * 0.06,
            size: rand(0.55, 0.8),
            tw: 1,
            halo: false,
            cool: false,
          },
        );
      }
      r.lx = x;
      r.ly = y;

      const dim = 1 - 0.75 * Math.max(0, (r.u - 0.78) / 0.22);
      const fl = 0.75 + Math.random() * 0.25;
      ctx.globalAlpha = 0.4 * dim * fl;
      ctx.drawImage(glowSprite(th, isWhite), x - 22, y - 22, 44, 44);
      ctx.globalAlpha = dim;
      ctx.drawImage(starSprite(th, isWhite), x - 5, y - 5, 10, 10);

      if (r.u >= 1) {
        this.explode(x, y, r.type, r.color, r.size);
        this.rockets.splice(i, 1);
      }
    }

    // Dual-layer sky flash + warm-gold ignition core
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      const z = h * 0.36 * f.scale;
      ctx.globalAlpha = f.a * f.a * 0.52;
      ctx.drawImage(glowSprite(f.h, f.isWhite), f.x - z, f.y - z * 0.8, 2 * z, 1.6 * z);
      ctx.globalAlpha = Math.pow(f.a, 3);
      ctx.drawImage(glowSprite(45), f.x - h * 0.06, f.y - h * 0.06, h * 0.12, h * 0.12);
      f.a -= dt * 2.4;
      if (f.a <= 0) this.flashes.splice(i, 1);
    }

    // Sparks: crisp streak + glowing bokeh core + ember cooling + soft lens bloom
    ctx.lineCap = 'round';
    const emberSpr = starSprite(22);
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      const t = p.life / p.max;
      if (t >= 1) {
        if (p.sub) {
          for (let k = 0; k < 5; k++) {
            const a = Math.random() * TAU;
            const sp = h * 0.14 * Math.random();
            this.add(p.x, p.y, Math.cos(a) * sp, Math.sin(a) * sp, {
              h: 48,
              s: 100,
              max: 0.3 + Math.random() * 0.25,
              drag: 0.9,
              grav: h * 0.03,
              size: 0.5,
              tw: 1,
              halo: false,
            });
          }
          this.sfx.crackle((p.x / w) * 2 - 1, 0.12);
        }
        this.sparks[i] = this.sparks[this.sparks.length - 1];
        this.sparks.pop();
        continue;
      }

      const f = Math.pow(p.drag, dt * 60);
      p.vx *= f;
      p.vy = p.vy * f + p.grav * dt;
      p.px = p.x;
      p.py = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;

      let a = Math.pow(1 - t, 1.4);
      if (p.tw === 1) a *= 0.3 + Math.random() * 0.7;
      else if (p.tw === 2) a *= Math.sin(p.life * 38 + p.phase) > 0.1 ? 1 : 0.05;

      // Crisp bright motion streak
      const light = p.isWhite ? 92 : 62 + 25 * (1 - t);
      ctx.globalAlpha = a;
      ctx.strokeStyle = `hsl(${p.h | 0},${p.s}%,${light}%)`;
      ctx.lineWidth = p.size * 1.1;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      // Bokeh star tip with initial flash pop (t < 0.08)
      const z = p.size * (6 + (t < 0.08 ? 9 : 0));
      const m = p.cool ? clamp((t - 0.55) / 0.35, 0, 1) : 0;
      const spr = starSprite(p.h, p.isWhite);
      ctx.globalAlpha = a * (1 - m);
      ctx.drawImage(spr, p.x - z, p.y - z, 2 * z, 2 * z);
      if (m > 0) {
        ctx.globalAlpha = a * m;
        ctx.drawImage(emberSpr, p.x - z, p.y - z, 2 * z, 2 * z);
      }

      // Wide soft atmospheric bloom halo while star burns bright
      if (p.halo && t < 0.45) {
        ctx.globalAlpha = a * 0.16;
        ctx.drawImage(spr, p.x - z * 3.2, p.y - z * 3.2, z * 6.4, z * 6.4);
      }
    }

    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // Horizon glow behind the skyline
    this.glowLevel *= Math.exp(-dt * 2.8);
    if (this.glowEl) this.glowEl.style.opacity = Math.min(0.85, this.glowLevel).toFixed(3);
  };
}
