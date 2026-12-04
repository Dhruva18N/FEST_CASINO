import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { AlertCircle, ArrowRight, KeyRound, Mail } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ensurePlayerProfile } from '../lib/casinoService';
import { useToast } from '../context/ToastContext';
import { useMascot } from '../context/MascotContext';
import { roastEmail, roastPassword } from '../lib/formRoasts';
import { RunawayButton } from '../components/RunawayButton';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailDisabledInAuth, setEmailDisabledInAuth] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { announceText } = useMascot();

  const redirectTo = (location.state as { from?: string } | null)?.from || '/dashboard';

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailDisabledInAuth(false);

    const firstRoast = roastEmail(email) || roastPassword(password);
    if (firstRoast) {
      setError(firstRoast);
      announceText(firstRoast, 'SMUG', true);
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      await ensurePlayerProfile(cred.user);
      announceText('Spotless credentials! Welcome back to the tables.', 'HAPPY');
      showToast('Welcome back to FEST CASINO NIGHT.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/operation-not-allowed') {
        setEmailDisabledInAuth(true);
        setError('Email/Password sign-in is currently disabled for this project. Use Google Sign-In below for instant access.');
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Invalid email or password.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Enter your email address to receive a password reset link.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      showToast('Password reset link sent to your email.', 'success');
      setResetMode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensurePlayerProfile(cred.user);
      showToast('Signed in with Google.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-[#151020] border border-white/10 p-8 shadow-2xl">
        <h1 className="font-display text-2xl font-bold text-white mb-1">
          {resetMode ? 'Reset Password' : 'Player Sign In'}
        </h1>
        <p className="text-sm text-slate-400 mb-6">
          {resetMode
            ? 'Enter your festival account email to receive a reset link.'
            : 'Access your virtual wallet, live tables, and leaderboard rank.'}
        </p>

        {error && (
          <div className="mb-5 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-200 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <p>{error}</p>
              {emailDisabledInAuth && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleLogin}
                  className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#080810] font-semibold hover:bg-[#f7cf6d] transition-colors"
                >
                  Continue with Google Instead
                </button>
              )}
            </div>
          </div>
        )}

        {!resetMode && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors disabled:opacity-50"
            >
              Continue with Google
            </button>

            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-white/10" />
              <span className="text-xs text-slate-500">or sign in with email</span>
              <div className="h-px flex-1 bg-white/10" />
            </div>
          </>
        )}

        <form onSubmit={resetMode ? handleForgotPassword : handleEmailLogin} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="login-email">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          {!resetMode && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-slate-300" htmlFor="login-password">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(true);
                    setError('');
                  }}
                  className="text-xs text-[#F5C451] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                />
              </div>
            </div>
          )}

          <RunawayButton
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#F5C451] text-[#080810] font-semibold text-sm hover:bg-[#f7cf6d] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Please wait...' : resetMode ? 'Send Reset Email' : 'Sign In'}
            <ArrowRight className="w-4 h-4" />
          </RunawayButton>

          {resetMode && (
            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="w-full py-2 text-xs text-slate-400 hover:text-white"
            >
              Back to Sign In
            </button>
          )}
        </form>

        <p className="text-xs text-slate-400 text-center mt-6">
          New to the festival?{' '}
          <Link to="/register" className="text-[#F5C451] font-medium hover:underline">
            Create an account for 1,000 chips
          </Link>
        </p>
      </div>
    </div>
  );
}
