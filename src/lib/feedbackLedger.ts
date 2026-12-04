export type FeedbackMood = 'HAPPY' | 'NEUTRAL' | 'SAD';

export interface DecodedFeedbackEntry {
  id: string;
  romanRating: string;
  rating: number;
  timestamp: number;
  formattedDateIST: string;
  authorLabel: string;
  photoUrl: string;
  comment: string;
  wasReversed: boolean;
  mascotReaction: string;
}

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
  // Detect backward sentence: leading terminal punctuation or reversed common words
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

function extractAuthorFromUrl(photoUrl: string, index: number): string {
  const match = photoUrl.match(/\/seed\/sns-([^/]+)\//i);
  if (match && match[1]) {
    const label = match[1].replace(/[-_]+/g, ' ');
    return `Player ${label.charAt(0).toUpperCase()}${label.slice(1)}`;
  }
  return `Festival Guest ${index + 1}`;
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
      const mascotReaction = getMascotReactionForReview(comment, rating);

      return {
        id: `${timestamp}-${index}`,
        romanRating: romanPart.trim().toUpperCase(),
        rating,
        timestamp,
        formattedDateIST,
        authorLabel,
        photoUrl,
        comment,
        wasReversed,
        mascotReaction,
      };
    })
    .sort((a, b) => b.timestamp - a.timestamp);
}
