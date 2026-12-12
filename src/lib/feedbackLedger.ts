export type FeedbackMood = 'HAPPY' | 'NEUTRAL' | 'SAD';

export interface ReviewerProfileInfo {
  reviewerId: string;
  handle: string;
  department: string;
  favoriteGame: string;
  badge: string;
  bio: string;
  joinedLabel: string;
}

export interface DecodedFeedbackEntry {
  id: string;
  reviewerId: string;
  romanRating: string;
  rating: number;
  timestamp: number;
  formattedDateIST: string;
  authorLabel: string;
  photoUrl: string;
  comment: string;
  wasReversed: boolean;
  mascotReaction: string;
  reviewerProfile: ReviewerProfileInfo;
}

export interface FeedbackReply {
  id: string;
  entryId: string;
  authorName: string;
  authorUid?: string;
  text: string;
  createdAtIST: string;
}

const REPLIES_STORAGE_KEY = 'fest_feedback_replies_v1';

export const RAW_FEEDBACK_LINES: string[] = [
  'III;1796235900;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW93bC8xMjA=;Used it at 2 AM. It judged me silently. Still useful.',
  'IV;1795870800;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLW1vbS8xMjA=;My mom found this site. Now she uses it more than me.',
  'V;1796262600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWJvc3MvMTIw;Found what I needed faster than my excuses.',
  'II;1795967100;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLXNwaW4vMTIw;.won sdneirf tseb era I dna rennips gnidaol ehT',
  "V;1796112600;aHR0cHM6Ly9waWNzdW0ucGhvdG9zL3NlZWQvc25zLWVuZW15LzEyMA==;Recommended it to my enemies. Now they're productive.",
];

const ROMAN_VALUES: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
};

export function decodeRomanNumeral(roman: string): number {
  const clean = roman.trim().toUpperCase();
  let total = 0;
  for (let i = 0; i < clean.length; i += 1) {
    const current = ROMAN_VALUES[clean[i]] || 0;
    const next = ROMAN_VALUES[clean[i + 1]] || 0;
    if (current < next) {
      total -= current;
    } else {
      total += current;
    }
  }
  return Math.max(1, Math.min(5, total));
}

export function decodeBase64Url(encoded: string): string {
  try {
    return atob(encoded.trim());
  } catch {
    return '';
  }
}

export function formatUnixSecondsIST(unixSeconds: number): string {
  const date = new Date(unixSeconds * 1000);
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function fixReversedComment(rawComment: string): { comment: string; wasReversed: boolean } {
  const trimmed = rawComment.trim();
  const startsWithPunctuation = /^[.!?]/.test(trimmed);
  const hasReversedTokens = /\b(ehT|dna|won|era)\b/.test(trimmed);
  if (startsWithPunctuation || hasReversedTokens) {
    return {
      comment: [...trimmed].reverse().join(''),
      wasReversed: true,
    };
  }
  return { comment: trimmed, wasReversed: false };
}

function extractSlugFromUrl(photoUrl: string, index: number): string {
  const match = photoUrl.match(/\/seed\/sns-([^/]+)\//i);
  if (match && match[1]) {
    return match[1].toLowerCase().replace(/[^a-z0-9_-]/g, '');
  }
  return `guest-${index + 1}`;
}

function extractAuthorFromUrl(photoUrl: string, index: number): string {
  const match = photoUrl.match(/\/seed\/sns-([^/]+)\//i);
  if (match && match[1]) {
    const label = match[1].replace(/[-_]+/g, ' ');
    return `Player ${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  }
  return `Festival Guest ${index + 1}`;
}

const REVIEWER_META_BY_SLUG: Record<string, Omit<ReviewerProfileInfo, 'reviewerId'>> = {
  owl: {
    handle: '@night_owl',
    department: 'Computer Science',
    favoriteGame: 'Blackjack 21',
    badge: '2 AM Grinder',
    bio: 'Shows up after midnight when the blackjack dealer gets spicy. Never misses a split.',
    joinedLabel: 'Fest Night Archive · Early Regular',
  },
  mom: {
    handle: '@casino_mom',
    department: 'Alumni & Guests',
    favoriteGame: 'Roulette Wheel',
    badge: 'VIP Table Legend',
    bio: 'Came to check the college fest demo once and accidentally topped the roulette streak board.',
    joinedLabel: 'Fest Night Archive · VIP Guest',
  },
  boss: {
    handle: '@speedrun_boss',
    department: 'Management',
    favoriteGame: 'Coin Flip',
    badge: 'Zero Excuses',
    bio: 'All business, zero hesitation. Bets big on heads and finishes rounds before the timer blinks.',
    joinedLabel: 'Fest Night Archive · High Roller',
  },
  spin: {
    handle: '@spinner_pal',
    department: 'Electronics',
    favoriteGame: 'Roulette Wheel',
    badge: 'Spinner Survivor',
    bio: 'Survived a backwards comment encoding bug and now refuses to leave the festival floor.',
    joinedLabel: 'Fest Night Archive · OG Tester',
  },
  enemy: {
    handle: '@productive_rival',
    department: 'Mechanical',
    favoriteGame: 'Dice Roll',
    badge: 'Converted Ally',
    bio: 'Walked in as a skeptical rival and walked out rolling high-precision festival sixes.',
    joinedLabel: 'Fest Night Archive · Rival Alumni',
  },
};

function buildReviewerProfile(slug: string, authorLabel: string): ReviewerProfileInfo {
  const reviewerId = `reviewer-${slug}`;
  const meta = REVIEWER_META_BY_SLUG[slug];
  if (meta) {
    return { reviewerId, ...meta };
  }
  return {
    reviewerId,
    handle: `@${slug}`,
    department: 'Festival Floor',
    favoriteGame: 'Blackjack 21',
    badge: 'Verified Reviewer',
    bio: `${authorLabel} left verified festival floor feedback in the decoded archive.`,
    joinedLabel: 'Fest Night Archive',
  };
}

function getMascotReactionForReview(comment: string, rating: number): string {
  const lower = comment.toLowerCase();
  if (lower.includes('2 am') || lower.includes('judged')) {
    return 'Chipsworth: "Hey, 2 AM is prime Blackjack hours—and my monocle only judges bad splits!"';
  }
  if (lower.includes('mom')) {
    return 'Chipsworth: "Tell your mom the VIP Roulette table is saved for her. High-roller energy!"';
  }
  if (lower.includes('excuses')) {
    return 'Chipsworth: "Zero excuses, pure speed! Five stars straight into the gold vault."';
  }
  if (lower.includes('loading spinner')) {
    return 'Chipsworth: "Two stars AND backwards?! Wait until you try our instant Coin Flip—no spinning limbo!"';
  }
  if (lower.includes('enemies')) {
    return 'Chipsworth: "Turning rivals into productive leaderboard grinders? That is 4D festival chess."';
  }
  if (rating >= 4) {
    return 'Chipsworth: "Solid gold praise! My 3D rim is gleaming."';
  }
  if (rating === 3) {
    return 'Chipsworth: "Fair enough—we will polish those virtual chips even brighter!"';
  }
  return 'Chipsworth: "Ouch, tough crowd! Taking notes on my clipboard."';
}

export function getMoodForAverageRating(averageRating: number): FeedbackMood {
  if (averageRating >= 4) return 'HAPPY';
  if (averageRating >= 3) return 'NEUTRAL';
  return 'SAD';
}

export function parseFeedbackLedger(lines: string[] = RAW_FEEDBACK_LINES): DecodedFeedbackEntry[] {
  return lines
    .map((line, index) => {
      const [romanPart = 'III', tsPart = '0', photoB64 = '', ...commentParts] = line.split(';');
      const rawComment = commentParts.join(';');
      const rating = decodeRomanNumeral(romanPart);
      const timestamp = Number.parseInt(tsPart.trim(), 10) || 0;
      const photoUrl = decodeBase64Url(photoB64);
      const { comment, wasReversed } = fixReversedComment(rawComment);
      const formattedDateIST = formatUnixSecondsIST(timestamp);
      const authorLabel = extractAuthorFromUrl(photoUrl, index);
      const slug = extractSlugFromUrl(photoUrl, index);
      const reviewerProfile = buildReviewerProfile(slug, authorLabel);
      const mascotReaction = getMascotReactionForReview(comment, rating);

      return {
        id: `${timestamp}-${index}`,
        reviewerId: reviewerProfile.reviewerId,
        romanRating: romanPart.trim().toUpperCase(),
        rating,
        timestamp,
        formattedDateIST,
        authorLabel,
        photoUrl,
        comment,
        wasReversed,
        mascotReaction,
        reviewerProfile,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function getReviewerById(reviewerId: string): DecodedFeedbackEntry | null {
  const entries = parseFeedbackLedger();
  return entries.find((entry) => entry.reviewerId === reviewerId || entry.id === reviewerId) || null;
}

export function loadFeedbackReplies(): Record<string, FeedbackReply[]> {
  try {
    const raw = localStorage.getItem(REPLIES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, FeedbackReply[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveFeedbackReplies(repliesByEntry: Record<string, FeedbackReply[]>): void {
  try {
    localStorage.setItem(REPLIES_STORAGE_KEY, JSON.stringify(repliesByEntry));
  } catch {
    // ignore storage quota errors
  }
}
