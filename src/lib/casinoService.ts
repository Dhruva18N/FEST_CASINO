import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  runTransaction,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  CasinoTable,
  GameOutcome,
  GameType,
  INITIAL_TABLES,
  STARTING_CHIPS,
  UserProfile,
} from '../types/casino';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

export function sanitizeStr(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function createIdempotencyKey(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function authedApiPost<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please log in to place bets.');
  }
  const token = await user.getIdToken();
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || 'Server request failed.');
  }
  return data as T;
}

export async function verifyAdminOnServer(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/admin/verify', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { isAdmin?: boolean };
    return Boolean(data.isAdmin);
  } catch {
    return false;
  }
}

export async function ensurePlayerProfile(
  firebaseUser: User,
  extra?: { name?: string; department?: string }
): Promise<void> {
  const uid = firebaseUser.uid;
  const userRef = doc(db, 'users', uid);
  const leaderboardRef = doc(db, 'leaderboard', uid);
  const bonusTxId = `starting_${uid}`;
  const bonusTxRef = doc(db, 'transactions', bonusTxId);

  const displayName = sanitizeStr(
    extra?.name || firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Player',
    80
  );
  const department = sanitizeStr(extra?.department || 'General', 80);
  const email = sanitizeStr(firebaseUser.email || `${uid}@fest.local`, 160);

  try {
    await runTransaction(db, async (tx) => {
      const existingUser = await tx.get(userRef);
      if (existingUser.exists()) {
        return;
      }

      const existingBonus = await tx.get(bonusTxRef);
      if (existingBonus.exists()) {
        return;
      }

      tx.set(userRef, {
        uid,
        name: displayName || 'Player',
        email,
        department,
        chips: STARTING_CHIPS,
        totalWon: 0,
        totalLost: 0,
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        role: 'player',
        status: 'active',
        createdAt: serverTimestamp(),
      });

      tx.set(leaderboardRef, {
        uid,
        name: displayName || 'Player',
        department,
        chips: STARTING_CHIPS,
        totalWon: 0,
        totalLost: 0,
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        status: 'active',
        updatedAt: serverTimestamp(),
      });

      tx.set(bonusTxRef, {
        transactionId: bonusTxId,
        playerId: uid,
        type: 'STARTING_BONUS',
        amount: STARTING_CHIPS,
        previousBalance: 0,
        newBalance: STARTING_CHIPS,
        gameId: 'STARTING_BONUS',
        note: 'One-time festival welcome chips',
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updatePlayerProfile(
  uid: string,
  name: string,
  department: string
): Promise<void> {
  const cleanName = sanitizeStr(name, 80);
  const cleanDept = sanitizeStr(department, 80);
  if (!cleanName) {
    throw new Error('Display name is required.');
  }

  const userRef = doc(db, 'users', uid);
  const leaderboardRef = doc(db, 'leaderboard', uid);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(userRef);
      if (!snap.exists()) {
        throw new Error('Player profile not found.');
      }
      tx.update(userRef, {
        name: cleanName,
        department: cleanDept || 'General',
      });
      tx.update(leaderboardRef, {
        name: cleanName,
        department: cleanDept || 'General',
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message === 'Player profile not found.') {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export interface SettlementInput {
  gameId: string;
  betTxId: string;
  payoutTxId?: string;
  gameType: GameType;
  betAmount: number;
  outcome: GameOutcome;
  payout: number;
  profit: number;
  summary: string;
  serverSignature: string;
}

export async function settleGameInFirestore(
  uid: string,
  settlement: SettlementInput
): Promise<number> {
  const userRef = doc(db, 'users', uid);
  const leaderboardRef = doc(db, 'leaderboard', uid);
  const gameRef = doc(db, 'games', settlement.gameId);
  const betTxRef = doc(db, 'transactions', settlement.betTxId);

  let updatedBalance = 0;

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        throw new Error('Player account does not exist.');
      }
      const userData = userSnap.data() as UserProfile;
      if (userData.status !== 'active') {
        throw new Error('Your account is currently suspended from playing.');
      }

      const existingBetTx = await tx.get(betTxRef);
      if (existingBetTx.exists()) {
        updatedBalance = userData.chips;
        return;
      }

      if (userData.chips < settlement.betAmount) {
        throw new Error('Insufficient virtual chip balance.');
      }

      const balanceAfterBet = userData.chips - settlement.betAmount;
      const finalBalance = balanceAfterBet + settlement.payout;
      updatedBalance = finalBalance;

      const isWin = settlement.outcome === 'WIN' || settlement.outcome === 'BLACKJACK';
      const isLoss = settlement.outcome === 'LOSS';

      const nextTotalWon =
        settlement.profit > 0 ? userData.totalWon + settlement.profit : userData.totalWon;
      const nextTotalLost =
        settlement.profit < 0 ? userData.totalLost + Math.abs(settlement.profit) : userData.totalLost;

      tx.update(userRef, {
        chips: finalBalance,
        totalWon: nextTotalWon,
        totalLost: nextTotalLost,
        gamesPlayed: userData.gamesPlayed + 1,
        wins: userData.wins + (isWin ? 1 : 0),
        losses: userData.losses + (isLoss ? 1 : 0),
      });

      tx.update(leaderboardRef, {
        chips: finalBalance,
        totalWon: nextTotalWon,
        totalLost: nextTotalLost,
        gamesPlayed: userData.gamesPlayed + 1,
        wins: userData.wins + (isWin ? 1 : 0),
        losses: userData.losses + (isLoss ? 1 : 0),
        updatedAt: serverTimestamp(),
      });

      tx.set(gameRef, {
        gameId: settlement.gameId,
        playerId: uid,
        gameType: settlement.gameType,
        betAmount: settlement.betAmount,
        outcome: settlement.outcome,
        payout: settlement.payout,
        profit: settlement.profit,
        summary: sanitizeStr(settlement.summary, 240),
        serverSignature: sanitizeStr(settlement.serverSignature, 128),
        createdAt: serverTimestamp(),
      });

      tx.set(betTxRef, {
        transactionId: settlement.betTxId,
        playerId: uid,
        type: 'BET',
        amount: -settlement.betAmount,
        previousBalance: userData.chips,
        newBalance: balanceAfterBet,
        gameId: settlement.gameId,
        note: `${settlement.gameType} wager`,
        createdAt: serverTimestamp(),
      });

      if (settlement.payout > 0 && settlement.payoutTxId) {
        const winTxRef = doc(db, 'transactions', settlement.payoutTxId);
        tx.set(winTxRef, {
          transactionId: settlement.payoutTxId,
          playerId: uid,
          type: settlement.outcome === 'PUSH' ? 'REFUND' : 'WIN',
          amount: settlement.payout,
          previousBalance: balanceAfterBet,
          newBalance: finalBalance,
          gameId: settlement.gameId,
          note:
            settlement.outcome === 'PUSH'
              ? `${settlement.gameType} push refund`
              : `${settlement.gameType} ${settlement.outcome.toLowerCase()} payout`,
          createdAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('Insufficient') ||
        error.message.includes('suspended') ||
        error.message.includes('does not exist'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `games/${settlement.gameId}`);
  }

  return updatedBalance;
}

export async function seedInitialTablesIfNeeded(): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const snap = await getDocs(collection(db, 'tables'));
    const existingIds = new Set(snap.docs.map((d) => d.id));
    for (const table of INITIAL_TABLES) {
      if (!existingIds.has(table.tableId)) {
        await setDoc(doc(db, 'tables', table.tableId), table);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'tables');
  }
}

export async function joinTableAtomic(tableId: string, profile: UserProfile): Promise<void> {
  const tableRef = doc(db, 'tables', tableId);
  const membershipId = `${tableId}_${profile.uid}`;
  const memberRef = doc(db, 'tablePlayers', membershipId);

  try {
    await runTransaction(db, async (tx) => {
      const tableSnap = await tx.get(tableRef);
      if (!tableSnap.exists()) {
        throw new Error('Table not found.');
      }
      const table = tableSnap.data() as CasinoTable;
      if (!table.enabled || table.status === 'DISABLED') {
        throw new Error('This table is currently disabled by an administrator.');
      }
      const memberSnap = await tx.get(memberRef);
      if (memberSnap.exists()) {
        throw new Error('You are already seated at this table.');
      }
      if (table.currentPlayers >= table.maxPlayers) {
        throw new Error('This table is currently full.');
      }

      const nextCount = table.currentPlayers + 1;
      const nextStatus = nextCount >= table.maxPlayers ? 'FULL' : 'ACTIVE';

      tx.set(memberRef, {
        tableId,
        playerId: profile.uid,
        playerName: sanitizeStr(profile.name, 80),
        department: sanitizeStr(profile.department || 'General', 80),
        joinedAt: serverTimestamp(),
      });

      tx.update(tableRef, {
        currentPlayers: nextCount,
        status: nextStatus,
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('full') ||
        error.message.includes('disabled') ||
        error.message.includes('already seated') ||
        error.message.includes('not found'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `tables/${tableId}`);
  }
}

export async function leaveTableAtomic(tableId: string, uid: string): Promise<void> {
  const tableRef = doc(db, 'tables', tableId);
  const membershipId = `${tableId}_${uid}`;
  const memberRef = doc(db, 'tablePlayers', membershipId);

  try {
    await runTransaction(db, async (tx) => {
      const tableSnap = await tx.get(tableRef);
      if (!tableSnap.exists()) {
        throw new Error('Table not found.');
      }
      const memberSnap = await tx.get(memberRef);
      if (!memberSnap.exists()) {
        return;
      }
      const table = tableSnap.data() as CasinoTable;
      const nextCount = Math.max(0, table.currentPlayers - 1);
      const nextStatus = !table.enabled
        ? 'DISABLED'
        : nextCount === 0
        ? 'AVAILABLE'
        : nextCount >= table.maxPlayers
        ? 'FULL'
        : 'ACTIVE';

      tx.delete(memberRef);
      tx.update(tableRef, {
        currentPlayers: nextCount,
        status: nextStatus,
      });
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('not found')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `tables/${tableId}`);
  }
}

export async function adminAdjustPlayerChips(
  adminUid: string,
  adminEmail: string,
  targetUid: string,
  delta: number,
  reason: string
): Promise<void> {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new Error('Chip adjustment must be a non-zero whole number.');
  }
  const cleanReason = sanitizeStr(reason, 200);
  if (!cleanReason) {
    throw new Error('Please provide a reason for this adjustment.');
  }

  const userRef = doc(db, 'users', targetUid);
  const leaderboardRef = doc(db, 'leaderboard', targetUid);
  const txId = createIdempotencyKey('adm_tx');
  const txRef = doc(db, 'transactions', txId);
  const logRef = doc(collection(db, 'adminLogs'));

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Target player not found.');
      const userData = userSnap.data() as UserProfile;
      const nextBalance = userData.chips + delta;
      if (nextBalance < 0) {
        throw new Error('Adjustment would result in a negative balance.');
      }

      tx.update(userRef, { chips: nextBalance });
      tx.update(leaderboardRef, {
        chips: nextBalance,
        updatedAt: serverTimestamp(),
      });

      tx.set(txRef, {
        transactionId: txId,
        playerId: targetUid,
        type: 'ADMIN_ADJUSTMENT',
        amount: delta,
        previousBalance: userData.chips,
        newBalance: nextBalance,
        gameId: 'ADMIN_ADJUSTMENT',
        note: cleanReason,
        createdAt: serverTimestamp(),
      });

      tx.set(logRef, {
        adminId: adminUid,
        adminEmail: sanitizeStr(adminEmail, 160),
        action: delta > 0 ? 'ADD_CHIPS' : 'REMOVE_CHIPS',
        targetPlayerId: targetUid,
        details: sanitizeStr(`${delta > 0 ? '+' : ''}${delta} chips — ${cleanReason}`, 300),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('negative') || error.message.includes('not found'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${targetUid}`);
  }
}

export async function adminTogglePlayerBan(
  adminUid: string,
  adminEmail: string,
  targetUid: string,
  nextStatus: 'active' | 'banned',
  reason: string
): Promise<void> {
  const cleanReason = sanitizeStr(reason, 200);
  if (!cleanReason) throw new Error('Please provide a reason for this action.');

  const userRef = doc(db, 'users', targetUid);
  const leaderboardRef = doc(db, 'leaderboard', targetUid);
  const logRef = doc(collection(db, 'adminLogs'));

  try {
    await runTransaction(db, async (tx) => {
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) throw new Error('Target player not found.');
      tx.update(userRef, { status: nextStatus });
      tx.update(leaderboardRef, { status: nextStatus, updatedAt: serverTimestamp() });
      tx.set(logRef, {
        adminId: adminUid,
        adminEmail: sanitizeStr(adminEmail, 160),
        action: nextStatus === 'banned' ? 'BAN_PLAYER' : 'UNBAN_PLAYER',
        targetPlayerId: targetUid,
        details: sanitizeStr(`${nextStatus.toUpperCase()} — ${cleanReason}`, 300),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function adminUpdateTableConfig(
  adminUid: string,
  adminEmail: string,
  tableId: string,
  updates: { enabled: boolean; maxPlayers: number },
  reason: string
): Promise<void> {
  const cleanReason = sanitizeStr(reason, 200) || 'Admin table update';
  if (!Number.isInteger(updates.maxPlayers) || updates.maxPlayers < 1 || updates.maxPlayers > 50) {
    throw new Error('Table capacity must be between 1 and 50.');
  }

  const tableRef = doc(db, 'tables', tableId);
  const logRef = doc(collection(db, 'adminLogs'));

  try {
    await runTransaction(db, async (tx) => {
      const tableSnap = await tx.get(tableRef);
      if (!tableSnap.exists()) throw new Error('Table not found.');
      const current = tableSnap.data() as CasinoTable;
      const safeCurrent = Math.min(current.currentPlayers, updates.maxPlayers);
      const nextStatus = !updates.enabled
        ? 'DISABLED'
        : safeCurrent >= updates.maxPlayers
        ? 'FULL'
        : safeCurrent > 0
        ? 'ACTIVE'
        : 'AVAILABLE';

      tx.update(tableRef, {
        enabled: updates.enabled,
        maxPlayers: updates.maxPlayers,
        currentPlayers: safeCurrent,
        status: nextStatus,
      });

      tx.set(logRef, {
        adminId: adminUid,
        adminEmail: sanitizeStr(adminEmail, 160),
        action: 'UPDATE_TABLE',
        targetPlayerId: tableId,
        details: sanitizeStr(
          `enabled=${updates.enabled}, maxPlayers=${updates.maxPlayers} — ${cleanReason}`,
          300
        ),
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `tables/${tableId}`);
  }
}
