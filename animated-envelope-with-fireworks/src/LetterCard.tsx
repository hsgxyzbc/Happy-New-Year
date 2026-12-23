interface Props {
  to: string;
  from: string;
  leaving: boolean;
  hidden: boolean;
  showActive: boolean;
  onToggleShow: () => void;
  onReset: () => void;
}

export default function LetterCard({
  to,
  from,
  leaving,
  hidden,
  showActive,
  onToggleShow,
  onReset,
}: Props) {
  const lines = [
    <>I tried to fit everything I feel into one tiny envelope&hellip; and it <em className="ink-em">exploded</em>. Hence the fireworks.</>,
    <>Thank you for the loud laughs, the quiet Tuesdays, and for staying right here when the sky went dark.</>,
    <>You turn ordinary nights into festivals. <span className="ink-aside">(Yes, that was cheesy. No, I&rsquo;m not sorry.)</span></>,
    <>So look up. Every spark is a thank&#8209;you, and every boom is me saying: you matter &mdash; <strong className="hl">so, so much.</strong></>,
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
          {/* Fine cotton-rag paper texture & double blind-embossed stationery border */}
          <div className="letter-grain" aria-hidden />
          <div className="letter-border" aria-hidden />
          {/* Authentic tri-fold horizontal paper creases matching the envelope height */}
          <div className="letter-crease letter-crease-top" aria-hidden />
          <div className="letter-crease letter-crease-bot" aria-hidden />

          <div className="letter-body">
            {/* Subtle engraved letterhead divider */}
            <div className="line-in mb-4 flex items-center justify-center gap-3 text-[#6c5942]/75" style={{ ['--i' as string]: 0 } as React.CSSProperties} aria-hidden>
              <span className="h-[0.75px] w-12 bg-gradient-to-r from-transparent to-[#6c5942]/55" />
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor">
                <path d="M8 1 L9.2 6.8 L15 8 L9.2 9.2 L8 15 L6.8 9.2 L1 8 L6.8 6.8 Z" />
              </svg>
              <span className="h-[0.75px] w-12 bg-gradient-to-l from-transparent to-[#6c5942]/55" />
            </div>

            <h2 className="letter-title line-in" style={{ ['--i' as string]: 0.2 } as React.CSSProperties}>
              Dear {to},
            </h2>

            <div className="space-y-3.5">
              {lines.map((l, i) => (
                <p key={i} className="line-in" style={{ ['--i' as string]: i + 1 } as React.CSSProperties}>
                  {l}
                </p>
              ))}
            </div>

            <div className="line-in mt-6" style={{ ['--i' as string]: lines.length + 1.2 } as React.CSSProperties}>
              <p className="text-[0.98rem] italic leading-tight text-[#332a36]">Yours, always,</p>
              <p className="sign">{from}</p>
              <svg viewBox="0 0 220 20" className="h-4 w-40 text-[#521826]/70" fill="none" aria-hidden>
                <path
                  className="scribble"
                  d="M4 12 C 34 4, 62 17, 94 10 C 126 3, 152 14, 184 9 C 198 7, 208 6, 216 4"
                  stroke="currentColor"
                  strokeWidth="1.35"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </article>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5 btn-in">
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
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
                  <path d="M8 1.5v2.2M8 12.3v2.2M1.5 8h2.2M12.3 8h2.2M3.4 3.4l1.6 1.6M11 11l1.6 1.6M12.6 3.4 11 5M5 11l-1.6 1.6" />
                </svg>
                Start firework show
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
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden>
              <rect x="1.8" y="3.5" width="12.4" height="9" rx="1" />
              <path d="m2 4 6 4.8L14 4" />
            </svg>
            Seal it back
          </button>
        </div>
        <p className="btn-in mt-3 text-center font-serif text-sm italic tracking-wide text-slate-200/65">
          Tap anywhere in the night sky to launch a shell
        </p>
      </div>
    </div>
  );
}
