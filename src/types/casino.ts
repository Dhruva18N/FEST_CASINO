import casinoHeroImg from '../assets/images/casino_hero_1796367770263.jpg';
import blackjackTableImg from '../assets/images/blackjack_table_1796367771532.jpg';
import rouletteWheelImg from '../assets/images/roulette_wheel_1796367771457.jpg';
import diceTableImg from '../assets/images/dice_table_1796367772149.jpg';
import coinFlipImg from '../assets/images/coin_flip_1796367772123.jpg';

export type GameType = 'BLACKJACK' | 'ROULETTE' | 'DICE' | 'COIN_FLIP';
export type GameOutcome = 'WIN' | 'LOSS' | 'PUSH' | 'BLACKJACK';
export type TransactionType = 'STARTING_BONUS' | 'BET' | 'WIN' | 'REFUND' | 'ADMIN_ADJUSTMENT';
export type TableStatus = 'AVAILABLE' | 'ACTIVE' | 'FULL' | 'DISABLED';
export type PlayerRole = 'player' | 'admin';
export type PlayerStatus = 'active' | 'banned';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  department: string;
  chips: number;
  totalWon: number;
  totalLost: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  role: PlayerRole;
  status: PlayerStatus;
  createdAt: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  name: string;
  department: string;
  chips: number;
  totalWon: number;
  totalLost: number;
  gamesPlayed: number;
  wins: number;
  losses: number;
  status: PlayerStatus;
  updatedAt: unknown;
}

export interface GameRecord {
  gameId: string;
  playerId: string;
  gameType: GameType;
  betAmount: number;
  outcome: GameOutcome;
  payout: number;
  profit: number;
  summary: string;
  serverSignature: string;
  createdAt: unknown;
}

export interface TransactionRecord {
  transactionId: string;
  playerId: string;
  type: TransactionType;
  amount: number;
  previousBalance: number;
  newBalance: number;
  gameId: string;
  note: string;
  createdAt: unknown;
}

export interface CasinoTable {
  tableId: string;
  name: string;
  gameType: GameType;
  maxPlayers: number;
  currentPlayers: number;
  minBet: number;
  maxBet: number;
  status: TableStatus;
  enabled: boolean;
}

export interface TablePlayer {
  tableId: string;
  playerId: string;
  playerName: string;
  department: string;
  joinedAt: unknown;
}

export interface AdminLogRecord {
  id?: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetPlayerId: string;
  details: string;
  createdAt: unknown;
}

export interface Card {
  rank: 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K';
  suit: 'S' | 'H' | 'D' | 'C';
}

export const MIN_BET = 10;
export const MAX_BET = 500;
export const STARTING_CHIPS = 1000;
export const PRIMARY_ADMIN_EMAIL = 'dhruvanaik180607@gmail.com';

export const GAME_IMAGES: Record<'HERO' | GameType, string> = {
  HERO: casinoHeroImg,
  BLACKJACK: blackjackTableImg,
  ROULETTE: rouletteWheelImg,
  DICE: diceTableImg,
  COIN_FLIP: coinFlipImg,
};

export const INITIAL_TABLES: CasinoTable[] = [
  {
    tableId: 'blackjack-01',
    name: 'Blackjack Table 01',
    gameType: 'BLACKJACK',
    maxPlayers: 5,
    currentPlayers: 0,
    minBet: 10,
    maxBet: 500,
    status: 'AVAILABLE',
    enabled: true,
  },
  {
    tableId: 'blackjack-02',
    name: 'Blackjack Table 02',
    gameType: 'BLACKJACK',
    maxPlayers: 5,
    currentPlayers: 0,
    minBet: 10,
    maxBet: 500,
    status: 'AVAILABLE',
    enabled: true,
  },
  {
    tableId: 'roulette-01',
    name: 'Roulette Table 01',
    gameType: 'ROULETTE',
    maxPlayers: 8,
    currentPlayers: 0,
    minBet: 10,
    maxBet: 500,
    status: 'AVAILABLE',
    enabled: true,
  },
  {
    tableId: 'dice-01',
    name: 'Dice Table 01',
    gameType: 'DICE',
    maxPlayers: 6,
    currentPlayers: 0,
    minBet: 10,
    maxBet: 500,
    status: 'AVAILABLE',
    enabled: true,
  },
  {
    tableId: 'coin-flip-01',
    name: 'Coin Flip Table 01',
    gameType: 'COIN_FLIP',
    maxPlayers: 2,
    currentPlayers: 0,
    minBet: 10,
    maxBet: 500,
    status: 'AVAILABLE',
    enabled: true,
  },
];
