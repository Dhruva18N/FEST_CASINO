import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMascot } from '../context/MascotContext';
import { roastAlias } from '../lib/formRoasts';
import { updatePlayerProfile } from '../lib/casinoService';

export function ProfilePage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();
  const { announceText } = useMascot();
  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setDepartment(profile.department || '');
    }
  }, [profile]);

  if (!profile || !user) return null;

  const regDate =
    profile.createdAt && typeof (profile.createdAt as { toDate?: () => Date }).toDate === 'function'
      ? (profile.createdAt as { toDate: () => Date }).toDate().toLocaleDateString()
      : 'Today';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const aliasRoast = roastAlias(name);
    if (aliasRoast) {
      announceText(aliasRoast, 'SMUG', true);
      showToast(aliasRoast, 'error');
      return;
    }
    setSaving(true);
    try {
      await updatePlayerProfile(user.uid, name, department);
      announceText(`Freshly polished profile, ${name.trim()}! Looking sharp.`, 'HAPPY');
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-white/10 pb-6 flex items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-purple-600/30 border border-[#F5C451]/40 flex items-center justify-center font-display text-2xl font-bold text-[#F5C451]">
          {profile.name.charAt(0).toUpperCase()}
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold text-white">{profile.name}</h1>
          <p className="text-sm text-slate-400">
            {profile.department || 'General'} · Registered {regDate}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#151020] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Current Balance</div>
          <div className="font-mono text-xl font-bold text-[#F5C451] tabular-nums mt-1">
            {profile.chips.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[#151020] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Games Played</div>
          <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
            {profile.gamesPlayed}
          </div>
        </div>
        <div className="rounded-xl bg-[#151020] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Wins</div>
          <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
            {profile.wins}
          </div>
        </div>
        <div className="rounded-xl bg-[#151020] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Losses</div>
          <div className="font-mono text-xl font-bold text-rose-400 tabular-nums mt-1">
            {profile.losses}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#151020] border border-white/10 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Account Identity</h2>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-slate-400">Player ID</div>
              <div className="font-mono text-xs text-slate-200 break-all mt-0.5">{profile.uid}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Email</div>
              <div className="text-slate-200 mt-0.5">{profile.email}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Role & Status</div>
              <div className="text-slate-200 mt-0.5">
                {profile.role} · {profile.status}
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          noValidate
          className="rounded-2xl bg-[#151020] border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">Edit Profile</h2>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5" htmlFor="prof-name">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5C451]"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1.5" htmlFor="prof-dept">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              maxLength={80}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#080810] border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5C451]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
