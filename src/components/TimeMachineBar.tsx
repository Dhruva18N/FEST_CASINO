import { Clock } from 'lucide-react';
import { TimeEra, useEra } from '../context/EraContext';

const ERAS: { id: TimeEra; label: string }[] = [
  { id: '1999', label: '1999' },
  { id: '2010', label: '2010' },
  { id: '2077', label: '2077' },
  { id: 'now', label: 'Now' },
];

export function TimeMachineBar() {
  const { era, setEra } = useEra();

  return (
    <div className="border-b border-white/10 bg-[#0C0916]/95 era-tm-bar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 whitespace-nowrap">
            <Clock className="w-3.5 h-3.5 text-[#F5C451]" />
            Time Machine:
          </span>
          <div className="flex items-center gap-1 bg-[#080810] p-0.5 rounded-lg border border-white/10">
            {ERAS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setEra(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  era === item.id
                    ? 'bg-[#F5C451] text-[#080810]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Era-specific retro / Web 2.0 / cyber indicators */}
        {era === '1999' && (
          <div className="flex flex-wrap items-center gap-3 text-xs flex-1 justify-end min-w-[240px]">
            <div className="era-1999-marquee-wrap flex-1 max-w-md overflow-hidden bg-[#000080] border-2 border-yellow-300 px-2 py-0.5">
              <div className="era-1999-marquee whitespace-nowrap font-bold text-yellow-300">
                ★ WELCOME TO FEST CASINO NIGHT 1999!! ★ CLAIM 1,000 FREE VIRTUAL CHIPS ★ BEST VIEWED AT 800x600 ★
              </div>
            </div>
            <span className="era-1999-blink font-bold text-lime-300 bg-black px-1.5 py-0.5 border border-lime-400">
              NEW!
            </span>
            <span className="font-mono text-xs bg-black text-lime-400 border-2 border-slate-400 px-2 py-0.5">
              You are visitor #000042
            </span>
          </div>
        )}

        {era === '2010' && (
          <div className="flex items-center gap-2.5">
            <span className="era-2010-badge px-2.5 py-0.5 rounded-full text-[11px] font-bold text-white">
              Web 2.0
            </span>
            <span className="text-xs text-sky-200">
              Glossy Aero Edition · High-Definition Virtual Chips
            </span>
          </div>
        )}

        {era === '2077' && (
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded border border-cyan-400/60 bg-cyan-500/15 text-[11px] font-mono font-bold text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.35)]">
              CYBER-CASINO 2077
            </span>
            <span className="text-xs font-mono text-fuchsia-300">
              HOLO-LINK ACTIVE
            </span>
          </div>
        )}

        {era === 'now' && (
          <div className="text-xs text-slate-400 hidden sm:block">
            Present Era · Switch eras anytime
          </div>
        )}
      </div>
    </div>
  );
}
