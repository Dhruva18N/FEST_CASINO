import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { ArrowRight, Coins, Trophy, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { leaveTableAtomic } from '../lib/casinoService';
import { useToast } from '../context/ToastContext';
import {
  CasinoTable,
  GameRecord,
  LeaderboardEntry,
  TablePlayer,
  TransactionRecord,
} from '../types/casino';

export function DashboardPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [recentGames, setRecentGames] = useState<GameRecord[]>([]);
  const [recentTx, setRecentTx] = useState<TransactionRecord[]>([]);
  const [rank, setRank] = useState<number | null>(null);
  const [activeMembership, setActiveMembership] = useState<TablePlayer | null>(null);
  const [activeTable, setActiveTable] = useState<CasinoTable | null>(null);

  useEffect(() => {
    if (!user) return;

    const qGames = query(
      collection(db, 'games'),
      where('playerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const unsubGames = onSnapshot(
      qGames,
      (snap) => setRecentGames(snap.docs.map((d) => d.data() as GameRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'games')
    );

    const qTx = query(
      collection(db, 'transactions'),
      where('playerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const unsubTx = onSnapshot(
      qTx,
      (snap) => setRecentTx(snap.docs.map((d) => d.data() as TransactionRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const qLb = query(collection(db, 'leaderboard'), orderBy('chips', 'desc'));
    const unsubLb = onSnapshot(
      qLb,
      (snap) => {
        const idx = snap.docs.findIndex((d) => (d.data() as LeaderboardEntry).uid === user.uid);
        setRank(idx >= 0 ? idx + 1 : null);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'leaderboard')
    );

    const qMembership = query(
      collection(db, 'tablePlayers'),
      where('playerId', '==', user.uid),
      limit(1)
    );
    const unsubMem = onSnapshot(
      qMembership,
      (snap) => {
        if (snap.empty) {
          setActiveMembership(null);
          setActiveTable(null);
        } else {
          setActiveMembership(snap.docs[0].data() as TablePlayer);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tablePlayers')
    );

    return () => {
      unsubGames();
      unsubTx();
      unsubLb();
      unsubMem();
    };
  }, [user]);

  useEffect(() => {
    if (!activeMembership) {
      setActiveTable(null);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'tables'),
      (snap) => {
        const found = snap.docs
          .map((d) => d.data() as CasinoTable)
          .find((t) => t.tableId === activeMembership.tableId);
        setActiveTable(found || null);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tables')
    );
    return () => unsub();
  }, [activeMembership]);

  if (!profile) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <div className="h-10 w-64 rounded-lg bg-white/5 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const winPct =
    profile.gamesPlayed > 0 ? Math.round((profile.wins / profile.gamesPlayed) * 100) : 0;

  const handleLeaveActiveTable = async () => {
    if (!user || !activeTable) return;
    try {
      await leaveTableAtomic(activeTable.tableId, user.uid);
      showToast(`Left ${activeTable.name}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not leave table.', 'error');
    }
  };

  const quickGames = [
    { label: 'Blackjack', to: '/games/blackjack', note: '3:2 Blackjack' },
    { label: 'Roulette', to: '/games/roulette', note: '0–36 European' },
    { label: 'Dice Roll', to: '/games/dice', note: '5:1 Payout' },
    { label: 'Coin Flip', to: '/games/coin-flip', note: '1:1 Instant' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <p className="text-xs text-[#F5C451] font-medium mb-1">
            {profile.department || 'Festival Player'} · Status: {profile.status}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Welcome back, {profile.name}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/tables"
            className="px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-white hover:border-[#F5C451]/60 transition-colors whitespace-nowrap"
          >
            Live Tables
          </Link>
          <Link
            to="/games"
            className="px-4 py-2.5 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors whitespace-nowrap"
          >
            Play Games
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#151020] border border-[#F5C451]/30 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Available Balance</span>
            <Coins className="w-4 h-4 text-[#F5C451]" />
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-[#F5C451] tabular-nums">
            {profile.chips.toLocaleString()}
          </div>
        </div>

        <div className="rounded-2xl bg-[#151020] border border-white/10 p-5">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Leaderboard Rank</span>
            <Trophy className="w-4 h-4 text-purple-400" />
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-white tabular-nums">
            {rank ? `#${rank}` : '—'}
          </div>
        </div>

        <div className="rounded-2xl bg-[#151020] border border-white/10 p-5">
          <div className="text-xs text-slate-400 mb-2">Total Won / Lost</div>
          <div className="font-mono text-lg font-bold tabular-nums">
            <span className="text-emerald-400">+{profile.totalWon.toLocaleString()}</span>
            <span className="text-slate-500 mx-1.5">/</span>
            <span className="text-rose-400">-{profile.totalLost.toLocaleString()}</span>
          </div>
        </div>

        <div className="rounded-2xl bg-[#151020] border border-white/10 p-5">
          <div className="text-xs text-slate-400 mb-2">Record & Win Rate</div>
          <div className="font-mono text-lg font-bold text-white tabular-nums">
            {profile.wins}W · {profile.losses}L ({winPct}%)
          </div>
          <div className="text-xs text-slate-400 mt-1 tabular-nums">
            {profile.gamesPlayed} games played
          </div>
        </div>
      </div>

      {/* Quick Play & Active Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-2xl bg-[#151020] border border-white/10 p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">Quick Play</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {quickGames.map((g) => (
              <Link
                key={g.to}
                to={g.to}
                className="rounded-xl bg-[#080810] border border-white/10 p-4 hover:border-[#F5C451]/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{g.label}</div>
                  <div className="text-xs text-slate-400 mt-1">{g.note}</div>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-[#F5C451]">
                  <span>Launch</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-[#151020] border border-white/10 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
              <Users className="w-4 h-4 text-purple-400" />
              <span>Active Table Lobby</span>
            </div>
            {activeTable ? (
              <>
                <h3 className="font-display text-lg font-bold text-white">{activeTable.name}</h3>
                <p className="text-xs text-slate-400 mt-1">
                  {activeTable.gameType} · {activeTable.currentPlayers}/{activeTable.maxPlayers} seated
                </p>
              </>
            ) : (
              <>
                <h3 className="text-base font-semibold text-white">Not Seated at a Table</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Join a shared festival lobby table to compete alongside peers.
                </p>
              </>
            )}
          </div>
          <div className="mt-4 flex items-center gap-3">
            {activeTable ? (
              <>
                <Link
                  to="/tables"
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-[#080810] border border-white/15 text-xs font-medium text-white hover:border-[#F5C451]/50"
                >
                  View Lobby
                </Link>
                <button
                  type="button"
                  onClick={handleLeaveActiveTable}
                  className="px-3 py-2 rounded-lg border border-rose-500/40 text-xs font-medium text-rose-300 hover:bg-rose-500/10"
                >
                  Leave
                </button>
              </>
            ) : (
              <Link
                to="/tables"
                className="w-full text-center px-4 py-2 rounded-lg bg-purple-600/25 border border-purple-500/40 text-xs font-semibold text-purple-200 hover:bg-purple-600/35"
              >
                Browse Live Tables
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Recent Games & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#151020] border border-white/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-white">Recent Game History</h2>
            <Link to="/wallet" className="text-xs text-[#F5C451] hover:underline">
              Full History
            </Link>
          </div>
          {recentGames.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400 border border-dashed border-white/10 rounded-xl">
              No rounds played yet. Place your first bet!
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {recentGames.map((g) => (
                <div key={g.gameId} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">
                      {g.gameType.replace('_', ' ')} · {g.outcome}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{g.summary}</div>
                  </div>
                  <div
                    className={`font-mono text-sm font-semibold tabular-nums shrink-0 ${
                      g.profit > 0
                        ? 'text-emerald-400'
                        : g.profit < 0
                        ? 'text-rose-400'
                        : 'text-slate-300'
                    }`}
                  >
                    {g.profit > 0 ? `+${g.profit}` : g.profit}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#151020] border border-white/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold text-white">Recent Transactions</h2>
            <Link to="/wallet" className="text-xs text-[#F5C451] hover:underline">
              View Wallet
            </Link>
          </div>
          {recentTx.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400 border border-dashed border-white/10 rounded-xl">
              No transactions recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {recentTx.map((t) => (
                <div key={t.transactionId} className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">{t.type.replace('_', ' ')}</div>
                    <div className="text-xs text-slate-400 truncate">{t.note}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono text-sm font-semibold tabular-nums ${
                        t.amount > 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {t.amount > 0 ? `+${t.amount}` : t.amount}
                    </div>
                    <div className="font-mono text-xs text-slate-500 tabular-nums">
                      Bal: {t.newBalance.toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
