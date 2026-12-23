import { useMemo } from 'react';

export interface PopHeart {
  id: number;
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
}

const HEART_PATH =
  'M24 44 C 6 31, 1 21, 1 14 C 1 6, 7 1, 13.5 1 C 18 1, 22 3.5, 24 8 C 26 3.5, 30 1, 34.5 1 C 41 1, 47 6, 47 14 C 47 21, 42 31, 24 44 Z';

/* Shared geometry so back, pockets, shadows, sheen, and flap align sub-pixel-for-pixel */
const ENV_W = 320;
const ENV_H = 220;
const ENV_R = 4; // Crisp realistic folded stationery corners
const FLAP_H = 142;

const FLAP_PATH =
  'M 0 4 A 4 4 0 0 1 4 0 L 316 0 A 4 4 0 0 1 320 4 L 169 121 Q 160 128 151 121 Z';
const FLAP_STITCH_PATH =
  'M 12 10 L 152 114 Q 160 120 168 114 L 308 10';
const FLAP_BEVEL_PATH =
  'M 1 4 L 151 120.5 Q 160 127.5 169 120.5 L 319 4';

/* Organic hand-poured melted oxblood wax rim (asymmetric melted lobes) */
const WAX_OUTER_PATH =
  'M 36.2 2.9 C 42.6 2.3, 49.8 4.4, 55.4 8.6 C 60.4 12.4, 65.2 17.8, 66.8 24.6 C 68.4 31.4, 67.6 38.4, 64.6 45.2 C 62 51.4, 59 57.6, 52.8 61.6 C 46.8 65.6, 40.2 68.6, 33.4 67.8 C 26.2 67, 19.8 64.8, 14.6 59.6 C 9.4 54.6, 5.2 48, 4.2 40.8 C 3.1 33.4, 4.6 25.8, 8.8 19.8 C 12.2 14.8, 16.4 9.8, 22.8 6.8 C 27.6 4.4, 31.4 3.4, 36.2 2.9 Z';

/* Self-contained midnight-navy celestial gold-foil lining pattern */
function LiningPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width="44" height="44" patternUnits="userSpaceOnUse">
      <circle cx="9" cy="10" r="0.7" fill="#d9be8b" opacity="0.45" />
      <circle cx="33" cy="28" r="0.65" fill="#e6cfa0" opacity="0.38" />
      <circle cx="35" cy="8" r="0.45" fill="#d9be8b" opacity="0.28" />
      <circle cx="12" cy="34" r="0.45" fill="#e6cfa0" opacity="0.28" />
      <circle cx="22" cy="22" r="0.38" fill="#ffffff" opacity="0.22" />
      <path
        d="M22 10 L22.45 12.6 L25 13 L22.45 13.4 L22 16 L21.55 13.4 L19 13 L21.55 12.6 Z"
        fill="#e3c894"
        opacity="0.52"
      />
      <path
        d="M6 24.5 L6.25 26 L7.75 26.25 L6.25 26.5 L6 28 L5.75 26.5 L4.25 26.25 L5.75 26 Z"
        fill="#d5b67e"
        opacity="0.35"
      />
      <line x1="0" y1="43.5" x2="44" y2="43.5" stroke="#c8aa74" strokeOpacity="0.06" strokeWidth="0.5" />
    </pattern>
  );
}

export function HeartIcon({
  className,
  style,
  fill = 'currentColor',
}: {
  className?: string;
  style?: React.CSSProperties;
  fill?: string;
}) {
  return (
    <svg viewBox="0 0 48 46" className={className} style={style} aria-hidden>
      <path d={HEART_PATH} fill={fill} />
    </svg>
  );
}

interface Props {
  stage: number;
  scale: number;
  hearts: PopHeart[];
  to?: string;
  onOpen: () => void;
}

export default function Envelope({ stage, scale, hearts, to = 'you', onOpen }: Props) {
  const sealGone = stage >= 2;
  const flapOpen = stage >= 3;
  const paperUp = stage >= 4;
  const reading = stage >= 5;

  /* Soft atmospheric moonlight bokeh motes around the envelope (replaces cartoon sparkles) */
  const motes = useMemo(
    () => [
      { x: -38, y: 18, s: 10, d: 0.2, c: 'rgba(245, 232, 206, 0.55)' },
      { x: 332, y: -14, s: 14, d: 1.1, c: 'rgba(255, 244, 214, 0.62)' },
      { x: 348, y: 142, s: 8, d: 2.0, c: 'rgba(218, 228, 246, 0.45)' },
      { x: -46, y: 162, s: 9, d: 0.9, c: 'rgba(242, 222, 188, 0.42)' },
      { x: 64, y: 242, s: 7, d: 2.7, c: 'rgba(232, 214, 186, 0.36)' },
      { x: 268, y: 236, s: 11, d: 1.6, c: 'rgba(245, 230, 198, 0.5)' },
    ],
    [],
  );

  const labelTo = to.trim() || 'you';

  return (
    <div style={{ width: ENV_W * scale, height: ENV_H * scale }} className={`env-away relative ${reading ? 'away' : ''}`}>
      <div
        style={{
          width: ENV_W,
          height: ENV_H,
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
          position: 'relative',
        }}
      >
        <div className={`env-aura ${stage === 0 ? 'idle' : ''}`} aria-hidden />
        <div className="env-shadow" aria-hidden />

        <div className="env-float">
          {/* Subtle drifting moonlight dust bokeh */}
          {!flapOpen &&
            motes.map((m, i) => (
              <span
                key={i}
                className="mote"
                style={
                  {
                    left: m.x,
                    top: m.y,
                    width: m.s,
                    height: m.s,
                    background: `radial-gradient(circle, ${m.c} 0%, transparent 72%)`,
                    animationDelay: `${m.d}s`,
                  } as React.CSSProperties
                }
                aria-hidden
              />
            ))}

          <div
            role="button"
            tabIndex={0}
            aria-label="Open the letter"
            onClick={onOpen}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpen();
              }
            }}
            className={`env ${stage === 0 ? 'clickable' : ''} ${stage === 1 ? 'shake' : ''} ${
              flapOpen ? 'flap-open' : ''
            } ${paperUp ? 'paper-up' : ''}`}
          >
            {/* BACK + deep midnight-celestial engraved gold-foil lining */}
            <svg className="env-layer env-back" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
              <defs>
                <clipPath id="env-back-clip">
                  <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                </clipPath>
                <linearGradient id="env-back-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#0f1728" />
                  <stop offset="0.55" stopColor="#18243d" />
                  <stop offset="1" stopColor="#0b1120" />
                </linearGradient>
                <LiningPattern id="env-back-pat" />
                <radialGradient id="env-cavity-shadow" cx="0.5" cy="0.32" r="0.78">
                  <stop offset="0" stopColor="#04070e" stopOpacity="0" />
                  <stop offset="1" stopColor="#020408" stopOpacity="0.68" />
                </radialGradient>
              </defs>
              <g clipPath="url(#env-back-clip)">
                <rect width={ENV_W} height={ENV_H} fill="url(#env-back-grad)" />
                <rect width={ENV_W} height={ENV_H} fill="url(#env-back-pat)" />
                <rect width={ENV_W} height={ENV_H} fill="url(#env-cavity-shadow)" />
                <path d="M 8 1 L 312 1" stroke="#02040a" strokeOpacity="0.72" strokeWidth="2.5" />
              </g>
            </svg>

            {/* INNER COTTON-RAG LETTER SHEET (peeks out when flap opens) */}
            <div className="env-paper">
              <div className="paper-sheet">
                <div className="paper-grain" />
                <div className="paper-frame" />
                <div className="paper-frame-inner" />

                <div className="relative z-10 flex flex-col items-center px-8 pt-3 text-center">
                  <div className="flex items-center gap-2.5 text-[#9a7b4f]/70">
                    <span className="inline-block h-[0.75px] w-7 bg-[#a58555]/45" aria-hidden />
                    <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="currentColor" aria-hidden>
                      <path d="M6 0.6 L7.1 4.9 L11.4 6 L7.1 7.1 L6 11.4 L4.9 7.1 L0.6 6 L4.9 4.9 Z" />
                    </svg>
                    <span className="inline-block h-[0.75px] w-7 bg-[#a58555]/45" aria-hidden />
                  </div>
                  <div className="mt-1 max-w-full truncate font-script text-[30px] leading-[1] text-[#221c26]">
                    For {labelTo}
                  </div>
                </div>

                {/* Delicate fountain-pen cursive lines */}
                <svg className="relative z-10 mx-auto mt-3 block w-[212px]" viewBox="0 0 212 58" fill="none" aria-hidden>
                  <path
                    d="M4 10 C 14 5, 22 13, 32 9 C 44 4, 52 13, 64 9 C 76 5, 86 12, 98 9 C 112 5, 122 12, 134 9 C 146 5, 158 12, 170 9 C 182 6, 194 11, 206 8"
                    stroke="#2f2a36"
                    strokeOpacity="0.34"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M4 25 C 16 20, 26 28, 38 24 C 50 20, 62 28, 76 24 C 88 20, 100 28, 114 24 C 128 20, 140 27, 154 24 C 168 21, 180 27, 192 24"
                    stroke="#2f2a36"
                    strokeOpacity="0.28"
                    strokeWidth="1.15"
                    strokeLinecap="round"
                  />
                  <path
                    d="M4 40 C 14 36, 26 43, 38 39 C 50 35, 62 43, 76 39 C 88 35, 100 42, 114 39 C 126 36, 136 41, 146 39"
                    stroke="#2f2a36"
                    strokeOpacity="0.24"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>

            {/* FRONT POCKET — moonlit cool cotton-rag paper grounded in the midnight sky */}
            <svg className="env-layer env-front" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
              <defs>
                <clipPath id="env-front-clip">
                  <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                </clipPath>
                {/* Cool upper-right moonlight + deep blue-slate shadows + faint bottom warm horizon bounce */}
                <linearGradient id="env-pocket-l" x1="0" y1="0" x2="1" y2="0.5">
                  <stop offset="0" stopColor="#8d92a4" />
                  <stop offset="0.55" stopColor="#9fa4b5" />
                  <stop offset="1" stopColor="#7a7f92" />
                </linearGradient>
                <linearGradient id="env-pocket-r" x1="1" y1="0" x2="0" y2="0.5">
                  <stop offset="0" stopColor="#cfd4de" />
                  <stop offset="0.48" stopColor="#b9becb" />
                  <stop offset="1" stopColor="#9095a8" />
                </linearGradient>
                <linearGradient id="env-pocket-b" x1="0.82" y1="0" x2="0.18" y2="1">
                  <stop offset="0" stopColor="#d0d4dd" />
                  <stop offset="0.34" stopColor="#b7bcc8" />
                  <stop offset="0.72" stopColor="#989da9" />
                  <stop offset="1" stopColor="#8e888a" />
                </linearGradient>
                <linearGradient id="env-horizon-bounce" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#cc9870" stopOpacity="0.18" />
                  <stop offset="1" stopColor="#cc9870" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="env-rim-light" x1="1" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#eef4ff" stopOpacity="0.62" />
                  <stop offset="0.32" stopColor="#c4d0e4" stopOpacity="0.24" />
                  <stop offset="0.72" stopColor="#4f5a72" stopOpacity="0.16" />
                  <stop offset="1" stopColor="#1e2638" stopOpacity="0.44" />
                </linearGradient>
                <filter id="env-gusset-shadow" x="-15%" y="-20%" width="130%" height="145%">
                  <feGaussianBlur stdDeviation="3.8" />
                </filter>
                <filter id="env-flap-cast-blur" x="-15%" y="-15%" width="130%" height="150%">
                  <feGaussianBlur stdDeviation="5.6" />
                </filter>
                <linearGradient id="env-flap-cast-grad" x1="0.65" y1="0" x2="0.35" y2="1">
                  <stop offset="0" stopColor="#0e1424" stopOpacity="0.14" />
                  <stop offset="0.72" stopColor="#0c1120" stopOpacity="0.36" />
                  <stop offset="1" stopColor="#090d18" stopOpacity="0.52" />
                </linearGradient>
                <linearGradient id="env-foil-text" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#634b2c" />
                  <stop offset="0.38" stopColor="#b99862" />
                  <stop offset="0.68" stopColor="#896b3e" />
                  <stop offset="1" stopColor="#4a371e" />
                </linearGradient>
              </defs>

              <g clipPath="url(#env-front-clip)">
                {/* Side flaps */}
                <path d="M 0 4 L 164 118 L 0 220 Z" fill="url(#env-pocket-l)" />
                <path d="M 320 4 L 156 118 L 320 220 Z" fill="url(#env-pocket-r)" />

                {/* Subtle open-V ply edge bevel catching cool moonlight */}
                <path d="M 0 5 L 160 117 L 320 5" fill="none" stroke="#e4ecf8" strokeOpacity="0.48" strokeWidth="1.1" />
                <path d="M 0 4 L 160 116 L 320 4" fill="none" stroke="#3c4356" strokeOpacity="0.45" strokeWidth="0.8" />

                {/* Ambient occlusion shadow beneath folded bottom gusset */}
                <path
                  d="M 0 218 L 150 112 Q 160 105 170 112 L 320 218"
                  fill="none"
                  stroke="#0e1422"
                  strokeOpacity="0.36"
                  strokeWidth="8"
                  strokeLinejoin="round"
                  filter="url(#env-gusset-shadow)"
                />

                {/* Bottom pocket fold */}
                <path d="M 0 220 L 150 113 Q 160 106 170 113 L 320 220 Z" fill="url(#env-pocket-b)" />
                {/* Subtle warm city-horizon bounce kissing bottom edge */}
                <rect x="0" y="176" width={ENV_W} height="44" fill="url(#env-horizon-bounce)" />

                {/* Crisp physical paper thickness rim */}
                <path
                  d="M 170 113.5 L 319 219.5"
                  fill="none"
                  stroke="#e8effa"
                  strokeOpacity="0.56"
                  strokeWidth="1.25"
                />
                <path
                  d="M 1 219.5 L 150 113.5"
                  fill="none"
                  stroke="#c8d0df"
                  strokeOpacity="0.36"
                  strokeWidth="1.05"
                />
                <path
                  d="M 0 220 L 150 113 Q 160 106 170 113 L 320 220"
                  fill="none"
                  stroke="#495166"
                  strokeOpacity="0.52"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                />

                {/* Blind-debossed inner hairline ornamental rule */}
                <path
                  d="M 28 205 L 292 205"
                  stroke="#474d5f"
                  strokeOpacity="0.32"
                  strokeWidth="0.75"
                />
                <path
                  d="M 28 205.8 L 292 205.8"
                  stroke="#e2e8f2"
                  strokeOpacity="0.28"
                  strokeWidth="0.6"
                />

                {/* Hot-stamped antique-gold foil addressing on pocket */}
                <g transform="translate(160, 179)" textAnchor="middle">
                  <text
                    x="0"
                    y="-12"
                    fill="#3a3642"
                    fillOpacity="0.72"
                    fontFamily="var(--font-serif)"
                    fontSize="7.2"
                    letterSpacing="0.32em"
                  >
                    SPECIALLY FOR
                  </text>
                  <text
                    x="0.5"
                    y="12.6"
                    fill="#eef3fa"
                    fillOpacity="0.42"
                    fontFamily="var(--font-script)"
                    fontSize="26"
                  >
                    {labelTo}
                  </text>
                  <text
                    x="0"
                    y="12"
                    fill="url(#env-foil-text)"
                    fontFamily="var(--font-script)"
                    fontSize="26"
                  >
                    {labelTo}
                  </text>
                </g>

                {/* Directional cast shadow from closed top flap onto pocket (shifts slightly down-left from upper-right moon) */}
                <path
                  className={`flap-cast-shadow ${flapOpen ? 'gone' : ''}`}
                  d="M -10 8 L 147 129 Q 157 137 168 128 L 322 8 L 322 -6 L -10 -6 Z"
                  fill="url(#env-flap-cast-grad)"
                  filter="url(#env-flap-cast-blur)"
                />
              </g>

              {/* Outer crisp edge catching moonlight upper-right */}
              <rect
                x="0.6"
                y="0.6"
                width={ENV_W - 1.2}
                height={ENV_H - 1.2}
                rx={ENV_R - 0.6}
                ry={ENV_R - 0.6}
                fill="none"
                stroke="url(#env-rim-light)"
                strokeWidth="1.2"
              />
            </svg>

            {/* Tactile cotton-rag & laid-linen paper grain overlay */}
            <div className="env-grain env-grain-front" aria-hidden />

            {/* 3D TOP FLAP */}
            <div className="env-flap">
              {/* Outer face (visible when closed) */}
              <div className="flap-face flap-outer">
                <svg viewBox={`0 0 ${ENV_W} ${FLAP_H}`} width={ENV_W} height={FLAP_H} aria-hidden>
                  <defs>
                    <linearGradient id="env-flap-outer-grad" x1="0.88" y1="0" x2="0.16" y2="1">
                      <stop offset="0" stopColor="#dce1eb" />
                      <stop offset="0.42" stopColor="#bcc2d0" />
                      <stop offset="1" stopColor="#898fa2" />
                    </linearGradient>
                  </defs>
                  <path
                    d={FLAP_PATH}
                    fill="url(#env-flap-outer-grad)"
                    stroke="#586075"
                    strokeWidth="0.95"
                    strokeLinejoin="round"
                  />
                  {/* Subtle blind-debossed border frame tracing the flap */}
                  <path
                    d={FLAP_STITCH_PATH}
                    fill="none"
                    stroke="#525a70"
                    strokeOpacity="0.36"
                    strokeWidth="0.85"
                    strokeLinecap="round"
                  />
                  {/* Upper-right moonlight rim catch along top hinge */}
                  <path
                    d="M 4 0.9 L 316 0.9"
                    stroke="#eef4ff"
                    strokeOpacity="0.78"
                    strokeWidth="1.35"
                    strokeLinecap="round"
                  />
                  {/* Subtle folded bevel highlight hugging the V edge */}
                  <path
                    d={FLAP_BEVEL_PATH}
                    fill="none"
                    stroke="#e6edf8"
                    strokeOpacity="0.44"
                    strokeWidth="1.0"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="env-grain env-grain-flap" aria-hidden />
              </div>

              {/* Inner face (visible when open — upright midnight-navy celestial lining) */}
              <div className="flap-face flap-inner">
                <svg viewBox={`0 0 ${ENV_W} ${FLAP_H}`} width={ENV_W} height={FLAP_H} aria-hidden>
                  <defs>
                    <clipPath id="env-flap-inner-clip">
                      <path d={FLAP_PATH} transform={`translate(0, ${FLAP_H}) scale(1, -1)`} />
                    </clipPath>
                    <linearGradient id="env-flap-inner-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#1b2944" />
                      <stop offset="0.48" stopColor="#121c31" />
                      <stop offset="1" stopColor="#0a101d" />
                    </linearGradient>
                    <LiningPattern id="env-flap-pat" />
                  </defs>

                  <g clipPath="url(#env-flap-inner-clip)">
                    <rect width={ENV_W} height={FLAP_H} fill="url(#env-flap-inner-grad)" />
                    <rect width={ENV_W} height={FLAP_H} fill="url(#env-flap-pat)" />
                    {/* Real thick moonlit cotton edge border framing the glued lining */}
                    <path
                      d="M 1 4 L 151 120.5 Q 160 127.5 169 120.5 L 319 4"
                      transform={`translate(0, ${FLAP_H}) scale(1, -1)`}
                      fill="none"
                      stroke="#b5bccb"
                      strokeOpacity="0.9"
                      strokeWidth="6.5"
                      strokeLinejoin="round"
                    />
                    <path d={`M 4 ${FLAP_H - 1} L 316 ${FLAP_H - 1}`} stroke="#04070e" strokeOpacity="0.72" strokeWidth="3.5" />
                  </g>
                  <path
                    d={FLAP_PATH}
                    transform={`translate(0, ${FLAP_H}) scale(1, -1)`}
                    fill="none"
                    stroke="#535c72"
                    strokeWidth="0.9"
                    strokeLinejoin="round"
                  />
                  {/* Small engraved gold-foil compass heart hidden inside open flap tip */}
                  <g transform="translate(149, 44) scale(0.46)">
                    <path d={HEART_PATH} fill="#d8b982" opacity="0.9" />
                  </g>
                </svg>
              </div>
            </div>

            {/* Subtle moonlight sheen gliding gently across cotton paper when closed */}
            {stage === 0 && (
              <svg className="env-layer env-sheen" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
                <defs>
                  <clipPath id="env-sheen-clip">
                    <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                  </clipPath>
                  <linearGradient id="env-sheen-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.5" stopColor="#fff9ef" stopOpacity="0.22" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <g clipPath="url(#env-sheen-clip)">
                  <g className="env-sheen-group">
                    <rect x="-120" y="-40" width="90" height="300" transform="skewX(-22)" fill="url(#env-sheen-grad)" />
                  </g>
                </g>
              </svg>
            )}

            {/* Delicate brass-gold dust ring when seal pops */}
            {sealGone && <div className="seal-ring" aria-hidden />}

            {/* ARTISANAL HAND-POURED WINE-OXBLOOD WAX SEAL (moonlit upper-right) */}
            <div className={`env-seal ${sealGone ? 'popped' : ''}`}>
              <svg viewBox="-8 -8 88 88" width="82" height="82" className="overflow-visible" aria-hidden>
                <defs>
                  <radialGradient id="env-wax-outer" cx="0.68" cy="0.28" r="0.86">
                    <stop offset="0" stopColor="#821828" />
                    <stop offset="0.34" stopColor="#5c0d1a" />
                    <stop offset="0.7" stopColor="#3a0510" />
                    <stop offset="1" stopColor="#1e0208" />
                  </radialGradient>
                  <radialGradient id="env-wax-bed" cx="0.38" cy="0.66" r="0.84">
                    <stop offset="0" stopColor="#6a1220" />
                    <stop offset="0.54" stopColor="#420712" />
                    <stop offset="1" stopColor="#24020a" />
                  </radialGradient>
                  <linearGradient id="env-wax-gold" x1="1" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#e8d6b2" />
                    <stop offset="0.45" stopColor="#b08e58" />
                    <stop offset="1" stopColor="#614624" />
                  </linearGradient>
                  <filter id="env-wax-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="-2.2" dy="4.6" stdDeviation="3.4" floodColor="#090d18" floodOpacity="0.62" />
                  </filter>
                </defs>

                <g filter="url(#env-wax-shadow)">
                  {/* Organic poured wax mass */}
                  <path d={WAX_OUTER_PATH} fill="url(#env-wax-outer)" />

                  {/* Cool-silvered upper-right moonlight rim specular */}
                  <path
                    d="M 38 6.4 C 46 6.2, 54 9.6, 59.5 17 C 63 22, 64.5 27.5, 64.5 33"
                    fill="none"
                    stroke="#cf9ea8"
                    strokeOpacity="0.46"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  {/* Deep lower-left pooled wax occlusion */}
                  <path
                    d="M 10 43 C 12 52, 20 61, 32 64.2 C 39 65.8, 45 64.6, 51 61"
                    fill="none"
                    stroke="#140105"
                    strokeOpacity="0.66"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />

                  {/* Raised stamped die ridge + recessed center bed */}
                  <circle cx="36" cy="36" r="21.8" fill="none" stroke="#9e4554" strokeOpacity="0.32" strokeWidth="1.5" />
                  <circle
                    cx="36"
                    cy="36"
                    r="19.6"
                    fill="url(#env-wax-bed)"
                    stroke="#1f0206"
                    strokeOpacity="0.68"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M 21.5 48.5 A 19 19 0 0 0 51.5 46.5"
                    fill="none"
                    stroke="#963d4c"
                    strokeOpacity="0.28"
                    strokeWidth="1.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M 22 23 A 19 19 0 0 1 51.5 24.5"
                    fill="none"
                    stroke="#140104"
                    strokeOpacity="0.68"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />

                  {/* Embossed antique-gold heart emblem */}
                  <g transform="translate(22.2, 23.2) scale(0.575)">
                    <path d={HEART_PATH} transform="translate(-1.6, 2.2)" fill="#160105" opacity="0.72" />
                    <path
                      d={HEART_PATH}
                      fill="url(#env-wax-gold)"
                      stroke="#4e3819"
                      strokeOpacity="0.48"
                      strokeWidth="0.9"
                    />
                    <path
                      d="M 31.5 6.8 Q 37 6.4, 38.6 12"
                      stroke="#eef3fc"
                      strokeOpacity="0.42"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </g>

                  {/* Tiny cool moonlight specular pinpoints */}
                  <circle cx="53.5" cy="18.2" r="1.7" fill="#e8effc" opacity="0.42" />
                  <circle cx="57" cy="22.8" r="0.85" fill="#e8effc" opacity="0.3" />
                  <circle cx="15.4" cy="39" r="0.9" fill="#1e0207" opacity="0.48" />
                </g>
              </svg>
            </div>

            {/* Fluttering gold-foil flecks & rose petals released on seal break */}
            {hearts.map((h) => (
              <span
                key={h.id}
                className="pop-heart pop-fleck"
                style={
                  {
                    width: h.size * 0.42,
                    height: h.size * 0.28,
                    background: h.color,
                    borderRadius: h.id % 2 === 0 ? '50% 0 50% 50%' : '1px',
                    ['--dx' as string]: `${h.dx}px`,
                    ['--dy' as string]: `${h.dy}px`,
                    ['--rot' as string]: `${h.rot}deg`,
                  } as React.CSSProperties
                }
                aria-hidden
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
