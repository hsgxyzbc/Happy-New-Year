import { useMemo } from 'react';

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  label: { x: number; y: number; text: string; anchor?: 'start' | 'middle' | 'end' };
  hero?: boolean;
  nebula?: { x: number; y: number; rx: number; ry: number; color: string; opacity: number; rot?: number };
  cluster?: { cx: number; cy: number; rx: number; ry: number; count: number; seed: number; color: string };
}

/* Astronomically inspired sky map on 1440×900 (preserveAspectRatio="xMidYMid slice").
 * Cancer sits upper-center so it shines clearly on desktop, laptop, and portrait mobile.
 * Envelope rests around x≈540..900, y≈290..570; Moon rests around x≈1210..1355, y≈65..205.
 */
const CONSTELLATIONS: ConstellationDef[] = [
  /* -------------------- CANCER — HERO / BRIGHTEST -------------------- */
  {
    name: 'Cancer',
    hero: true,
    nebula: { x: 678, y: 128, rx: 108, ry: 72, color: '#ffe5a3', opacity: 0.08, rot: -10 },
    cluster: { cx: 678, cy: 129, rx: 21, ry: 15, count: 22, seed: 44, color: '#fff4d4' },
    stars: [
      { id: 'iot', x: 676, y: 60, r: 4.1, c: '#ffe8b2', spike: true, tw: 3.1 }, // Iota Cancri (top)
      { id: 'gam', x: 668, y: 108, r: 4.5, c: '#ffffff', spike: true, tw: 2.7 }, // Asellus Borealis
      { id: 'del', x: 688, y: 148, r: 4.8, c: '#ffe9b8', spike: true, tw: 3.4 }, // Asellus Australis
      { id: 'bet', x: 758, y: 202, r: 5.2, c: '#ffd796', spike: true, tw: 2.9 }, // Altarf (β Cnc — bright giant!)
      { id: 'alp', x: 608, y: 198, r: 4.4, c: '#eef6ff', spike: true, tw: 3.6 }, // Acubens (α Cnc)
    ],
    edges: [
      ['iot', 'gam'],
      ['gam', 'del'],
      ['del', 'bet'],
      ['del', 'alp'],
    ],
    label: { x: 684, y: 228, text: 'CANCER', anchor: 'middle' },
  },

  /* ----------------------- PLEIADES (M45) ----------------------- */
  {
    name: 'Pleiades',
    nebula: { x: 1038, y: 170, rx: 58, ry: 40, color: '#79b8ff', opacity: 0.24, rot: -18 },
    cluster: { cx: 1038, cy: 170, rx: 32, ry: 22, count: 14, seed: 45, color: '#cfe6ff' },
    stars: [
      { id: 'alc', x: 1038, y: 172, r: 3.2, c: '#d8eeff', spike: true, tw: 3.2 }, // Alcyone
      { id: 'atl', x: 1068, y: 184, r: 2.5, c: '#cbe4ff', tw: 4.1 }, // Atlas
      { id: 'ple', x: 1072, y: 172, r: 1.9, c: '#dceeff' }, // Pleione
      { id: 'mer', x: 1022, y: 186, r: 2.4, c: '#cce5ff', tw: 3.8 }, // Merope
      { id: 'mai', x: 1024, y: 158, r: 2.6, c: '#d6ecff', tw: 2.9 }, // Maia
      { id: 'tay', x: 1008, y: 154, r: 2.2, c: '#cfe6ff' }, // Taygeta
      { id: 'ele', x: 1002, y: 174, r: 2.5, c: '#d6ecff', tw: 4.4 }, // Electra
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
    label: { x: 1038, y: 214, text: 'PLEIADES', anchor: 'middle' },
  },

  /* ------------------- URSA MAJOR (BIG DIPPER) ------------------- */
  {
    name: 'Ursa Major',
    stars: [
      { id: 'alk', x: 88, y: 162, r: 2.7, c: '#d2e5ff', tw: 3.8 }, // Alkaid
      { id: 'miz', x: 146, y: 158, r: 2.6, c: '#eef5ff', tw: 3.3 }, // Mizar
      { id: 'alc2', x: 151, y: 151, r: 1.15, c: '#ffffff' }, // Alcor (double companion!)
      { id: 'ali', x: 198, y: 182, r: 2.8, c: '#eef5ff', tw: 4.2 }, // Alioth
      { id: 'meg', x: 244, y: 204, r: 2.1, c: '#e4eeff' }, // Megrez
      { id: 'phe', x: 256, y: 266, r: 2.5, c: '#e8f1ff', tw: 4.7 }, // Phecda
      { id: 'mer', x: 356, y: 262, r: 2.6, c: '#eef5ff', tw: 3.9 }, // Merak
      { id: 'dub', x: 368, y: 194, r: 3.0, c: '#ffe3b2', tw: 3.5 }, // Dubhe (warm giant)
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
    label: { x: 238, y: 292, text: 'URSA MAJOR', anchor: 'middle' },
  },

  /* ------------------ URSA MINOR (LITTLE DIPPER) ----------------- */
  {
    name: 'Ursa Minor',
    stars: [
      { id: 'pol', x: 404, y: 54, r: 3.1, c: '#fff5d8', spike: true, tw: 3.0 }, // Polaris (North Star)
      { id: 'yil', x: 438, y: 74, r: 1.7, c: '#e2ecff' }, // Yildun
      { id: 'eps', x: 468, y: 98, r: 1.8, c: '#e6effc' }, // Epsilon UMi
      { id: 'zet', x: 486, y: 124, r: 1.9, c: '#dbe8ff' }, // Zeta UMi
      { id: 'eta', x: 526, y: 132, r: 1.7, c: '#e4eeff' }, // Eta UMi
      { id: 'phe2', x: 534, y: 102, r: 2.2, c: '#eef4ff', tw: 4.5 }, // Pherkad
      { id: 'koc', x: 492, y: 94, r: 2.6, c: '#ffdca8', tw: 3.7 }, // Kochab (warm orange)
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
    label: { x: 472, y: 158, text: 'URSA MINOR', anchor: 'middle' },
  },

  /* ----------------------- ORION (HUNTER) ----------------------- */
  {
    name: 'Orion',
    nebula: { x: 1216, y: 534, rx: 10, ry: 6.5, color: '#f4a2c8', opacity: 0.22, rot: 12 },
    stars: [
      { id: 'mei', x: 1206, y: 368, r: 1.9, c: '#dceaff' }, // Meissa (head)
      { id: 'bet', x: 1152, y: 422, r: 3.3, c: '#ffc18e', spike: true, tw: 3.4 }, // Betelgeuse (red-amber giant)
      { id: 'bel', x: 1266, y: 416, r: 2.7, c: '#cde3ff', tw: 4.0 }, // Bellatrix
      { id: 'aln', x: 1192, y: 496, r: 2.5, c: '#d8ecff', tw: 3.1 }, // Alnitak
      { id: 'alm', x: 1214, y: 492, r: 2.7, c: '#e8f3ff', tw: 2.8 }, // Alnilam
      { id: 'min', x: 1236, y: 486, r: 2.4, c: '#d2e8ff', tw: 3.9 }, // Mintaka
      { id: 'swd', x: 1216, y: 534, r: 1.7, c: '#ffd9eb' }, // Orion Nebula (M42)
      { id: 'sai', x: 1168, y: 598, r: 2.5, c: '#d8eaff', tw: 4.6 }, // Saiph
      { id: 'rig', x: 1278, y: 586, r: 3.3, c: '#bddbff', spike: true, tw: 2.9 }, // Rigel (bright blue!)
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
    label: { x: 1218, y: 626, text: 'ORION', anchor: 'middle' },
  },

  /* ---------------------- CASSIOPEIA (W) ---------------------- */
  {
    name: 'Cassiopeia',
    stars: [
      { id: 'cap', x: 128, y: 392, r: 2.5, c: '#fff0d6', tw: 4.2 }, // Caph
      { id: 'sch', x: 180, y: 448, r: 2.8, c: '#ffdba8', tw: 3.6 }, // Schedar
      { id: 'gam', x: 230, y: 404, r: 2.7, c: '#cfe5ff', tw: 2.9 }, // Gamma Cas
      { id: 'ruc', x: 280, y: 444, r: 2.4, c: '#e6f0ff', tw: 4.8 }, // Ruchbah
      { id: 'seg', x: 326, y: 382, r: 2.2, c: '#cde2ff', tw: 4.1 }, // Segin
    ],
    edges: [
      ['cap', 'sch'],
      ['sch', 'gam'],
      ['gam', 'ruc'],
      ['ruc', 'seg'],
    ],
    label: { x: 228, y: 478, text: 'CASSIOPEIA', anchor: 'middle' },
  },

  /* ----------------- CYGNUS (NORTHERN CROSS) ------------------ */
  {
    name: 'Cygnus',
    stars: [
      { id: 'den', x: 966, y: 344, r: 3.1, c: '#dff0ff', spike: true, tw: 3.5 }, // Deneb
      { id: 'sad', x: 978, y: 416, r: 2.5, c: '#fff2d0', tw: 4.0 }, // Sadr
      { id: 'alb', x: 994, y: 504, r: 2.4, c: '#ffdda6', tw: 3.3 }, // Albireo (golden double!)
      { id: 'gie', x: 902, y: 446, r: 2.3, c: '#ffe3bc', tw: 4.6 }, // Gienah
      { id: 'faw', x: 1054, y: 392, r: 2.2, c: '#dceaff', tw: 4.2 }, // Fawaris
    ],
    edges: [
      ['den', 'sad'],
      ['sad', 'alb'],
      ['gie', 'sad'],
      ['sad', 'faw'],
    ],
    label: { x: 992, y: 530, text: 'CYGNUS', anchor: 'middle' },
  },

  /* ----------------------- LYRA (VEGA) ------------------------ */
  {
    name: 'Lyra',
    stars: [
      { id: 'veg', x: 368, y: 516, r: 3.1, c: '#cfe6ff', spike: true, tw: 2.8 }, // Vega
      { id: 'eps', x: 392, y: 530, r: 1.7, c: '#e8f1ff' },
      { id: 'zet', x: 382, y: 548, r: 1.8, c: '#edf4ff' },
      { id: 'del', x: 404, y: 560, r: 1.9, c: '#ffe3bd' },
      { id: 'bet', x: 376, y: 584, r: 2.2, c: '#e4efff', tw: 3.9 }, // Sheliak
      { id: 'gam', x: 402, y: 588, r: 2.1, c: '#dceaff', tw: 4.4 }, // Sulafat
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
    label: { x: 386, y: 612, text: 'LYRA', anchor: 'middle' },
  },
];

const STAR_COLORS = ['#ffffff', '#ffffff', '#dceaff', '#c6dcff', '#fff3da', '#ffe1a8', '#ffd9c7'];

const SHOOTING_STARS = [
  { top: '12%', left: '22%', len: 168, angle: 152, travel: 390, dur: 11, delay: 2.2, tint: '#ffe3a8', core: '#ffffff' },
  { top: '18%', left: '84%', len: 210, angle: 161, travel: 460, dur: 16, delay: 7.5, tint: '#b8e0ff', core: '#f6fcff' },
  { top: '26%', left: '68%', len: 138, angle: 148, travel: 330, dur: 14, delay: 11.4, tint: '#ffd0df', core: '#fff9fb' },
  { top: '8%', left: '78%', len: 150, angle: 156, travel: 360, dur: 19, delay: 15.2, tint: '#ffe8b8', core: '#ffffff' },
  { top: '34%', left: '92%', len: 125, angle: 164, travel: 310, dur: 13, delay: 4.8, tint: '#d4e8ff', core: '#ffffff' },
];

export function SkyBackdrop() {
  const { bgStars, clusterStars, milks } = useMemo(() => {
    const r = mulberry32(19);
    const bgStars = Array.from({ length: 340 }, () => {
      const tier = r();
      const s = tier < 0.06 ? 2.5 + r() * 0.9 : tier < 0.28 ? 1.5 + r() * 0.55 : 0.7 + r() * 0.55;
      return {
        x: r() * 1440,
        y: Math.pow(r(), 1.42) * 740,
        s,
        color: STAR_COLORS[(r() * STAR_COLORS.length) | 0],
        alpha: tier < 0.06 ? 0.94 : tier < 0.28 ? 0.68 : 0.22 + r() * 0.36,
        twinkle: r() < 0.4,
        d: 2.4 + r() * 4.2,
        delay: -r() * 6,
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
          r: (c.hero ? 0.9 : 0.75) + cr() * (c.hero ? 1.15 : 0.85),
          c: c.cluster!.color,
          o: (c.hero ? 0.6 : 0.45) + cr() * 0.4,
          d: 2.2 + cr() * 3.2,
          delay: -cr() * 5,
        };
      });
    });

    // Soft Milky Way diagonal star-dust puffs
    const milks = [
      { cx: 140, cy: 610, rx: 220, ry: 95, rot: -28, c: '#6e84d6', o: 0.065 },
      { cx: 420, cy: 480, rx: 250, ry: 105, rot: -26, c: '#8678d6', o: 0.055 },
      { cx: 740, cy: 365, rx: 260, ry: 110, rot: -24, c: '#8a82e0', o: 0.05 },
      { cx: 1010, cy: 250, rx: 240, ry: 100, rot: -26, c: '#6ea2e8', o: 0.07 },
      { cx: 1260, cy: 135, rx: 220, ry: 95, rot: -25, c: '#688de0', o: 0.065 },
    ];

    return { bgStars, clusterStars, milks };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="sky absolute inset-0" />

      {/* Rich starfield + Milky Way band + constellations (uniform aspect ratio, never stretched) */}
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
            <feGaussianBlur stdDeviation="4.2" />
          </filter>
          <filter id="sky-nebula-blur" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="24" />
          </filter>
          <filter id="sky-milky-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="52" />
          </filter>
          <radialGradient id="sky-star-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
            <stop offset="0.28" stopColor="#ffeab8" stopOpacity="0.34" />
            <stop offset="1" stopColor="#ffd28a" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sky-bg-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.72" />
            <stop offset="0.3" stopColor="#dceaff" stopOpacity="0.22" />
            <stop offset="1" stopColor="#c6dcff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="sky-cancer-halo" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="0.16" stopColor="#fff3c9" stopOpacity="0.6" />
            <stop offset="0.45" stopColor="#ffd98c" stopOpacity="0.18" />
            <stop offset="1" stopColor="#ffc978" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle diagonal Milky Way stardust band */}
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

        {/* Layered spectral background stars */}
        <g>
          {bgStars.map((s, i) => (
            <g key={i}>
              {s.s >= 2.5 && (
                <circle cx={s.x} cy={s.y} r={s.s * 3.4} fill="url(#sky-bg-halo)" opacity={0.62} />
              )}
              <circle
                cx={s.x}
                cy={s.y}
                r={s.s * 0.52}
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

        {/* Constellation nebulae (Pleiades blue mist, Orion M42 blush, Cancer M44 golden glow) */}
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

        {/* Cluster dust stars (M44 Beehive in Cancer & M45 Pleiades companions) */}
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

        {/* Constellations */}
        {CONSTELLATIONS.map((c) => {
          const byId = Object.fromEntries(c.stars.map((s) => [s.id, s]));
          const isHero = !!c.hero;
          return (
            <g key={c.name} className={isHero ? 'constellation-cancer' : 'constellation'}>
              {/* Connecting lines */}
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
                        stroke="#ffe39e"
                        strokeWidth={4.2}
                        strokeLinecap="round"
                        opacity={0.34}
                        filter="url(#sky-cancer-glow)"
                      />
                    )}
                    <line
                      x1={sa.x}
                      y1={sa.y}
                      x2={sb.x}
                      y2={sb.y}
                      stroke={isHero ? '#fff5da' : '#c6daff'}
                      strokeWidth={isHero ? 1.55 : 0.9}
                      strokeLinecap="round"
                      opacity={isHero ? 0.68 : 0.22}
                    />
                  </g>
                );
              })}

              {/* Stars */}
              {c.stars.map((s) => {
                const col = s.c ?? '#ffffff';
                const haloR = isHero ? s.r * 5.8 : s.r * 3.4;
                const spikeLen = isHero ? s.r * 4.1 : s.r * 2.9;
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
                      opacity={isHero ? 0.85 : 0.34}
                    />
                    {s.spike && (
                      <path
                        d={`M ${s.x - spikeLen} ${s.y} L ${s.x} ${s.y - 0.8} L ${s.x + spikeLen} ${s.y} L ${s.x} ${s.y + 0.8} Z M ${s.x} ${s.y - spikeLen} L ${s.x + 0.8} ${s.y} L ${s.x} ${s.y + spikeLen} L ${s.x - 0.8} ${s.y} Z`}
                        fill={isHero ? '#fff8e3' : col}
                        opacity={isHero ? 0.95 : 0.65}
                      />
                    )}
                    <circle cx={s.x} cy={s.y} r={isHero ? s.r * 0.95 : s.r * 0.85} fill={col} />
                    <circle cx={s.x} cy={s.y} r={isHero ? s.r * 0.55 : s.r * 0.42} fill="#ffffff" />
                  </g>
                );
              })}

              {/* Delicate star-atlas label */}
              <text
                x={c.label.x}
                y={c.label.y}
                textAnchor={c.label.anchor ?? 'middle'}
                className={isHero ? 'constellation-label-hero' : 'constellation-label'}
              >
                {c.label.text}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Luminous tapered shooting stars with glowing coma heads & ionized wakes */}
      {SHOOTING_STARS.map((m, i) => (
        <span
          key={i}
          className="shooting-star"
          style={
            {
              top: m.top,
              left: m.left,
              width: m.len,
              ['--angle' as string]: `${m.angle}deg`,
              ['--travel' as string]: `${m.travel}px`,
              ['--dur' as string]: `${m.dur}s`,
              ['--delay' as string]: `${m.delay}s`,
              ['--tint' as string]: m.tint,
              ['--core' as string]: m.core,
            } as React.CSSProperties
          }
        />
      ))}

      {/* moon */}
      <div className="moon absolute right-[8%] top-[9%] h-14 w-14 rounded-full sm:h-20 sm:w-20" />
    </div>
  );
}

export function Skyline() {
  const { far, near, windows } = useMemo(() => {
    const r = mulberry32(21);
    const far: { x: number; w: number; h: number }[] = [];
    let x = -10;
    while (x < 1460) {
      const w = 40 + r() * 70;
      far.push({ x, w, h: 40 + r() * 80 });
      x += w - 4;
    }
    const near: { x: number; w: number; h: number; ant: boolean }[] = [];
    const windows: { x: number; y: number; o: number; tw: boolean }[] = [];
    x = -20;
    while (x < 1460) {
      const w = 34 + r() * 62;
      const h = 34 + Math.pow(r(), 1.6) * 120;
      near.push({ x, w, h, ant: r() < 0.14 && h > 100 });
      for (let wx = x + 7; wx < x + w - 9; wx += 13) {
        for (let wy = 210 - h + 10; wy < 190; wy += 17) {
          if (r() < 0.2) windows.push({ x: wx, y: wy, o: 0.5 + r() * 0.5, tw: r() < 0.2 });
        }
      }
      x += w + r() * 10;
    }
    return { far, near, windows };
  }, []);

  return (
    <svg
      className="pointer-events-none absolute bottom-0 left-0 w-full"
      style={{ height: 'clamp(110px, 19vh, 200px)' }}
      viewBox="0 0 1440 220"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="farG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b1a47" />
          <stop offset="1" stopColor="#0f0f30" />
        </linearGradient>
      </defs>
      {far.map((b, i) => (
        <rect key={i} x={b.x} y={220 - b.h - 10} width={b.w} height={b.h + 10} fill="url(#farG)" />
      ))}
      {near.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={210 - b.h} width={b.w} height={b.h + 12} fill="#070818" />
          <rect x={b.x} y={210 - b.h} width={b.w} height={1.5} fill="#2a2a62" opacity={0.6} />
          {b.ant && (
            <>
              <rect x={b.x + b.w / 2 - 0.8} y={210 - b.h - 22} width={1.6} height={22} fill="#070818" />
              <circle className="beacon" cx={b.x + b.w / 2} cy={210 - b.h - 22} r={2.2} fill="#ff4d6d" />
            </>
          )}
        </g>
      ))}
      {windows.map((w, i) => (
        <rect
          key={i}
          className={w.tw ? 'win-tw' : undefined}
          x={w.x}
          y={w.y}
          width={5}
          height={7}
          rx={0.8}
          fill="#ffd27a"
          opacity={w.o * 0.8}
        />
      ))}
      <rect x="0" y="206" width="1440" height="14" fill="#04040f" />
    </svg>
  );
}
