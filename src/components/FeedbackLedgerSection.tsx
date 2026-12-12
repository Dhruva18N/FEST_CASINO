import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquarePlus, MessageSquareQuote, Send, Star, Trash2, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMascot } from '../context/MascotContext';
import { useToast } from '../context/ToastContext';
import {
  DecodedFeedbackEntry,
  FeedbackMood,
  FeedbackReply,
  formatUnixSecondsIST,
  getMoodForAverageRating,
  loadFeedbackReplies,
  parseFeedbackLedger,
  saveFeedbackReplies,
} from '../lib/feedbackLedger';

type LedgerFilter = 'ALL' | 'HIGH' | 'LOW';

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fillFraction = Math.max(0, Math.min(1, rating - (starIndex - 1)));
        return (
          <span key={starIndex} className="relative inline-block w-4 h-4">
            <Star className="w-4 h-4 text-slate-700" />
            {fillFraction > 0 && (
              <span
                className="absolute inset-y-0 left-0 overflow-hidden"
                style={{ width: `${fillFraction * 100}%` }}
              >
                <Star className="w-4 h-4 text-[#F5C451] fill-[#F5C451]" />
              </span>
            )}
          </span>
        );
      })}
    </div>
  );
}

function ReviewerAvatar({ url, name }: { url: string; name: string }) {
  const [failed, setFailed] = useState(false);

  if (!url || failed) {
    return (
      <div
        className="w-12 h-12 rounded-full bg-[#F5C451]/15 border border-[#F5C451]/35 flex items-center justify-center font-display text-sm font-bold text-[#F5C451] shrink-0"
        aria-label={name}
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-12 h-12 rounded-full object-cover border border-[#F5C451]/40 bg-black shrink-0"
    />
  );
}

export function FeedbackLedgerSection({ syncMoodOnMount = false }: { syncMoodOnMount?: boolean }) {
  const { user, profile } = useAuth();
  const { announceText } = useMascot();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<LedgerFilter>('ALL');
  const [repliesByEntry, setRepliesByEntry] = useState<Record<string, FeedbackReply[]>>(() =>
    loadFeedbackReplies()
  );
  const [openReplyId, setOpenReplyId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [guestNames, setGuestNames] = useState<Record<string, string>>({});
  const [replyErrors, setReplyErrors] = useState<Record<string, string>>({});
  const sectionRef = useRef<HTMLElement | null>(null);
  const autoSyncedRef = useRef(false);

  const allEntries = useMemo(() => parseFeedbackLedger(), []);

  const visibleEntries = useMemo<DecodedFeedbackEntry[]>(() => {
    if (filter === 'HIGH') return allEntries.filter((e) => e.rating >= 4);
    if (filter === 'LOW') return allEntries.filter((e) => e.rating <= 3);
    return allEntries;
  }, [allEntries, filter]);

  const averageRating = useMemo(() => {
    if (visibleEntries.length === 0) return 0;
    const sum = visibleEntries.reduce((acc, item) => acc + item.rating, 0);
    return sum / visibleEntries.length;
  }, [visibleEntries]);

  const ledgerMood: FeedbackMood = useMemo(
    () => getMoodForAverageRating(averageRating),
    [averageRating]
  );

  const syncMascotToAverage = useCallback(
    (avg: number, moodToSet: FeedbackMood, count: number) => {
      const msg =
        moodToSet === 'HAPPY'
          ? `Feedback Ledger average is ${avg.toFixed(2)}/5 across ${count} reviews — Chipsworth is HAPPY!`
          : moodToSet === 'NEUTRAL'
          ? `Feedback Ledger average is ${avg.toFixed(2)}/5 across ${count} reviews — feeling NEUTRAL (3–4 stars).`
          : `Feedback Ledger average is ${avg.toFixed(2)}/5 across ${count} reviews — feeling SAD (under 3 stars).`;
      announceText(msg, moodToSet);
    },
    [announceText]
  );

  useEffect(() => {
    if (syncMoodOnMount && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      syncMascotToAverage(averageRating, ledgerMood, visibleEntries.length);
    }
  }, [syncMoodOnMount, averageRating, ledgerMood, visibleEntries.length, syncMascotToAverage]);

  useEffect(() => {
    if (syncMoodOnMount) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !autoSyncedRef.current) {
          autoSyncedRef.current = true;
          syncMascotToAverage(averageRating, ledgerMood, visibleEntries.length);
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [syncMoodOnMount, averageRating, ledgerMood, visibleEntries.length, syncMascotToAverage]);

  const handleFilterChange = (nextFilter: LedgerFilter) => {
    setFilter(nextFilter);
    const nextList =
      nextFilter === 'HIGH'
        ? allEntries.filter((e) => e.rating >= 4)
        : nextFilter === 'LOW'
        ? allEntries.filter((e) => e.rating <= 3)
        : allEntries;
    const nextAvg =
      nextList.length > 0
        ? nextList.reduce((acc, item) => acc + item.rating, 0) / nextList.length
        : 0;
    const nextMood = getMoodForAverageRating(nextAvg);
    syncMascotToAverage(nextAvg, nextMood, nextList.length);
  };

  const handleToggleReply = (e: React.MouseEvent, entryId: string) => {
    e.stopPropagation();
    setOpenReplyId((prev) => (prev === entryId ? null : entryId));
    setReplyErrors((prev) => ({ ...prev, [entryId]: '' }));
  };

  const handleReplySubmit = (e: React.FormEvent, entry: DecodedFeedbackEntry) => {
    e.preventDefault();
    e.stopPropagation();
    const draft = (replyDrafts[entry.id] || '').trim();
    if (!draft) {
      const roast = 'An empty reply? Even a toaster leaves a crumb. Type a few words first!';
      setReplyErrors((prev) => ({ ...prev, [entry.id]: roast }));
      announceText(roast, 'SMUG', true);
      return;
    }
    if (draft.length < 2) {
      const roast = 'One character is a sneeze, not a review reply. Write at least 2 characters!';
      setReplyErrors((prev) => ({ ...prev, [entry.id]: roast }));
      announceText(roast, 'SMUG', true);
      return;
    }
    if (draft.length > 280) {
      const roast = 'Easy, novelist! Keep review replies under 280 characters.';
      setReplyErrors((prev) => ({ ...prev, [entry.id]: roast }));
      announceText(roast, 'SMUG', true);
      return;
    }

    const authorName =
      profile?.name ||
      user?.displayName ||
      (guestNames[entry.id] || '').trim() ||
      'Festival Guest';

    const newReply: FeedbackReply = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      entryId: entry.id,
      authorName,
      authorUid: user?.uid,
      text: draft,
      createdAtIST: formatUnixSecondsIST(Math.floor(Date.now() / 1000)),
    };

    const nextMap: Record<string, FeedbackReply[]> = {
      ...repliesByEntry,
      [entry.id]: [...(repliesByEntry[entry.id] || []), newReply],
    };
    setRepliesByEntry(nextMap);
    saveFeedbackReplies(nextMap);
    setReplyDrafts((prev) => ({ ...prev, [entry.id]: '' }));
    setReplyErrors((prev) => ({ ...prev, [entry.id]: '' }));
    setOpenReplyId(null);
    announceText(`Nice reply to ${entry.authorLabel}! The ledger keeps getting livelier.`, 'HAPPY');
    showToast(`Reply posted to ${entry.authorLabel}'s review.`, 'success');
  };

  const handleDeleteReply = (e: React.MouseEvent, entryId: string, replyId: string) => {
    e.stopPropagation();
    const current = repliesByEntry[entryId] || [];
    const nextMap: Record<string, FeedbackReply[]> = {
      ...repliesByEntry,
      [entryId]: current.filter((item) => item.id !== replyId),
    };
    setRepliesByEntry(nextMap);
    saveFeedbackReplies(nextMap);
    showToast('Reply removed.', 'success');
  };

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    visibleEntries.forEach((e) => {
      counts[e.rating] = (counts[e.rating] || 0) + 1;
    });
    return counts;
  }, [visibleEntries]);

  const avgBarPercent = Math.max(0, Math.min(100, (averageRating / 5) * 100));

  const moodLabelDescription =
    ledgerMood === 'HAPPY'
      ? 'Happy (4.0 or higher)'
      : ledgerMood === 'NEUTRAL'
      ? 'Neutral (3.0 to 3.99)'
      : 'Sad (under 3.0)';

  return (
    <section ref={sectionRef} className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
            The Feedback Ledger
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Decoded festival archive sorted newest first in IST. Reply to any review or open the reviewer&apos;s profile.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#0B0B0D] p-1 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => handleFilterChange('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'ALL'
                  ? 'bg-[#F5C451] text-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              All Reviews ({allEntries.length})
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('HIGH')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'HIGH'
                  ? 'bg-[#F5C451] text-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              IV–V Stars
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('LOW')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'LOW'
                  ? 'bg-[#F5C451] text-black'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              II–III Stars
            </button>
          </div>

          <button
            type="button"
            onClick={() => syncMascotToAverage(averageRating, ledgerMood, visibleEntries.length)}
            className="px-4 py-2 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/10 text-xs font-semibold text-[#F5C451] hover:bg-[#F5C451]/20 transition-colors whitespace-nowrap shrink-0"
          >
            Sync Mascot Mood
          </button>
        </div>
      </div>

      {/* Custom Average Rating & Self-Built Bar (No Chart Libraries) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs text-slate-400 mb-1">Average Archive Rating</div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-4xl font-bold text-[#F5C451] tabular-nums">
                {averageRating.toFixed(2)}
              </span>
              <span className="font-mono text-sm text-slate-500 tabular-nums">/ 5.00</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <StarRow rating={averageRating} />
              <span className="text-xs text-slate-400 tabular-nums">
                {visibleEntries.length} decoded entries
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Chipsworth Ledger Mood</span>
              <span
                className={`font-mono font-bold ${
                  ledgerMood === 'HAPPY'
                    ? 'text-emerald-400'
                    : ledgerMood === 'NEUTRAL'
                    ? 'text-yellow-300'
                    : 'text-red-400'
                }`}
              >
                {ledgerMood} · {moodLabelDescription}
              </span>
            </div>

            {/* Self-built Rating Scale Bar with Mood Thresholds */}
            <div className="relative h-4 rounded-full bg-black border border-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  ledgerMood === 'HAPPY'
                    ? 'bg-gradient-to-r from-emerald-400 to-[#F5C451]'
                    : ledgerMood === 'NEUTRAL'
                    ? 'bg-gradient-to-r from-yellow-400 to-[#F5C451]'
                    : 'bg-gradient-to-r from-red-500 to-amber-500'
                }`}
                style={{ width: `${avgBarPercent}%` }}
              />
              <span
                className="absolute top-0 bottom-0 w-px bg-white/35"
                style={{ left: '60%' }}
                title="3.0 Neutral Threshold"
              />
              <span
                className="absolute top-0 bottom-0 w-px bg-white/35"
                style={{ left: '80%' }}
                title="4.0 Happy Threshold"
              />
            </div>

            <div className="flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
              <span>0.0 Sad</span>
              <span>3.0 Neutral</span>
              <span>4.0 Happy</span>
              <span>5.0</span>
            </div>
          </div>
        </div>

        {/* Self-Built Star Breakdown Bars */}
        <div className="lg:col-span-7 rounded-2xl bg-[#0B0B0D] border border-white/10 p-6 flex flex-col justify-center space-y-3">
          <div className="text-xs text-slate-400 mb-1">Rating Distribution</div>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = starCounts[stars] || 0;
            const pct = visibleEntries.length > 0 ? (count / visibleEntries.length) * 100 : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-mono text-slate-300 tabular-nums shrink-0">
                  {stars} ★
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-black border border-white/10 overflow-hidden">
                  <div
                    className="h-full bg-[#F5C451] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-slate-400 tabular-nums shrink-0">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Decoded Feedback Cards (Newest First) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleEntries.map((entry) => {
          const entryReplies = repliesByEntry[entry.id] || [];
          const isReplying = openReplyId === entry.id;
          const replyError = replyErrors[entry.id];

          return (
            <article
              key={entry.id}
              onClick={() => announceText(entry.mascotReaction, ledgerMood)}
              className="rounded-2xl bg-[#0B0B0D] border border-white/10 hover:border-[#F5C451]/45 transition-colors p-6 flex flex-col justify-between gap-4 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <Link
                    to={`/profile/${entry.reviewerId}`}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-3.5 min-w-0 group"
                  >
                    <ReviewerAvatar url={entry.photoUrl} name={entry.authorLabel} />
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-white group-hover:text-[#F5C451] transition-colors truncate">
                        {entry.authorLabel}
                      </h3>
                      <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                        <span>{entry.formattedDateIST}</span>
                        <span aria-hidden="true"> · </span>
                        <span>Rating {entry.romanRating}/V</span>
                      </div>
                    </div>
                  </Link>
                  <StarRow rating={entry.rating} />
                </div>

                <div className="space-y-1.5">
                  <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                    “{entry.comment}”
                  </p>
                  {entry.wasReversed && (
                    <p className="text-xs text-emerald-400">
                      Restored from reversed archive text
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                <div className="border-t border-white/10 pt-3 flex items-start gap-2.5 text-xs text-slate-300">
                  <MessageSquareQuote className="w-4 h-4 text-[#F5C451] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{entry.mascotReaction}</p>
                </div>

                {/* User Replies List */}
                {entryReplies.length > 0 && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="space-y-2 pt-1 cursor-default"
                  >
                    {entryReplies.map((reply) => (
                      <div
                        key={reply.id}
                        className="rounded-xl bg-black border border-white/10 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {reply.authorUid ? (
                              <Link
                                to={`/profile/${reply.authorUid}`}
                                className="font-semibold text-[#F5C451] hover:underline truncate"
                              >
                                {reply.authorName}
                              </Link>
                            ) : (
                              <span className="font-semibold text-emerald-400 truncate">
                                {reply.authorName}
                              </span>
                            )}
                            <span className="text-slate-500 tabular-nums shrink-0">
                              {reply.createdAtIST}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteReply(e, entry.id, reply.id)}
                            className="text-slate-500 hover:text-red-400 transition-colors p-0.5"
                            aria-label="Delete reply"
                            title="Delete reply"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-slate-200 leading-relaxed">{reply.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Action Row: Reply + View Profile */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 cursor-default"
                >
                  <button
                    type="button"
                    onClick={(e) => handleToggleReply(e, entry.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isReplying
                        ? 'bg-[#F5C451] text-black'
                        : 'border border-white/15 text-slate-300 hover:border-[#F5C451]/60 hover:text-[#F5C451]'
                    }`}
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" />
                    {isReplying
                      ? 'Close Reply'
                      : entryReplies.length > 0
                      ? `Reply (${entryReplies.length})`
                      : 'Reply to Review'}
                  </button>

                  <Link
                    to={`/profile/${entry.reviewerId}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                  >
                    <User className="w-3.5 h-3.5" />
                    View Profile
                  </Link>
                </div>

                {/* Inline Reply Form */}
                {isReplying && (
                  <form
                    onSubmit={(e) => handleReplySubmit(e, entry)}
                    onClick={(e) => e.stopPropagation()}
                    noValidate
                    className="rounded-xl bg-black border border-[#F5C451]/35 p-3.5 space-y-2.5 cursor-default"
                  >
                    {!user && (
                      <div>
                        <input
                          type="text"
                          value={guestNames[entry.id] || ''}
                          onChange={(e) =>
                            setGuestNames((prev) => ({ ...prev, [entry.id]: e.target.value }))
                          }
                          placeholder="Your name (optional, defaults to Festival Guest)"
                          maxLength={40}
                          className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
                        />
                      </div>
                    )}
                    <textarea
                      rows={2}
                      value={replyDrafts[entry.id] || ''}
                      onChange={(e) => {
                        setReplyDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }));
                        if (replyErrors[entry.id]) {
                          setReplyErrors((prev) => ({ ...prev, [entry.id]: '' }));
                        }
                      }}
                      placeholder={`Write a reply to ${entry.authorLabel}...`}
                      maxLength={280}
                      className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451] resize-none"
                    />
                    {replyError && (
                      <p className="text-xs text-red-400">{replyError}</p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500">
                        Replying as {profile?.name || user?.displayName || (guestNames[entry.id] || '').trim() || 'Festival Guest'}
                      </span>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#F5C451] text-black text-xs font-semibold hover:bg-amber-300 transition-colors"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Post Reply
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
