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

export function HeartIcon({ className, style, fill = 'currentColor' }: { className?: string; style?: React.CSSProperties; fill?: string }) {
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
  onOpen: () => void;
}

export default function Envelope({ stage, scale, hearts, onOpen }: Props) {
  const sealGone = stage >= 2;
  const flapOpen = stage >= 3;
  const paperUp = stage >= 4;
  const reading = stage >= 5;
  const happy = stage >= 1;

  const sparkles = useMemo(
    () => [
      { x: -34, y: 10, s: 20, d: 0 },
      { x: 330, y: -10, s: 26, d: 0.7 },
      { x: 352, y: 150, s: 16, d: 1.3 },
      { x: -50, y: 150, s: 14, d: 0.4 },
      { x: 60, y: 238, s: 12, d: 1.8 },
      { x: 270, y: 244, s: 18, d: 1.1 },
    ],
    [],
  );

  return (
    <div style={{ width: 320 * scale, height: 220 * scale }} className={`env-away relative ${reading ? 'away' : ''}`}>
      <div style={{ width: 320, height: 220, transform: `scale(${scale})`, transformOrigin: '0 0', position: 'relative' }}>
        <div className="env-shadow" />
        <div className="env-float">
          {/* sparkles */}
          {!flapOpen &&
            sparkles.map((s, i) => (
              <svg
                key={i}
                viewBox="0 0 24 24"
                className="sparkle"
                style={{ left: s.x, top: s.y, width: s.s, height: s.s, animationDelay: `${s.d}s` }}
                aria-hidden
              >
                <path d="M12 0 C12.8 8 16 11.2 24 12 C16 12.8 12.8 16 12 24 C11.2 16 8 12.8 0 12 C8 11.2 11.2 8 12 0Z" fill="#ffe9a8" />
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
            className={`env ${stage === 0 ? 'clickable' : ''} ${stage === 1 ? 'shake' : ''} ${flapOpen ? 'flap-open' : ''} ${
              paperUp ? 'paper-up' : ''
            }`}
          >
            {/* BACK + lining */}
            <svg className="env-layer env-back" viewBox="0 0 320 220" aria-hidden>
              <defs>
                <pattern id="dots" width="16" height="16" patternUnits="userSpaceOnUse">
                  <circle cx="4" cy="4" r="2" fill="#ffb3c0" opacity="0.7" />
                  <circle cx="12" cy="12" r="2" fill="#ffb3c0" opacity="0.7" />
                </pattern>
              </defs>
              <rect width="320" height="220" rx="14" fill="#ee7f93" />
              <rect width="320" height="220" rx="14" fill="url(#dots)" />
            </svg>

            {/* PAPER (peeks out of the pocket) */}
            <div className="env-paper">
              <div className="paper-sheet">
                <div className="paper-lines" />
                <div className="mt-3 text-center font-hand text-[34px] leading-none text-rose-500">for you</div>
                <HeartIcon className="absolute right-4 top-4 h-6 w-6 text-rose-400" />
                <svg className="absolute left-6 top-16 w-[220px]" viewBox="0 0 220 40" fill="none" aria-hidden>
                  <path d="M2 20 q10 -14 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#f3a9b6" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
            </div>

            {/* FRONT POCKET with a little face */}
            <svg className="env-layer env-front" viewBox="0 0 320 220" aria-hidden>
              <defs>
                <linearGradient id="pocketL" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#ffb9c2" />
                  <stop offset="1" stopColor="#ffa7b3" />
                </linearGradient>
                <linearGradient id="pocketR" x1="1" y1="0" x2="0" y2="0">
                  <stop offset="0" stopColor="#ffa3af" />
                  <stop offset="1" stopColor="#ffb0ba" />
                </linearGradient>
                <linearGradient id="pocketB" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#ffc9ce" />
                  <stop offset="1" stopColor="#ffb8c1" />
                </linearGradient>
              </defs>
              <path d="M0 0 L168 118 L0 220 Z" fill="url(#pocketL)" />
              <path d="M320 0 L152 118 L320 220 Z" fill="url(#pocketR)" />
              <path d="M0 220 L160 104 L320 220 Z" fill="url(#pocketB)" />
              <path d="M0 220 L160 104 L320 220" fill="none" stroke="#f4909f" strokeWidth="1.5" strokeLinejoin="round" opacity="0.6" />
              {/* face */}
              <g>
                <ellipse cx="108" cy="176" rx="13" ry="7.5" fill="#ff7f96" opacity="0.5" />
                <ellipse cx="212" cy="176" rx="13" ry="7.5" fill="#ff7f96" opacity="0.5" />
                {happy ? (
                  <g stroke="#6b2d44" strokeWidth="4.5" strokeLinecap="round" fill="none">
                    <path d="M121 164 q7 -11 14 0" />
                    <path d="M185 164 q7 -11 14 0" />
                  </g>
                ) : (
                  <g fill="#6b2d44">
                    <ellipse className="eye" cx="128" cy="164" rx="5.5" ry="7" />
                    <ellipse className="eye" cx="192" cy="164" rx="5.5" ry="7" />
                    <circle cx="130" cy="161" r="2" fill="#fff" />
                    <circle cx="194" cy="161" r="2" fill="#fff" />
                  </g>
                )}
                {happy ? (
                  <path d="M143 176 Q160 202 177 176 Z" fill="#6b2d44" stroke="#6b2d44" strokeWidth="3" strokeLinejoin="round" />
                ) : (
                  <path d="M147 178 Q160 191 173 178" stroke="#6b2d44" strokeWidth="4.5" strokeLinecap="round" fill="none" />
                )}
                {happy && <path d="M150 187 Q160 181 170 187 Q160 196 150 187Z" fill="#ff6f8c" />}
              </g>
            </svg>

            {/* FLAP */}
            <div className="env-flap">
              <div className="flap-face flap-outer">
                <svg viewBox="0 0 320 128" width="320" height="128" aria-hidden>
                  <defs>
                    <linearGradient id="flapG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="#ff9aab" />
                      <stop offset="1" stopColor="#ffb5c0" />
                    </linearGradient>
                  </defs>
                  <path d="M-2 -2 L322 -2 L160 128 Z" fill="url(#flapG)" stroke="#f4829a" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M30 6 L160 110" stroke="#fff" strokeOpacity="0.28" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </div>
              <div className="flap-face flap-inner">
                <svg viewBox="0 0 320 128" width="320" height="128" aria-hidden>
                  <defs>
                    <pattern id="dots2" width="16" height="16" patternUnits="userSpaceOnUse">
                      <circle cx="4" cy="4" r="2" fill="#ffb3c0" opacity="0.7" />
                      <circle cx="12" cy="12" r="2" fill="#ffb3c0" opacity="0.7" />
                    </pattern>
                  </defs>
                  <path d="M-2 130 L322 130 L160 0 Z" fill="#ec7489" stroke="#d95d75" strokeWidth="2" strokeLinejoin="round" />
                  <path d="M-2 130 L322 130 L160 0 Z" fill="url(#dots2)" />
                </svg>
              </div>
            </div>

            {/* WAX HEART SEAL */}
            <div className={`env-seal ${sealGone ? 'popped' : ''}`}>
              <svg viewBox="0 0 48 46" width="54" height="52" aria-hidden>
                <defs>
                  <radialGradient id="sealG" cx="0.35" cy="0.3" r="0.9">
                    <stop offset="0" stopColor="#ff7a93" />
                    <stop offset="0.55" stopColor="#f2284f" />
                    <stop offset="1" stopColor="#b5153b" />
                  </radialGradient>
                </defs>
                <path d={HEART_PATH} fill="url(#sealG)" stroke="#9e1233" strokeWidth="1" />
                <path d="M9 12 q2 -6 8 -6" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" fill="none" />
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
