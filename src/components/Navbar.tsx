import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Coins, LogOut, Menu, Shield, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isSoundMuted, setSoundMuted } from '../lib/sound';

export function Navbar() {
  const { user, profile, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [muted, setMuted] = useState(isSoundMuted());
  const navigate = useNavigate();

  const toggleSound = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
  };

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/games', label: 'Games' },
    { to: '/tables', label: 'Live Tables' },
    { to: '/leaderboard', label: 'Leaderboard' },
    { to: '/showdown', label: 'Showdown' },
    { to: '/feedback', label: 'Feedback' },
    { to: '/profile', label: 'Profile' },
    ...(user
      ? [
          { to: '/dashboard', label: 'Dashboard' },
          { to: '/wallet', label: 'Wallet' },
        ]
      : []),
    ...(isAdmin ? [{ to: '/admin', label: 'Admin' }] : []),
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-[#F5C451] border-[#F5C451]'
        : 'text-slate-300 border-transparent hover:text-white hover:border-white/25'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-black/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-base sm:text-lg font-bold tracking-wider text-[#F5C451] whitespace-nowrap shrink-0"
        >
          FEST CASINO NIGHT
        </Link>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-5">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Zone 3: Primary User / Auth Zone */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleSound}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={muted ? 'Unmute casino sounds' : 'Mute casino sounds'}
            title={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {user && profile ? (
            <div className="flex items-center gap-3">
              <Link
                to="/wallet"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#F5C451]/35 hover:border-[#F5C451] transition-colors whitespace-nowrap shrink-0"
              >
                <Coins className="w-4 h-4 text-[#F5C451]" />
                <span className="font-mono text-sm font-semibold text-[#F5C451] tabular-nums">
                  {profile.chips.toLocaleString()}
                </span>
              </Link>
              <Link
                to="/profile"
                className="flex items-center gap-2 text-sm text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span className="w-7 h-7 rounded-full bg-[#F5C451]/15 border border-[#F5C451]/35 flex items-center justify-center text-xs font-semibold text-[#F5C451]">
                  {profile.name.charAt(0).toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate">{profile.name}</span>
                {isAdmin && <Shield className="w-3.5 h-3.5 text-[#F5C451]" />}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-lg bg-[#F5C451] text-black text-sm font-semibold hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <div className="flex lg:hidden items-center gap-2">
          {user && profile && (
            <Link
              to="/wallet"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0B0D] border border-[#F5C451]/35"
            >
              <Coins className="w-3.5 h-3.5 text-[#F5C451]" />
              <span className="font-mono text-xs font-semibold text-[#F5C451] tabular-nums">
                {profile.chips.toLocaleString()}
              </span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-slate-300 hover:bg-white/10 transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#08080A] px-4 py-4 space-y-2 shadow-2xl">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-[#F5C451]/15 text-[#F5C451] border border-[#F5C451]/30' : 'text-slate-300 hover:bg-white/5'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            {user && profile ? (
              <>
                <span className="text-xs text-slate-400 truncate">Signed in as {profile.name}</span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/5"
                >
                  Logout
                </button>
              </>
            ) : (
              <div className="flex w-full gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-lg border border-white/15 text-sm font-medium text-slate-200 hover:bg-white/5"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-4 py-2.5 rounded-lg bg-[#F5C451] text-black text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
