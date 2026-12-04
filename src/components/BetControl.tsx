import { MAX_BET, MIN_BET } from '../types/casino';
import { playChipSound } from '../lib/sound';

interface BetControlProps {
  bet: number;
  setBet: (val: number) => void;
  balance: number;
  disabled?: boolean;
}

const PRESET_CHIPS = [10, 25, 50, 100, 250, 500];

export function BetControl({ bet, setBet, balance, disabled = false }: BetControlProps) {
  const maxAllowed = Math.min(MAX_BET, Math.max(0, balance));

  const handleSelect = (amount: number) => {
    if (disabled) return;
    playChipSound();
    setBet(Math.min(Math.max(MIN_BET, amount), MAX_BET));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>Wager Amount ({MIN_BET}–{MAX_BET} chips)</span>
        <span className="font-mono tabular-nums text-slate-300">
          Available: {balance.toLocaleString()}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {PRESET_CHIPS.map((amount) => {
          const active = bet === amount;
          const tooHigh = amount > balance;
          return (
            <button
              key={amount}
              type="button"
              disabled={disabled || tooHigh}
              onClick={() => handleSelect(amount)}
              className={`px-3.5 py-2 rounded-lg font-mono text-xs font-semibold tabular-nums transition-all border ${
                active
                  ? 'bg-[#F5C451] text-[#080810] border-[#F5C451]'
                  : tooHigh
                  ? 'bg-white/5 text-slate-600 border-white/5 cursor-not-allowed'
                  : 'bg-[#0D0A16] text-slate-200 border-white/10 hover:border-[#F5C451]/50'
              }`}
            >
              {amount}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <input
          type="number"
          min={MIN_BET}
          max={MAX_BET}
          step={5}
          disabled={disabled}
          value={bet}
          onChange={(e) => setBet(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
          className="w-32 px-3 py-2 rounded-lg bg-[#0D0A16] border border-white/15 text-white font-mono text-sm tabular-nums focus:outline-none focus:border-[#F5C451]"
          aria-label="Custom bet amount"
        />
        <button
          type="button"
          disabled={disabled || maxAllowed < MIN_BET}
          onClick={() => handleSelect(maxAllowed)}
          className="px-3 py-2 rounded-lg border border-white/15 text-xs font-medium text-slate-300 hover:text-white hover:border-white/30 transition-colors disabled:opacity-40"
        >
          Max ({Math.min(MAX_BET, balance)})
        </button>
      </div>

      {(bet < MIN_BET || bet > MAX_BET || bet > balance) && (
        <p className="text-xs text-rose-400">
          {bet > balance
            ? 'Bet exceeds your current virtual chip balance.'
            : `Bet must be between ${MIN_BET} and ${MAX_BET} chips.`}
        </p>
      )}
    </div>
  );
}
