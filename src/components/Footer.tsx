import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-black mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div>
          <div className="font-display text-base font-bold tracking-wider text-[#F5C451]">
            FEST CASINO NIGHT
          </div>
          <p className="text-xs text-slate-400 mt-1.5 max-w-md">
            College festival play-money platform using virtual chips only. No real-money deposits, withdrawals, or cash prizes.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-6 text-xs text-slate-400">
          <Link to="/games" className="hover:text-white transition-colors">
            Games
          </Link>
          <Link to="/tables" className="hover:text-white transition-colors">
            Live Tables
          </Link>
          <Link to="/leaderboard" className="hover:text-white transition-colors">
            Leaderboard
          </Link>
          <Link to="/feedback" className="hover:text-white transition-colors">
            Feedback
          </Link>
          <Link to="/profile" className="hover:text-white transition-colors">
            Profile
          </Link>
          <Link to="/wallet" className="hover:text-white transition-colors">
            Wallet
          </Link>
        </nav>

        <div className="text-xs text-slate-500">
          © {new Date().getFullYear()} FEST CASINO NIGHT
        </div>
      </div>
    </footer>
  );
}
