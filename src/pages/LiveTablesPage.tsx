import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import { ArrowRight, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  joinTableAtomic,
  leaveTableAtomic,
  seedInitialTablesIfNeeded,
} from '../lib/casinoService';
import { CasinoTable, GameType, INITIAL_TABLES, TablePlayer } from '../types/casino';
import { RunawayButton } from '../components/RunawayButton';

const GAME_ROUTE: Record<GameType, string> = {
  BLACKJACK: '/games/blackjack',
  ROULETTE: '/games/roulette',
  DICE: '/games/dice',
  COIN_FLIP: '/games/coin-flip',
};

export function LiveTablesPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [participants, setParticipants] = useState<TablePlayer[]>([]);
  const [busyTableId, setBusyTableId] = useState<string | null>(null);
  const [expandedTableId, setExpandedTableId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      seedInitialTablesIfNeeded().catch(() => {});
    }

    const unsubTables = onSnapshot(
      collection(db, 'tables'),
      (snap) => {
        if (snap.empty) {
          setTables(INITIAL_TABLES);
        } else {
          const list = snap.docs.map((d) => d.data() as CasinoTable);
          list.sort((a, b) => a.tableId.localeCompare(b.tableId));
          setTables(list);
        }
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'tables');
      }
    );

    let unsubPlayers: (() => void) | null = null;
    if (user) {
      unsubPlayers = onSnapshot(
        collection(db, 'tablePlayers'),
        (snap) => {
          setParticipants(snap.docs.map((d) => d.data() as TablePlayer));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'tablePlayers')
      );
    } else {
      setParticipants([]);
    }

    return () => {
      unsubTables();
      if (unsubPlayers) unsubPlayers();
    };
  }, [user]);

  const handleJoin = async (tableId: string) => {
    if (!user || !profile) {
      showToast('Please sign in to join a table.', 'info');
      return;
    }
    setBusyTableId(tableId);
    try {
      await joinTableAtomic(tableId, profile);
      showToast('Seated at table lobby.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to join table.', 'error');
    } finally {
      setBusyTableId(null);
    }
  };

  const handleLeave = async (tableId: string) => {
    if (!user) return;
    setBusyTableId(tableId);
    try {
      await leaveTableAtomic(tableId, user.uid);
      showToast('Left table lobby.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to leave table.', 'error');
    } finally {
      setBusyTableId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Live Casino Tables</h1>
          <p className="text-sm text-slate-400 mt-1">
            Shared festival game lobbies with real-time occupancy and atomic capacity limits.
          </p>
        </div>
        <span className="text-xs text-slate-400">
          {tables.filter((t) => t.enabled).length} enabled tables
        </span>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-[#0B0B0D] border border-white/10 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tables.map((table) => {
            const tableMembers = participants.filter((p) => p.tableId === table.tableId);
            const isSeated = Boolean(user && tableMembers.some((p) => p.playerId === user.uid));
            const isFull = table.currentPlayers >= table.maxPlayers;
            const isDisabled = !table.enabled || table.status === 'DISABLED';
            const expanded = expandedTableId === table.tableId;

            return (
              <div
                key={table.tableId}
                className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-500">{table.tableId}</span>
                    <span
                      className={`font-semibold ${
                        table.status === 'DISABLED'
                          ? 'text-red-400'
                          : table.status === 'FULL'
                          ? 'text-yellow-300'
                          : table.status === 'ACTIVE'
                          ? 'text-emerald-400'
                          : 'text-[#F5C451]'
                      }`}
                    >
                      {table.status}
                    </span>
                  </div>

                  <div>
                    <h2 className="font-display text-xl font-bold text-white">{table.name}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {table.gameType.replace('_', ' ')} · Bet {table.minBet}–{table.maxBet} chips
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-emerald-400" />
                        Occupancy
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {table.currentPlayers} / {table.maxPlayers}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black overflow-hidden border border-white/10">
                      <div
                        className="h-full bg-[#F5C451] transition-all"
                        style={{
                          width: `${Math.min(100, (table.currentPlayers / Math.max(1, table.maxPlayers)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {user && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setExpandedTableId(expanded ? null : table.tableId)}
                        className="text-xs font-medium text-[#F5C451] hover:text-yellow-300 underline"
                      >
                        {expanded
                          ? 'Hide participants'
                          : `View participants (${tableMembers.length})`}
                      </button>

                      {expanded && (
                        <div className="mt-2.5 rounded-xl bg-black border border-white/10 p-3 space-y-1.5">
                          {tableMembers.length === 0 ? (
                            <div className="text-xs text-slate-500">No players seated yet.</div>
                          ) : (
                            tableMembers.map((m) => (
                              <div
                                key={m.playerId}
                                className="flex items-center justify-between text-xs text-slate-200"
                              >
                                <span className="truncate font-medium">{m.playerName}</span>
                                <span className="text-slate-500 shrink-0">{m.department}</span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 pt-3 border-t border-white/10">
                  {user ? (
                    isSeated ? (
                      <button
                        type="button"
                        disabled={busyTableId === table.tableId}
                        onClick={() => handleLeave(table.tableId)}
                        className="flex-1 py-2.5 px-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-semibold text-red-400 hover:bg-red-500/20 transition-colors disabled:opacity-40"
                      >
                        {busyTableId === table.tableId ? 'Updating...' : 'Leave Table'}
                      </button>
                    ) : (
                      <RunawayButton
                        type="button"
                        disabled={isDisabled || isFull || busyTableId === table.tableId}
                        onClick={() => handleJoin(table.tableId)}
                        className="flex-1 py-2.5 px-3 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-yellow-300 transition-colors disabled:opacity-40"
                      >
                        {busyTableId === table.tableId
                          ? 'Joining...'
                          : isDisabled
                          ? 'Disabled'
                          : isFull
                          ? 'Table Full'
                          : 'Join Table'}
                      </RunawayButton>
                    )
                  ) : (
                    <Link
                      to="/login"
                      className="flex-1 text-center py-2.5 px-3 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-yellow-300"
                    >
                      Sign In to Join
                    </Link>
                  )}

                  <Link
                    to={GAME_ROUTE[table.gameType]}
                    className="inline-flex items-center gap-1 py-2.5 px-3 rounded-lg border border-white/15 bg-black text-xs font-medium text-slate-200 hover:border-[#F5C451]/60 transition-colors whitespace-nowrap"
                  >
                    Play
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
