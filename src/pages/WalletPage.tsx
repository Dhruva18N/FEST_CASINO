import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { Coins, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { GameRecord, TransactionRecord, TransactionType } from '../types/casino';

type FilterType = 'ALL' | TransactionType;

function formatTimestamp(ts: unknown): string {
  if (!ts) return 'Just now';
  if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleString();
  }
  return 'Pending';
}

export function WalletPage() {
  const { user, profile } = useAuth();
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [filter, setFilter] = useState<FilterType>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const qTx = query(
      collection(db, 'transactions'),
      where('playerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const unsubTx = onSnapshot(
      qTx,
      (snap) => {
        setTransactions(snap.docs.map((d) => d.data() as TransactionRecord));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'transactions');
      }
    );

    const qGames = query(
      collection(db, 'games'),
      where('playerId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const unsubGames = onSnapshot(
      qGames,
      (snap) => setGames(snap.docs.map((d) => d.data() as GameRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'games')
    );

    return () => {
      unsubTx();
      unsubGames();
    };
  }, [user]);

  const filteredTx =
    filter === 'ALL' ? transactions : transactions.filter((t) => t.type === filter);

  const filterButtons: { value: FilterType; label: string }[] = [
    { value: 'ALL', label: 'All' },
    { value: 'STARTING_BONUS', label: 'Bonus' },
    { value: 'BET', label: 'Bets' },
    { value: 'WIN', label: 'Wins' },
    { value: 'REFUND', label: 'Refunds' },
    { value: 'ADMIN_ADJUSTMENT', label: 'Adjustments' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Virtual Wallet</h1>
          <p className="text-sm text-slate-400 mt-1">
            Play-money ledger for FEST CASINO NIGHT. No cash deposits or withdrawals exist.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-slate-300 bg-[#0B0B0D] border border-white/10 px-4 py-2 rounded-lg">
          <ShieldCheck className="w-4 h-4 text-[#F5C451]" />
          <span>Atomic ledger protection active</span>
        </div>
      </div>

      {/* Balance Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-[#0B0B0D] border border-[#F5C451]/30 p-6">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Available Virtual Chips</span>
            <Coins className="w-4 h-4 text-[#F5C451]" />
          </div>
          <div className="font-mono text-3xl font-bold text-[#F5C451] tabular-nums">
            {(profile?.chips ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
          <div className="text-xs text-slate-400 mb-2">Total Chips Won</div>
          <div className="font-mono text-3xl font-bold text-emerald-400 tabular-nums">
            +{(profile?.totalWon ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
          <div className="text-xs text-slate-400 mb-2">Total Chips Lost</div>
          <div className="font-mono text-3xl font-bold text-red-400 tabular-nums">
            -{(profile?.totalLost ?? 0).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl font-bold text-white">Transaction History</h2>
          <div className="flex flex-wrap items-center gap-1.5 bg-black p-1 rounded-lg border border-white/10">
            {filterButtons.map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() => setFilter(b.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === b.value
                    ? 'bg-[#F5C451] text-black font-semibold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filteredTx.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500 border border-dashed border-white/10 rounded-xl">
            No transactions match this filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400">
                  <th className="py-3 pr-4 font-medium">Type</th>
                  <th className="py-3 pr-4 font-medium">Transaction ID</th>
                  <th className="py-3 pr-4 font-medium">Amount</th>
                  <th className="py-3 pr-4 font-medium">Prev → New</th>
                  <th className="py-3 pr-4 font-medium">Details</th>
                  <th className="py-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredTx.map((tx) => (
                  <tr key={tx.transactionId} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-medium text-white whitespace-nowrap">
                      {tx.type.replace('_', ' ')}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {tx.transactionId}
                    </td>
                    <td
                      className={`py-3 pr-4 font-mono font-semibold tabular-nums whitespace-nowrap ${
                        tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                      {tx.previousBalance.toLocaleString()} → {tx.newBalance.toLocaleString()}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-400 max-w-xs truncate">
                      {tx.note} ({tx.gameId})
                    </td>
                    <td className="py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatTimestamp(tx.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Game Activity */}
      <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
        <h2 className="font-display text-xl font-bold text-white mb-4">Recent Game Activity</h2>
        {games.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">No games played yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {games.map((g) => (
              <div key={g.gameId} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {g.gameType.replace('_', ' ')} · {g.outcome}
                  </div>
                  <div className="text-xs text-slate-400">
                    {g.summary} · Game ID: <span className="font-mono">{g.gameId}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                  <span className="text-slate-400">Bet: {g.betAmount}</span>
                  <span className="text-slate-300">Payout: {g.payout}</span>
                  <span className={g.profit >= 0 ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
                    {g.profit > 0 ? `+${g.profit}` : g.profit}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
