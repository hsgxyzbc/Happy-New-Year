import { HeartIcon } from './Envelope';

interface Props {
  leaving: boolean;
  hidden: boolean;
  showActive: boolean;
  onToggleShow: () => void;
  onReset: () => void;
}

export default function LetterCard({
  leaving,
  hidden,
  showActive,
  onToggleShow,
  onReset,
}: Props) {
  const lines = [
    <>May you find happiness and peace in this new year. I hope you achieve all your New Year's resolutions and fix your sleep schedule too hehe.</>,
    <>You are the besttt person I met in 2026 and I hope our friendship stays the same in 2027 as well!</>,
    <>Hehe this sounds too formal for my liking but I guess I can't help it hehe.</>,
    <>I hope you like this small firework show I coded for you. Press the button below to check it out!</>,
  ];

  return (
    <div
      aria-hidden={hidden || undefined}
      className={`letter-stage pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-4 ${
        hidden ? 'show-hidden' : ''
      }`}
    >
      <div className={`letter-wrap ${hidden ? 'pointer-events-none' : 'pointer-events-auto'} ${leaving ? 'leaving' : ''}`}>
        <article className="letter">
          <span className="tape tape-l" />
          <span className="tape tape-r" />
          <HeartIcon className="absolute right-5 top-6 h-7 w-7 rotate-12 text-rose-400 heartbeat" />

          <div className="letter-body">
            <h2 className="letter-title line-in" style={{ ['--i' as string]: 0 } as React.CSSProperties}>
              Happy New Year Sagun,
            </h2>

            <div className="letter-lines">
              {lines.map((l, i) => (
                <p key={i} className="line-in" style={{ ['--i' as string]: i + 1 } as React.CSSProperties}>
                  {l}
                </p>
              ))}
            </div>

            <div className="letter-sign line-in" style={{ ['--i' as string]: lines.length + 1.2 } as React.CSSProperties}>
              <p className="leading-tight">Your friend,</p>
              <p className="sign">Kushagra</p>
              <svg viewBox="0 0 220 24" className="letter-scribble text-rose-400" fill="none" aria-hidden>
                <path className="scribble" d="M3 14 C 30 2, 50 24, 80 12 S 130 4, 150 14 S 200 18, 217 6" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        </article>

        <div className="letter-actions btn-in flex flex-wrap items-center justify-center">
          <button
            type="button"
            aria-pressed={showActive}
            disabled={hidden}
            tabIndex={hidden ? -1 : undefined}
            className={`pill ${showActive ? 'pill-stop' : 'pill-primary'}`}
            onClick={onToggleShow}
          >
            {showActive ? (
              <>
                <span className="show-dot" aria-hidden /> Stop firework show
              </>
            ) : (
              <>
                <span aria-hidden>🎆</span> Start firework show
              </>
            )}
          </button>
          <button
            type="button"
            disabled={hidden}
            tabIndex={hidden ? -1 : undefined}
            className="pill"
            onClick={onReset}
          >
            <span aria-hidden>💌</span> Seal it back
          </button>
        </div>
        <p className="letter-hint btn-in text-center font-hand text-white/70">
          psst&hellip; tap anywhere in the sky to launch your own ✨
        </p>
      </div>
    </div>
  );
}
