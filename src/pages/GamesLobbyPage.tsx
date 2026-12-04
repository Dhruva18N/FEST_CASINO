import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { GAME_IMAGES } from '../types/casino';
import { CasinoImage } from '../components/CasinoImage';

export function GamesLobbyPage() {
  const games = [
    {
      title: 'Blackjack',
      path: '/games/blackjack',
      image: GAME_IMAGES.BLACKJACK,
      rules: 'Standard 52-card deck. Dealer draws to 17. Natural Blackjack pays 3:2 profit; win pays 1:1; push refunds stake.',
      limits: '10–500 chips',
    },
    {
      title: 'European Roulette',
      path: '/games/roulette',
      image: GAME_IMAGES.ROULETTE,
      rules: 'Numbers 0–36 with green zero. Bet Red, Black, Odd, Even (1:1 profit) or an exact pocket number (35:1 profit).',
      limits: '10–500 chips',
    },
    {
      title: 'Dice Roll',
      path: '/games/dice',
      image: GAME_IMAGES.DICE,
      rules: 'Pick a target number from 2 to 6. Match the server-rolled six-sided die to earn a 5:1 profit payout.',
      limits: '10–500 chips',
    },
    {
      title: 'Coin Flip',
      path: '/games/coin-flip',
      image: GAME_IMAGES.COIN_FLIP,
      rules: 'Call Heads or Tails on the festival coin. Correct calls pay 1:1 profit instantly.',
      limits: '10–500 chips',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Games Lobby</h1>
        <p className="text-sm text-slate-400 mt-2 max-w-2xl">
          Every wager is validated on the server, computed with cryptographically secure randomness, and settled atomically to your virtual chip wallet.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {games.map((g) => (
          <div
            key={g.title}
            className="rounded-2xl bg-[#151020] border border-white/10 overflow-hidden flex flex-col sm:flex-row"
          >
            <div className="sm:w-56 shrink-0 aspect-[4/3] sm:aspect-auto bg-[#080810]">
              <CasinoImage src={g.image} alt={g.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-6 flex-1 flex flex-col justify-between">
              <div>
                <div className="text-xs font-mono text-[#F5C451] mb-1">{g.limits}</div>
                <h2 className="font-display text-2xl font-bold text-white mb-2">{g.title}</h2>
                <p className="text-sm text-slate-300 leading-relaxed">{g.rules}</p>
              </div>
              <div className="mt-6">
                <Link
                  to={g.path}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors"
                >
                  Play {g.title}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
