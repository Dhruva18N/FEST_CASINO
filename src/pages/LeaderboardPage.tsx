import { useEffect, useState } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Crown, Medal, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { LeaderboardEntry } from '../types/casino';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'leaderboard'), orderBy('chips', 'desc'));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEntries(snap.docs.map((d) => d.data() as LeaderboardEntry));
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      }
    );
    return () => unsub();
  }, []);

  const currentRankIdx = user ? entries.findIndex((e) => e.uid === user.uid) : -1;
  const currentEntry = currentRankIdx >= 0 ? entries[currentRankIdx] : null;

  const filtered = search.trim()
    ? entries.filter(
        (e) =>
          e.name.toLowerCase().includes(search.toLowerCase()) ||
          (e.department || '').toLowerCase().includes(search.toLowerCase())
      )
    : entries.slice(0, 10);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Live Leaderboard</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time chip standings across FEST CASINO NIGHT. Top 10 players shown by default.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player or department..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#151020] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
          />
        </div>
      </div>

      {currentEntry && (
        <div className="rounded-2xl bg-[#151020] border border-[#F5C451]/40 p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#F5C451]/20 border border-[#F5C451]/40 flex items-center justify-center font-mono font-bold text-[#F5C451]">
              #{currentRankIdx + 1}
            </div>
            <div>
              <div className="text-sm font-semibold text-white">
                Your Current Standing · {currentEntry.name}
              </div>
              <div className="text-xs text-slate-400">
                {currentEntry.department || 'General'} · {currentEntry.wins}W / {currentEntry.losses}L
              </div>
            </div>
          </div>
          <div className="font-mono text-xl font-bold text-[#F5C451] tabular-nums">
            {currentEntry.chips.toLocaleString()} chips
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-[#151020] border border-white/10 overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 rounded-lg bg-white/5 animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            No matching players found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs text-slate-400 bg-[#0D0A16]">
                  <th className="py-3.5 px-5 font-medium">Rank</th>
                  <th className="py-3.5 px-4 font-medium">Player</th>
                  <th className="py-3.5 px-4 font-medium">Department</th>
                  <th className="py-3.5 px-4 font-medium">Record</th>
                  <th className="py-3.5 px-5 font-medium text-right">Chip Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((entry) => {
                  const globalRank = entries.findIndex((e) => e.uid === entry.uid) + 1;
                  const isMe = user?.uid === entry.uid;

                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? 'bg-[#F5C451]/10' : 'hover:bg-white/[0.02]'}
                    >
                      <td className="py-3.5 px-5 font-mono font-bold whitespace-nowrap">
                        {globalRank === 1 ? (
                          <span className="inline-flex items-center gap-1.5 text-[#F5C451]">
                            <Crown className="w-4 h-4" /> #1
                          </span>
                        ) : globalRank === 2 ? (
                          <span className="inline-flex items-center gap-1.5 text-slate-200">
                            <Medal className="w-4 h-4 text-slate-300" /> #2
                          </span>
                        ) : globalRank === 3 ? (
                          <span className="inline-flex items-center gap-1.5 text-amber-300">
                            <Medal className="w-4 h-4 text-amber-500" /> #3
                          </span>
                        ) : (
                          <span className="text-slate-400 tabular-nums">#{globalRank}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-purple-600/30 border border-purple-400/30 flex items-center justify-center text-xs font-bold text-purple-200 shrink-0">
                            {entry.name.charAt(0).toUpperCase()}
                          </span>
                          <span className="font-medium text-white">
                            {entry.name} {isMe && <span className="text-xs text-[#F5C451]">(You)</span>}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-300">
                        {entry.department || 'General'}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                        {entry.wins}W · {entry.losses}L
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono font-bold text-[#F5C451] tabular-nums">
                        {entry.chips.toLocaleString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
