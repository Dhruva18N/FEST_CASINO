import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AlertCircle, ArrowRight, Building2, KeyRound, Mail, User } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ensurePlayerProfile } from '../lib/casinoService';
import { useToast } from '../context/ToastContext';
import { useMascot } from '../context/MascotContext';
import {
  roastAlias,
  roastEmail,
  roastPassword,
  roastPasswordConfirm,
} from '../lib/formRoasts';
import { RunawayButton } from '../components/RunawayButton';

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emailDisabledInAuth, setEmailDisabledInAuth] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { announceText } = useMascot();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setEmailDisabledInAuth(false);

    const firstRoast =
      roastAlias(name) ||
      roastEmail(email) ||
      roastPassword(password) ||
      roastPasswordConfirm(password, confirmPassword);

    if (firstRoast) {
      setError(firstRoast);
      announceText(firstRoast, 'SMUG', true);
      return;
    }

    setLoading(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await ensurePlayerProfile(cred.user, {
        name: name.trim(),
        department: department.trim() || 'General',
      });
      sendEmailVerification(cred.user).catch(() => {});
      announceText(`Welcome aboard, ${name.trim()}! Clean form, zero typos—enjoy your 1,000 chips!`, 'HAPPY');
      showToast('Account created! 1,000 virtual chips added to your wallet.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err: unknown) {
      const code = (err as { code?: string }).code || '';
      if (code === 'auth/operation-not-allowed') {
        setEmailDisabledInAuth(true);
        setError('Email/Password registration is currently disabled for this project. Use Google Sign-In above to claim your 1,000 chips right away.');
      } else if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists.');
      } else {
        setError(err instanceof Error ? err.message : 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      await ensurePlayerProfile(cred.user, {
        name: name.trim() || undefined,
        department: department.trim() || undefined,
      });
      showToast('Welcome! Your starting chips are ready.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl bg-[#151020] border border-white/10 p-8 shadow-2xl">
        <h1 className="font-display text-2xl font-bold text-white mb-1">Join the Festival</h1>
        <p className="text-sm text-slate-400 mb-6">
          Register once to receive 1,000 virtual starting chips.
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
                  onClick={handleGoogleRegister}
                  className="px-3 py-1.5 rounded-lg bg-[#F5C451] text-[#080810] font-semibold hover:bg-[#f7cf6d] transition-colors"
                >
                  Register with Google Instead
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleRegister}
          className="w-full py-3 px-4 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors disabled:opacity-50"
        >
          Register with Google & Claim 1,000 Chips
        </button>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-xs text-slate-500">or register with email</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <form onSubmit={handleRegister} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="reg-name">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="reg-name"
                type="text"
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Sharma"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="reg-email">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="reg-email"
                type="email"
                required
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="reg-dept">
              Department (Optional)
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                id="reg-dept"
                type="text"
                maxLength={80}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Computer Science"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="reg-pass">
                Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  id="reg-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 chars"
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="reg-confirm">
                Confirm Password
              </label>
              <input
                id="reg-confirm"
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
            </div>
          </div>

          <RunawayButton
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#F5C451] text-[#080810] font-semibold text-sm hover:bg-[#f7cf6d] transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Creating Account...' : 'Create Account & Claim 1,000 Chips'}
            <ArrowRight className="w-4 h-4" />
          </RunawayButton>
        </form>

        <p className="text-xs text-slate-400 text-center mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-[#F5C451] font-medium hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
