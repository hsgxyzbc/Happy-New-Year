import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FireworksEngine } from './fireworks';
import { SkyBackdrop, Skyline } from './Sky';
import Envelope, { HeartIcon, type PopHeart } from './Envelope';
import LetterCard from './LetterCard';

const HEART_COLORS = ['#ff4d78', '#ff8fa8', '#ffc2d1', '#ffd166', '#ff6b9a', '#fff1f5'];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<FireworksEngine | null>(null);
  const timers = useRef<number[]>([]);
  const heartId = useRef(0);

  const [stage, setStage] = useState(0); // 0 closed … 5 reading
  const [leaving, setLeaving] = useState(false);
  const [hearts, setHearts] = useState<PopHeart[]>([]);
  const [muted, setMuted] = useState(false);
  const [showActive, setShowActive] = useState(false);
  const [letterHidden, setLetterHidden] = useState(false);
  const [scale, setScale] = useState(1);
  const [compact, setCompact] = useState(false);
  const busy = useRef(false);

  const { to, from } = useMemo(() => {
    const q = new URLSearchParams(window.location.search);
    return {
      to: (q.get('to') || 'you').slice(0, 40),
      from: (q.get('from') || 'Someone who adores you').slice(0, 60),
    };
  }, []);

  // responsive envelope size
  useEffect(() => {
    const calc = () => {
      setCompact(window.innerWidth < 640);
      const s = Math.min(1.3, window.innerWidth / 400, window.innerHeight / 640);
      setScale(Math.max(0.62, s));
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, []);

  // fireworks engine
  useEffect(() => {
    if (!canvasRef.current) return;
    const engine = new FireworksEngine(canvasRef.current, glowRef.current);
    engineRef.current = engine;
    engine.setMode('idle');
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const clearTimers = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const at = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const spawnHearts = useCallback(() => {
    const list: PopHeart[] = Array.from({ length: 16 }, (_, i) => {
      const a = (-Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 1.35;
      const d = 90 + Math.random() * 170;
      return {
        id: ++heartId.current + i,
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d - 20,
        rot: (Math.random() - 0.5) * 120,
        size: 14 + Math.random() * 22,
        color: HEART_COLORS[(Math.random() * HEART_COLORS.length) | 0],
      };
    });
    setHearts(list);
    at(() => setHearts([]), 1700);
  }, [at]);

  const open = useCallback(() => {
    if (busy.current || stage !== 0) return;
    busy.current = true;
    const e = engineRef.current;
    e?.unlockAudio();

    setStage(1); // excited shake
    at(() => {
      setStage(2); // seal pops
      e?.pop();
      spawnHearts();
    }, 600);
    at(() => setStage(3), 850); // flap opens
    at(() => {
      setStage(4); // letter slides out
      if (e) {
        e.setMode('idle');
        e.burst(e.width / 2, e.height * 0.36, 'heart', [340, 95, 64], 1.2);
        e.finale();
      }
    }, 1600);
    at(() => {
      setStage(5); // reading
      e?.chime();
      busy.current = false;
    }, 2800);
  }, [stage, at, spawnHearts]);

  const stopShow = useCallback(() => {
    engineRef.current?.stopShow();
    setShowActive(false);
    setLetterHidden(false);
  }, []);

  const toggleShow = useCallback(() => {
    const e = engineRef.current;
    e?.unlockAudio();
    if (showActive) {
      stopShow();
    } else {
      e?.startShow();
      setShowActive(true);
      setLetterHidden(true);
    }
  }, [showActive, stopShow]);

  const launchFinale = useCallback(() => {
    engineRef.current?.unlockAudio();
    engineRef.current?.finale();
  }, []);

  const reset = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    const e = engineRef.current;
    e?.stopShow();
    setShowActive(false);
    setLetterHidden(false);
    setLeaving(true);
    setStage(4);
    e?.setMode('idle');
    at(() => setLeaving(false), 520);
    at(() => setStage(3), 900);
    at(() => setStage(2), 1600);
    at(() => {
      setStage(0);
      e?.pop();
      busy.current = false;
    }, 2200);
  }, [at]);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    engineRef.current?.unlockAudio();
    engineRef.current?.setMuted(next);
  };

  const reading = stage >= 5;

  const floaters = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: 3 + ((i * 97) % 94),
        size: 12 + ((i * 7) % 18),
        dur: 8 + ((i * 5) % 7),
        delay: -((i * 3) % 11),
        color: HEART_COLORS[i % HEART_COLORS.length],
      })),
    [],
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#04061a] select-none">
      <SkyBackdrop />

      <canvas ref={canvasRef} className="absolute inset-0 z-10 h-full w-full cursor-crosshair touch-none" />
      <div ref={glowRef} className="glow pointer-events-none absolute inset-0 z-[11]" />
      <div className="absolute inset-x-0 bottom-0 z-[12] pointer-events-none">
        <Skyline />
      </div>

      {/* floating hearts while reading */}
      {reading && (
        <div className="pointer-events-none absolute inset-0 z-[14] overflow-hidden">
          {floaters.map((f, i) => (
            <HeartIcon
              key={i}
              className="rise-heart"
              fill={f.color}
              style={{
                left: `${f.left}%`,
                width: f.size,
                height: f.size,
                animationDuration: `${f.dur}s`,
                animationDelay: `${f.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* envelope stage */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
        <h1 className={`title ${stage > 0 ? 'title-hide' : ''}`}>
          psst&hellip; this one&rsquo;s <span className="text-rose-300">for you</span>
        </h1>
        <div
          className={`mt-10 ${stage >= 4 ? 'pointer-events-none' : 'pointer-events-auto'}`}
          style={{ marginTop: (compact ? 18 : 40) * scale }}
        >
          <Envelope stage={stage} scale={scale} hearts={hearts} to={to} onOpen={open} />
        </div>
        <p className={`hint ${stage > 0 ? 'title-hide' : ''}`}>
          <svg viewBox="0 0 40 40" className="mr-1 inline h-7 w-7 -translate-y-1" fill="none" aria-hidden>
            <path d="M8 34 C 8 20, 20 12, 30 8 M30 8 l-9 -1 M30 8 l-3 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          tap the envelope
        </p>
      </div>

      {(reading || leaving) && (
        <LetterCard
          to={to}
          from={from}
          leaving={leaving}
          hidden={letterHidden && !leaving}
          showActive={showActive}
          onToggleShow={toggleShow}
          onReset={reset}
        />
      )}

      {/* unobstructed full-sky controls while the firework show plays */}
      {reading && showActive && letterHidden && (
        <div className="show-bar pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-2 px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              aria-pressed={showActive}
              className="pill pill-stop"
              onClick={stopShow}
            >
              <span className="show-dot" aria-hidden /> Stop firework show
            </button>
            <button type="button" className="pill pill-primary" onClick={launchFinale}>
              <span aria-hidden>🎇</span> Finale burst
            </button>
            <button type="button" className="pill" onClick={() => setLetterHidden(false)}>
              <span aria-hidden>💌</span> Back to letter
            </button>
          </div>
          <p className="text-center font-hand text-lg text-white/75 drop-shadow">
            tap anywhere in the sky to launch your own ✨
          </p>
        </div>
      )}

      <button
        onClick={toggleSound}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        className="absolute right-4 top-4 z-40 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 backdrop-blur transition hover:bg-white/20 active:scale-90"
      >
        {muted ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="m22 9-6 6M16 9l6 6" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
          </svg>
        )}
      </button>
    </div>
  );
}
