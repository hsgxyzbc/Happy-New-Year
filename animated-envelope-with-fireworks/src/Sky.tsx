import { useEffect, useMemo, useRef } from 'react';

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Smooth 2D value noise + FBM for spherical lunar regolith */
function hash2(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2(x: number, y: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves: number, seed: number): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += amp * noise2(x * freq, y * freq, seed + i * 31);
    norm += amp;
    amp *= 0.5;
    freq *= 2.04;
  }
  return val / norm;
}

interface CStar {
  id: string;
  x: number;
  y: number;
  r: number;
  c?: string;
  spike?: boolean;
  tw?: number;
}

interface ConstellationDef {
  name: string;
  stars: CStar[];
  edges: [string, string][];
  hero?: boolean;
  nebula?: { x: number; y: number; rx: number; ry: number; color: string; opacity: number; rot?: number };
  cluster?: { cx: number; cy: number; rx: number; ry: number; count: number; seed: number; color: string };
}

/* Astronomically inspired sky map on 1440×900 (preserveAspectRatio="xMidYMid slice").
 * No labels; subtle gossamer connections; Cancer remains clearly the brightest.
 */
const CONSTELLATIONS: ConstellationDef[] = [
  /* -------------------- CANCER — HERO / BRIGHTEST -------------------- */
  {
    name: 'Cancer',
    hero: true,
    nebula: { x: 678, y: 128, rx: 102, ry: 68, color: '#f7dfa8', opacity: 0.042, rot: -10 },
    cluster: { cx: 678, cy: 129, rx: 21, ry: 15, count: 24, seed: 44, color: '#fff3d6' },
    stars: [
      { id: 'iot', x: 676, y: 60, r: 4.1, c: '#ffe7b4', spike: true, tw: 3.1 },
      { id: 'gam', x: 668, y: 108, r: 4.5, c: '#fcfdff', spike: true, tw: 2.7 },
      { id: 'del', x: 688, y: 148, r: 4.8, c: '#ffebb9', spike: true, tw: 3.4 },
      { id: 'bet', x: 758, y: 202, r: 5.2, c: '#ffd498', spike: true, tw: 2.9 },
      { id: 'alp', x: 608, y: 198, r: 4.4, c: '#eef5ff', spike: true, tw: 3.6 },
    ],
    edges: [
      ['iot', 'gam'],
      ['gam', 'del'],
      ['del', 'bet'],
      ['del', 'alp'],
    ],
  },

  /* ----------------------- PLEIADES (M45) ----------------------- */
  {
    name: 'Pleiades',
    nebula: { x: 1038, y: 170, rx: 56, ry: 38, color: '#7db0e8', opacity: 0.11, rot: -18 },
    cluster: { cx: 1038, cy: 170, rx: 32, ry: 22, count: 16, seed: 45, color: '#d4e6fc' },
    stars: [
      { id: 'alc', x: 1038, y: 172, r: 3.1, c: '#d8ecff', spike: true, tw: 3.2 },
      { id: 'atl', x: 1068, y: 184, r: 2.4, c: '#cee2fa', tw: 4.1 },
      { id: 'ple', x: 1072, y: 172, r: 1.85, c: '#dcecff' },
      { id: 'mer', x: 1022, y: 186, r: 2.35, c: '#cce4fc', tw: 3.8 },
      { id: 'mai', x: 1024, y: 158, r: 2.55, c: '#d8ecff', tw: 2.9 },
      { id: 'tay', x: 1008, y: 154, r: 2.15, c: '#cfe5fc' },
      { id: 'ele', x: 1002, y: 174, r: 2.45, c: '#d8ecff', tw: 4.4 },
    ],
    edges: [
      ['atl', 'alc'],
      ['atl', 'ple'],
      ['alc', 'mer'],
      ['alc', 'mai'],
      ['mai', 'tay'],
      ['tay', 'ele'],
      ['ele', 'mer'],
    ],
  },

  /* ------------------- URSA MAJOR (BIG DIPPER) ------------------- */
  {
    name: 'Ursa Major',
    stars: [
      { id: 'alk', x: 88, y: 162, r: 2.65, c: '#d2e4ff', tw: 3.8 },
      { id: 'miz', x: 146, y: 158, r: 2.55, c: '#eef4ff', tw: 3.3 },
      { id: 'alc2', x: 151, y: 151, r: 1.15, c: '#ffffff' },
      { id: 'ali', x: 198, y: 182, r: 2.75, c: '#eef5ff', tw: 4.2 },
      { id: 'meg', x: 244, y: 204, r: 2.05, c: '#e4eefc' },
      { id: 'phe', x: 256, y: 266, r: 2.45, c: '#e8f1ff', tw: 4.7 },
      { id: 'mer', x: 356, y: 262, r: 2.55, c: '#eef5ff', tw: 3.9 },
      { id: 'dub', x: 368, y: 194, r: 2.95, c: '#ffe0ae', tw: 3.5 },
    ],
    edges: [
      ['alk', 'miz'],
      ['miz', 'ali'],
      ['ali', 'meg'],
      ['meg', 'phe'],
      ['phe', 'mer'],
      ['mer', 'dub'],
      ['dub', 'meg'],
    ],
  },

  /* ------------------ URSA MINOR (LITTLE DIPPER) ----------------- */
  {
    name: 'Ursa Minor',
    stars: [
      { id: 'pol', x: 404, y: 54, r: 3.05, c: '#fff4da', spike: true, tw: 3.0 },
      { id: 'yil', x: 438, y: 74, r: 1.65, c: '#e2ecff' },
      { id: 'eps', x: 468, y: 98, r: 1.75, c: '#e8f0fc' },
      { id: 'zet', x: 486, y: 124, r: 1.85, c: '#dce8fc' },
      { id: 'eta', x: 526, y: 132, r: 1.65, c: '#e4eefc' },
      { id: 'phe2', x: 534, y: 102, r: 2.15, c: '#eef4ff', tw: 4.5 },
      { id: 'koc', x: 492, y: 94, r: 2.55, c: '#ffd9a6', tw: 3.7 },
    ],
    edges: [
      ['pol', 'yil'],
      ['yil', 'eps'],
      ['eps', 'zet'],
      ['zet', 'eta'],
      ['eta', 'phe2'],
      ['phe2', 'koc'],
      ['koc', 'zet'],
    ],
  },

  /* ----------------------- ORION (HUNTER) ----------------------- */
  {
    name: 'Orion',
    nebula: { x: 1216, y: 534, rx: 10, ry: 6.5, color: '#d89ab4', opacity: 0.095, rot: 12 },
    stars: [
      { id: 'mei', x: 1206, y: 368, r: 1.85, c: '#dceaff' },
      { id: 'bet', x: 1152, y: 422, r: 3.25, c: '#ffc08c', spike: true, tw: 3.4 },
      { id: 'bel', x: 1266, y: 416, r: 2.65, c: '#cde3ff', tw: 4.0 },
      { id: 'aln', x: 1192, y: 496, r: 2.45, c: '#d8ecff', tw: 3.1 },
      { id: 'alm', x: 1214, y: 492, r: 2.65, c: '#e8f3ff', tw: 2.8 },
      { id: 'min', x: 1236, y: 486, r: 2.35, c: '#d2e8ff', tw: 3.9 },
      { id: 'swd', x: 1216, y: 534, r: 1.65, c: '#f2d0dc' },
      { id: 'sai', x: 1168, y: 598, r: 2.45, c: '#d8eaff', tw: 4.6 },
      { id: 'rig', x: 1278, y: 586, r: 3.25, c: '#c2ddff', spike: true, tw: 2.9 },
    ],
    edges: [
      ['mei', 'bet'],
      ['mei', 'bel'],
      ['bet', 'bel'],
      ['bet', 'aln'],
      ['bel', 'min'],
      ['aln', 'alm'],
      ['alm', 'min'],
      ['aln', 'sai'],
      ['min', 'rig'],
      ['sai', 'rig'],
      ['alm', 'swd'],
    ],
  },

  /* ---------------------- CASSIOPEIA (W) ---------------------- */
  {
    name: 'Cassiopeia',
    stars: [
      { id: 'cap', x: 128, y: 392, r: 2.45, c: '#fff1d8', tw: 4.2 },
      { id: 'sch', x: 180, y: 448, r: 2.75, c: '#ffd9a8', tw: 3.6 },
      { id: 'gam', x: 230, y: 404, r: 2.65, c: '#cfe5ff', tw: 2.9 },
      { id: 'ruc', x: 280, y: 444, r: 2.35, c: '#e6f0ff', tw: 4.8 },
      { id: 'seg', x: 326, y: 382, r: 2.15, c: '#cde2ff', tw: 4.1 },
    ],
    edges: [
      ['cap', 'sch'],
      ['sch', 'gam'],
      ['gam', 'ruc'],
      ['ruc', 'seg'],
    ],
  },

  /* ----------------- CYGNUS (NORTHERN CROSS) ------------------ */
  {
    name: 'Cygnus',
    stars: [
      { id: 'den', x: 966, y: 344, r: 3.05, c: '#e0efff', spike: true, tw: 3.5 },
      { id: 'sad', x: 978, y: 416, r: 2.45, c: '#fff0ce', tw: 4.0 },
      { id: 'alb', x: 994, y: 504, r: 2.35, c: '#ffdca8', tw: 3.3 },
      { id: 'gie', x: 902, y: 446, r: 2.25, c: '#ffe3be', tw: 4.6 },
      { id: 'faw', x: 1054, y: 392, r: 2.15, c: '#dceaff', tw: 4.2 },
    ],
    edges: [
      ['den', 'sad'],
      ['sad', 'alb'],
      ['gie', 'sad'],
      ['sad', 'faw'],
    ],
  },

  /* ----------------------- LYRA (VEGA) ------------------------ */
  {
    name: 'Lyra',
    stars: [
      { id: 'veg', x: 368, y: 516, r: 3.05, c: '#d0e6ff', spike: true, tw: 2.8 },
      { id: 'eps', x: 392, y: 530, r: 1.65, c: '#e8f1ff' },
      { id: 'zet', x: 382, y: 548, r: 1.75, c: '#edf4ff' },
      { id: 'del', x: 404, y: 560, r: 1.85, c: '#ffe3bd' },
      { id: 'bet', x: 376, y: 584, r: 2.15, c: '#e4efff', tw: 3.9 },
      { id: 'gam', x: 402, y: 588, r: 2.05, c: '#dceaff', tw: 4.4 },
    ],
    edges: [
      ['veg', 'eps'],
      ['veg', 'zet'],
      ['eps', 'zet'],
      ['zet', 'del'],
      ['zet', 'bet'],
      ['del', 'gam'],
      ['bet', 'gam'],
    ],
  },
];

/* Realistic Planckian B-V star colors */
const STAR_COLORS = [
  '#cfe2ff', // B blue-white
  '#eef4ff', // A white-blue
  '#ffffff', // A/F pure white
  '#fff9ef', // F warm white
  '#fff1d4', // G solar cream
  '#ffddb2', // K amber
  '#ffc69e', // M pale peach-orange
];

/* -------------------- PHOTOREALISTIC LUNAR CANVAS -------------------- */

const MARIA: { x: number; y: number; rx: number; ry: number; rot: number; strength: number }[] = [
  // Authentic approximate Earth-facing lunar maria on unit disc [-1..1]
  { x: -0.44, y: -0.06, rx: 0.34, ry: 0.42, rot: -0.25, strength: 0.56 }, // Oceanus Procellarum
  { x: -0.2, y: -0.34, rx: 0.28, ry: 0.24, rot: 0.12, strength: 0.62 }, // Mare Imbrium
  { x: 0.16, y: -0.3, rx: 0.18, ry: 0.17, rot: -0.1, strength: 0.58 }, // Mare Serenitatis
  { x: 0.32, y: -0.06, rx: 0.2, ry: 0.18, rot: 0.22, strength: 0.6 }, // Mare Tranquillitatis
  { x: 0.56, y: -0.16, rx: 0.1, ry: 0.08, rot: 0.1, strength: 0.62 }, // Mare Crisium
  { x: 0.48, y: 0.16, rx: 0.16, ry: 0.18, rot: -0.15, strength: 0.5 }, // Mare Fecunditatis
  { x: 0.26, y: 0.26, rx: 0.11, ry: 0.1, rot: 0.05, strength: 0.46 }, // Mare Nectaris
  { x: -0.18, y: 0.28, rx: 0.21, ry: 0.16, rot: 0.18, strength: 0.44 }, // Mare Nubium
  { x: -0.46, y: 0.3, rx: 0.12, ry: 0.1, rot: -0.2, strength: 0.46 }, // Mare Humorum
];

const RAY_CRATERS = [
  { x: -0.11, y: 0.62, r: 0.036, rays: 14, len: 0.52, seed: 71, bright: 0.45 }, // Tycho
  { x: -0.28, y: -0.08, r: 0.034, rays: 10, len: 0.28, seed: 73, bright: 0.34 }, // Copernicus
  { x: -0.5, y: -0.06, r: 0.022, rays: 7, len: 0.18, seed: 79, bright: 0.24 }, // Kepler
];

function RealisticMoon() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const size = 288;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(size, size);
    const data = img.data;
    const half = size * 0.5;
    const radius = size * 0.482;

    // Upper-right sunlight vector (matches scene; ~92% waxing gibbous with natural terminator)
    const lx = 0.4;
    const ly = -0.3;
    const lz = Math.sqrt(1 - lx * lx - ly * ly);

    const rng = mulberry32(4207);
    const craters = Array.from({ length: 85 }, () => {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * 0.9;
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d,
        r: 0.011 + Math.pow(rng(), 2.6) * 0.068,
        depth: 0.16 + rng() * 0.34,
        seed: Math.floor(rng() * 1000),
      };
    });

    for (let py = 0; py < size; py++) {
      for (let px = 0; px < size; px++) {
        const dx = (px + 0.5 - half) / radius;
        const dy = (py + 0.5 - half) / radius;
        const r2 = dx * dx + dy * dy;
        const idx = (py * size + px) * 4;
        if (r2 > 1.02) {
          data[idx + 3] = 0;
          continue;
        }
        const rr = Math.min(1, Math.sqrt(r2));
        const nz = Math.sqrt(Math.max(0, 1 - rr * rr));

        // Pseudo-spherical coords so features compress realistically near the lunar limb
        const sx = dx / (0.46 + 0.54 * nz);
        const sy = dy / (0.46 + 0.54 * nz);

        // Multi-octave rocky highland & regolith micro-texture
        const baseN = fbm(sx * 2.9 + 4.2, sy * 2.9 + 1.9, 5, 11);
        const midN = fbm(sx * 8.4 + 1.3, sy * 8.4 + 6.7, 4, 29);
        const fineN = fbm(sx * 22 + 3.1, sy * 22 + 9.4, 3, 47);
        const gritN = noise2(sx * 46 + 2, sy * 46 + 8, 83);

        // Organic domain-warped dark basaltic maria
        const wx = dx + (baseN - 0.5) * 0.18 + (midN - 0.5) * 0.07;
        const wy = dy + (midN - 0.5) * 0.15 + (baseN - 0.5) * 0.07;
        let mare = 0;
        for (const m of MARIA) {
          const cos = Math.cos(m.rot);
          const sin = Math.sin(m.rot);
          const ux = ((wx - m.x) * cos - (wy - m.y) * sin) / m.rx;
          const uy = ((wx - m.x) * sin + (wy - m.y) * cos) / m.ry;
          const d2 = ux * ux + uy * uy;
          if (d2 < 1.35) {
            const t = Math.max(0, 1 - d2 / 1.3);
            mare = Math.max(mare, t * t * (3 - 2 * t) * m.strength);
          }
        }
        mare = Math.min(0.8, mare * (0.7 + midN * 0.5 + fineN * 0.22));

        // Highland albedo minus maria, textured by fine lunar regolith grit
        let albedo =
          0.79 +
          (baseN - 0.5) * 0.19 +
          (midN - 0.5) * 0.16 +
          (fineN - 0.5) * 0.12 +
          (gritN - 0.5) * 0.065;
        albedo = albedo * (1 - mare * 0.52) + 0.22 * mare * 0.24;

        // Irregular noise-broken wispy ejecta rays (no symmetrical flower petals!)
        let rayLight = 0;
        for (const rc of RAY_CRATERS) {
          const cdx = dx - rc.x;
          const cdy = dy - rc.y;
          const cd = Math.sqrt(cdx * cdx + cdy * cdy);
          if (cd < rc.len) {
            const ang = Math.atan2(cdy, cdx);
            // Irregular angular bands broken up by multi-frequency noise along radius & angle
            const dirX = Math.cos(ang);
            const dirY = Math.sin(ang);
            const streakA = fbm(dirX * 5.2 + rc.seed * 0.13, dirY * 5.2 + cd * 0.9, 3, rc.seed);
            const streakB = noise2(dirX * 13 + cd * 2.4, dirY * 13 - cd * 1.1, rc.seed + 19);
            const rayMask = Math.pow(Math.max(0, (streakA * 0.65 + streakB * 0.35 - 0.48) * 2.1), 2.4);
            const falloff = Math.pow(1 - cd / rc.len, 1.55);
            rayLight += rayMask * falloff * rc.bright * 0.34;
            if (cd < rc.r * 1.5) {
              const halo = Math.max(0, 1 - cd / (rc.r * 1.5));
              rayLight += halo * halo * 0.18 * (0.7 + fineN * 0.5);
            }
          }
        }
        albedo = Math.min(1.02, albedo + rayLight);

        // Soft terrain-integrated craters (blended with local noise so they never look drawn!)
        let nx = dx + (fineN - 0.5) * 0.12;
        let ny = dy + (midN - 0.5) * 0.08;
        let cz = nz;
        let cTint = 0;
        for (let c = 0; c < craters.length; c++) {
          const cr = craters[c];
          const cdx = dx - cr.x;
          const cdy = dy - cr.y;
          const d2 = cdx * cdx + cdy * cdy;
          const rOut = cr.r * 1.45;
          if (d2 > rOut * rOut) continue;
          const d = Math.sqrt(d2);
          const u = (d / cr.r) * (0.94 + fineN * 0.12);
          if (u < 1.38 && d > 0.0001) {
            const slope =
              u < 0.8
                ? Math.sin((u / 0.8) * Math.PI * 0.5) * 0.18 * cr.depth
                : u < 1.06
                  ? -Math.sin(((u - 0.8) / 0.26) * Math.PI) * 0.26 * cr.depth
                  : -Math.pow((1.38 - u) / 0.32, 1.6) * 0.09 * cr.depth;
            nx += (cdx / d) * slope;
            ny += (cdy / d) * slope;
            const fade = Math.max(0, 1 - mare * 0.35);
            cTint +=
              (u > 0.85 && u < 1.1
                ? 0.03 * cr.depth
                : u < 0.78
                  ? -0.022 * cr.depth
                  : 0) * fade;
          }
        }
        const nLen = Math.sqrt(nx * nx + ny * ny + cz * cz);
        nx /= nLen;
        ny /= nLen;
        cz /= nLen;

        // Dusty Hapke/Oren-Nayar lunar shading + soft earthshine limb glow
        const ndl = nx * lx + ny * ly + cz * lz;
        const lit = Math.max(0, ndl);
        const phase = Math.pow(lit, 0.48);
        const limb = Math.pow(nz, 0.22);
        const earthshine = 0.08 + 0.07 * (1 - lit);
        const shade = phase * (0.86 + 0.14 * limb) + earthshine * (1 - phase * 0.82);

        const lum = Math.min(1, Math.max(0, (albedo + cTint) * shade));

        // Authentic neutral silver-ivory lunar tone with cool slate maria & faint blue earthshine
        const warmR = 1.01 - mare * 0.05;
        const warmG = 0.995 - mare * 0.02;
        const warmB = 0.955 + mare * 0.045 + earthshine * 0.28;

        const rCol = Math.min(255, Math.round(lum * 250 * warmR));
        const gCol = Math.min(255, Math.round(lum * 248 * warmG));
        const bCol = Math.min(255, Math.round(lum * 242 * warmB));

        // Soft feathered edge blending naturally into atmospheric Mie corona
        const edgeAlpha = rr > 0.975 ? Math.max(0, 1 - (rr - 0.975) / 0.042) : 1;
        data[idx] = rCol;
        data[idx + 1] = gCol;
        data[idx + 2] = bCol;
        data[idx + 3] = Math.round(edgeAlpha * 255);
      }
    }

    ctx.putImageData(img, 0, 0);
  }, []);

  return (
    <div
      className="moon-wrap pointer-events-none absolute right-[6%] top-[6%] h-16 w-16 sm:h-24 sm:w-24"
      aria-hidden
    >
      {/* Multi-stage atmospheric Mie-scattering corona */}
      <div className="moon-corona" />
      <canvas
        ref={canvasRef}
        className="moon-disc relative z-10 h-full w-full rounded-full"
      />
    </div>
  );
}

/* --------------- PHYSICALLY ACCURATE BALLISTIC METEORS --------------- */

interface Meteor {
  sx: number; // start x
  sy: number; // start y
  dx: number; // unit direction x (always down-left away from radiant)
  dy: number; // unit direction y
  speed: number; // px / s (constant ballistic speed!)
  maxDist: number; // total ablation distance before burnout
  trailLen: number; // max ionized plasma wake length
  age: number; // seconds since ignition
  flightDur: number; // maxDist / speed
  trainFade: number; // seconds for persistent ionized train to dissipate
  bright: number; // 0.65..1.15
  warm: boolean; // sodium/magnesium gold vs [O I] blue-green tint
  sparks: { d: number; off: number; birth: number; life: number; size: number }[];
}

function MeteorCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const meteors: Meteor[] = [];
    let nextSpawn = 1.6 + Math.random() * 2.2;
    let last = performance.now();
    let raf = 0;
    let paused = document.hidden;

    const spawn = () => {
      const span = Math.max(w, h);
      // Single consistent upper-right celestial radiant (real meteor-shower perspective!)
      const rx = w * 0.5 + span * 0.62;
      const ry = -span * 0.34;

      // Spawn strictly inside visible high-altitude sky (never off the right edge!)
      const sx = w * (0.28 + Math.random() * 0.60);
      const sy = h * (0.045 + Math.random() * 0.22);

      const vx = sx - rx;
      const vy = sy - ry;
      const vlen = Math.hypot(vx, vy) || 1;
      const dx = vx / vlen;
      const dy = vy / vlen;

      // Guarantee meteor burns out well above skyline (y <= 0.62h) and inside left margin
      const maxYDist = (h * 0.62 - sy) / Math.max(0.15, dy);
      const maxXDist = (sx - w * 0.04) / Math.max(0.15, -dx);
      const safeDist = Math.max(110, Math.min(maxYDist, maxXDist));
      const maxDist = Math.min(safeDist, span * (0.18 + Math.random() * 0.16));

      const speed = span * (0.34 + Math.random() * 0.16); // crisp constant ballistic speed
      const flightDur = maxDist / speed;
      const trailLen = Math.min(maxDist * 0.85, span * (0.095 + Math.random() * 0.065));
      const bright = 0.72 + Math.random() * 0.42;
      const warm = Math.random() < 0.45;

      const sparks = Array.from({ length: Math.floor(4 + Math.random() * 6) }, () => {
        const birthFrac = 0.14 + Math.random() * 0.62;
        return {
          d: birthFrac * maxDist,
          off: (Math.random() - 0.5) * 1.4, // microscopic wake scatter, straight path
          birth: birthFrac * flightDur,
          life: 0.14 + Math.random() * 0.2,
          size: 0.55 + Math.random() * 0.75,
        };
      });

      meteors.push({
        sx,
        sy,
        dx,
        dy,
        speed,
        maxDist,
        trailLen,
        age: 0,
        flightDur,
        trainFade: 0.42 + Math.random() * 0.38,
        bright,
        warm,
        sparks,
      });
    };

    const onVis = () => {
      paused = document.hidden;
      if (!paused) last = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (paused) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      nextSpawn -= dt;
      if (nextSpawn <= 0 && meteors.length < 2) {
        spawn();
        nextSpawn = 3.2 + Math.random() * 5.2;
      }

      ctx.clearRect(0, 0, w, h);
      if (meteors.length === 0) return;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.age += dt;
        const totalLife = m.flightDur + m.trainFade;
        if (m.age >= totalLife) {
          meteors.splice(i, 1);
          continue;
        }

        // Exact linear ballistic position — zero stuttering, zero curve, zero squish!
        const flying = m.age <= m.flightDur;
        const headDist = Math.min(m.maxDist, m.speed * m.age);
        const tailStartDist = flying
          ? Math.max(0, headDist - m.trailLen)
          : Math.max(0, m.maxDist - m.trailLen * (1 - ((m.age - m.flightDur) / m.trainFade) * 0.35));

        const hx = m.sx + m.dx * headDist;
        const hy = m.sy + m.dy * headDist;
        const tx = m.sx + m.dx * tailStartDist;
        const ty = m.sy + m.dy * tailStartDist;

        // Smooth physical light curve: rapid atmospheric ignition -> steady plateau -> burnout fade
        const u = Math.min(1, m.age / m.flightDur);
        const headEnv = flying
          ? Math.min(1, u / 0.1) * Math.pow(1 - Math.max(0, (u - 0.72) / 0.28), 1.45)
          : 0;
        const trainEnv = flying
          ? Math.min(1, u / 0.08)
          : Math.pow(Math.max(0, 1 - (m.age - m.flightDur) / m.trainFade), 1.9);

        const a = m.bright * trainEnv;
        const midTint = m.warm ? '255, 218, 168' : '188, 228, 255';
        const ionTint = m.warm ? '196, 178, 152' : '130, 218, 208'; // authentic [O I] teal-green tail

        // Soft outer ionized plasma wake
        const glowGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        glowGrad.addColorStop(0, `rgba(255, 255, 255, ${0.26 * a})`);
        glowGrad.addColorStop(0.18, `rgba(${midTint}, ${0.22 * a})`);
        glowGrad.addColorStop(0.58, `rgba(${ionTint}, ${0.09 * a})`);
        glowGrad.addColorStop(1, 'rgba(130, 190, 220, 0)');
        ctx.strokeStyle = glowGrad;
        ctx.lineWidth = flying ? 3.8 : 2.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Crisp razor-thin incandescent core streak
        const coreGrad = ctx.createLinearGradient(hx, hy, tx, ty);
        coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95 * a})`);
        coreGrad.addColorStop(0.12, `rgba(${midTint}, ${0.72 * a})`);
        coreGrad.addColorStop(0.45, `rgba(${ionTint}, ${0.28 * a})`);
        coreGrad.addColorStop(1, 'rgba(140, 195, 230, 0)');
        ctx.strokeStyle = coreGrad;
        ctx.lineWidth = flying ? 1.25 : 0.75;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        // Subtle ablating micro-sparks left along the exact wake path
        const px = -m.dy;
        const py = m.dx;
        for (const sp of m.sparks) {
          const sAge = m.age - sp.birth;
          if (sAge > 0 && sAge < sp.life) {
            const sf = 1 - sAge / sp.life;
            const sx2 = m.sx + m.dx * sp.d + px * sp.off;
            const sy2 = m.sy + m.dy * sp.d + py * sp.off;
            ctx.fillStyle = `rgba(${midTint}, ${0.65 * sf * m.bright})`;
            ctx.beginPath();
            ctx.arc(sx2, sy2, sp.size * sf, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Pinpoint circular incandescent bolide coma (never squished!)
        if (headEnv > 0.01) {
          const comaR = 10.5 * m.bright;
          const coma = ctx.createRadialGradient(hx, hy, 0, hx, hy, comaR);
          coma.addColorStop(0, `rgba(255, 255, 255, ${0.98 * headEnv * m.bright})`);
          coma.addColorStop(0.16, `rgba(255, 252, 245, ${0.72 * headEnv * m.bright})`);
          coma.addColorStop(0.42, `rgba(${midTint}, ${0.24 * headEnv * m.bright})`);
          coma.addColorStop(1, 'rgba(180, 220, 255, 0)');
          ctx.fillStyle = coma;
          ctx.beginPath();
          ctx.arc(hx, hy, comaR, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  return <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}

/* ----------------------------- SKY BACKDROP ----------------------------- */

export function SkyBackdrop() {
  const { bgStars, mwStars, clusterStars, milks, rifts } = useMemo(() => {
    const r = mulberry32(19);
    const bgStars = Array.from({ length: 360 }, () => {
      const tier = r();
      const s = tier < 0.055 ? 2.4 + r() * 0.85 : tier < 0.26 ? 1.45 + r() * 0.5 : 0.65 + r() * 0.5;
      return {
        x: r() * 1440,
        y: Math.pow(r(), 1.48) * 740,
        s,
        color: STAR_COLORS[(r() * STAR_COLORS.length) | 0],
        alpha: tier < 0.055 ? 0.94 : tier < 0.26 ? 0.64 : 0.18 + r() * 0.34,
        twinkle: r() < 0.36,
        d: 2.6 + r() * 4.4,
        delay: -r() * 6,
      };
    });

    // Dense faint unresolved stars concentrated along the diagonal Milky Way plane
    const mwStars = Array.from({ length: 185 }, () => {
      const t = r();
      const cx = 60 + t * 1340;
      const cy = 650 - t * 560;
      const spread = (r() + r() - 1) * 105; // Gaussian-ish concentration toward core
      return {
        x: cx + spread * 0.42,
        y: cy + spread * 0.9,
        r: 0.38 + r() * 0.62,
        c: r() < 0.32 ? '#ffe9cc' : r() < 0.65 ? '#e8f0fc' : '#ffffff',
        o: 0.14 + r() * 0.3,
      };
    });

    // Deterministic shimmering dust stars inside M44 Beehive (Cancer) & M45 Pleiades
    const clusterStars = CONSTELLATIONS.flatMap((c) => {
      if (!c.cluster) return [];
      const cr = mulberry32(c.cluster.seed);
      return Array.from({ length: c.cluster.count }, (_, idx) => {
        const a = cr() * Math.PI * 2;
        const d = Math.sqrt(cr());
        return {
          key: `${c.name}-${idx}`,
          x: c.cluster!.cx + Math.cos(a) * d * c.cluster!.rx,
          y: c.cluster!.cy + Math.sin(a) * d * c.cluster!.ry,
          r: (c.hero ? 0.85 : 0.7) + cr() * (c.hero ? 1.1 : 0.8),
          c: c.cluster!.color,
          o: (c.hero ? 0.46 : 0.3) + cr() * (c.hero ? 0.34 : 0.28),
          d: 2.4 + cr() * 3.2,
          delay: -cr() * 5,
        };
      });
    });

    // Natural Milky Way dust glow clouds (cool outer haze + subtle warm champagne galactic core)
    const milks = [
      { cx: 120, cy: 625, rx: 255, ry: 112, rot: -27, c: '#7483a6', o: 0.052 },
      { cx: 345, cy: 525, rx: 215, ry: 86, rot: -24, c: '#c8a886', o: 0.052 }, // warm galactic dust glow
      { cx: 535, cy: 448, rx: 265, ry: 118, rot: -26, c: '#959fba', o: 0.048 },
      { cx: 790, cy: 336, rx: 225, ry: 94, rot: -22, c: '#869ec0', o: 0.05 },
      { cx: 1045, cy: 232, rx: 255, ry: 108, rot: -25, c: '#7e9cc4', o: 0.054 },
      { cx: 1295, cy: 126, rx: 205, ry: 84, rot: -23, c: '#6e8db6', o: 0.046 },
    ];

    // Subtle dark Great Rift dust-absorption lanes cutting organically down the Milky Way
    const rifts = [
      { cx: 290, cy: 545, rx: 145, ry: 22, rot: -25, o: 0.44 },
      { cx: 550, cy: 438, rx: 170, ry: 24, rot: -24, o: 0.36 },
      { cx: 885, cy: 296, rx: 150, ry: 20, rot: -24, o: 0.32 },
    ];

    return { bgStars, mwStars, clusterStars, milks, rifts };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="sky absolute inset-0" />

      {/* Optical starfield + natural Milky Way + constellations (no labels, Cancer brightest) */}
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        <defs>
          <filter id="sky-soft-glow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="3.4" />
          </filter>
          <filter id="sky-cancer-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4.0" />
          </filter>
          <filter id="sky-nebula-blur" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id="sky-milky-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="54" />
          </filter>
          <filter id="sky-rift-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <radialGradient id="sky-star-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.88" />
            <stop offset="0.24" stopColor="#e8efff" stopOpacity="0.3" />
            <stop offset="1" stopColor="#b8d0f4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sky-bg-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.68" />
            <stop offset="0.26" stopColor="#dce9fc" stopOpacity="0.2" />
            <stop offset="1" stopColor="#b8cef2" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sky-cancer-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="0.16" stopColor="#fff3ce" stopOpacity="0.58" />
            <stop offset="0.45" stopColor="#f7d79a" stopOpacity="0.18" />
            <stop offset="1" stopColor="#e6bd7c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Milky Way diagonal starlight band */}
        <g filter="url(#sky-milky-blur)">
          {milks.map((m, i) => (
            <ellipse
              key={i}
              cx={m.cx}
              cy={m.cy}
              rx={m.rx}
              ry={m.ry}
              fill={m.c}
              opacity={m.o}
              transform={`rotate(${m.rot} ${m.cx} ${m.cy})`}
            />
          ))}
        </g>

        {/* Great Rift dark cosmic dust lane */}
        <g filter="url(#sky-rift-blur)">
          {rifts.map((rf, i) => (
            <ellipse
              key={i}
              cx={rf.cx}
              cy={rf.cy}
              rx={rf.rx}
              ry={rf.ry}
              fill="#03060f"
              opacity={rf.o}
              transform={`rotate(${rf.rot} ${rf.cx} ${rf.cy})`}
            />
          ))}
        </g>

        {/* Faint unresolved Milky Way dust stars */}
        <g>
          {mwStars.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={s.c} opacity={s.o} />
          ))}
        </g>

        {/* Spectral field stars */}
        <g>
          {bgStars.map((s, i) => (
            <g key={i}>
              {s.s >= 2.4 && (
                <circle cx={s.x} cy={s.y} r={s.s * 3.3} fill="url(#sky-bg-halo)" opacity={0.58} />
              )}
              <circle
                cx={s.x}
                cy={s.y}
                r={s.s * 0.5}
                fill={s.color}
                opacity={s.alpha}
                className={s.twinkle ? 'star-tw' : undefined}
                style={
                  s.twinkle
                    ? ({ ['--d' as string]: `${s.d}s`, animationDelay: `${s.delay}s` } as React.CSSProperties)
                    : undefined
                }
              />
            </g>
          ))}
        </g>

        {/* Deep-sky nebulae */}
        {CONSTELLATIONS.map(
          (c) =>
            c.nebula && (
              <ellipse
                key={`neb-${c.name}`}
                cx={c.nebula.x}
                cy={c.nebula.y}
                rx={c.nebula.rx}
                ry={c.nebula.ry}
                fill={c.nebula.color}
                opacity={c.nebula.opacity}
                transform={`rotate(${c.nebula.rot ?? 0} ${c.nebula.x} ${c.nebula.y})`}
                filter={c.nebula.rx > 30 ? 'url(#sky-nebula-blur)' : 'url(#sky-soft-glow)'}
              />
            ),
        )}

        {/* Cluster dust stars (M44 Beehive & M45 Pleiades) */}
        {clusterStars.map((cs) => (
          <circle
            key={cs.key}
            cx={cs.x}
            cy={cs.y}
            r={cs.r}
            fill={cs.c}
            opacity={cs.o}
            className="star-tw"
            style={{ ['--d' as string]: `${cs.d}s`, animationDelay: `${cs.delay}s` } as React.CSSProperties}
          />
        ))}

        {/* Constellations (subtly blended, no labels, Cancer brightest) */}
        {CONSTELLATIONS.map((c) => {
          const byId = Object.fromEntries(c.stars.map((s) => [s.id, s]));
          const isHero = !!c.hero;
          return (
            <g key={c.name} className={isHero ? 'constellation-cancer' : 'constellation'}>
              {c.edges.map(([a, b], idx) => {
                const sa = byId[a];
                const sb = byId[b];
                return (
                  <g key={idx}>
                    {isHero && (
                      <line
                        x1={sa.x}
                        y1={sa.y}
                        x2={sb.x}
                        y2={sb.y}
                        stroke="#f7d996"
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        opacity={0.13}
                        filter="url(#sky-cancer-glow)"
                      />
                    )}
                    <line
                      x1={sa.x}
                      y1={sa.y}
                      x2={sb.x}
                      y2={sb.y}
                      stroke={isHero ? '#fff2d2' : '#c6d8f6'}
                      strokeWidth={isHero ? 0.9 : 0.6}
                      strokeLinecap="round"
                      opacity={isHero ? 0.27 : 0.08}
                    />
                  </g>
                );
              })}

              {c.stars.map((s) => {
                const col = s.c ?? '#ffffff';
                const haloR = isHero ? s.r * 4.5 : s.r * 2.8;
                const spikeLen = isHero ? s.r * 3.15 : s.r * 2.2;
                return (
                  <g
                    key={s.id}
                    className={isHero ? 'cancer-star-tw' : s.tw ? 'star-tw' : undefined}
                    style={
                      s.tw
                        ? ({
                            ['--d' as string]: `${s.tw}s`,
                            animationDelay: `${-(s.x % 5)}s`,
                            transformOrigin: `${s.x}px ${s.y}px`,
                          } as React.CSSProperties)
                        : undefined
                    }
                  >
                    <circle
                      cx={s.x}
                      cy={s.y}
                      r={haloR}
                      fill={isHero ? 'url(#sky-cancer-halo)' : 'url(#sky-star-halo)'}
                      opacity={isHero ? 0.56 : 0.2}
                    />
                    {s.spike && (
                      <path
                        d={`M ${s.x - spikeLen} ${s.y} L ${s.x} ${s.y - 0.5} L ${s.x + spikeLen} ${s.y} L ${s.x} ${s.y + 0.5} Z M ${s.x} ${s.y - spikeLen} L ${s.x + 0.5} ${s.y} L ${s.x} ${s.y + spikeLen} L ${s.x - 0.5} ${s.y} Z`}
                        fill={isHero ? '#fff8e6' : col}
                        opacity={isHero ? 0.62 : 0.3}
                      />
                    )}
                    <circle cx={s.x} cy={s.y} r={isHero ? s.r * 0.82 : s.r * 0.7} fill={col} opacity={isHero ? 0.96 : 0.78} />
                    <circle cx={s.x} cy={s.y} r={isHero ? s.r * 0.45 : s.r * 0.32} fill="#ffffff" opacity={isHero ? 1 : 0.88} />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Physically accurate ballistic shooting stars from upper-right radiant */}
      <MeteorCanvas />

      {/* Photorealistic procedural waxing-gibbous moon with Mie corona */}
      <RealisticMoon />
    </div>
  );
}

/* --------------------- ARCHITECTURAL CITY SKYLINE --------------------- */

interface Building {
  x: number;
  w: number;
  h: number;
  crown: 'flat' | 'setback' | 'slope' | 'spire' | 'penthouse';
  slopeDir?: 1 | -1;
  spireH?: number;
  ant?: boolean;
  tank?: boolean;
}

function renderBuildingPath(b: Building, baseY: number): string {
  const y = baseY - b.h;
  const x2 = b.x + b.w;
  if (b.crown === 'setback' && b.w > 34) {
    const s1 = b.w * 0.16;
    const h1 = Math.min(20, b.h * 0.18);
    const s2 = b.w * 0.3;
    const h2 = Math.min(34, b.h * 0.3);
    return `M ${b.x} ${baseY} L ${b.x} ${y + h1} L ${b.x + s1} ${y + h1} L ${b.x + s1} ${y + h2 * 0.32} L ${b.x + s2} ${y + h2 * 0.32} L ${b.x + s2} ${y} L ${x2 - s2} ${y} L ${x2 - s2} ${y + h2 * 0.32} L ${x2 - s1} ${y + h2 * 0.32} L ${x2 - s1} ${y + h1} L ${x2} ${y + h1} L ${x2} ${baseY} Z`;
  }
  if (b.crown === 'slope' && b.w > 30) {
    const sh = Math.min(26, b.h * 0.25);
    return b.slopeDir === 1
      ? `M ${b.x} ${baseY} L ${b.x} ${y + sh} L ${x2} ${y} L ${x2} ${baseY} Z`
      : `M ${b.x} ${baseY} L ${b.x} ${y} L ${x2} ${y + sh} L ${x2} ${baseY} Z`;
  }
  return `M ${b.x} ${baseY} L ${b.x} ${y} L ${x2} ${y} L ${x2} ${baseY} Z`;
}

export function Skyline() {
  const { far, mid, near, windows } = useMemo(() => {
    const r = mulberry32(21);
    const crowns: Building['crown'][] = ['flat', 'flat', 'setback', 'slope', 'spire', 'penthouse'];

    const makePlane = (minW: number, maxW: number, minH: number, maxH: number, gapMax: number, pow: number): Building[] => {
      const list: Building[] = [];
      let x = -18;
      while (x < 1470) {
        const w = minW + r() * (maxW - minW);
        const h = minH + Math.pow(r(), pow) * (maxH - minH);
        const crown = crowns[(r() * crowns.length) | 0];
        list.push({
          x,
          w,
          h,
          crown,
          slopeDir: r() < 0.5 ? 1 : -1,
          spireH: crown === 'spire' ? 18 + r() * 34 : 0,
          ant: r() < 0.22 && h > maxH * 0.55,
          tank: crown === 'flat' && w > 42 && h < maxH * 0.65 && r() < 0.25,
        });
        x += w + (r() * gapMax - 4);
      }
      return list;
    };

    const far = makePlane(38, 86, 48, 128, 8, 1.35);
    const mid = makePlane(36, 74, 42, 152, 12, 1.45);
    const near = makePlane(38, 82, 34, 134, 16, 1.65);

    const windows: { x: number; y: number; w: number; h: number; c: string; o: number; tw: boolean }[] = [];
    const addWins = (plane: Building[], baseY: number, density: number, isMid: boolean) => {
      for (const b of plane) {
        const topPad = b.crown === 'slope' ? 28 : b.crown === 'setback' ? 22 : 10;
        const sidePad = b.crown === 'setback' ? Math.max(7, b.w * 0.19) : 6;
        const isGlassOffice = b.w > 46 && b.h > 84 && r() < 0.36;

        if (isGlassOffice) {
          // Realistic horizontal illuminated office curtain-wall floor bands
          for (let wy = baseY - b.h + topPad; wy < baseY - 14; wy += 9) {
            if (r() < density * 1.45) {
              const bandX = b.x + sidePad;
              const maxBandW = b.w - sidePad * 2;
              if (maxBandW < 10) continue;
              const segW = maxBandW * (0.35 + r() * 0.65);
              const segX = bandX + r() * (maxBandW - segW);
              const warm = r() < 0.45;
              windows.push({
                x: segX,
                y: wy,
                w: segW,
                h: isMid ? 2.4 : 3.2,
                c: warm ? '#f3cfa0' : '#d6e3f0',
                o: (isMid ? 0.24 : 0.42) + r() * (isMid ? 0.22 : 0.34),
                tw: r() < 0.08,
              });
            }
          }
        } else {
          const stepX = isMid ? 7 : 8.5;
          const stepY = isMid ? 9 : 11;
          for (let wx = b.x + sidePad; wx < b.x + b.w - sidePad - 3; wx += stepX) {
            for (let wy = baseY - b.h + topPad; wy < baseY - 14; wy += stepY) {
              if (r() < density) {
                const roll = r();
                const col =
                  roll < 0.52
                    ? '#f5c78c' // 2700K warm tungsten
                    : roll < 0.8
                      ? '#e8c4a0' // soft amber interior
                      : roll < 0.94
                        ? '#d2e0ee' // neutral interior
                        : '#9ec0e0'; // cool screen glow
                windows.push({
                  x: wx,
                  y: wy,
                  w: isMid ? 2.8 : 3.8,
                  h: isMid ? 4.2 : 5.4,
                  c: col,
                  o: (isMid ? 0.2 : 0.34) + r() * (isMid ? 0.26 : 0.46),
                  tw: r() < 0.14,
                });
              }
            }
          }
        }
      }
    };

    addWins(mid, 232, 0.095, true);
    addWins(near, 238, 0.135, false);

    return { far, mid, near, windows };
  }, []);

  return (
    <svg
      className="pointer-events-none absolute bottom-0 left-0 w-full"
      style={{ height: 'clamp(124px, 21vh, 224px)' }}
      viewBox="0 0 1440 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky-haze-back" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#26344f" stopOpacity="0" />
          <stop offset="0.58" stopColor="#2a354e" stopOpacity="0.28" />
          <stop offset="0.88" stopColor="#5d4d50" stopOpacity="0.32" />
          <stop offset="1" stopColor="#8c6449" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id="sky-far-tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b263d" />
          <stop offset="1" stopColor="#111829" />
        </linearGradient>
        <linearGradient id="sky-mid-tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0f1727" />
          <stop offset="1" stopColor="#090e1a" />
        </linearGradient>
        <linearGradient id="sky-near-tower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070a14" />
          <stop offset="1" stopColor="#03050a" />
        </linearGradient>
        <linearGradient id="sky-haze-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1d283f" stopOpacity="0" />
          <stop offset="0.72" stopColor="#353140" stopOpacity="0.16" />
          <stop offset="1" stopColor="#4f3e3e" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      {/* Soft distant atmospheric glow behind skyline */}
      <rect x="0" y="30" width="1440" height="210" fill="url(#sky-haze-back)" />

      {/* Far depth plane */}
      <g>
        {far.map((b, i) => (
          <path key={i} d={renderBuildingPath(b, 228)} fill="url(#sky-far-tower)" opacity={0.86} />
        ))}
      </g>

      {/* Inter-layer urban mist separating far & mid planes */}
      <rect x="0" y="96" width="1440" height="144" fill="url(#sky-haze-front)" />

      {/* Midground skyscrapers with moonlight right-edge highlights */}
      <g>
        {mid.map((b, i) => {
          const topY = 232 - b.h;
          return (
            <g key={i}>
              <path d={renderBuildingPath(b, 232)} fill="url(#sky-mid-tower)" />
              {/* Subtle upper-right moonlight rim catch */}
              <line
                x1={b.x + b.w - 0.6}
                y1={topY + (b.crown === 'setback' ? 18 : 0)}
                x2={b.x + b.w - 0.6}
                y2={232}
                stroke="#6b85ab"
                strokeOpacity={0.18}
                strokeWidth={1.1}
              />
              {b.crown === 'spire' && b.spireH && (
                <path
                  d={`M ${b.x + b.w * 0.5 - 3} ${topY} L ${b.x + b.w * 0.5} ${topY - b.spireH} L ${b.x + b.w * 0.5 + 3} ${topY} Z`}
                  fill="#0f1727"
                />
              )}
              {b.ant && (
                <>
                  <line
                    x1={b.x + b.w * 0.5}
                    y1={topY - (b.spireH ?? 0)}
                    x2={b.x + b.w * 0.5}
                    y2={topY - (b.spireH ?? 0) - 22}
                    stroke="#18233a"
                    strokeWidth={1.2}
                  />
                  <circle
                    className="beacon"
                    cx={b.x + b.w * 0.5}
                    cy={topY - (b.spireH ?? 0) - 22}
                    r={4.2}
                    fill="#ff4458"
                    opacity={0.22}
                  />
                  <circle
                    className="beacon"
                    cx={b.x + b.w * 0.5}
                    cy={topY - (b.spireH ?? 0) - 22}
                    r={1.15}
                    fill="#ff6878"
                  />
                </>
              )}
            </g>
          );
        })}
      </g>

      {/* Foreground dark architectural rooftops */}
      <g>
        {near.map((b, i) => {
          const topY = 238 - b.h;
          return (
            <g key={i}>
              <path d={renderBuildingPath(b, 238)} fill="url(#sky-near-tower)" />
              {/* Subtle roof parapet rim facing upper-right moon */}
              {b.crown === 'flat' && (
                <line
                  x1={b.x + 1}
                  y1={topY + 0.5}
                  x2={b.x + b.w - 1}
                  y2={topY + 0.5}
                  stroke="#536b8f"
                  strokeOpacity={0.28}
                  strokeWidth={1}
                />
              )}
              {b.crown === 'penthouse' && b.w > 34 && (
                <rect
                  x={b.x + b.w * 0.24}
                  y={topY - 10}
                  width={b.w * 0.48}
                  height={10}
                  fill="#060912"
                />
              )}
              {b.tank && (
                <g opacity={0.95}>
                  <line x1={b.x + 14} y1={topY} x2={b.x + 15.5} y2={topY - 6} stroke="#060912" strokeWidth={1.1} />
                  <line x1={b.x + 22} y1={topY} x2={b.x + 20.5} y2={topY - 6} stroke="#060912" strokeWidth={1.1} />
                  <rect x={b.x + 13} y={topY - 14} width={10} height={8} rx={0.8} fill="#060912" />
                  <polygon points={`${b.x + 12.5},${topY - 14} ${b.x + 18},${topY - 18.5} ${b.x + 23.5},${topY - 14}`} fill="#060912" />
                </g>
              )}
              {b.crown === 'spire' && b.spireH && (
                <path
                  d={`M ${b.x + b.w * 0.5 - 2.5} ${topY} L ${b.x + b.w * 0.5} ${topY - b.spireH} L ${b.x + b.w * 0.5 + 2.5} ${topY} Z`}
                  fill="#070a14"
                />
              )}
              {b.ant && (
                <>
                  <line
                    x1={b.x + b.w * 0.5}
                    y1={topY - (b.spireH ?? 0)}
                    x2={b.x + b.w * 0.5}
                    y2={topY - (b.spireH ?? 0) - 20}
                    stroke="#0c1220"
                    strokeWidth={1.2}
                  />
                  <circle
                    className="beacon"
                    cx={b.x + b.w * 0.5}
                    cy={topY - (b.spireH ?? 0) - 20}
                    r={4.8}
                    fill="#ff3f52"
                    opacity={0.26}
                  />
                  <circle
                    className="beacon"
                    cx={b.x + b.w * 0.5}
                    cy={topY - (b.spireH ?? 0) - 20}
                    r={1.3}
                    fill="#ff6a78"
                  />
                </>
              )}
            </g>
          );
        })}
      </g>

      {/* Varied tungsten/office/screen lit windows */}
      <g>
        {windows.map((w, i) => (
          <rect
            key={i}
            className={w.tw ? 'win-tw' : undefined}
            x={w.x}
            y={w.y}
            width={w.w}
            height={w.h}
            rx={0.4}
            fill={w.c}
            opacity={w.o}
          />
        ))}
      </g>

      {/* Solid foreground horizon base */}
      <rect x="0" y="232" width="1440" height="8" fill="#020308" />
    </svg>
  );
}
