import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  authedApiPost,
  createIdempotencyKey,
  settleGameInFirestore,
} from '../lib/casinoService';
import { playChipSound, playLossSound, playWinSound } from '../lib/sound';
import { BetControl } from '../components/BetControl';
import { GameOutcome, MAX_BET, MIN_BET } from '../types/casino';

type RouletteBetType = 'RED' | 'BLACK' | 'ODD' | 'EVEN' | 'NUMBER';

const WHEEL_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];
const RED_SET = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function pocketColor(n: number): 'GREEN' | 'RED' | 'BLACK' {
  if (n === 0) return 'GREEN';
  return RED_SET.has(n) ? 'RED' : 'BLACK';
}

interface RouletteResponse {
  gameId: string;
  betTxId: string;
  payoutTxId: string;
  winningNumber: number;
  winningColor: 'GREEN' | 'RED' | 'BLACK';
  betType: RouletteBetType;
  betNumber: number | null;
  betAmount: number;
  outcome: GameOutcome;
  payout: number;
  profit: number;
  summary: string;
  serverSignature: string;
}

export function RoulettePage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [bet, setBet] = useState(25);
  const [betType, setBetType] = useState<RouletteBetType>('RED');
  const [betNumber, setBetNumber] = useState<number>(7);
  const [spinning, setSpinning] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [lastResult, setLastResult] = useState<RouletteResponse | null>(null);
  const [recentNumbers, setRecentNumbers] = useState<{ num: number; color: 'GREEN' | 'RED' | 'BLACK' }[]>([]);

  const balance = profile?.chips ?? 0;
  const validBet = bet >= MIN_BET && bet <= MAX_BET && bet <= balance;

  const handleSpin = async () => {
    if (!user || !validBet || spinning) return;
    setSpinning(true);
    playChipSound();

    try {
      const res = await authedApiPost<RouletteResponse>('/api/games/roulette/spin', {
        betAmount: bet,
        balance,
        betType,
        betNumber: betType === 'NUMBER' ? betNumber : undefined,
        idempotencyKey: createIdempotencyKey('rl_spin'),
      });

      const idx = WHEEL_ORDER.indexOf(res.winningNumber);
      const sliceAngle = 360 / 37;
      const targetAngle = 360 - idx * sliceAngle;
      setRotationDeg((prev) => prev + 1440 + ((targetAngle - (prev % 360) + 360) % 360));

      setTimeout(async () => {
        try {
          await settleGameInFirestore(user.uid, {
            gameId: res.gameId,
            betTxId: res.betTxId,
            payoutTxId: res.payoutTxId,
            gameType: 'ROULETTE',
            betAmount: res.betAmount,
            outcome: res.outcome,
            payout: res.payout,
            profit: res.profit,
            summary: res.summary,
            serverSignature: res.serverSignature,
          });
          setLastResult(res);
          setRecentNumbers((prev) => [{ num: res.winningNumber, color: res.winningColor }, ...prev].slice(0, 12));
          if (res.profit > 0) {
            playWinSound();
            showToast(`Landed ${res.winningNumber} (${res.winningColor})! +${res.profit} chips`, 'success');
          } else {
            playLossSound();
            showToast(`Landed ${res.winningNumber} (${res.winningColor}).`, 'info');
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Settlement error.', 'error');
        } finally {
          setSpinning(false);
        }
      }, 2200);
    } catch (err) {
      setSpinning(false);
      showToast(err instanceof Error ? err.message : 'Spin failed.', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/games" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#F5C451] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Games
          </Link>
          <h1 className="font-display text-3xl font-bold text-white">European Roulette</h1>
          <p className="text-xs text-slate-400 mt-1">
            Numbers 0–36 · Green Zero · Red/Black & Odd/Even pay 1:1 · Exact Number pays 35:1
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 px-4 py-2.5 text-right">
          <div className="text-xs text-slate-400">Wallet Balance</div>
          <div className="font-mono text-lg font-bold text-[#F5C451] tabular-nums">
            {balance.toLocaleString()} chips
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Wheel Column */}
        <div className="lg:col-span-5 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 flex flex-col items-center justify-between">
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 my-2">
            {/* Pointer */}
            <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[16px] border-l-transparent border-r-transparent border-t-[#F5C451]" />
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full transition-transform duration-[2200ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ transform: `rotate(${rotationDeg}deg)` }}
            >
              <circle cx="100" cy="100" r="98" fill="#0A0A0C" stroke="#F5C451" strokeWidth="3" />
              {WHEEL_ORDER.map((num, idx) => {
                const startAngle = ((idx * 360) / 37 - 90 - 360 / 74) * (Math.PI / 180);
                const endAngle = (((idx + 1) * 360) / 37 - 90 - 360 / 74) * (Math.PI / 180);
                const x1 = 100 + 92 * Math.cos(startAngle);
                const y1 = 100 + 92 * Math.sin(startAngle);
                const x2 = 100 + 92 * Math.cos(endAngle);
                const y2 = 100 + 92 * Math.sin(endAngle);
                const color = pocketColor(num);
                const fill = color === 'GREEN' ? '#059669' : color === 'RED' ? '#DC2626' : '#111827';
                const midAngle = (startAngle + endAngle) / 2;
                const tx = 100 + 76 * Math.cos(midAngle);
                const ty = 100 + 76 * Math.sin(midAngle);

                return (
                  <g key={num}>
                    <path
                      d={`M 100 100 L ${x1} ${y1} A 92 92 0 0 1 ${x2} ${y2} Z`}
                      fill={fill}
                      stroke="#F5C451"
                      strokeWidth="0.4"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#ffffff"
                      fontSize="6"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${(idx * 360) / 37}, ${tx}, ${ty})`}
                    >
                      {num}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="46" fill="#050505" stroke="#F5C451" strokeWidth="2" />
              <circle cx="100" cy="100" r="10" fill="#F5C451" />
            </svg>
          </div>

          {/* Winning Result Display */}
          <div className="w-full text-center mt-4 pt-4 border-t border-white/10">
            {lastResult ? (
              <div>
                <div className="text-xs text-slate-400 mb-1">Last Spin Result</div>
                <div className="flex items-center justify-center gap-3">
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-lg font-mono text-lg font-bold ${
                      lastResult.winningColor === 'GREEN'
                        ? 'bg-emerald-600 text-white'
                        : lastResult.winningColor === 'RED'
                        ? 'bg-rose-600 text-white'
                        : 'bg-black border border-white/25 text-white'
                    }`}
                  >
                    {lastResult.winningNumber}
                  </span>
                  <div className="text-left">
                    <div className="text-sm font-bold text-white">
                      {lastResult.profit > 0
                        ? `Won +${lastResult.profit} chips`
                        : `Lost ${lastResult.betAmount} chips`}
                    </div>
                    <div className="text-xs text-slate-400">{lastResult.summary}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400">Select a bet and spin the wheel.</div>
            )}
          </div>
        </div>

        {/* Betting Board Column */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-6">
          <div>
            <div className="text-xs font-medium text-slate-300 mb-2.5">Betting Option</div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {(
                [
                  { id: 'RED', label: 'Red (1:1)', style: 'bg-red-600 border-red-500 text-white' },
                  { id: 'BLACK', label: 'Black (1:1)', style: 'bg-black border-white/25 text-white' },
                  { id: 'ODD', label: 'Odd (1:1)', style: 'bg-black border-white/15 text-slate-200' },
                  { id: 'EVEN', label: 'Even (1:1)', style: 'bg-black border-white/15 text-slate-200' },
                  { id: 'NUMBER', label: 'Exact # (35:1)', style: 'bg-[#F5C451]/15 border-[#F5C451]/45 text-[#F5C451]' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={spinning}
                  onClick={() => setBetType(opt.id)}
                  className={`px-3 py-2.5 rounded-lg border text-xs font-semibold transition-all ${
                    betType === opt.id ? 'ring-2 ring-[#F5C451] ring-offset-1 ring-offset-black' : 'opacity-80 hover:opacity-100'
                  } ${opt.style}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {betType === 'NUMBER' && (
            <div>
              <div className="text-xs font-medium text-slate-300 mb-2">
                Pick Exact Number (Selected: <span className="font-mono font-bold text-[#F5C451]">#{betNumber}</span>)
              </div>
              <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5">
                {Array.from({ length: 37 }, (_, n) => {
                  const color = pocketColor(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={spinning}
                      onClick={() => setBetNumber(n)}
                      className={`py-1.5 rounded font-mono text-xs font-semibold tabular-nums border transition-all ${
                        color === 'GREEN'
                          ? 'bg-emerald-600 text-white border-emerald-500'
                          : color === 'RED'
                          ? 'bg-rose-600 text-white border-rose-500'
                          : 'bg-black text-white border-white/20'
                      } ${betNumber === n ? 'ring-2 ring-[#F5C451] ring-offset-1 ring-offset-black' : 'opacity-85 hover:opacity-100'}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <BetControl bet={bet} setBet={setBet} balance={balance} disabled={spinning} />

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
            <div className="text-xs text-slate-400">
              Selected:{' '}
              <span className="font-semibold text-[#F5C451]">
                {betType === 'NUMBER' ? `Exact #${betNumber}` : betType}
              </span>{' '}
              · Wager: <span className="font-mono font-semibold text-white tabular-nums">{bet}</span> chips
            </div>
            <button
              type="button"
              disabled={!validBet || spinning}
              onClick={handleSpin}
              className="px-8 py-3 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors disabled:opacity-40"
            >
              {spinning ? 'Spinning...' : 'Spin Wheel'}
            </button>
          </div>

          {recentNumbers.length > 0 && (
            <div className="pt-4 border-t border-white/10">
              <div className="text-xs text-slate-400 mb-2">Recent Results</div>
              <div className="flex flex-wrap gap-1.5">
                {recentNumbers.map((item, i) => (
                  <span
                    key={`${item.num}-${i}`}
                    className={`w-8 h-8 rounded-md font-mono text-xs font-bold flex items-center justify-center ${
                      item.color === 'GREEN'
                        ? 'bg-emerald-600 text-white'
                        : item.color === 'RED'
                        ? 'bg-rose-600 text-white'
                        : 'bg-black border border-white/20 text-white'
                    }`}
                  >
                    {item.num}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
