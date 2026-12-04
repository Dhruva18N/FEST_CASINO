import { useTakeover } from '../context/TakeoverContext';

export function TakeoverOverlay() {
  const { phase, rescue } = useTakeover();

  if (phase !== 'OCCUPIED' && phase !== 'RESCUING') {
    return null;
  }

  return (
    <div
      className={`fixed top-20 right-4 sm:right-6 z-30 max-w-md w-[calc(100vw-2rem)] transition-all duration-500 ${
        phase === 'RESCUING' ? 'opacity-0 -translate-y-8 scale-95 pointer-events-none' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      <div className="rounded-2xl bg-[#071521]/95 border-2 border-cyan-400 shadow-[0_0_32px_rgba(34,211,238,0.35)] p-5 sm:p-6 backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-mono font-bold tracking-widest text-cyan-300 uppercase">
              PIXEL PENNY ARCADE · TAKEOVER
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-1">
              “Don’t worry, we fixed it.”
            </h2>
            <p className="text-xs sm:text-sm text-cyan-100/85 mt-2 leading-relaxed">
              Your shiny golden coin has been permanently archived in HR storage. Enjoy 100% beige spreadsheets and zero festival fun!
            </p>
          </div>

          {/* Rival 3D Bot Mascot: Clipboard-9000 with secret loose cyan power bolt */}
          <div className="relative shrink-0 flex flex-col items-center">
            <div className="w-20 h-20 rounded-xl p-1.5 bg-gradient-to-br from-cyan-400 via-teal-500 to-slate-800 border border-cyan-200/40 shadow-xl">
              <div className="w-full h-full rounded-lg bg-[#0B1422] flex flex-col items-center justify-center relative">
                <div className="w-2 h-2 rounded-full bg-cyan-400 mb-1 shadow-[0_0_8px_#22d3ee]" />
                <div className="w-12 h-4 rounded bg-slate-950 border border-cyan-400/60 flex items-center justify-around px-1.5">
                  <span className="w-2.5 h-1.5 rounded-full bg-cyan-300" />
                  <span className="w-2.5 h-1.5 rounded-full bg-cyan-300" />
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  <span className="w-1 h-2 bg-cyan-500/70 rounded-sm" />
                  <span className="w-1 h-2.5 bg-cyan-300 rounded-sm" />
                  <span className="w-1 h-2 bg-cyan-500/70 rounded-sm" />
                </div>

                {/* Secret clickable loose cyan battery bolt */}
                <button
                  type="button"
                  onClick={rescue}
                  title="Loose power latch — click to override!"
                  aria-label="Secret loose power bolt to rescue Chipsworth"
                  className="absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full bg-cyan-400 border-2 border-slate-950 text-[#04101B] text-[10px] font-mono font-bold flex items-center justify-center shadow-[0_0_10px_#22d3ee] hover:scale-125 transition-transform cursor-pointer"
                >
                  ⚡
                </button>
              </div>
            </div>
            <span className="mt-1 font-mono text-[10px] font-semibold text-cyan-300">
              Clipboard-9000
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-cyan-400/20 flex items-center justify-between text-[11px] font-mono text-cyan-300/80">
          <span>STATUS: CASINO REBRANDED</span>
          <span>MASCOT: DETAINED</span>
        </div>
      </div>
    </div>
  );
}
