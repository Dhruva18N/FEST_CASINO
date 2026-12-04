import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquareQuote, Star } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import {
  DecodedFeedbackEntry,
  FeedbackMood,
  getMoodForAverageRating,
  parseFeedbackLedger,
} from '../lib/feedbackLedger';

type LedgerFilter = 'ALL' | 'HIGH' | 'LOW';

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="inline-flex items-center gap-1" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const fillFraction = Math.max(0, Math.min(1, rating - (starIndex - 1)));
        return (
          <span key={starIndex} className="relative inline-block w-4 h-4">
            <Star className="w-4 h-4 text-slate-600" />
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
        className="w-12 h-12 rounded-full bg-[#080810] border border-[#F5C451]/40 flex items-center justify-center font-display text-sm font-bold text-[#F5C451] shrink-0"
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
      className="w-12 h-12 rounded-full object-cover border border-[#F5C451]/40 bg-[#080810] shrink-0"
    />
  );
}

export function FeedbackLedgerSection({ syncMoodOnMount = false }: { syncMoodOnMount?: boolean }) {
  const { announceText } = useMascot();
  const [filter, setFilter] = useState<LedgerFilter>('ALL');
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
            Decoded festival archive sorted newest first in IST. Chipsworth reacts to every review and matches the average mood.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#151020] p-1 rounded-lg border border-white/10">
            <button
              type="button"
              onClick={() => handleFilterChange('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'ALL'
                  ? 'bg-[#F5C451] text-[#080810]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              All Reviews ({allEntries.length})
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('HIGH')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'HIGH'
                  ? 'bg-[#F5C451] text-[#080810]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              IV–V Stars
            </button>
            <button
              type="button"
              onClick={() => handleFilterChange('LOW')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === 'LOW'
                  ? 'bg-[#F5C451] text-[#080810]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              II–III Stars
            </button>
          </div>

          <button
            type="button"
            onClick={() => syncMascotToAverage(averageRating, ledgerMood, visibleEntries.length)}
            className="px-4 py-2 rounded-lg border border-[#F5C451]/40 text-xs font-semibold text-[#F5C451] hover:bg-[#F5C451]/10 transition-colors whitespace-nowrap shrink-0"
          >
            Sync Mascot Mood
          </button>
        </div>
      </div>

      {/* Custom Average Rating & Self-Built Bar (No Chart Libraries) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl bg-[#151020] border border-white/10 p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="text-xs text-slate-400 mb-1">Average Archive Rating</div>
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-4xl font-bold text-white tabular-nums">
                {averageRating.toFixed(2)}
              </span>
              <span className="font-mono text-sm text-slate-400 tabular-nums">/ 5.00</span>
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
                    ? 'text-[#F5C451]'
                    : ledgerMood === 'NEUTRAL'
                    ? 'text-slate-200'
                    : 'text-sky-300'
                }`}
              >
                {ledgerMood} · {moodLabelDescription}
              </span>
            </div>

            {/* Self-built Rating Scale Bar with Mood Thresholds */}
            <div className="relative h-4 rounded-full bg-[#080810] border border-white/10 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  ledgerMood === 'HAPPY'
                    ? 'bg-gradient-to-r from-amber-500 to-[#F5C451]'
                    : ledgerMood === 'NEUTRAL'
                    ? 'bg-gradient-to-r from-slate-400 to-amber-200'
                    : 'bg-gradient-to-r from-sky-600 to-indigo-400'
                }`}
                style={{ width: `${avgBarPercent}%` }}
              />
              {/* 3.0 and 4.0 threshold tick markers */}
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
        <div className="lg:col-span-7 rounded-2xl bg-[#151020] border border-white/10 p-6 flex flex-col justify-center space-y-3">
          <div className="text-xs text-slate-400 mb-1">Rating Distribution</div>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = starCounts[stars] || 0;
            const pct = visibleEntries.length > 0 ? (count / visibleEntries.length) * 100 : 0;
            return (
              <div key={stars} className="flex items-center gap-3 text-xs">
                <span className="w-12 font-mono text-slate-300 tabular-nums shrink-0">
                  {stars} ★
                </span>
                <div className="flex-1 h-2.5 rounded-full bg-[#080810] border border-white/10 overflow-hidden">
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
        {visibleEntries.map((entry) => (
          <article
            key={entry.id}
            onClick={() => announceText(entry.mascotReaction, ledgerMood)}
            className="rounded-2xl bg-[#151020] border border-white/10 hover:border-[#F5C451]/45 transition-colors p-6 flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <ReviewerAvatar url={entry.photoUrl} name={entry.authorLabel} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {entry.authorLabel}
                    </h3>
                    <div className="text-xs text-slate-400 tabular-nums mt-0.5">
                      <span>{entry.formattedDateIST}</span>
                      <span aria-hidden="true"> · </span>
                      <span>Rating {entry.romanRating}/V</span>
                    </div>
                  </div>
                </div>
                <StarRow rating={entry.rating} />
              </div>

              <div className="space-y-1.5">
                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  “{entry.comment}”
                </p>
                {entry.wasReversed && (
                  <p className="text-xs text-purple-300">
                    Restored from reversed archive text
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-white/10 pt-3 flex items-start gap-2.5 text-xs text-slate-300">
              <MessageSquareQuote className="w-4 h-4 text-[#F5C451] shrink-0 mt-0.5" />
              <p className="leading-relaxed">{entry.mascotReaction}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
