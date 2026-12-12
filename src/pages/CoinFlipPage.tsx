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

interface CoinFlipResponse {
  gameId: string;
  betTxId: string;
  payoutTxId: string;
  choice: 'HEADS' | 'TAILS';
  result: 'HEADS' | 'TAILS';
  betAmount: number;
  outcome: GameOutcome;
  payout: number;
  profit: number;
  summary: string;
  serverSignature: string;
}

export function CoinFlipPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [choice, setChoice] = useState<'HEADS' | 'TAILS'>('HEADS');
  const [bet, setBet] = useState(25);
  const [flipping, setFlipping] = useState(false);
  const [displayedSide, setDisplayedSide] = useState<'HEADS' | 'TAILS'>('HEADS');
  const [lastResult, setLastResult] = useState<CoinFlipResponse | null>(null);

  const balance = profile?.chips ?? 0;
  const validBet = bet >= MIN_BET && bet <= MAX_BET && bet <= balance;

  const handleFlip = async () => {
    if (!user || !validBet || flipping) return;
    setFlipping(true);
    playChipSound();

    try {
      const res = await authedApiPost<CoinFlipResponse>('/api/games/coin-flip/flip', {
        betAmount: bet,
        balance,
        choice,
        idempotencyKey: createIdempotencyKey('cf_flip'),
      });

      setTimeout(async () => {
        setDisplayedSide(res.result);
        try {
          await settleGameInFirestore(user.uid, {
            gameId: res.gameId,
            betTxId: res.betTxId,
            payoutTxId: res.payoutTxId,
            gameType: 'COIN_FLIP',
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
            showToast(`${res.result}! Won +${res.profit} chips.`, 'success');
          } else {
            playLossSound();
            showToast(`Landed ${res.result}. Better luck next flip.`, 'info');
          }
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Settlement error.', 'error');
        } finally {
          setFlipping(false);
        }
      }, 1100);
    } catch (err) {
      setFlipping(false);
      showToast(err instanceof Error ? err.message : 'Coin flip failed.', 'error');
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
          <h1 className="font-display text-3xl font-bold text-white">Coin Flip</h1>
          <p className="text-xs text-slate-400 mt-1">
            Call Heads or Tails · Correct prediction pays 1:1 profit
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 px-4 py-2.5 text-right">
          <div className="text-xs text-slate-400">Wallet Balance</div>
          <div className="font-mono text-lg font-bold text-[#F5C451] tabular-nums">
            {balance.toLocaleString()} chips
          </div>
        </div>
      </div>

      {/* Coin Arena */}
      <div className="rounded-3xl bg-[#0B0B0D] border border-white/10 p-10 flex flex-col items-center gap-6">
        <div
          className={`w-40 h-40 rounded-full border-4 border-[#F5C451] flex flex-col items-center justify-center shadow-2xl ${
            displayedSide === 'HEADS'
              ? 'bg-gradient-to-br from-[#F5C451] via-[#D89E2B] to-[#9B6E14] text-black'
              : 'bg-gradient-to-br from-slate-800 via-slate-900 to-black text-[#F5C451]'
          } ${flipping ? 'animate-coin-flip' : ''}`}
        >
          <span className="font-display text-2xl font-bold tracking-wider">
            {flipping ? '...' : displayedSide}
          </span>
          <span className="text-[11px] font-mono opacity-80 mt-1">FEST MEDALLION</span>
        </div>

        {lastResult && !flipping && (
          <div className="text-center">
            <div
              className={`font-display text-2xl font-bold ${
                lastResult.profit > 0 ? 'text-[#F5C451]' : 'text-red-400'
              }`}
            >
              {lastResult.profit > 0
                ? `${lastResult.result}! YOU WON +${lastResult.profit} CHIPS`
                : `${lastResult.result} — BETTER LUCK NEXT FLIP`}
            </div>
            <div className="text-xs text-slate-400 mt-1">{lastResult.summary}</div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-6">
        <div>
          <div className="text-xs font-medium text-slate-300 mb-2.5">Call Side</div>
          <div className="grid grid-cols-2 gap-3 max-w-sm">
            {(['HEADS', 'TAILS'] as const).map((side) => (
              <button
                key={side}
                type="button"
                disabled={flipping}
                onClick={() => setChoice(side)}
                className={`py-3 rounded-xl font-display text-base font-bold border transition-all ${
                  choice === side
                    ? 'bg-[#F5C451] text-black border-[#F5C451]'
                    : 'bg-black text-slate-200 border-white/15 hover:border-[#F5C451]/60'
                }`}
              >
                {side}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <BetControl bet={bet} setBet={setBet} balance={balance} disabled={flipping} />
          <button
            type="button"
            disabled={!validBet || flipping}
            onClick={handleFlip}
            className="px-8 py-3.5 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            {flipping ? 'Flipping...' : `Flip for ${choice}`}
          </button>
        </div>
      </div>
    </div>
  );
}
