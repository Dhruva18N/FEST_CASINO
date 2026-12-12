import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { ArrowRight, Crown, ShieldCheck } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../context/AuthContext';
import { CasinoTable, GAME_IMAGES, LeaderboardEntry } from '../types/casino';
import { CasinoImage } from '../components/CasinoImage';
import { RunawayButton } from '../components/RunawayButton';
import { FeedbackLedgerSection } from '../components/FeedbackLedgerSection';
import { VipReservationForm } from '../components/VipReservationForm';

export function HomePage() {
  const { user } = useAuth();
  const [players, setPlayers] = useState<LeaderboardEntry[]>([]);
  const [tables, setTables] = useState<CasinoTable[]>([]);
  const [statsLoaded, setStatsLoaded] = useState(false);

  useEffect(() => {
    const qLeaderboard = query(collection(db, 'leaderboard'), orderBy('chips', 'desc'));
    const unsubLb = onSnapshot(
      qLeaderboard,
      (snap) => {
        setPlayers(snap.docs.map((d) => d.data() as LeaderboardEntry));
        setStatsLoaded(true);
      },
      (err) => {
        setStatsLoaded(true);
        handleFirestoreError(err, OperationType.LIST, 'leaderboard');
      }
    );

    const unsubTables = onSnapshot(
      collection(db, 'tables'),
      (snap) => {
        setTables(snap.docs.map((d) => d.data() as CasinoTable));
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'tables');
      }
    );

    return () => {
      unsubLb();
      unsubTables();
    };
  }, []);

  const registeredPlayers = players.length;
  const activeTablesCount = tables.filter((t) => t.enabled && t.status !== 'DISABLED').length;
  const gamesPlayedTotal = players.reduce((acc, p) => acc + (p.gamesPlayed || 0), 0);
  const chipsInCirculation = players.reduce((acc, p) => acc + (p.chips || 0), 0);
  const topThree = players.slice(0, 3);

  const featuredGames = [
    {
      title: 'Blackjack',
      path: '/games/blackjack',
      payout: 'Pays 3:2 Blackjack · 1:1 Win',
      desc: 'Beat the dealer to 21 with hit and stand decisions on a server-shuffled 52-card deck.',
      image: GAME_IMAGES.BLACKJACK,
    },
    {
      title: 'European Roulette',
      path: '/games/roulette',
      payout: 'Pays up to 35:1 Exact Number',
      desc: 'Wager on Red, Black, Odd, Even, or exact pockets from 0 to 36 with emerald zero.',
      image: GAME_IMAGES.ROULETTE,
    },
    {
      title: 'Dice Roll',
      path: '/games/dice',
      payout: 'Pays 5:1 Profit',
      desc: 'Predict a target face from 2 to 6 and test your nerve on a cryptographically fair die.',
      image: GAME_IMAGES.DICE,
    },
    {
      title: 'Coin Flip',
      path: '/games/coin-flip',
      payout: 'Pays 1:1 Profit',
      desc: 'Call Heads or Tails on the commemorative festival coin for rapid chip action.',
      image: GAME_IMAGES.COIN_FLIP,
    },
  ];

  return (
    <div className="space-y-20 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10 bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-[0.22em] text-[#F5C451] mb-3">
                FEST CASINO NIGHT
              </p>
              <h1
                className="font-display font-bold text-white leading-[1.08] tracking-tight mb-4"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)', textWrap: 'balance' }}
              >
                THE NIGHT IS YOURS.
              </h1>
              <p className="text-sm font-semibold tracking-[0.16em] text-emerald-400 mb-4">
                PLAY. COMPETE. CONQUER.
              </p>
              <p className="text-base text-slate-300 leading-relaxed max-w-xl mb-8">
                Enter the ultimate college casino experience. Play exciting games, collect virtual chips and compete to become the casino champion.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <RunawayButton
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  ENTER THE CASINO
                  <ArrowRight className="w-4 h-4" />
                </RunawayButton>
                <Link
                  to="/games"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg border border-white/20 bg-[#0B0B0D] text-white font-medium text-sm hover:border-[#F5C451]/60 transition-colors whitespace-nowrap"
                >
                  EXPLORE GAMES
                </Link>
                <Link
                  to="/showdown"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 font-medium text-sm hover:bg-red-500/20 transition-colors whitespace-nowrap"
                >
                  INTERVIEW SHOWDOWN
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#F5C451]/30 h-full min-h-[300px] lg:min-h-[420px] bg-[#0B0B0D]">
                <CasinoImage
                  src={GAME_IMAGES.HERO}
                  alt="Fest Casino Night VIP Lounge"
                  className="w-full h-full object-cover"
                  fallbackLabel="FEST CASINO NIGHT"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between text-xs text-slate-200">
                  <span>Virtual Chips Only · 1,000 Starting Bonus</span>
                  <span className="font-mono tabular-nums text-[#F5C451]">10–500 Chip Limits</span>
                </div>
              </div>
            </div>
          </div>

          {/* Live Database Stats Strip */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-white/10 pt-8">
            <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-5">
              <div className="text-xs text-slate-400 mb-1">Registered Players</div>
              <div className="font-mono text-2xl font-bold text-white tabular-nums">
                {statsLoaded ? registeredPlayers.toLocaleString() : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-5">
              <div className="text-xs text-slate-400 mb-1">Active Tables</div>
              <div className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                {statsLoaded ? activeTablesCount.toLocaleString() : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-5">
              <div className="text-xs text-slate-400 mb-1">Games Played</div>
              <div className="font-mono text-2xl font-bold text-yellow-300 tabular-nums">
                {statsLoaded ? gamesPlayedTotal.toLocaleString() : '—'}
              </div>
            </div>
            <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 p-5">
              <div className="text-xs text-slate-400 mb-1">Chips in Circulation</div>
              <div className="font-mono text-2xl font-bold text-[#F5C451] tabular-nums">
                {statsLoaded ? chipsInCirculation.toLocaleString() : '—'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Games */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Featured Casino Games
            </h2>
            <p className="text-sm text-slate-400 mt-1">
              Four server-verified games with atomic virtual wallet settlements.
            </p>
          </div>
          <Link to="/games" className="text-sm font-medium text-[#F5C451] hover:underline whitespace-nowrap">
            View all games
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredGames.map((game) => (
            <Link
              key={game.title}
              to={game.path}
              className="group rounded-2xl bg-[#0B0B0D] border border-white/10 overflow-hidden hover:border-[#F5C451]/50 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-black">
                <CasinoImage
                  src={game.image}
                  alt={game.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <div className="text-xs font-medium text-[#F5C451] mb-1.5">{game.payout}</div>
                <h3 className="font-display text-lg font-bold text-white mb-2">{game.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed flex-1">{game.desc}</p>
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs font-medium text-slate-200 group-hover:text-[#F5C451] transition-colors">
                  <span>Play Table</span>
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mb-8">
          How It Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
            <div className="font-mono text-sm font-semibold text-[#F5C451] mb-2">01. Claim Starting Stack</div>
            <h3 className="text-lg font-semibold text-white mb-2">Register Once</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Sign up with your college details or Google account to receive exactly 1,000 virtual chips automatically.
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
            <div className="font-mono text-sm font-semibold text-emerald-400 mb-2">02. Pick Your Game</div>
            <h3 className="text-lg font-semibold text-white mb-2">Join Tables & Wager</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Take a seat at live festival lobbies and wager 10 to 500 chips per round on Blackjack, Roulette, Dice, or Coin Flip.
            </p>
          </div>
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6">
            <div className="font-mono text-sm font-semibold text-yellow-300 mb-2">03. Conquer the Night</div>
            <h3 className="text-lg font-semibold text-white mb-2">Climb the Leaderboard</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Every verified payout updates the live leaderboard immediately as players compete for the gold crown.
            </p>
          </div>
        </div>
      </section>

      {/* Top Three Players & Casino Rules */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 sm:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Top Three Players</h2>
              <p className="text-xs text-slate-400 mt-1">Live standings from Firestore</p>
            </div>
            <Link to="/leaderboard" className="text-xs font-medium text-[#F5C451] hover:underline">
              Full Leaderboard
            </Link>
          </div>

          {topThree.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-white/10 rounded-xl">
              No players registered yet. Be the first to claim 1,000 starting chips!
            </div>
          ) : (
            <div className="space-y-3">
              {topThree.map((player, index) => (
                <div
                  key={player.uid}
                  className="flex items-center justify-between gap-4 rounded-xl bg-black border border-white/10 px-4 py-3.5"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-sm font-bold shrink-0 ${
                        index === 0
                          ? 'bg-[#F5C451]/20 text-[#F5C451] border border-[#F5C451]/40'
                          : index === 1
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/35'
                          : 'bg-red-500/20 text-red-300 border border-red-500/35'
                      }`}
                    >
                      {index === 0 ? <Crown className="w-4 h-4" /> : `#${index + 1}`}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{player.name}</div>
                      <div className="text-xs text-slate-400 truncate">
                        {player.department || 'General'} · {player.wins}W / {player.losses}L
                      </div>
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#F5C451] tabular-nums shrink-0">
                    {player.chips.toLocaleString()} chips
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#F5C451] mb-3">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-xs font-semibold tracking-wider uppercase">House Rules</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-white mb-4">Fair Play Charter</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="border-b border-white/10 pb-2.5">
                Virtual chips only — zero real-money deposits, payouts, or cash value.
              </li>
              <li className="border-b border-white/10 pb-2.5">
                Standard table limits: minimum 10 chips and maximum 500 chips per round.
              </li>
              <li className="border-b border-white/10 pb-2.5">
                All card draws, spins, dice rolls, and coin flips are computed securely on the server.
              </li>
              <li>
                One account per festival participant; duplicate bonus claims are blocked automatically.
              </li>
            </ul>
          </div>
          <div className="mt-6">
            <Link
              to="/tables"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#F5C451] hover:underline"
            >
              Browse Live Tables
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* VIP Seat Reservation Form (Roast My Form) */}
      <VipReservationForm />

      {/* Decoded Feedback Ledger */}
      <FeedbackLedgerSection />
    </div>
  );
}
