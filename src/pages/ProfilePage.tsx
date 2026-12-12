import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { ArrowLeft, Award, MessageSquarePlus, Save, Send, Star, Trophy, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useMascot } from '../context/MascotContext';
import { db } from '../lib/firebase';
import { roastAlias } from '../lib/formRoasts';
import { updatePlayerProfile } from '../lib/casinoService';
import {
  FeedbackReply,
  formatUnixSecondsIST,
  getReviewerById,
  loadFeedbackReplies,
  parseFeedbackLedger,
  saveFeedbackReplies,
} from '../lib/feedbackLedger';
import { LeaderboardEntry } from '../types/casino';

export function ProfilePage() {
  const { playerId } = useParams<{ playerId?: string }>();
  const { user, profile, loading: authLoading } = useAuth();
  const { showToast } = useToast();
  const { announceText, interviewRecord, ceoOutfitEnabled, toggleCeoOutfit } = useMascot();

  const [name, setName] = useState('');
  const [department, setDepartment] = useState('');
  const [saving, setSaving] = useState(false);

  const [publicPlayer, setPublicPlayer] = useState<LeaderboardEntry | null>(null);
  const [publicLoading, setPublicLoading] = useState(false);
  const [publicNotFound, setPublicNotFound] = useState(false);

  const [repliesByEntry, setRepliesByEntry] = useState<Record<string, FeedbackReply[]>>(() =>
    loadFeedbackReplies()
  );
  const [reviewerReplyDraft, setReviewerReplyDraft] = useState('');
  const [reviewerReplyError, setReviewerReplyError] = useState('');

  const isReviewerRoute = Boolean(playerId && playerId.startsWith('reviewer-'));
  const reviewerEntry = useMemo(
    () => (isReviewerRoute && playerId ? getReviewerById(playerId) : null),
    [isReviewerRoute, playerId]
  );

  const isOwnProfileRoute = !playerId || (Boolean(user) && playerId === user?.uid);

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setDepartment(profile.department || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!playerId || isReviewerRoute || isOwnProfileRoute) {
      setPublicPlayer(null);
      setPublicNotFound(false);
      setPublicLoading(false);
      return;
    }

    let cancelled = false;
    setPublicLoading(true);
    setPublicNotFound(false);

    getDoc(doc(db, 'leaderboard', playerId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setPublicPlayer(snap.data() as LeaderboardEntry);
        } else {
          setPublicPlayer(null);
          setPublicNotFound(true);
        }
        setPublicLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setPublicPlayer(null);
        setPublicNotFound(true);
        setPublicLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [playerId, isReviewerRoute, isOwnProfileRoute]);

  const allEntries = useMemo(() => parseFeedbackLedger(), []);
  const totalUserReplies = useMemo(
    () => Object.values(repliesByEntry).reduce((sum, list) => sum + list.length, 0),
    [repliesByEntry]
  );

  // Mode 1: Reviewer Profile from The Feedback Ledger (/profile/reviewer-*)
  if (isReviewerRoute) {
    if (!reviewerEntry) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-white">Reviewer Profile Not Found</h1>
            <p className="text-sm text-slate-400">
              That archive reviewer could not be located in The Feedback Ledger.
            </p>
            <Link
              to="/feedback"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C451] text-black text-sm font-semibold hover:bg-amber-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Feedback Ledger
            </Link>
          </div>
        </div>
      );
    }

    const entryReplies = repliesByEntry[reviewerEntry.id] || [];

    const handleReviewerReplySubmit = (e: React.FormEvent) => {
      e.preventDefault();
      const draft = reviewerReplyDraft.trim();
      if (!draft) {
        const roast = 'An empty reply? Even a toaster leaves a crumb. Type a few words first!';
        setReviewerReplyError(roast);
        announceText(roast, 'SMUG', true);
        return;
      }
      if (draft.length < 2) {
        const roast = 'One character is a sneeze, not a reply. Write at least 2 characters!';
        setReviewerReplyError(roast);
        announceText(roast, 'SMUG', true);
        return;
      }

      const authorName = profile?.name || user?.displayName || 'Festival Guest';
      const nextReply: FeedbackReply = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        entryId: reviewerEntry.id,
        authorName,
        authorUid: user?.uid,
        text: draft,
        createdAtIST: formatUnixSecondsIST(Math.floor(Date.now() / 1000)),
      };
      const nextMap: Record<string, FeedbackReply[]> = {
        ...repliesByEntry,
        [reviewerEntry.id]: [...entryReplies, nextReply],
      };
      setRepliesByEntry(nextMap);
      saveFeedbackReplies(nextMap);
      setReviewerReplyDraft('');
      setReviewerReplyError('');
      announceText(`Reply added to ${reviewerEntry.authorLabel}'s profile thread!`, 'HAPPY');
      showToast(`Reply posted to ${reviewerEntry.authorLabel}.`, 'success');
    };

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/feedback"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5C451] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Feedback Ledger
          </Link>
          <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-300">
            {reviewerEntry.reviewerProfile.badge}
          </span>
        </div>

        <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <img
            src={reviewerEntry.photoUrl}
            alt={reviewerEntry.authorLabel}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border-2 border-[#F5C451]/60 bg-black shrink-0"
          />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-3xl font-bold text-white">
                {reviewerEntry.authorLabel}
              </h1>
              <span className="font-mono text-xs text-[#F5C451]">
                {reviewerEntry.reviewerProfile.handle}
              </span>
            </div>
            <p className="text-sm text-slate-300">{reviewerEntry.reviewerProfile.bio}</p>
            <p className="text-xs text-slate-400">
              {reviewerEntry.reviewerProfile.department} · {reviewerEntry.reviewerProfile.joinedLabel}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Archive Rating</div>
            <div className="font-mono text-xl font-bold text-[#F5C451] mt-1">
              {reviewerEntry.romanRating} / V ({reviewerEntry.rating}.0 ★)
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Favorite Table</div>
            <div className="text-base font-semibold text-emerald-400 mt-1">
              {reviewerEntry.reviewerProfile.favoriteGame}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Replies on Review</div>
            <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
              {entryReplies.length}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-white">Verified Review</h2>
            <div className="inline-flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((idx) => (
                <Star
                  key={idx}
                  className={`w-4 h-4 ${
                    idx <= reviewerEntry.rating ? 'text-[#F5C451] fill-[#F5C451]' : 'text-slate-700'
                  }`}
                />
              ))}
            </div>
          </div>

          <p className="text-base text-slate-100 leading-relaxed">“{reviewerEntry.comment}”</p>
          <div className="text-xs text-slate-400 tabular-nums">
            Posted {reviewerEntry.formattedDateIST}
          </div>

          <div className="rounded-xl bg-black border border-white/10 p-3.5 text-xs text-slate-300">
            {reviewerEntry.mascotReaction}
          </div>

          {entryReplies.length > 0 && (
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-slate-300">Replies</div>
              {entryReplies.map((reply) => (
                <div
                  key={reply.id}
                  className="rounded-xl bg-black border border-white/10 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F5C451]">{reply.authorName}</span>
                    <span className="text-slate-500 tabular-nums">{reply.createdAtIST}</span>
                  </div>
                  <p className="text-slate-200">{reply.text}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleReviewerReplySubmit} noValidate className="space-y-2.5 pt-2 border-t border-white/10">
            <label className="block text-xs font-semibold text-slate-300" htmlFor="reviewer-reply-box">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquarePlus className="w-3.5 h-3.5 text-[#F5C451]" />
                Reply to {reviewerEntry.authorLabel}&apos;s Review
              </span>
            </label>
            <textarea
              id="reviewer-reply-box"
              rows={2}
              value={reviewerReplyDraft}
              onChange={(e) => {
                setReviewerReplyDraft(e.target.value);
                if (reviewerReplyError) setReviewerReplyError('');
              }}
              placeholder={`Say something to ${reviewerEntry.authorLabel}...`}
              maxLength={280}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black border border-white/15 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#F5C451] resize-none"
            />
            {reviewerReplyError && <p className="text-xs text-red-400">{reviewerReplyError}</p>}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-amber-300 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Post Reply
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Mode 2: Public Leaderboard Player Profile (/profile/:uid for another player)
  if (!isOwnProfileRoute && playerId) {
    if (publicLoading) {
      return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
          <div className="h-20 rounded-2xl bg-white/5 animate-pulse" />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-white/5 animate-pulse" />
            ))}
          </div>
        </div>
      );
    }

    if (publicNotFound || !publicPlayer) {
      return (
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
          <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-8 space-y-4">
            <h1 className="font-display text-2xl font-bold text-white">Player Profile Not Found</h1>
            <p className="text-sm text-slate-400">
              We could not find a public festival profile for that player ID.
            </p>
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C451] text-black text-sm font-semibold hover:bg-amber-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Leaderboard
            </Link>
          </div>
        </div>
      );
    }

    const winRate =
      publicPlayer.gamesPlayed > 0
        ? Math.round((publicPlayer.wins / publicPlayer.gamesPlayed) * 100)
        : 0;

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/leaderboard"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5C451] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Leaderboard
          </Link>
          <span
            className={`px-3 py-1 rounded-lg text-xs font-semibold border ${
              publicPlayer.status === 'active'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                : 'bg-red-500/15 border-red-500/35 text-red-300'
            }`}
          >
            Status: {publicPlayer.status}
          </span>
        </div>

        <div className="border-b border-white/10 pb-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/35 flex items-center justify-center font-display text-2xl font-bold text-[#F5C451]">
            {publicPlayer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-white">{publicPlayer.name}</h1>
            <p className="text-sm text-slate-400">
              {publicPlayer.department || 'General'} · Public Festival Player Profile
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 p-4">
            <div className="text-xs text-slate-400">Chip Balance</div>
            <div className="font-mono text-xl font-bold text-[#F5C451] tabular-nums mt-1">
              {publicPlayer.chips.toLocaleString()}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Games Played</div>
            <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
              {publicPlayer.gamesPlayed}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Wins ({winRate}%)</div>
            <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
              {publicPlayer.wins}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Losses</div>
            <div className="font-mono text-xl font-bold text-red-400 tabular-nums mt-1">
              {publicPlayer.losses}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Mode 3A: Loading current user profile
  if (authLoading || (user && !profile)) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-20 rounded-2xl bg-white/5 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // Mode 3B: Guest Profile overview when not signed in
  if (!user || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/35 flex items-center justify-center font-display text-2xl font-bold text-[#F5C451]">
              <User className="w-7 h-7" />
            </div>
            <div>
              <h1 className="font-display text-3xl font-bold text-white">Guest Profile</h1>
              <p className="text-sm text-slate-400">
                Viewing local festival stats · Sign in to save cloud chips & customize your name
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg border border-white/15 bg-[#0B0B0D] text-xs font-semibold text-white hover:border-[#F5C451]/60 transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="px-4 py-2 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-amber-300 transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Showdown Wins</div>
            <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
              {interviewRecord.wins}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Showdown Losses</div>
            <div className="font-mono text-xl font-bold text-red-400 tabular-nums mt-1">
              {interviewRecord.losses}
            </div>
          </div>
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
            <div className="text-xs text-slate-400">Review Replies Posted</div>
            <div className="font-mono text-xl font-bold text-[#F5C451] tabular-nums mt-1">
              {totalUserReplies}
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Browse Reviewer Profiles</h2>
          <p className="text-xs text-slate-400">
            Jump directly into any Feedback Ledger reviewer profile or check the Leaderboard standings.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {allEntries.map((entry) => (
              <Link
                key={entry.id}
                to={`/profile/${entry.reviewerId}`}
                className="rounded-xl bg-black border border-white/10 hover:border-[#F5C451]/50 p-3.5 flex items-center gap-3 transition-colors"
              >
                <img
                  src={entry.photoUrl}
                  alt={entry.authorLabel}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover border border-[#F5C451]/40 shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{entry.authorLabel}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {entry.reviewerProfile.badge} · {entry.romanRating}/V ★
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Mode 3C: Signed-in Player's Full Profile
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
      <div className="border-b border-white/10 pb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#F5C451]/15 border border-[#F5C451]/35 flex items-center justify-center font-display text-2xl font-bold text-[#F5C451]">
            {profile.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-white">{profile.name}</h1>
            <p className="text-sm text-slate-400">
              {profile.department || 'General'} · Registered {regDate}
            </p>
          </div>
        </div>

        {interviewRecord.hiredUnlocked && (
          <button
            type="button"
            onClick={toggleCeoOutfit}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
              ceoOutfitEnabled
                ? 'bg-[#F5C451] text-black border-[#F5C451]'
                : 'border-[#F5C451]/40 text-[#F5C451] hover:bg-[#F5C451]/10'
            }`}
          >
            <Award className="w-4 h-4" />
            {ceoOutfitEnabled ? 'CEO Suit: Active' : 'Equip CEO Suit'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0B0B0D] border border-[#F5C451]/30 p-4">
          <div className="text-xs text-slate-400">Current Balance</div>
          <div className="font-mono text-xl font-bold text-[#F5C451] tabular-nums mt-1">
            {profile.chips.toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Games Played</div>
          <div className="font-mono text-xl font-bold text-white tabular-nums mt-1">
            {profile.gamesPlayed}
          </div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Wins</div>
          <div className="font-mono text-xl font-bold text-emerald-400 tabular-nums mt-1">
            {profile.wins}
          </div>
        </div>
        <div className="rounded-xl bg-[#0B0B0D] border border-white/10 p-4">
          <div className="text-xs text-slate-400">Losses</div>
          <div className="font-mono text-xl font-bold text-red-400 tabular-nums mt-1">
            {profile.losses}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-white">Account Identity</h2>
          <div className="space-y-3 text-sm">
            <div>
              <div className="text-xs text-slate-500">Player ID</div>
              <div className="font-mono text-xs text-slate-300 break-all mt-0.5">{profile.uid}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Email</div>
              <div className="text-slate-200 mt-0.5">{profile.email}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Role & Status</div>
              <div className="text-slate-200 mt-0.5">
                {profile.role} · {profile.status}
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-400">
                <Trophy className="w-3.5 h-3.5 text-[#F5C451]" />
                Interview Showdown Record
              </span>
              <span className="font-mono text-emerald-400 tabular-nums">
                {interviewRecord.wins}W / {interviewRecord.losses}L
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Feedback Replies Posted</span>
              <Link to="/feedback" className="font-mono text-[#F5C451] hover:underline tabular-nums">
                {totalUserReplies}
              </Link>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSave}
          noValidate
          className="rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-white">Edit Profile</h2>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="prof-name">
              Display Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5C451]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="prof-dept">
              Department
            </label>
            <input
              id="prof-dept"
              type="text"
              maxLength={80}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg bg-black border border-white/15 text-sm text-white focus:outline-none focus:border-[#F5C451]"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F5C451] text-black text-sm font-semibold hover:bg-amber-300 transition-colors disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
