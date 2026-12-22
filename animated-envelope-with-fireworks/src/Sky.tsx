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

export function SkyBackdrop() {
  const stars = useMemo(() => {
    const r = mulberry32(7);
    return Array.from({ length: 110 }, () => ({
      x: r() * 100,
      y: r() * 78,
      s: r() < 0.15 ? 2.4 : r() < 0.5 ? 1.6 : 1,
      d: 2 + r() * 4,
      delay: -r() * 6,
    }));
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="sky absolute inset-0" />
      {stars.map((s, i) => (
        <span
          key={i}
          className="star"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.s,
            height: s.s,
            ['--d' as string]: `${s.d}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
      <span className="shooting-star" style={{ top: '12%', left: '62%' }} />
      <span className="shooting-star" style={{ top: '24%', left: '90%', animationDelay: '9s' }} />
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
