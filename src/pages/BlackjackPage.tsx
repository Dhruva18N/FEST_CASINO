import { useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db } from '../lib/firebase';
import {
  authedApiPost,
  createIdempotencyKey,
  settleGameInFirestore,
} from '../lib/casinoService';
import { playChipSound, playLossSound, playWinSound } from '../lib/sound';
import { BetControl } from '../components/BetControl';
import { Card, GameOutcome, MAX_BET, MIN_BET } from '../types/casino';

interface BlackjackStartRes {
  sessionId: string;
  status: 'ACTIVE' | 'COMPLETED';
  playerHand: Card[];
  playerTotal: number;
  dealerVisibleCard?: Card;
  dealerHiddenCount?: number;
  dealerHand?: Card[];
  dealerTotal?: number;
  betAmount: number;
  outcome?: GameOutcome;
  payout?: number;
  profit?: number;
  gameId?: string;
  betTxId?: string;
  payoutTxId?: string;
  summary?: string;
  serverSignature?: string;
}

const SUIT_SYMBOL: Record<Card['suit'], string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

function PlayingCard({ card, hidden = false }: { card?: Card; hidden?: boolean }) {
  if (hidden || !card) {
    return (
      <div className="w-20 h-28 sm:w-24 sm:h-32 rounded-xl bg-gradient-to-br from-[#1C1608] to-black border-2 border-[#F5C451]/60 flex items-center justify-center shadow-lg">
        <div className="w-12 h-20 rounded-lg border border-[#F5C451]/35 flex items-center justify-center font-display text-[#F5C451]/80 text-sm">
          FCN
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'H' || card.suit === 'D';
  return (
    <div className="playing-card w-20 h-28 sm:w-24 sm:h-32 rounded-xl bg-white text-slate-900 border border-slate-300 p-2.5 flex flex-col justify-between shadow-lg select-none">
      <div className={`text-left leading-none font-bold ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        <div className="text-base sm:text-lg font-mono">{card.rank}</div>
        <div className="text-sm">{SUIT_SYMBOL[card.suit]}</div>
      </div>
      <div className={`text-center text-2xl sm:text-3xl ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        {SUIT_SYMBOL[card.suit]}
      </div>
      <div className={`text-right leading-none font-bold rotate-180 ${isRed ? 'text-rose-600' : 'text-slate-900'}`}>
        <div className="text-base sm:text-lg font-mono">{card.rank}</div>
      </div>
    </div>
  );
}

export function BlackjackPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [bet, setBet] = useState(50);
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'BETTING' | 'PLAYING' | 'FINISHED'>('BETTING');
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [playerTotal, setPlayerTotal] = useState(0);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [dealerTotal, setDealerTotal] = useState<number | null>(null);
  const [activeBet, setActiveBet] = useState(0);
  const [resultInfo, setResultInfo] = useState<{
    outcome: GameOutcome;
    payout: number;
    profit: number;
  } | null>(null);

  const balance = profile?.chips ?? 0;
  const validBet = bet >= MIN_BET && bet <= MAX_BET && bet <= balance;

  const finalizeRound = async (res: BlackjackStartRes) => {
    if (!user) return;
    setPlayerHand(res.playerHand);
    setPlayerTotal(res.playerTotal);
    setDealerHand(res.dealerHand || []);
    setDealerTotal(res.dealerTotal ?? null);
    setPhase('FINISHED');

    if (res.sessionId) {
      updateDoc(doc(db, 'gameSessions', res.sessionId), {
        status: 'COMPLETED',
        state: {
          outcome: res.outcome || 'LOSS',
          playerTotal: res.playerTotal,
          dealerTotal: res.dealerTotal ?? 0,
        },
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }

    if (res.gameId && res.betTxId && res.outcome && res.serverSignature) {
      await settleGameInFirestore(user.uid, {
        gameId: res.gameId,
        betTxId: res.betTxId,
        payoutTxId: res.payoutTxId,
        gameType: 'BLACKJACK',
        betAmount: res.betAmount,
        outcome: res.outcome,
        payout: res.payout ?? 0,
        profit: res.profit ?? -res.betAmount,
        summary: res.summary || `Blackjack ${res.outcome}`,
        serverSignature: res.serverSignature,
      });

      setResultInfo({
        outcome: res.outcome,
        payout: res.payout ?? 0,
        profit: res.profit ?? 0,
      });

      if ((res.profit ?? 0) > 0) {
        playWinSound();
        showToast(`${res.outcome}! Won +${res.profit} chips.`, 'success');
      } else if (res.outcome === 'PUSH') {
        playChipSound();
        showToast('Push! Your wager was refunded.', 'info');
      } else {
        playLossSound();
        showToast('Dealer wins this hand.', 'info');
      }
    }
  };

  const handleDeal = async () => {
    if (!user || !validBet || busy) return;
    setBusy(true);
    setResultInfo(null);
    playChipSound();
    try {
      const res = await authedApiPost<BlackjackStartRes>('/api/games/blackjack/start', {
        betAmount: bet,
        balance,
        idempotencyKey: createIdempotencyKey('bj_start'),
      });
      setSessionId(res.sessionId);
      setActiveBet(res.betAmount);

      await setDoc(doc(db, 'gameSessions', res.sessionId), {
        sessionId: res.sessionId,
        playerId: user.uid,
        gameType: 'BLACKJACK',
        betAmount: res.betAmount,
        status: res.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
        state: {
          playerTotal: res.playerTotal,
          betAmount: res.betAmount,
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }).catch(() => {});

      if (res.status === 'COMPLETED') {
        await finalizeRound(res);
      } else {
        setPlayerHand(res.playerHand);
        setPlayerTotal(res.playerTotal);
        setDealerHand(res.dealerVisibleCard ? [res.dealerVisibleCard] : []);
        setDealerTotal(null);
        setPhase('PLAYING');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to deal Blackjack hand.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleHit = async () => {
    if (!sessionId || busy || phase !== 'PLAYING') return;
    setBusy(true);
    playChipSound();
    try {
      const res = await authedApiPost<BlackjackStartRes>('/api/games/blackjack/hit', {
        sessionId,
        idempotencyKey: createIdempotencyKey('bj_hit'),
      });
      if (res.status === 'COMPLETED') {
        await finalizeRound(res);
      } else {
        setPlayerHand(res.playerHand);
        setPlayerTotal(res.playerTotal);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Hit failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStand = async () => {
    if (!sessionId || busy || phase !== 'PLAYING') return;
    setBusy(true);
    try {
      const res = await authedApiPost<BlackjackStartRes>('/api/games/blackjack/stand', {
        sessionId,
        idempotencyKey: createIdempotencyKey('bj_stand'),
      });
      await finalizeRound(res);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Stand failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const resetTable = () => {
    setPhase('BETTING');
    setSessionId(null);
    setPlayerHand([]);
    setDealerHand([]);
    setPlayerTotal(0);
    setDealerTotal(null);
    setResultInfo(null);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/games" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-[#F5C451] mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Games
          </Link>
          <h1 className="font-display text-3xl font-bold text-white">Blackjack</h1>
          <p className="text-xs text-slate-400 mt-1">
            Dealer stands on 17 · Blackjack pays 3:2 · Win pays 1:1 · Push refunds stake
          </p>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 px-4 py-2.5 text-right">
          <div className="text-xs text-slate-400">Wallet Balance</div>
          <div className="font-mono text-lg font-bold text-[#F5C451] tabular-nums">
            {balance.toLocaleString()} chips
          </div>
        </div>
      </div>

      {/* Casino Felt Table */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0E3B2A] to-[#082219] border-2 border-[#F5C451]/60 p-6 sm:p-10 shadow-xl space-y-10">
        {/* Dealer Zone */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-emerald-200/80">
              Dealer Hand
            </span>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {dealerTotal !== null ? `Total: ${dealerTotal}` : phase === 'PLAYING' ? 'Hole Card Hidden' : 'Ready'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 min-h-[128px]">
            {phase === 'BETTING' ? (
              <div className="text-sm text-emerald-100/60">Place your bet and deal to begin.</div>
            ) : phase === 'PLAYING' ? (
              <>
                {dealerHand[0] && <PlayingCard card={dealerHand[0]} />}
                <PlayingCard hidden />
              </>
            ) : (
              dealerHand.map((card, i) => <PlayingCard key={`${card.rank}${card.suit}${i}`} card={card} />)
            )}
          </div>
        </div>

        {/* Center Result / Bet Strip */}
        <div className="border-y border-white/15 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="font-mono text-sm text-emerald-100 tabular-nums">
            Current Wager: <span className="text-[#F5C451] font-bold">{phase === 'BETTING' ? bet : activeBet}</span> chips
          </div>
          {resultInfo && (
            <div
              className={`font-display text-lg font-bold ${
                resultInfo.profit > 0
                  ? 'text-[#F5C451]'
                  : resultInfo.outcome === 'PUSH'
                  ? 'text-slate-200'
                  : 'text-rose-300'
              }`}
            >
              {resultInfo.outcome === 'BLACKJACK'
                ? `BLACKJACK! +${resultInfo.profit} chips`
                : resultInfo.outcome === 'WIN'
                ? `YOU WIN! +${resultInfo.profit} chips`
                : resultInfo.outcome === 'PUSH'
                ? 'PUSH — BET REFUNDED'
                : `BUST / DEALER WINS (${resultInfo.profit} chips)`}
            </div>
          )}
        </div>

        {/* Player Zone */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wider uppercase text-emerald-200/80">
              Your Hand
            </span>
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {playerHand.length > 0 ? `Total: ${playerTotal}` : '—'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 min-h-[128px]">
            {playerHand.map((card, i) => (
              <PlayingCard key={`${card.rank}${card.suit}${i}`} card={card} />
            ))}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
        {phase === 'BETTING' && (
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <BetControl bet={bet} setBet={setBet} balance={balance} disabled={busy} />
            <button
              type="button"
              disabled={!validBet || busy}
              onClick={handleDeal}
              className="px-8 py-3.5 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              {busy ? 'Dealing...' : 'Deal Cards'}
            </button>
          </div>
        )}

        {phase === 'PLAYING' && (
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleHit}
              className="px-7 py-3 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors disabled:opacity-40"
            >
              Hit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={handleStand}
              className="px-7 py-3 rounded-lg bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-500 transition-colors disabled:opacity-40"
            >
              Stand
            </button>
          </div>
        )}

        {phase === 'FINISHED' && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-slate-400">
              Hand settled atomically. Ready for another round?
            </p>
            <button
              type="button"
              onClick={resetTable}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              New Game
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
