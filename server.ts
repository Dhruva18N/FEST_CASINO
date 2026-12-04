import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase client config (only projectId is needed to verify ID tokens via verifyIdToken)
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
if (fs.existsSync(firebaseConfigPath)) {
  try {
    const raw = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  } catch {
    // ignore malformed config
  }
}

if (!getApps().length && firebaseProjectId) {
  initializeApp({ projectId: firebaseProjectId });
}

// Server-side HMAC secret for signing verified game receipts
const SERVER_HMAC_SECRET = process.env.CASINO_HMAC_SECRET || crypto.randomBytes(32).toString('hex');
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || 'dhruvanaik180607@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

interface AuthedRequest extends Request {
  user?: DecodedIdToken;
}

// Rate limiter: sliding window per UID (max 40 requests per 10 seconds)
const rateBuckets = new Map<string, number[]>();
function rateLimit(req: AuthedRequest, res: Response, next: NextFunction) {
  const key = req.user?.uid || req.ip || 'anon';
  const now = Date.now();
  const windowMs = 10_000;
  const maxRequests = 40;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    res.status(429).json({ error: 'Too many requests. Please wait a moment before betting again.' });
    return;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  next();
}

// Idempotency store (UID + idempotencyKey -> cached response)
interface CachedResponse {
  status: number;
  body: unknown;
  expiresAt: number;
}
const idempotencyStore = new Map<string, CachedResponse>();

function getCachedIdempotency(uid: string, key: unknown): CachedResponse | null {
  if (typeof key !== 'string' || key.length < 8 || key.length > 128) return null;
  const entry = idempotencyStore.get(`${uid}:${key}`);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    idempotencyStore.delete(`${uid}:${key}`);
    return null;
  }
  return entry;
}

function setCachedIdempotency(uid: string, key: unknown, status: number, body: unknown) {
  if (typeof key !== 'string' || key.length < 8 || key.length > 128) return;
  idempotencyStore.set(`${uid}:${key}`, {
    status,
    body,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
  if (idempotencyStore.size > 5000) {
    const firstKey = idempotencyStore.keys().next().value;
    if (firstKey) idempotencyStore.delete(firstKey);
  }
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing or invalid authorization token.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Empty authorization token.' });
    return;
  }
  try {
    if (!getApps().length) {
      res.status(503).json({ error: 'Authentication service is not configured.' });
      return;
    }
    const decoded = await getAuth().verifyIdToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

function signReceipt(payload: Record<string, unknown>): string {
  return crypto
    .createHmac('sha256', SERVER_HMAC_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex')
    .slice(0, 64);
}

function validateBetAmount(rawBet: unknown, playerBalance: unknown): { ok: true; bet: number } | { ok: false; error: string } {
  if (typeof rawBet !== 'number' || !Number.isInteger(rawBet)) {
    return { ok: false, error: 'Bet amount must be a whole number.' };
  }
  if (rawBet < 10 || rawBet > 500) {
    return { ok: false, error: 'Bet amount must be between 10 and 500 chips.' };
  }
  if (typeof playerBalance === 'number' && rawBet > playerBalance) {
    return { ok: false, error: 'Insufficient virtual chip balance for this bet.' };
  }
  return { ok: true, bet: rawBet };
}

function generateUniqueId(prefix: string): string {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
}

// =========================================================
// Blackjack Engine (Server-Authoritative Deck & State)
// =========================================================
type Suit = 'S' | 'H' | 'D' | 'C';
type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
interface Card {
  rank: Rank;
  suit: Suit;
}

interface BlackjackSession {
  sessionId: string;
  uid: string;
  betAmount: number;
  deck: Card[];
  playerHand: Card[];
  dealerHand: Card[];
  status: 'ACTIVE' | 'COMPLETED';
  outcome?: 'WIN' | 'LOSS' | 'PUSH' | 'BLACKJACK';
  payout?: number;
  profit?: number;
  gameId?: string;
  betTxId?: string;
  payoutTxId?: string;
  serverSignature?: string;
  createdAt: number;
}

const blackjackSessions = new Map<string, BlackjackSession>();

function createShuffledDeck(): Card[] {
  const suits: Suit[] = ['S', 'H', 'D', 'C'];
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ rank, suit });
    }
  }
  // Cryptographically secure Fisher-Yates shuffle
  for (let i = deck.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function evaluateHand(cards: Card[]): { total: number; isSoft: boolean; isBlackjack: boolean; isBust: boolean } {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.rank === 'A') {
      aces += 1;
      total += 11;
    } else if (c.rank === 'K' || c.rank === 'Q' || c.rank === 'J') {
      total += 10;
    } else {
      total += Number(c.rank);
    }
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return {
    total,
    isSoft: aces > 0,
    isBlackjack: cards.length === 2 && total === 21,
    isBust: total > 21,
  };
}

function formatHandSummary(cards: Card[]): string {
  return cards.map((c) => `${c.rank}${c.suit}`).join(' ');
}

function finalizeBlackjackSession(session: BlackjackSession, outcome: 'WIN' | 'LOSS' | 'PUSH' | 'BLACKJACK') {
  const bet = session.betAmount;
  let payout = 0;
  if (outcome === 'BLACKJACK') {
    payout = bet + Math.floor(bet * 1.5); // 3:2 profit + stake returned
  } else if (outcome === 'WIN') {
    payout = bet * 2; // 1:1 profit + stake returned
  } else if (outcome === 'PUSH') {
    payout = bet; // Refund stake
  }
  const profit = payout - bet;
  const gameId = generateUniqueId('bj');
  const betTxId = generateUniqueId('tx_bet');
  const payoutTxId = payout > 0 ? generateUniqueId('tx_win') : '';
  const summary = `Player ${evaluateHand(session.playerHand).total} (${formatHandSummary(session.playerHand)}) vs Dealer ${evaluateHand(session.dealerHand).total} (${formatHandSummary(session.dealerHand)})`;
  const serverSignature = signReceipt({
    uid: session.uid,
    gameId,
    gameType: 'BLACKJACK',
    betAmount: bet,
    outcome,
    payout,
    profit,
  });

  session.status = 'COMPLETED';
  session.outcome = outcome;
  session.payout = payout;
  session.profit = profit;
  session.gameId = gameId;
  session.betTxId = betTxId;
  session.payoutTxId = payoutTxId;
  session.serverSignature = serverSignature;

  return {
    sessionId: session.sessionId,
    status: session.status,
    playerHand: session.playerHand,
    playerTotal: evaluateHand(session.playerHand).total,
    dealerHand: session.dealerHand,
    dealerTotal: evaluateHand(session.dealerHand).total,
    betAmount: bet,
    outcome,
    payout,
    profit,
    gameId,
    betTxId,
    payoutTxId,
    summary,
    serverSignature,
  };
}

// =========================================================
// Roulette Helpers
// =========================================================
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

function getRouletteColor(n: number): 'GREEN' | 'RED' | 'BLACK' {
  if (n === 0) return 'GREEN';
  return RED_NUMBERS.has(n) ? 'RED' : 'BLACK';
}

// =========================================================
// Express App Setup
// =========================================================
async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', projectConfigured: Boolean(firebaseProjectId) });
  });

  // Verify admin authorization on the server
  app.get('/api/admin/verify', requireAuth, (req: AuthedRequest, res) => {
    const email = (req.user?.email || '').toLowerCase();
    const isVerified = Boolean(req.user?.email_verified);
    const isAdmin = isVerified && ADMIN_EMAILS.has(email);
    res.json({
      uid: req.user?.uid,
      email,
      isAdmin,
    });
  });

  // BLACKJACK: Start Round
  app.post('/api/games/blackjack/start', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { betAmount, balance, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    const betCheck = validateBetAmount(betAmount, balance);
    if (!betCheck.ok) {
      res.status(400).json({ error: betCheck.error });
      return;
    }

    const deck = createShuffledDeck();
    const playerHand = [deck.pop()!, deck.pop()!];
    const dealerHand = [deck.pop()!, deck.pop()!];
    const sessionId = generateUniqueId('bjs');

    const session: BlackjackSession = {
      sessionId,
      uid,
      betAmount: betCheck.bet,
      deck,
      playerHand,
      dealerHand,
      status: 'ACTIVE',
      createdAt: Date.now(),
    };
    blackjackSessions.set(sessionId, session);

    // Clean old sessions > 30 mins
    if (blackjackSessions.size > 2000) {
      const cutoff = Date.now() - 30 * 60 * 1000;
      for (const [id, s] of blackjackSessions) {
        if (s.createdAt < cutoff) blackjackSessions.delete(id);
      }
    }

    const playerEval = evaluateHand(playerHand);
    const dealerEval = evaluateHand(dealerHand);

    if (playerEval.isBlackjack || dealerEval.isBlackjack) {
      let outcome: 'BLACKJACK' | 'LOSS' | 'PUSH';
      if (playerEval.isBlackjack && dealerEval.isBlackjack) outcome = 'PUSH';
      else if (playerEval.isBlackjack) outcome = 'BLACKJACK';
      else outcome = 'LOSS';

      const result = finalizeBlackjackSession(session, outcome);
      setCachedIdempotency(uid, idempotencyKey, 200, result);
      res.json(result);
      return;
    }

    const activePayload = {
      sessionId,
      status: 'ACTIVE',
      playerHand,
      playerTotal: playerEval.total,
      dealerVisibleCard: dealerHand[0],
      dealerHiddenCount: 1,
      betAmount: betCheck.bet,
    };
    setCachedIdempotency(uid, idempotencyKey, 200, activePayload);
    res.json(activePayload);
  });

  // BLACKJACK: Hit
  app.post('/api/games/blackjack/hit', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { sessionId, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    if (typeof sessionId !== 'string') {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    const session = blackjackSessions.get(sessionId);
    if (!session || session.uid !== uid) {
      res.status(404).json({ error: 'Blackjack session not found.' });
      return;
    }
    if (session.status !== 'ACTIVE') {
      res.status(409).json({ error: 'This Blackjack hand has already finished.' });
      return;
    }

    const nextCard = session.deck.pop();
    if (!nextCard) {
      res.status(500).json({ error: 'Deck exhausted.' });
      return;
    }
    session.playerHand.push(nextCard);
    const playerEval = evaluateHand(session.playerHand);

    if (playerEval.isBust) {
      const result = finalizeBlackjackSession(session, 'LOSS');
      setCachedIdempotency(uid, idempotencyKey, 200, result);
      res.json(result);
      return;
    }

    if (playerEval.total === 21) {
      // Auto-stand on 21
      while (evaluateHand(session.dealerHand).total < 17 && session.deck.length > 0) {
        session.dealerHand.push(session.deck.pop()!);
      }
      const dealerTotal = evaluateHand(session.dealerHand).total;
      const outcome: 'WIN' | 'LOSS' | 'PUSH' =
        dealerTotal > 21 || playerEval.total > dealerTotal
          ? 'WIN'
          : dealerTotal === playerEval.total
          ? 'PUSH'
          : 'LOSS';
      const result = finalizeBlackjackSession(session, outcome);
      setCachedIdempotency(uid, idempotencyKey, 200, result);
      res.json(result);
      return;
    }

    const activePayload = {
      sessionId,
      status: 'ACTIVE',
      playerHand: session.playerHand,
      playerTotal: playerEval.total,
      dealerVisibleCard: session.dealerHand[0],
      dealerHiddenCount: 1,
      betAmount: session.betAmount,
    };
    setCachedIdempotency(uid, idempotencyKey, 200, activePayload);
    res.json(activePayload);
  });

  // BLACKJACK: Stand
  app.post('/api/games/blackjack/stand', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { sessionId, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    if (typeof sessionId !== 'string') {
      res.status(400).json({ error: 'Invalid session ID.' });
      return;
    }
    const session = blackjackSessions.get(sessionId);
    if (!session || session.uid !== uid) {
      res.status(404).json({ error: 'Blackjack session not found.' });
      return;
    }
    if (session.status !== 'ACTIVE') {
      res.status(409).json({ error: 'This Blackjack hand has already finished.' });
      return;
    }

    while (evaluateHand(session.dealerHand).total < 17 && session.deck.length > 0) {
      session.dealerHand.push(session.deck.pop()!);
    }

    const playerTotal = evaluateHand(session.playerHand).total;
    const dealerTotal = evaluateHand(session.dealerHand).total;

    let outcome: 'WIN' | 'LOSS' | 'PUSH';
    if (dealerTotal > 21 || playerTotal > dealerTotal) {
      outcome = 'WIN';
    } else if (playerTotal === dealerTotal) {
      outcome = 'PUSH';
    } else {
      outcome = 'LOSS';
    }

    const result = finalizeBlackjackSession(session, outcome);
    setCachedIdempotency(uid, idempotencyKey, 200, result);
    res.json(result);
  });

  // ROULETTE: Spin
  app.post('/api/games/roulette/spin', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { betAmount, balance, betType, betNumber, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    const betCheck = validateBetAmount(betAmount, balance);
    if (!betCheck.ok) {
      res.status(400).json({ error: betCheck.error });
      return;
    }

    const validTypes = ['RED', 'BLACK', 'ODD', 'EVEN', 'NUMBER'];
    if (typeof betType !== 'string' || !validTypes.includes(betType)) {
      res.status(400).json({ error: 'Invalid roulette bet type.' });
      return;
    }

    let chosenNumber: number | null = null;
    if (betType === 'NUMBER') {
      if (typeof betNumber !== 'number' || !Number.isInteger(betNumber) || betNumber < 0 || betNumber > 36) {
        res.status(400).json({ error: 'Exact number bet must be an integer between 0 and 36.' });
        return;
      }
      chosenNumber = betNumber;
    }

    const winningNumber = crypto.randomInt(0, 37);
    const winningColor = getRouletteColor(winningNumber);

    let isWin = false;
    let multiplier = 0;

    if (betType === 'NUMBER') {
      isWin = winningNumber === chosenNumber;
      multiplier = 36; // 35:1 profit + 1x stake
    } else if (betType === 'RED') {
      isWin = winningColor === 'RED';
      multiplier = 2;
    } else if (betType === 'BLACK') {
      isWin = winningColor === 'BLACK';
      multiplier = 2;
    } else if (betType === 'ODD') {
      isWin = winningNumber !== 0 && winningNumber % 2 === 1;
      multiplier = 2;
    } else if (betType === 'EVEN') {
      isWin = winningNumber !== 0 && winningNumber % 2 === 0;
      multiplier = 2;
    }

    const bet = betCheck.bet;
    const payout = isWin ? bet * multiplier : 0;
    const profit = payout - bet;
    const outcome = isWin ? 'WIN' : 'LOSS';
    const gameId = generateUniqueId('rl');
    const betTxId = generateUniqueId('tx_bet');
    const payoutTxId = payout > 0 ? generateUniqueId('tx_win') : '';
    const betDesc = betType === 'NUMBER' ? `#${chosenNumber}` : betType;
    const summary = `Bet ${betDesc} -> Landed ${winningNumber} (${winningColor})`;
    const serverSignature = signReceipt({
      uid,
      gameId,
      gameType: 'ROULETTE',
      betAmount: bet,
      outcome,
      payout,
      profit,
    });

    const payload = {
      gameId,
      betTxId,
      payoutTxId,
      winningNumber,
      winningColor,
      betType,
      betNumber: chosenNumber,
      betAmount: bet,
      outcome,
      payout,
      profit,
      summary,
      serverSignature,
    };
    setCachedIdempotency(uid, idempotencyKey, 200, payload);
    res.json(payload);
  });

  // DICE ROLL: Roll
  app.post('/api/games/dice/roll', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { betAmount, balance, targetNumber, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    const betCheck = validateBetAmount(betAmount, balance);
    if (!betCheck.ok) {
      res.status(400).json({ error: betCheck.error });
      return;
    }

    if (typeof targetNumber !== 'number' || !Number.isInteger(targetNumber) || targetNumber < 2 || targetNumber > 6) {
      res.status(400).json({ error: 'Target number must be between 2 and 6.' });
      return;
    }

    const rolled = crypto.randomInt(1, 7);
    const isWin = rolled === targetNumber;
    const bet = betCheck.bet;
    const payout = isWin ? bet * 6 : 0; // 5:1 profit + stake returned
    const profit = payout - bet;
    const outcome = isWin ? 'WIN' : 'LOSS';
    const gameId = generateUniqueId('dc');
    const betTxId = generateUniqueId('tx_bet');
    const payoutTxId = payout > 0 ? generateUniqueId('tx_win') : '';
    const summary = `Target ${targetNumber} -> Rolled ${rolled}`;
    const serverSignature = signReceipt({
      uid,
      gameId,
      gameType: 'DICE',
      betAmount: bet,
      outcome,
      payout,
      profit,
    });

    const payload = {
      gameId,
      betTxId,
      payoutTxId,
      targetNumber,
      rolled,
      betAmount: bet,
      outcome,
      payout,
      profit,
      summary,
      serverSignature,
    };
    setCachedIdempotency(uid, idempotencyKey, 200, payload);
    res.json(payload);
  });

  // COIN FLIP: Flip
  app.post('/api/games/coin-flip/flip', requireAuth, rateLimit, (req: AuthedRequest, res) => {
    const uid = req.user!.uid;
    const { betAmount, balance, choice, idempotencyKey } = req.body || {};

    const cached = getCachedIdempotency(uid, idempotencyKey);
    if (cached) {
      res.status(cached.status).json(cached.body);
      return;
    }

    const betCheck = validateBetAmount(betAmount, balance);
    if (!betCheck.ok) {
      res.status(400).json({ error: betCheck.error });
      return;
    }

    if (choice !== 'HEADS' && choice !== 'TAILS') {
      res.status(400).json({ error: 'Choice must be HEADS or TAILS.' });
      return;
    }

    const result: 'HEADS' | 'TAILS' = crypto.randomInt(0, 2) === 0 ? 'HEADS' : 'TAILS';
    const isWin = result === choice;
    const bet = betCheck.bet;
    const payout = isWin ? bet * 2 : 0; // 1:1 profit + stake returned
    const profit = payout - bet;
    const outcome = isWin ? 'WIN' : 'LOSS';
    const gameId = generateUniqueId('cf');
    const betTxId = generateUniqueId('tx_bet');
    const payoutTxId = payout > 0 ? generateUniqueId('tx_win') : '';
    const summary = `Called ${choice} -> Landed ${result}`;
    const serverSignature = signReceipt({
      uid,
      gameId,
      gameType: 'COIN_FLIP',
      betAmount: bet,
      outcome,
      payout,
      profit,
    });

    const payload = {
      gameId,
      betTxId,
      payoutTxId,
      choice,
      result,
      betAmount: bet,
      outcome,
      payout,
      profit,
      summary,
      serverSignature,
    };
    setCachedIdempotency(uid, idempotencyKey, 200, payload);
    res.json(payload);
  });

  // Serve Vite in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FEST CASINO NIGHT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
