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
const ENV_R = 16;
const FLAP_H = 142;

/* Exact circular rx=16 top corners matching <rect rx="16" ry="16" /> */
const FLAP_PATH =
  'M 0 16 A 16 16 0 0 1 16 0 L 304 0 A 16 16 0 0 1 320 16 L 173 119 Q 160 128 147 119 Z';
const FLAP_STITCH_PATH =
  'M 14 14 L 150 110 Q 160 117 170 110 L 306 14';
const FLAP_BEVEL_PATH =
  'M 1 16 L 147 118.5 Q 160 127.5 173 118.5 L 319 16';

/* Slightly organic hand-poured wax rim (centered at 36,36 inside -8..-8..80..80 padded viewBox) */
const WAX_OUTER_PATH =
  'M 36 4 C 42 3.4, 48.5 5.2, 53 9.2 C 58 13.4, 62.6 17.6, 64.8 24 C 67 30.2, 68.2 36.2, 65.8 43.2 C 63.6 49.6, 60.4 56, 54.4 60.2 C 48.4 64.4, 42.6 67.4, 35.6 67.2 C 28.4 67, 21.8 64.4, 16.2 59.8 C 10.6 55.2, 7.2 48.8, 5.4 42 C 3.6 35.2, 4.4 27.6, 7.8 21.4 C 11 15.6, 15.2 11.4, 21.2 8.2 C 26.2 5.4, 30.4 4.6, 36 4 Z';

/* Self-contained starry berry lining pattern (avoids cross-SVG <defs> issues in Safari) */
function LiningPattern({ id }: { id: string }) {
  return (
    <pattern id={id} width="36" height="36" patternUnits="userSpaceOnUse">
      <circle cx="8" cy="8" r="1.25" fill="#f9d89c" opacity="0.54" />
      <circle cx="26" cy="24" r="1.15" fill="#ffd0de" opacity="0.46" />
      <circle cx="28" cy="6" r="0.85" fill="#f9d89c" opacity="0.34" />
      <circle cx="10" cy="28" r="0.85" fill="#ffd0de" opacity="0.34" />
      <path
        d="M18 11 L18.7 13.8 L21.5 14.5 L18.7 15.2 L18 18 L17.3 15.2 L14.5 14.5 L17.3 13.8 Z"
        fill="#fbe3af"
        opacity="0.65"
      />
      <path
        d="M3 19.5 L3.4 21 L4.9 21.4 L3.4 21.8 L3 23.3 L2.6 21.8 L1.1 21.4 L2.6 21 Z"
        fill="#ffe0ea"
        opacity="0.42"
      />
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
  const happy = stage >= 1;

  const sparkles = useMemo(
    () => [
      { x: -34, y: 12, s: 18, d: 0, c: '#ffeeb8' },
      { x: 330, y: -12, s: 24, d: 0.7, c: '#fff4d4' },
      { x: 350, y: 152, s: 15, d: 1.3, c: '#ffd6e2' },
      { x: -46, y: 154, s: 13, d: 0.4, c: '#ffe3a3' },
      { x: 54, y: 238, s: 11, d: 1.8, c: '#ffd6e2' },
      { x: 274, y: 240, s: 17, d: 1.1, c: '#ffeeb8' },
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
          {/* ambient sparkles */}
          {!flapOpen &&
            sparkles.map((s, i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                className="sparkle"
                style={{ left: s.x, top: s.y, width: s.s, height: s.s, animationDelay: `${s.d}s` }}
                aria-hidden
              >
                <path
                  d="M12 0 C12.8 8 16 11.2 24 12 C16 12.8 12.8 16 12 24 C11.2 16 8 12.8 0 12 C8 11.2 11.2 8 12 0Z"
                  fill={s.c}
                />
              </svg>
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
            {/* BACK + deep starry berry lining */}
            <svg className="env-layer env-back" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
              <defs>
                <clipPath id="env-back-clip">
                  <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                </clipPath>
                <linearGradient id="env-back-grad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#8f294d" />
                  <stop offset="0.55" stopColor="#b53f64" />
                  <stop offset="1" stopColor="#992f52" />
                </linearGradient>
                <LiningPattern id="env-back-pat" />
                <radialGradient id="env-cavity-shadow" cx="0.5" cy="0.35" r="0.72">
                  <stop offset="0" stopColor="#4f1027" stopOpacity="0" />
                  <stop offset="1" stopColor="#3d0b1e" stopOpacity="0.48" />
                </radialGradient>
              </defs>
              <g clipPath="url(#env-back-clip)">
                <rect width={ENV_W} height={ENV_H} fill="url(#env-back-grad)" />
                <rect width={ENV_W} height={ENV_H} fill="url(#env-back-pat)" />
                <rect width={ENV_W} height={ENV_H} fill="url(#env-cavity-shadow)" />
                {/* subtle inner crease shadow along top hinge */}
                <path d="M 14 1 L 306 1" stroke="#3c091a" strokeOpacity="0.48" strokeWidth="2.5" />
              </g>
            </svg>

            {/* PAPER (peeks out of the pocket when flap lifts) */}
            <div className="env-paper">
              <div className="paper-sheet">
                <div className="paper-lines" />
                <div className="paper-margin" />
                <div className="paper-frame" />

                <div className="relative z-10 flex flex-col items-center px-8 pt-2.5 text-center">
                  <div className="flex items-center gap-2">
                    <span className="inline-block h-[1px] w-6 bg-amber-500/45" aria-hidden />
                    <HeartIcon className="h-3.5 w-3.5 text-rose-400" />
                    <span className="inline-block h-[1px] w-6 bg-amber-500/45" aria-hidden />
                  </div>
                  <div className="mt-0.5 max-w-full truncate font-hand text-[31px] leading-[0.98] text-rose-500">
                    for {labelTo}
                  </div>
                </div>

                {/* organic handwritten-style ink lines */}
                <svg className="relative z-10 mx-auto mt-2.5 block w-[216px]" viewBox="0 0 216 64" fill="none" aria-hidden>
                  <path
                    d="M2 10 C 12 3, 20 14, 30 8 C 40 2, 48 13, 60 8 C 70 4, 80 12, 92 8 C 106 3, 114 13, 126 8 C 136 4, 148 12, 160 8 C 170 4, 180 12, 192 8 C 200 5, 208 10, 212 7"
                    stroke="#e79bb0"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M2 27 C 14 21, 22 31, 34 26 C 46 21, 56 30, 68 25 C 80 20, 90 31, 104 26 C 116 21, 126 30, 140 25 C 152 21, 162 29, 174 26 C 184 23, 190 28, 196 25"
                    stroke="#ebb0c0"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M2 44 C 12 39, 20 48, 32 43 C 42 39, 52 47, 66 43 C 78 39, 88 47, 100 43 C 114 38, 124 46, 138 43"
                    stroke="#efbfcc"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                  <circle cx="148" cy="43" r="1.6" fill="#e59db1" />
                </svg>
              </div>
            </div>

            {/* FRONT POCKET with layered shadows, cotton texture & delicate face */}
            <svg className="env-layer env-front" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
              <defs>
                <clipPath id="env-front-clip">
                  <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                </clipPath>
                <linearGradient id="env-pocket-l" x1="0" y1="0" x2="1" y2="0.4">
                  <stop offset="0" stopColor="#fad7e2" />
                  <stop offset="0.58" stopColor="#f0bdcd" />
                  <stop offset="1" stopColor="#e29db3" />
                </linearGradient>
                <linearGradient id="env-pocket-r" x1="1" y1="0" x2="0" y2="0.4">
                  <stop offset="0" stopColor="#eaaec1" />
                  <stop offset="0.55" stopColor="#f1c1d0" />
                  <stop offset="1" stopColor="#fbe0e8" />
                </linearGradient>
                <linearGradient id="env-pocket-b" x1="0.3" y1="0" x2="0.7" y2="1">
                  <stop offset="0" stopColor="#ffebf0" />
                  <stop offset="0.34" stopColor="#f6cdd9" />
                  <stop offset="0.78" stopColor="#ecb3c5" />
                  <stop offset="1" stopColor="#e09cb2" />
                </linearGradient>
                <linearGradient id="env-rim-light" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#fffaf0" stopOpacity="0.68" />
                  <stop offset="0.35" stopColor="#ffe8c8" stopOpacity="0.24" />
                  <stop offset="0.75" stopColor="#e89cb0" stopOpacity="0.1" />
                  <stop offset="1" stopColor="#c46a84" stopOpacity="0.34" />
                </linearGradient>
                <radialGradient id="env-cheek-grad" cx="0.5" cy="0.5" r="0.5">
                  <stop offset="0" stopColor="#ff6b8d" stopOpacity={happy ? 0.62 : 0.44} />
                  <stop offset="0.65" stopColor="#ff88a3" stopOpacity={happy ? 0.28 : 0.16} />
                  <stop offset="1" stopColor="#ff88a3" stopOpacity="0" />
                </radialGradient>
                <filter id="env-gusset-shadow" x="-15%" y="-20%" width="130%" height="145%">
                  <feGaussianBlur stdDeviation="3.4" />
                </filter>
                <filter id="env-flap-cast-blur" x="-15%" y="-15%" width="130%" height="145%">
                  <feGaussianBlur stdDeviation="5.2" />
                </filter>
                <linearGradient id="env-flap-cast-grad" x1="0.5" y1="0" x2="0.5" y2="1">
                  <stop offset="0" stopColor="#5c172e" stopOpacity="0.06" />
                  <stop offset="0.75" stopColor="#6c1c38" stopOpacity="0.24" />
                  <stop offset="1" stopColor="#5a142c" stopOpacity="0.34" />
                </linearGradient>
              </defs>

              <g clipPath="url(#env-front-clip)">
                {/* Left & right side flaps */}
                <path d="M 0 16 L 164 118 L 0 220 Z" fill="url(#env-pocket-l)" />
                <path d="M 320 16 L 156 118 L 320 220 Z" fill="url(#env-pocket-r)" />

                {/* Subtle light bevel along the open V lip */}
                <path d="M 0 17 L 160 117 L 320 17" fill="none" stroke="#fff7f5" strokeOpacity="0.65" strokeWidth="1.6" />
                <path d="M 0 16 L 160 116 L 320 16" fill="none" stroke="#d9899e" strokeOpacity="0.32" strokeWidth="0.9" />

                {/* Soft shadow where the bottom gusset folds up over the side flaps */}
                <path
                  d="M 4 218 L 146 111 Q 160 101 174 111 L 316 218"
                  fill="none"
                  stroke="#7b2643"
                  strokeOpacity="0.18"
                  strokeWidth="7"
                  strokeLinejoin="round"
                  filter="url(#env-gusset-shadow)"
                />

                {/* Bottom pocket triangle with softly rounded apex */}
                <path d="M 0 220 L 146 112 Q 160 102 174 112 L 320 220 Z" fill="url(#env-pocket-b)" />
                {/* Crisp folded top highlight + subtle inner seam */}
                <path
                  d="M 2 219 L 146 113 Q 160 103 174 113 L 318 219"
                  fill="none"
                  stroke="#fffaf8"
                  strokeOpacity="0.72"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M 0 220 L 146 112 Q 160 102 174 112 L 320 220"
                  fill="none"
                  stroke="#cf859b"
                  strokeOpacity="0.48"
                  strokeWidth="1"
                  strokeLinejoin="round"
                />

                {/* Delicate champagne-gold stitched accent hugging the bottom hem */}
                <path
                  d="M 24 208 L 296 208"
                  stroke="#b97f42"
                  strokeOpacity="0.48"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeDasharray="3.5 5"
                />

                {/* Charming, refined illustrated face */}
                <g className="env-face">
                  {/* soft blushing cheeks */}
                  <ellipse cx="114" cy="180" rx="18" ry="11" fill="url(#env-cheek-grad)" />
                  <ellipse cx="206" cy="180" rx="18" ry="11" fill="url(#env-cheek-grad)" />

                  {happy ? (
                    <g stroke="#5c243a" strokeWidth="3.6" strokeLinecap="round" fill="none">
                      <path d="M 124 173 C 127 165, 134 165, 137 173" />
                      <path d="M 183 173 C 186 165, 193 165, 196 173" />
                      {/* tiny joyful corner flicks */}
                      <path d="M 122 171 L 119.5 168.8" strokeWidth="1.8" strokeOpacity="0.72" />
                      <path d="M 198 171 L 200.5 168.8" strokeWidth="1.8" strokeOpacity="0.72" />
                    </g>
                  ) : (
                    <g>
                      <g className="eye">
                        <ellipse cx="130" cy="171" rx="4.7" ry="5.8" fill="#5c243a" />
                        <path
                          d="M 126.2 167.2 Q 123.5 165.4 122.2 166"
                          stroke="#5c243a"
                          strokeWidth="1.45"
                          strokeLinecap="round"
                          fill="none"
                        />
                        <circle cx="131.7" cy="168.7" r="1.75" fill="#fff" />
                        <circle cx="128.4" cy="173.2" r="0.8" fill="#fff" opacity="0.85" />
                      </g>
                      <g className="eye">
                        <ellipse cx="190" cy="171" rx="4.7" ry="5.8" fill="#5c243a" />
                        <path
                          d="M 193.8 167.2 Q 196.5 165.4 197.8 166"
                          stroke="#5c243a"
                          strokeWidth="1.45"
                          strokeLinecap="round"
                          fill="none"
                        />
                        <circle cx="191.7" cy="168.7" r="1.75" fill="#fff" />
                        <circle cx="188.4" cy="173.2" r="0.8" fill="#fff" opacity="0.85" />
                      </g>
                    </g>
                  )}

                  {happy ? (
                    <g>
                      <path
                        d="M 148 180 Q 160 178.5 172 180 C 172.2 192.5, 166.8 197.2, 160 197.2 C 153.2 197.2, 147.8 192.5, 148 180 Z"
                        fill="#64223a"
                        stroke="#5c243a"
                        strokeWidth="1.8"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M 152.5 192.5 Q 160 185.5 167.5 192.5 Q 160 197.5 152.5 192.5 Z"
                        fill="#ff7f9b"
                      />
                    </g>
                  ) : (
                    <path
                      d="M 150 181.5 Q 160 190 170 181.5"
                      stroke="#5c243a"
                      strokeWidth="3"
                      strokeLinecap="round"
                      fill="none"
                    />
                  )}
                </g>

                {/* Soft shadow cast by the closed top flap onto the front pocket */}
                <path
                  className={`flap-cast-shadow ${flapOpen ? 'gone' : ''}`}
                  d="M -6 14 L 146 125 Q 160 135 174 125 L 326 14 L 326 -4 L -6 -4 Z"
                  fill="url(#env-flap-cast-grad)"
                  filter="url(#env-flap-cast-blur)"
                />
              </g>

              {/* Outer crisp moonlight edge ring */}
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

            {/* Fast tactile cotton-paper grain overlay on front pocket (CSS noise tile) */}
            <div className="env-grain env-grain-front" aria-hidden />

            {/* 3D TOP FLAP */}
            <div className="env-flap">
              {/* Outer face (visible when closed) */}
              <div className="flap-face flap-outer">
                <svg viewBox={`0 0 ${ENV_W} ${FLAP_H}`} width={ENV_W} height={FLAP_H} aria-hidden>
                  <defs>
                    <linearGradient id="env-flap-outer-grad" x1="0.2" y1="0" x2="0.8" y2="1">
                      <stop offset="0" stopColor="#ffe3eb" />
                      <stop offset="0.45" stopColor="#f5c0d0" />
                      <stop offset="1" stopColor="#e59fb5" />
                    </linearGradient>
                  </defs>
                  <path
                    d={FLAP_PATH}
                    fill="url(#env-flap-outer-grad)"
                    stroke="#cf8299"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                  {/* Champagne-gold stitched border along the V */}
                  <path
                    d={FLAP_STITCH_PATH}
                    fill="none"
                    stroke="#b97f42"
                    strokeOpacity="0.62"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeDasharray="4 4.5"
                  />
                  {/* Crisp upper-edge moonlight highlight */}
                  <path
                    d="M 16 1.2 L 304 1.2"
                    stroke="#fffdf8"
                    strokeOpacity="0.82"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  {/* Subtle inner bevel highlight hugging the V */}
                  <path
                    d={FLAP_BEVEL_PATH}
                    fill="none"
                    stroke="#fff7f5"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
                <div className="env-grain env-grain-flap" aria-hidden />
              </div>

              {/* Inner face (visible when open — clipPath flipped mathematically; pattern & gold heart upright in world coords) */}
              <div className="flap-face flap-inner">
                <svg viewBox={`0 0 ${ENV_W} ${FLAP_H}`} width={ENV_W} height={FLAP_H} aria-hidden>
                  <defs>
                    <clipPath id="env-flap-inner-clip">
                      <path d={FLAP_PATH} transform={`translate(0, ${FLAP_H}) scale(1, -1)`} />
                    </clipPath>
                    <linearGradient id="env-flap-inner-grad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#c75276" />
                      <stop offset="0.45" stopColor="#b84267" />
                      <stop offset="1" stopColor="#8d294c" />
                    </linearGradient>
                    <LiningPattern id="env-flap-pat" />
                  </defs>

                  <g clipPath="url(#env-flap-inner-clip)">
                    <rect width={ENV_W} height={FLAP_H} fill="url(#env-flap-inner-grad)" />
                    <rect width={ENV_W} height={FLAP_H} fill="url(#env-flap-pat)" />
                    {/* Cream cardstock thickness rim showing along inner fold edge */}
                    <path
                      d="M 1 16 L 147 118 Q 160 127 173 118 L 319 16"
                      transform={`translate(0, ${FLAP_H}) scale(1, -1)`}
                      fill="none"
                      stroke="#f6cfd9"
                      strokeOpacity="0.82"
                      strokeWidth="4.2"
                      strokeLinejoin="round"
                    />
                    {/* Delicate dark crease line right along the hinge edge (y=142 -> screen y=0) */}
                    <path d={`M 10 ${FLAP_H - 1} L 310 ${FLAP_H - 1}`} stroke="#420a1f" strokeOpacity="0.52" strokeWidth="3.5" />
                  </g>
                  <path
                    d={FLAP_PATH}
                    transform={`translate(0, ${FLAP_H}) scale(1, -1)`}
                    fill="none"
                    stroke="#7a2040"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                  {/* Tiny hidden upright gold heart nestled inside the open flap tip (screen y≈-98..-82) */}
                  <g transform="translate(148.5, 44) scale(0.48)">
                    <path d={HEART_PATH} fill="#f8d89c" opacity="0.92" />
                  </g>
                </svg>
              </div>
            </div>

            {/* Unified moonlight sheen sweeping smoothly across flap + front when closed */}
            {stage === 0 && (
              <svg className="env-layer env-sheen" viewBox={`0 0 ${ENV_W} ${ENV_H}`} aria-hidden>
                <defs>
                  <clipPath id="env-sheen-clip">
                    <rect x="0" y="0" width={ENV_W} height={ENV_H} rx={ENV_R} ry={ENV_R} />
                  </clipPath>
                  <linearGradient id="env-sheen-grad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.5" stopColor="#fffaf0" stopOpacity="0.3" />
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

            {/* Gold burst ring when the seal pops */}
            {sealGone && <div className="seal-ring" aria-hidden />}

            {/* ARTISANAL POURED WAX HEART SEAL */}
            <div className={`env-seal ${sealGone ? 'popped' : ''}`}>
              <svg viewBox="-8 -8 88 88" width="84" height="84" className="overflow-visible" aria-hidden>
                <defs>
                  <radialGradient id="env-wax-outer" cx="0.34" cy="0.28" r="0.82">
                    <stop offset="0" stopColor="#ff6b86" />
                    <stop offset="0.35" stopColor="#df1f4a" />
                    <stop offset="0.72" stopColor="#a61236" />
                    <stop offset="1" stopColor="#6c0822" />
                  </radialGradient>
                  <radialGradient id="env-wax-bed" cx="0.62" cy="0.68" r="0.82">
                    <stop offset="0" stopColor="#e82e57" />
                    <stop offset="0.55" stopColor="#b9163c" />
                    <stop offset="1" stopColor="#770a25" />
                  </radialGradient>
                  <linearGradient id="env-wax-gold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fff4d6" />
                    <stop offset="0.5" stopColor="#f5c97a" />
                    <stop offset="1" stopColor="#d9944d" />
                  </linearGradient>
                  <filter id="env-wax-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="4" stdDeviation="3.2" floodColor="#5e0d25" floodOpacity="0.48" />
                  </filter>
                </defs>

                <g filter="url(#env-wax-shadow)">
                  {/* Organic poured wax body */}
                  <path d={WAX_OUTER_PATH} fill="url(#env-wax-outer)" />
                  {/* Subtle outer rim highlight (top-left light catch) */}
                  <path
                    d="M 11 21 C 14 14, 21 8.5, 30 6.8 C 36 5.6, 43 6.5, 48 9"
                    fill="none"
                    stroke="#ffb5c3"
                    strokeOpacity="0.62"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  {/* Subtle melted lip thickness shadow bottom-right */}
                  <path
                    d="M 60 44 C 57 54, 47 63, 35 64 C 28 64, 22 62, 18 59"
                    fill="none"
                    stroke="#500519"
                    strokeOpacity="0.45"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />

                  {/* Raised stamped ring + recessed center bed */}
                  <circle cx="36" cy="36" r="21.5" fill="none" stroke="#ff7c95" strokeOpacity="0.4" strokeWidth="1.6" />
                  <circle
                    cx="36"
                    cy="36"
                    r="19.5"
                    fill="url(#env-wax-bed)"
                    stroke="#6c0721"
                    strokeOpacity="0.5"
                    strokeWidth="1.4"
                  />
                  {/* Subtle inner bevel highlight */}
                  <path
                    d="M 21 26 A 18 18 0 0 1 49 24"
                    fill="none"
                    stroke="#ff9fb2"
                    strokeOpacity="0.35"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />

                  {/* Embossed gold-accented heart motif */}
                  <g transform="translate(21.6, 22.8) scale(0.6)">
                    <path d={HEART_PATH} transform="translate(0, 2.2)" fill="#58061c" opacity="0.55" />
                    <path
                      d={HEART_PATH}
                      fill="url(#env-wax-gold)"
                      stroke="#a35d28"
                      strokeOpacity="0.35"
                      strokeWidth="1"
                    />
                    <path
                      d="M9.5 13 q2.2 -6 7.5 -6"
                      stroke="#fffdf5"
                      strokeOpacity="0.88"
                      strokeWidth="2.8"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </g>

                  {/* Tiny crisp wax specular dots */}
                  <circle cx="17" cy="20" r="2" fill="#fff0f3" opacity="0.55" />
                  <circle cx="13.5" cy="25.5" r="1" fill="#fff0f3" opacity="0.42" />
                </g>
              </svg>
            </div>

            {/* hearts that spray out when the seal pops */}
            {hearts.map((h) => (
              <HeartIcon
                key={h.id}
                className="pop-heart"
                fill={h.color}
                style={
                  {
                    width: h.size,
                    height: h.size,
                    ['--dx' as string]: `${h.dx}px`,
                    ['--dy' as string]: `${h.dy}px`,
                    ['--rot' as string]: `${h.rot}deg`,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
