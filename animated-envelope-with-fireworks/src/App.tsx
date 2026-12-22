import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FireworksEngine } from './fireworks';
import { SkyBackdrop, Skyline } from './Sky';
import Envelope, { type PopHeart } from './Envelope';
import LetterCard from './LetterCard';

/* Authentic champagne-gold foil & deep oxblood rose-petal palette for seal pop */
const FLECK_COLORS = ['#e8cf9c', '#cfa663', '#f4e4c4', '#7e1827', '#9c2635', '#d4b483'];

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
      const s = Math.min(1.26, window.innerWidth / 400, window.innerHeight / 640);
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

  const spawnFlecks = useCallback(() => {
    const list: PopHeart[] = Array.from({ length: 18 }, (_, i) => {
      const a = (-Math.PI / 2) + (Math.random() - 0.5) * Math.PI * 1.4;
      const d = 80 + Math.random() * 165;
      return {
        id: ++heartId.current + i,
        dx: Math.cos(a) * d,
        dy: Math.sin(a) * d - 16,
        rot: (Math.random() - 0.5) * 260,
        size: 14 + Math.random() * 16,
        color: FLECK_COLORS[(Math.random() * FLECK_COLORS.length) | 0],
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

    setStage(1); // subtle anticipation
    at(() => {
      setStage(2); // wax seal breaks
      e?.pop();
      spawnFlecks();
    }, 600);
    at(() => setStage(3), 850); // flap opens
    at(() => {
      setStage(4); // cotton letter slides out
      if (e) {
        e.setMode('idle');
        e.burst(e.width / 2, e.height * 0.36, 'heart', [344, 88, 62], 1.18);
        e.finale();
      }
    }, 1600);
    at(() => {
      setStage(5); // reading
      e?.chime();
      busy.current = false;
    }, 2800);
  }, [stage, at, spawnFlecks]);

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

  /* Soft atmospheric golden embers / bokeh motes floating gently while reading */
  const embers = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        left: 4 + ((i * 89) % 92),
        size: 3 + ((i * 5) % 6),
        dur: 11 + ((i * 7) % 9),
        delay: -((i * 4) % 13),
        color: i % 3 === 0 ? 'rgba(246, 226, 184, 0.72)' : i % 3 === 1 ? 'rgba(232, 198, 148, 0.58)' : 'rgba(208, 220, 240, 0.45)',
      })),
    [],
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#02050c] select-none">
      <SkyBackdrop />

      <canvas ref={canvasRef} className="absolute inset-0 z-10 h-full w-full cursor-crosshair touch-none" />
      <div ref={glowRef} className="glow pointer-events-none absolute inset-0 z-[11]" />
      <div className="absolute inset-x-0 bottom-0 z-[12] pointer-events-none">
        <Skyline />
      </div>

      {/* Subtle warm atmospheric bokeh motes drifting upward while reading */}
      {reading && (
        <div className="pointer-events-none absolute inset-0 z-[14] overflow-hidden" aria-hidden>
          {embers.map((em, i) => (
            <span
              key={i}
              className="rise-ember"
              style={{
                left: `${em.left}%`,
                width: em.size,
                height: em.size,
                background: `radial-gradient(circle, ${em.color} 0%, transparent 72%)`,
                boxShadow: `0 0 ${em.size * 2}px ${em.color}`,
                animationDuration: `${em.dur}s`,
                animationDelay: `${em.delay}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* envelope stage */}
      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
        <h1 className={`title ${stage > 0 ? 'title-hide' : ''}`}>
          A quiet note, <span className="italic text-[#ebd3a6]">for you</span>
        </h1>
        <div className="pointer-events-auto mt-10" style={{ marginTop: 40 * scale }}>
          <Envelope stage={stage} scale={scale} hearts={hearts} to={to} onOpen={open} />
        </div>
        <p className={`hint ${stage > 0 ? 'title-hide' : ''}`}>
          Tap the envelope to break the seal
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
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
                <path d="M8 1.5v2.2M8 12.3v2.2M1.5 8h2.2M12.3 8h2.2M3.4 3.4l1.6 1.6M11 11l1.6 1.6M12.6 3.4 11 5M5 11l-1.6 1.6" />
              </svg>
              Finale burst
            </button>
            <button type="button" className="pill" onClick={() => setLetterHidden(false)}>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
                <rect x="1.8" y="3.5" width="12.4" height="9" rx="1" />
                <path d="m2 4 6 4.8L14 4" />
              </svg>
              Back to letter
            </button>
          </div>
          <p className="text-center font-serif text-sm italic tracking-wide text-slate-200/75 drop-shadow">
            Tap anywhere in the night sky to launch a shell
          </p>
        </div>
      )}

      <button
        onClick={toggleSound}
        aria-label={muted ? 'Unmute sound' : 'Mute sound'}
        className="sound-btn absolute right-4 top-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#e6d5b8]/25 bg-[#090e1a]/55 text-[#f0e4ce]/90 backdrop-blur-md transition hover:border-[#e6d5b8]/45 hover:bg-[#11192a]/75 active:scale-95"
      >
        {muted ? (
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="m22 9-6 6M16 9l6 6" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 5 6 9H2v6h4l5 4V5z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
          </svg>
        )}
      </button>
    </div>
  );
}
