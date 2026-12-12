import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMascot, MascotMood } from '../context/MascotContext';
import { TimeEra, useEra } from '../context/EraContext';
import { useTakeover } from '../context/TakeoverContext';

function Mascot3DFace({
  mood,
  moodVersion,
  ceoOutfit,
  era,
}: {
  mood: MascotMood;
  moodVersion: number;
  ceoOutfit: boolean;
  era: TimeEra;
}) {
  const moodAnimationClass =
    mood === 'BORED'
      ? 'mascot-mood-bored'
      : mood === 'MISSED YOU'
      ? 'mascot-mood-missed'
      : mood === 'ANNOYED'
      ? 'mascot-mood-annoyed'
      : mood === 'SCARED'
      ? 'mascot-mood-scared'
      : mood === 'SMUG'
      ? 'mascot-mood-smug'
      : mood === 'SAD'
      ? 'mascot-mood-sad'
      : mood === 'NEUTRAL'
      ? 'mascot-mood-neutral'
      : 'mascot-mood-happy';

  const outerRimGradient =
    era === '2077'
      ? 'from-cyan-400 via-fuchsia-500 to-cyan-500 shadow-cyan-500/40'
      : era === '1999'
      ? 'from-yellow-300 via-amber-400 to-yellow-600'
      : mood === 'SCARED'
      ? 'from-cyan-400 via-red-500 to-yellow-400 shadow-red-500/40'
      : mood === 'SMUG'
      ? 'from-yellow-300 via-[#F5C451] to-emerald-400 shadow-yellow-500/40'
      : mood === 'ANNOYED'
      ? 'from-red-500 via-[#F5C451] to-red-700 shadow-red-500/30'
      : mood === 'SAD'
      ? 'from-red-500 via-amber-500 to-neutral-700 shadow-red-900/30'
      : mood === 'NEUTRAL'
      ? 'from-neutral-300 via-yellow-200 to-neutral-500 shadow-neutral-500/25'
      : mood === 'BORED'
      ? 'from-neutral-400 via-neutral-500 to-neutral-800 shadow-black/40'
      : mood === 'MISSED YOU'
      ? 'from-emerald-400 via-[#F5C451] to-yellow-400 shadow-emerald-500/40'
      : 'from-[#F5C451] via-yellow-300 to-amber-500 shadow-[#F5C451]/35';

  const innerFaceBg =
    era === '2077'
      ? 'from-[#061826] to-[#190826]'
      : era === '1999'
      ? 'from-[#000080] to-[#000040]'
      : mood === 'SCARED'
      ? 'from-[#22090D] to-[#050505]'
      : mood === 'SMUG'
      ? 'from-[#1D180A] to-[#050505]'
      : mood === 'ANNOYED'
      ? 'from-[#260B0E] to-[#050505]'
      : mood === 'SAD'
      ? 'from-[#1A1010] to-[#050505]'
      : mood === 'NEUTRAL'
      ? 'from-[#161618] to-[#050505]'
      : mood === 'BORED'
      ? 'from-[#141416] to-[#050505]'
      : mood === 'MISSED YOU'
      ? 'from-[#0C2115] to-[#050505]'
      : 'from-[#17140B] to-[#050505]';

  const isPixel1999 = era === '1999';
  const isGlossy2010 = era === '2010';
  const isHolo2077 = era === '2077';

  return (
    <div key={moodVersion} className="mascot-3d-scene mascot-mood-transition relative">
      {ceoOutfit && (
        <div
          className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-7 h-4 bg-gradient-to-b from-[#1A1A1D] to-black border border-[#F5C451] rounded-t-sm flex items-end justify-center">
            <div className="w-full h-1 bg-[#F5C451]" />
          </div>
          <div className="w-11 h-1.5 bg-black border border-[#F5C451] rounded-full" />
        </div>
      )}

      <div className={`mascot-3d-body relative w-16 h-16 ${moodAnimationClass}`}>
        <div
          className={`absolute inset-0 ${
            isPixel1999 ? 'rounded-sm' : 'rounded-full'
          } bg-gradient-to-br ${outerRimGradient} opacity-75`}
          style={{ transform: 'translateZ(-6px) translateY(3px)' }}
        />

        <div
          className={`relative w-16 h-16 p-1.5 bg-gradient-to-br ${outerRimGradient} shadow-xl border flex items-center justify-center ${
            isPixel1999
              ? 'era-1999-pixel-mascot rounded-sm border-4 border-yellow-200'
              : isHolo2077
              ? 'rounded-full era-2077-hologram border-cyan-300 opacity-95'
              : isGlossy2010
              ? 'rounded-full border-white/70 ring-2 ring-sky-300/60 shadow-[0_8px_20px_rgba(56,189,248,0.45)]'
              : 'rounded-full border-white/25'
          }`}
          style={{ transform: 'translateZ(6px)' }}
        >
          <div
            className={`w-full h-full flex items-center justify-center ${
              isPixel1999
                ? 'rounded-none border-2 border-black'
                : 'rounded-full border-2 border-dashed border-black/70'
            }`}
          >
            <div
              className={`w-full h-full ${
                isPixel1999 ? 'rounded-none' : 'rounded-full'
              } bg-gradient-to-b ${innerFaceBg} flex flex-col items-center justify-center relative overflow-hidden`}
            >
              {/* 2010 Web 2.0 Glossy Specular Highlight */}
              {isGlossy2010 && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full bg-gradient-to-b from-white/55 via-white/20 to-transparent z-10"
                  aria-hidden="true"
                />
              )}

              {/* 2077 Hologram Scanlines */}
              {isHolo2077 && (
                <div
                  className="pointer-events-none absolute inset-0 era-2077-hologram opacity-60 z-10"
                  aria-hidden="true"
                />
              )}

              <div
                className="text-[10px] leading-none mb-0.5 select-none"
                style={{ transform: 'translateZ(10px)' }}
              >
                {isHolo2077
                  ? '🤖'
                  : isPixel1999
                  ? '👾'
                  : mood === 'SCARED'
                  ? '😰'
                  : mood === 'SMUG'
                  ? '😏'
                  : mood === 'ANNOYED'
                  ? '⚡'
                  : mood === 'SAD'
                  ? '💧'
                  : mood === 'NEUTRAL'
                  ? '⚖️'
                  : mood === 'MISSED YOU'
                  ? '✨'
                  : mood === 'BORED'
                  ? '💤'
                  : ceoOutfit
                  ? '🎩'
                  : '👑'}
              </div>

              <div className="flex items-center gap-2.5" style={{ transform: 'translateZ(12px)' }}>
                {mood === 'HAPPY' && (
                  <>
                    <span
                      className={`w-2 h-2.5 ${isPixel1999 ? 'rounded-none bg-lime-300' : isHolo2077 ? 'rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]' : 'rounded-full bg-[#F5C451] shadow-[0_0_6px_#F5C451]'}`}
                    />
                    {isHolo2077 ? (
                      <span className="w-3 h-2 rounded-sm bg-fuchsia-400 border border-cyan-200 shadow-[0_0_8px_#e879f9]" />
                    ) : (
                      <span
                        className={`w-2 h-2.5 ${
                          isPixel1999
                            ? 'rounded-none bg-lime-300 border border-white'
                            : 'rounded-full bg-[#F5C451] border border-white/80 ring-1 ring-[#F5C451]/60'
                        }`}
                      />
                    )}
                  </>
                )}
                {mood === 'SMUG' && (
                  <>
                    <span className="w-2.5 h-1 rounded-full bg-amber-200 -rotate-12 translate-y-0.5" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F5C451] border border-white/80 shadow-[0_0_6px_#F5C451]" />
                  </>
                )}
                {mood === 'SCARED' && (
                  <>
                    <span className="w-3 h-3 rounded-full bg-white flex items-center justify-center">
                      <span className="w-1 h-1 rounded-full bg-rose-600" />
                    </span>
                    <span className="w-3 h-3 rounded-full bg-white flex items-center justify-center">
                      <span className="w-1 h-1 rounded-full bg-rose-600" />
                    </span>
                  </>
                )}
                {mood === 'BORED' && (
                  <>
                    <span className={`w-2.5 h-1 ${isPixel1999 ? 'rounded-none' : 'rounded-full'} bg-slate-300`} />
                    <span className={`w-2.5 h-1 ${isPixel1999 ? 'rounded-none' : 'rounded-full'} bg-slate-300`} />
                  </>
                )}
                {mood === 'NEUTRAL' && (
                  <>
                    <span className="w-2 h-2 rounded-full bg-amber-200" />
                    <span className="w-2 h-2 rounded-full bg-amber-200" />
                  </>
                )}
                {mood === 'SAD' && (
                  <>
                    <span className="w-2.5 h-1.5 bg-sky-300 -rotate-12 rounded-sm" />
                    <span className="w-2.5 h-1.5 bg-sky-300 rotate-12 rounded-sm" />
                  </>
                )}
                {mood === 'MISSED YOU' && (
                  <>
                    <span className="text-[10px] leading-none text-[#F5C451]">★</span>
                    <span className="text-[10px] leading-none text-[#F5C451]">★</span>
                  </>
                )}
                {mood === 'ANNOYED' && (
                  <>
                    <span className="w-2.5 h-1.5 bg-rose-400 rotate-12 rounded-sm" />
                    <span className="w-2.5 h-1.5 bg-rose-400 -rotate-12 rounded-sm" />
                  </>
                )}
              </div>

              <div className="mt-1.5" style={{ transform: 'translateZ(10px)' }}>
                {mood === 'HAPPY' && (
                  <div
                    className={`w-4 h-2 border-b-2 ${
                      isPixel1999
                        ? 'border-yellow-300 rounded-none'
                        : isHolo2077
                        ? 'border-cyan-300 rounded-b-full'
                        : 'border-[#F5C451] rounded-b-full'
                    }`}
                  />
                )}
                {mood === 'SMUG' && (
                  <div className="w-4 h-1.5 border-b-2 border-[#F5C451] rounded-br-full -rotate-12 translate-x-0.5" />
                )}
                {mood === 'SCARED' && (
                  <div className="w-3 h-3 rounded-full border-2 border-rose-400 bg-rose-950/70" />
                )}
                {(mood === 'BORED' || mood === 'NEUTRAL') && (
                  <div className="w-3.5 h-0.5 bg-slate-300 rounded-full" />
                )}
                {mood === 'SAD' && (
                  <div className="w-4 h-1.5 border-t-2 border-sky-300 rounded-t-full" />
                )}
                {mood === 'MISSED YOU' && (
                  <div className="w-3.5 h-2.5 bg-[#F5C451] rounded-b-full" />
                )}
                {mood === 'ANNOYED' && (
                  <div className="w-4 h-1.5 border-t-2 border-rose-400 rounded-t-full" />
                )}
              </div>

              {ceoOutfit && (
                <div
                  className="absolute bottom-0.5 flex items-center justify-center"
                  style={{ transform: 'translateZ(14px)' }}
                >
                  <span className="text-[9px] leading-none">🎀</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MascotWidget() {
  const { mood, moodVersion, comment, bubbleVisible, interviewRecord, ceoOutfitEnabled, toggleCeoOutfit } =
    useMascot();
  const { era } = useEra();
  const { phase, rescue } = useTakeover();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const isTrapped = phase === 'BREAKING' || phase === 'OCCUPIED';

  const moodTextStyle =
    mood === 'SCARED'
      ? 'text-cyan-300'
      : mood === 'SMUG'
      ? 'text-yellow-300'
      : era === '2077'
      ? 'text-cyan-300'
      : mood === 'ANNOYED'
      ? 'text-red-400'
      : mood === 'SAD'
      ? 'text-red-400'
      : mood === 'NEUTRAL'
      ? 'text-slate-300'
      : mood === 'BORED'
      ? 'text-slate-400'
      : mood === 'MISSED YOU'
      ? 'text-emerald-400'
      : 'text-[#F5C451]';

  return (
    <div
      data-mascot-widget="true"
      className="fixed bottom-4 left-4 z-40 flex items-end gap-3 max-w-[calc(100vw-2rem)] pointer-events-none"
    >
      <div
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = (e.clientX - rect.left) / rect.width - 0.5;
          const y = (e.clientY - rect.top) / rect.height - 0.5;
          setTilt({ rx: -y * 22, ry: x * 22 });
        }}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        className={`relative pointer-events-auto flex flex-col items-center gap-1 rounded-2xl bg-[#0B0B0D]/95 border px-3 py-2.5 shadow-2xl backdrop-blur-md select-none overflow-hidden ${
          isTrapped
            ? 'border-cyan-400 shadow-[0_0_24px_rgba(34,211,238,0.45)]'
            : ceoOutfitEnabled
            ? 'border-[#F5C451]/60'
            : 'border-white/15'
        }`}
        style={{
          transform: `perspective(600px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 160ms ease-out',
        }}
      >
        {/* Pixel Penny Arcade Cage Overlay when Trapped */}
        {isTrapped && (
          <div
            className="absolute inset-0 z-30 pointer-events-none flex justify-evenly px-1.5"
            aria-label="Locked cage bars"
          >
            <span className="w-1 h-full bg-gradient-to-b from-cyan-300 via-slate-400 to-cyan-600 opacity-85" />
            <span className="w-1 h-full bg-gradient-to-b from-cyan-300 via-slate-400 to-cyan-600 opacity-85" />
            <span className="w-1 h-full bg-gradient-to-b from-cyan-300 via-slate-400 to-cyan-600 opacity-85" />
            <span className="w-1 h-full bg-gradient-to-b from-cyan-300 via-slate-400 to-cyan-600 opacity-85" />
            <button
              type="button"
              onClick={rescue}
              title="Unlock cage padlock"
              aria-label="Unlock cage to rescue Chipsworth"
              className="pointer-events-auto absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/95 border border-cyan-300 text-xs flex items-center justify-center shadow-[0_0_10px_#22d3ee] hover:scale-110 transition-transform cursor-pointer"
            >
              🔒
            </button>
          </div>
        )}

        <Mascot3DFace mood={mood} moodVersion={moodVersion} ceoOutfit={ceoOutfitEnabled} era={era} />
        <div className="text-center leading-tight mt-0.5">
          <div className="font-display text-xs font-bold text-white tracking-wide">
            {ceoOutfitEnabled ? 'CEO Chipsworth' : 'Chipsworth'}
          </div>
          <div className={`font-mono text-[10px] font-semibold tracking-wider ${moodTextStyle}`}>
            {isTrapped ? 'TRAPPED · SCARED' : mood}
            {!isTrapped && era !== 'now' ? ` · ${era.toUpperCase()}` : ''}
          </div>
          {interviewRecord.hiredUnlocked && (
            <button
              type="button"
              onClick={toggleCeoOutfit}
              className="mt-1 block text-[9px] font-semibold text-[#F5C451] hover:underline"
              title="Toggle Employee of the Month CEO Outfit"
            >
              Employee of the Month · {ceoOutfitEnabled ? 'CEO On' : 'CEO Off'}
            </button>
          )}
          <Link
            to="/showdown"
            className="mt-0.5 block text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 underline"
          >
            Hire or Fire
          </Link>
        </div>
      </div>

      <div
        aria-live="polite"
        className={`relative max-w-[240px] sm:max-w-[290px] rounded-2xl rounded-bl-sm bg-[#0B0B0D]/95 border border-[#F5C451]/40 px-3.5 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-md transition-all duration-300 ${
          bubbleVisible
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 translate-y-2 scale-95'
        }`}
      >
        <p className="leading-relaxed">{comment}</p>
      </div>
    </div>
  );
}
