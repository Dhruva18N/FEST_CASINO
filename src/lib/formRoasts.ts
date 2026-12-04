export function roastAlias(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'An invisible player alias? Bold minimalism, zero credit. Type a name like "Lucky Ace".';
  }
  if (trimmed.length < 3) {
    return `"${trimmed}" isn’t a VIP alias, it’s a sneeze! Use at least 3 characters.`;
  }
  if (trimmed.length > 30) {
    return 'Whoa, that alias is longer than our Blackjack rules! Trim it to 30 characters or fewer.';
  }
  return null;
}

export function roastEmail(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'No email? Hard to send your VIP table pass by carrier pigeon. Try name@example.com.';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return "That's not an email, that's a cry for help. Try name@example.com.";
  }
  return null;
}

export function roastPhone(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return 'Blank phone number? How will the pit boss buzz you for a seat? Enter 10 digits like 9876543210.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length !== 10) {
    return 'That phone number looks like a Wi-Fi password. Enter 10 digits like 9876543210.';
  }
  return null;
}

export function roastNumberRange(
  raw: string,
  min: number,
  max: number,
  label = 'chip limit'
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return `An empty ${label}? Even Coin Flip needs a stake. Enter a number from ${min} to ${max}.`;
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num)) {
    return `Letters do not count as ${label} chips! Enter a real number between ${min} and ${max}.`;
  }
  if (num < min || num > max) {
    return `${num.toLocaleString()} wandered outside the velvet ropes! Pick a ${label} between ${min} and ${max}.`;
  }
  return null;
}

export function roastFutureDate(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 'Reserving a seat for "whenever"? Pick today or a future festival date.';
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const todayYmd = `${y}-${m}-${d}`;

  if (trimmed < todayYmd) {
    return 'Yesterday already cashed out! Unless you brought the Time Machine, pick today or a future date.';
  }
  return null;
}

export function roastPassword(value: string): string | null {
  if (!value) {
    return 'No password? Leaving your virtual chips on an unlocked table! Type at least 6 characters.';
  }
  if (value.length < 6) {
    return `A ${value.length}-character password? Clipboard-9000 guesses that in its sleep. Use 6 or more characters.`;
  }
  return null;
}

export function roastPasswordConfirm(password: string, confirm: string): string | null {
  if (!confirm) {
    return 'Forgot to repeat your password! Type the same password again to lock it in.';
  }
  if (password !== confirm) {
    return 'Those two passwords just had a disagreement. Make both password fields match.';
  }
  return null;
}
