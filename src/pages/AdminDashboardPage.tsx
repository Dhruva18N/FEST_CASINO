import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Search, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  adminAdjustPlayerChips,
  adminTogglePlayerBan,
  adminUpdateTableConfig,
} from '../lib/casinoService';
import {
  AdminLogRecord,
  CasinoTable,
  GameRecord,
  TransactionRecord,
  UserProfile,
} from '../types/casino';

type AdminTab = 'PLAYERS' | 'TABLES' | 'LEDGER' | 'LOGS';

export function AdminDashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<AdminTab>('PLAYERS');
  const [players, setPlayers] = useState<UserProfile[]>([]);
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [games, setGames] = useState<GameRecord[]>([]);
  const [logs, setLogs] = useState<AdminLogRecord[]>([]);
  const [search, setSearch] = useState('');
  const [chipDeltaMap, setChipDeltaMap] = useState<Record<string, string>>({});
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});
  const [capacityMap, setCapacityMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => setPlayers(snap.docs.map((d) => d.data() as UserProfile)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubTables = onSnapshot(
      collection(db, 'tables'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as CasinoTable);
        list.sort((a, b) => a.tableId.localeCompare(b.tableId));
        setTables(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'tables')
    );

    const unsubTx = onSnapshot(
      query(collection(db, 'transactions'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => setTransactions(snap.docs.map((d) => d.data() as TransactionRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubGames = onSnapshot(
      query(collection(db, 'games'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => setGames(snap.docs.map((d) => d.data() as GameRecord)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'games')
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) =>
        setLogs(snap.docs.map((d) => ({ id: d.id, ...(d.data() as AdminLogRecord) }))),
      (err) => handleFirestoreError(err, OperationType.LIST, 'adminLogs')
    );

    return () => {
      unsubUsers();
      unsubTables();
      unsubTx();
      unsubGames();
      unsubLogs();
    };
  }, []);

  if (!user) return null;

  const totalPlayers = players.length;
  const activePlayers = players.filter((p) => p.status === 'active').length;
  const totalChips = players.reduce((s, p) => s + p.chips, 0);
  const totalGames = players.reduce((s, p) => s + p.gamesPlayed, 0);
  const activeTables = tables.filter((t) => t.enabled).length;

  const filteredPlayers = search.trim()
    ? players.filter(
        (p) =>
          p.name.toLowerCase().includes(search.toLowerCase()) ||
          p.email.toLowerCase().includes(search.toLowerCase()) ||
          p.uid.toLowerCase().includes(search.toLowerCase())
      )
    : players;

  const handleAdjustChips = async (target: UserProfile) => {
    const rawDelta = Number(chipDeltaMap[target.uid] || 0);
    const reason = (reasonMap[target.uid] || '').trim() || 'Festival admin adjustment';
    try {
      await adminAdjustPlayerChips(user.uid, user.email || '', target.uid, rawDelta, reason);
      showToast(`Adjusted ${target.name} by ${rawDelta > 0 ? `+${rawDelta}` : rawDelta} chips.`, 'success');
      setChipDeltaMap((prev) => ({ ...prev, [target.uid]: '' }));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Adjustment failed.', 'error');
    }
  };

  const handleToggleBan = async (target: UserProfile) => {
    const nextStatus = target.status === 'active' ? 'banned' : 'active';
    const reason =
      (reasonMap[target.uid] || '').trim() ||
      (nextStatus === 'banned' ? 'Rule violation' : 'Account reinstated');
    try {
      await adminTogglePlayerBan(user.uid, user.email || '', target.uid, nextStatus, reason);
      showToast(`${target.name} is now ${nextStatus}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  const handleTableSave = async (table: CasinoTable, nextEnabled: boolean) => {
    const cap = Number(capacityMap[table.tableId] ?? table.maxPlayers);
    try {
      await adminUpdateTableConfig(
        user.uid,
        user.email || '',
        table.tableId,
        { enabled: nextEnabled, maxPlayers: cap },
        `Set enabled=${nextEnabled}, maxPlayers=${cap}`
      );
      showToast(`Updated ${table.name}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Table update failed.', 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5C451] mb-1">
            <Shield className="w-4 h-4" />
            Protected Admin Console
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Casino Operations</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#0B0B0D] p-1 rounded-lg border border-white/10">
          {(
            [
              { id: 'PLAYERS', label: 'Players' },
              { id: 'TABLES', label: 'Tables' },
              { id: 'LEDGER', label: 'Transactions & Games' },
              { id: 'LOGS', label: 'Audit Logs' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#F5C451] text-black font-semibold'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Total Players</div>
          <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">{totalPlayers}</div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Active Players</div>
          <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-1">{activePlayers}</div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/35 p-4">
          <div className="text-xs text-slate-400">Chips in Circulation</div>
          <div className="font-mono text-2xl font-bold text-[#F5C451] tabular-nums mt-1">
            {totalChips.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Games Played</div>
          <div className="font-mono text-2xl font-bold text-white tabular-nums mt-1">{totalGames}</div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Enabled Tables</div>
          <div className="font-mono text-2xl font-bold text-[#F5C451] tabular-nums mt-1">
            {activeTables} / {tables.length}
          </div>
        </div>
      </div>

      {/* Players Tab */}
      {tab === 'PLAYERS' && (
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-white">Player Management</h2>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-2.5" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, or UID..."
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-black border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredPlayers.map((p) => (
              <div
                key={p.uid}
                className="rounded-xl bg-black border border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-white">{p.name}</span>
                    <span
                      className={`text-xs font-semibold ${
                        p.status === 'active' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      · {p.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {p.email} · {p.department || 'General'} · Balance:{' '}
                    <span className="font-mono font-semibold text-[#F5C451]">{p.chips.toLocaleString()}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    placeholder="+/- chips"
                    value={chipDeltaMap[p.uid] ?? ''}
                    onChange={(e) => setChipDeltaMap((prev) => ({ ...prev, [p.uid]: e.target.value }))}
                    className="w-28 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-xs font-mono text-white placeholder:text-slate-500"
                  />
                  <input
                    type="text"
                    placeholder="Audit reason"
                    value={reasonMap[p.uid] ?? ''}
                    onChange={(e) => setReasonMap((prev) => ({ ...prev, [p.uid]: e.target.value }))}
                    className="w-40 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-xs text-white placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleAdjustChips(p)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-yellow-300"
                  >
                    Adjust Chips
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleBan(p)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      p.status === 'active'
                        ? 'border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                    }`}
                  >
                    {p.status === 'active' ? 'Ban' : 'Unban'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tables Tab */}
      {tab === 'TABLES' && (
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-4">
          <h2 className="font-display text-xl font-bold text-white">Table Management</h2>
          <div className="space-y-3">
            {tables.map((t) => (
              <div
                key={t.tableId}
                className="rounded-xl bg-black border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="font-semibold text-white">{t.name}</div>
                  <div className="text-xs text-slate-400">
                    {t.tableId} · {t.gameType} · {t.currentPlayers}/{t.maxPlayers} players · {t.status}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="text-xs text-slate-400">Max Capacity:</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={capacityMap[t.tableId] ?? String(t.maxPlayers)}
                    onChange={(e) =>
                      setCapacityMap((prev) => ({ ...prev, [t.tableId]: e.target.value }))
                    }
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-white/15 text-xs font-mono text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleTableSave(t, t.enabled)}
                    className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-yellow-300"
                  >
                    Update Capacity
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTableSave(t, !t.enabled)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                      t.enabled
                        ? 'border-red-500/40 bg-red-500/10 text-red-400 hover:bg-red-500/20'
                        : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                    }`}
                  >
                    {t.enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Ledger Tab */}
      {tab === 'LEDGER' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
            <h2 className="font-display text-lg font-bold text-white mb-4">Recent Transactions</h2>
            <div className="divide-y divide-white/10 max-h-[480px] overflow-y-auto">
              {transactions.map((tx) => (
                <div key={tx.transactionId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-200 font-medium">{tx.type}</div>
                    <div className="text-slate-400 truncate">
                      Player: {tx.playerId} · {tx.note}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      tx.amount >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
            <h2 className="font-display text-lg font-bold text-white mb-4">Recent Games</h2>
            <div className="divide-y divide-white/10 max-h-[480px] overflow-y-auto">
              {games.map((g) => (
                <div key={g.gameId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-slate-200 font-medium">
                      {g.gameType} · {g.outcome}
                    </div>
                    <div className="text-slate-400 truncate">
                      {g.playerId} · {g.summary}
                    </div>
                  </div>
                  <div
                    className={`font-mono font-bold tabular-nums ${
                      g.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {g.profit > 0 ? `+${g.profit}` : g.profit}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Logs Tab */}
      {tab === 'LOGS' && (
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
          <h2 className="font-display text-xl font-bold text-white mb-4">Admin Audit Logs</h2>
          {logs.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">No admin actions logged yet.</div>
          ) : (
            <div className="divide-y divide-white/10">
              {logs.map((log, idx) => (
                <div key={log.id || idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-[#F5C451]">{log.action}</span>
                    <span className="text-slate-600 mx-2">·</span>
                    <span className="text-slate-200">{log.details}</span>
                  </div>
                  <div className="text-slate-400 font-mono">
                    Target: {log.targetPlayerId} · By: {log.adminEmail}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
