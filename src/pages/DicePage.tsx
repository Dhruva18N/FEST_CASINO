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

interface DiceResponse {
  gameId: string;
  betTxId: string;
  payoutTxId: string;
  targetNumber: number;
  rolled: number;
  betAmount: number;
  outcome: GameOutcome;
  payout: number;
  profit: number;
  summary: string;
  serverSignature: string;
}

const PIP_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips = PIP_POSITIONS[value] || PIP_POSITIONS[1];
  return (
    <div
      className={`w-32 h-32 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 border-2 border-[#F5C451] p-4 grid grid-cols-3 grid-rows-3 gap-2 shadow-2xl ${
        rolling ? 'animate-dice-shake' : ''
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center justify-center">
          {pips.includes(i) && <span className="w-4 h-4 rounded-full bg-black" />}
        </div>
      ))}
    </div>
  );
}

export function DicePage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [target, setTarget] = useState(6);
  const [bet, setBet] = useState(25);
  const [rolling, setRolling] = useState(false);
  const [displayedFace, setDisplayedFace] = useState(6);
  const [lastResult, setLastResult] = useState<DiceResponse | null>(null);

  const balance = profile?.chips ?? 0;
  const validBet = bet >= MIN_BET && bet <= MAX_BET && bet <= balance;

  const handleRoll = async () => {
    if (!user || !validBet || rolling) return;
    setRolling(true);
    playChipSound();

    const interval = setInterval(() => {
      setDisplayedFace((prev) => (prev % 6) + 1);
    }, 90);

    try {
      const res = await authedApiPost<DiceResponse>('/api/games/dice/roll', {
        betAmount: bet,
        balance,
        targetNumber: target,
        idempotencyKey: createIdempotencyKey('dice_roll'),
      });

      setTimeout(async () => {
        clearInterval(interval);
        setDisplayedFace(res.rolled);
        try {
          await settleGameInFirestore(user.uid, {
            gameId: res.gameId,
            betTxId: res.betTxId,
            payoutTxId: res.payoutTxId,
            gameType: 'DICE',
            betAmount: res.betAmount,
            outcome: res.outcome,
            payout: res.payout,
            profit: res.profit,
            summary: res.summary,
            serverSignature: res.serverSignature,
          });
          setLastResult(res);
          if (res.profit > 0) {
            playWinSound();
            showToast(`Rolled ${res.rolled}! Exact match pays +${res.profit} chips.`, 'success');
          } else {
            playLossSound();
            showToast(`Rolled ${res.rolled} (target was ${res.targetNumber}).`, 'info');
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Settlement error.', 'error');
        } finally {
          setRolling(false);
        }
      }, 900);
    } catch (err) {
      clearInterval(interval);
      setRolling(false);
      showToast(err instanceof Error ? err.message : 'Dice roll failed.', 'error');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/games" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#F5C451] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Games
          </Link>
          <h1 className="font-display text-3xl font-bold text-white">Dice Roll</h1>
          <p className="text-xs text-slate-400 mt-1">
            Select a target number from 2 to 6 · Exact match pays 5:1 profit
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 px-4 py-2.5 text-right">
          <div className="text-xs text-slate-400">Wallet Balance</div>
          <div className="font-mono text-lg font-bold text-[#F5C451] tabular-nums">
            {balance.toLocaleString()} chips
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-[#0B0B0D] border border-white/10 p-8 sm:p-10 flex flex-col items-center gap-6">
        <DieFace value={displayedFace} rolling={rolling} />

        {lastResult && !rolling && (
          <div className="text-center">
            <div
              className={`font-display text-2xl font-bold ${
                lastResult.profit > 0 ? 'text-[#F5C451]' : 'text-red-400'
              }`}
            >
              {lastResult.profit > 0
                ? `VICTORY! +${lastResult.profit} chips`
                : `Rolled ${lastResult.rolled} · Missed target ${lastResult.targetNumber}`}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Potential 5:1 win payout: {(lastResult.betAmount * 5).toLocaleString()} profit
            </div>
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-6">
        <div>
          <div className="text-xs font-medium text-slate-300 mb-2.5">
            Select Target Number (2–6)
          </div>
          <div className="grid grid-cols-5 gap-2.5 max-w-md">
            {[2, 3, 4, 5, 6].map((num) => (
              <button
                key={num}
                type="button"
                disabled={rolling}
                onClick={() => setTarget(num)}
                className={`py-3 rounded-xl font-mono text-lg font-bold border transition-all ${
                  target === num
                    ? 'bg-[#F5C451] text-black border-[#F5C451]'
                    : 'bg-black text-slate-200 border-white/15 hover:border-[#F5C451]/60'
                }`}
              >
                {num}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <BetControl bet={bet} setBet={setBet} balance={balance} disabled={rolling} />
          <button
            type="button"
            disabled={!validBet || rolling}
            onClick={handleRoll}
            className="px-8 py-3.5 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            {rolling ? 'Rolling...' : `Roll Dice (Target ${target})`}
          </button>
        </div>
      </div>
    </div>
  );
}
