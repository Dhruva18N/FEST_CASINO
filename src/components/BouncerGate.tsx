import React, { useEffect, useState } from 'react';
import { Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import { playLossSound, playWinSound } from '../lib/sound';

interface RiddleItem {
  id: string;
  question: string;
  hint: string;
  accepted: string[];
}

const PLATFORM_RIDDLES: RiddleItem[] = [
  {
    id: 'roulette',
    question:
      'I spin from 0 to 36 with an emerald green zero, and pay 35:1 on an exact pocket. What FEST CASINO NIGHT game am I?',
    hint: 'Check our classic wheel game in the Featured Casino Games.',
    accepted: ['roulette', 'european roulette', 'the roulette wheel', 'roulette wheel'],
  },
  {
    id: 'chips',
    question:
      'Every player claims 1,000 of me once at registration, yet I cannot buy real cash or campus samosas. What virtual currency am I?',
    hint: 'Two words or one: the play-money tokens stacked in your Wallet.',
    accepted: ['chip', 'chips', 'virtual chip', 'virtual chips'],
  },
  {
    id: 'mascot',
    question:
      'I am FEST CASINO NIGHT’s 3D golden coin mascot with a monocle and mood swings. What is my name?',
    hint: 'Starts with "Chip" and ends with "worth".',
    accepted: ['chipsworth', 'ceo chipsworth'],
  },
  {
    id: 'rival',
    question:
      'I wear a cyan visor, run Pixel Penny Arcade, and once challenged Chipsworth in an interview. Who am I?',
    hint: 'Clipboard plus a four-digit number.',
    accepted: ['clipboard-9000', 'clipboard 9000', 'clipboard9000', 'clipboard'],
  },
];

const REJECTION_LINES = [
  'Nice try, Clipboard-9000 in a trench coat! Step back behind the velvet rope.',
  'Wrong! That answer wouldn’t even survive a single Coin Flip.',
  'Denied! Did Pixel Penny Arcade send you to guess that?',
  'Nope! My bouncer sunglasses didn’t even blink at that guess.',
  'Access rejected! Even at 2 AM that’s the wrong password.',
];

function BouncerMascotAvatar({
  lockedOut,
  steppingAside,
}: {
  lockedOut: boolean;
  steppingAside: boolean;
}) {
  return (
    <div
      className={`mascot-3d-scene transition-all duration-500 ${
        steppingAside ? 'translate-x-10 rotate-12 scale-105 opacity-0' : ''
      }`}
    >
      <div
        className={`mascot-3d-body relative w-24 h-24 ${
          lockedOut ? 'mascot-mood-annoyed' : 'mascot-mood-happy'
        }`}
      >
        <div
          className={`w-24 h-24 rounded-full p-2 bg-gradient-to-br ${
            lockedOut
              ? 'from-rose-500 via-[#F5C451] to-rose-700'
              : 'from-[#F5C451] via-amber-300 to-amber-600'
          } shadow-2xl border border-white/30 flex items-center justify-center`}
        >
          <div className="w-full h-full rounded-full border-2 border-dashed border-[#080810]/60 bg-[#151020] flex flex-col items-center justify-center relative">
            <div className="text-[11px] leading-none mb-1 select-none">
              {lockedOut ? '🚫' : '🛡️'}
            </div>
            {/* Bouncer Sunglasses */}
            <div className="flex items-center gap-1">
              <span className="w-5 h-3 bg-[#080810] border border-slate-400 rounded-sm shadow-inner" />
              <span className="w-1.5 h-0.5 bg-slate-400" />
              <span className="w-5 h-3 bg-[#080810] border border-slate-400 rounded-sm shadow-inner" />
            </div>
            {/* Mouth */}
            <div className="mt-2">
              {steppingAside ? (
                <div className="w-6 h-2.5 border-b-2 border-[#F5C451] rounded-b-full" />
              ) : lockedOut ? (
                <div className="w-5 h-1.5 border-t-2 border-rose-400 rounded-t-full" />
              ) : (
                <div className="w-4 h-0.5 bg-[#F5C451] rounded-full" />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BouncerGate({ onAdmit }: { onAdmit: () => void }) {
  const { announceText } = useMascot();
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [steppingAside, setSteppingAside] = useState(false);
  const [bouncerLine, setBouncerLine] = useState(
    'Hold it right there! After that Pixel Penny Arcade takeover, I’m checking IDs at the door.'
  );
  const [lastRejectionIdx, setLastRejectionIdx] = useState(-1);

  const currentRiddle = PLATFORM_RIDDLES[riddleIdx];
  const isLocked = lockSeconds > 0;

  // Lock body scrolling while Bouncer blocks the door
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // 15-second lockout countdown via setInterval
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const id = window.setInterval(() => {
      setLockSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setWrongAttempts(0);
          setBouncerLine('Lockout finished. Step up to the velvet rope and try again.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockSeconds]);

  const cycleRiddle = () => {
    if (isLocked || steppingAside) return;
    setRiddleIdx((prev) => (prev + 1) % PLATFORM_RIDDLES.length);
    setAnswer('');
    setShowHint(false);
    setBouncerLine('Fine, let’s try a different security question about FEST CASINO NIGHT.');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked || steppingAside) return;

    const normalized = answer
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, ' ');

    const isCorrect =
      normalized.length > 0 &&
      currentRiddle.accepted.some(
        (valid) => normalized === valid || normalized.includes(valid)
      );

    if (isCorrect) {
      playWinSound();
      setSteppingAside(true);
      setBouncerLine('VIP cleared! Stepping aside—welcome to FEST CASINO NIGHT!');
      announceText(
        'Security cleared! Welcome inside FEST CASINO NIGHT, VIP!',
        'HAPPY'
      );
      window.setTimeout(() => {
        onAdmit();
      }, 850);
      return;
    }

    playLossSound();
    const nextWrong = wrongAttempts + 1;
    setWrongAttempts(nextWrong);

    if (nextWrong >= 3) {
      setLockSeconds(15);
      setBouncerLine(
        'Three strikes! Velvet rope locked for 15 seconds—no rival bots sneaking in today!'
      );
    } else {
      let nextIdx = Math.floor(Math.random() * REJECTION_LINES.length);
      if (nextIdx === lastRejectionIdx) {
        nextIdx = (nextIdx + 1) % REJECTION_LINES.length;
      }
      setLastRejectionIdx(nextIdx);
      setBouncerLine(REJECTION_LINES[nextIdx]);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bouncer-title"
      className={`fixed inset-0 z-50 bg-[#080810]/96 backdrop-blur-lg flex items-center justify-center p-4 transition-opacity duration-500 ${
        steppingAside ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-xl rounded-3xl bg-[#151020] border border-[#F5C451]/35 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col sm:flex-row items-center gap-5 border-b border-white/10 pb-6">
          <BouncerMascotAvatar lockedOut={isLocked} steppingAside={steppingAside} />
          <div className="text-center sm:text-left">
            <div className="text-xs font-semibold tracking-wider text-[#F5C451] uppercase mb-1">
              FEST CASINO NIGHT · SECURITY CHECKPOINT
            </div>
            <h1 id="bouncer-title" className="font-display text-2xl sm:text-3xl font-bold text-white">
              Bouncer Chipsworth
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Answer one platform riddle to get past the velvet rope.
            </p>
          </div>
        </div>

        {/* Bouncer speech bubble */}
        <div
          aria-live="polite"
          className={`rounded-2xl border px-4 py-3 text-sm leading-relaxed ${
            isLocked
              ? 'bg-rose-950/40 border-rose-500/40 text-rose-200'
              : steppingAside
              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
              : 'bg-[#080810] border-white/15 text-slate-200'
          }`}
        >
          “{bouncerLine}”
        </div>

        {/* Riddle Question */}
        <div className="rounded-2xl bg-[#0D0A16] border border-white/10 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono text-[#F5C451]">
              SECURITY RIDDLE {riddleIdx + 1} / {PLATFORM_RIDDLES.length}
            </span>
            <button
              type="button"
              onClick={cycleRiddle}
              disabled={isLocked || steppingAside}
              className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white transition-colors disabled:opacity-40 whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Switch Riddle
            </button>
          </div>
          <p className="text-base font-medium text-white leading-relaxed">
            {currentRiddle.question}
          </p>
          {showHint && (
            <p className="text-xs text-purple-300 pt-1">
              Hint: {currentRiddle.hint}
            </p>
          )}
        </div>

        {/* Answer Form or 15s Lockout Countdown */}
        {isLocked ? (
          <div className="rounded-2xl bg-rose-950/35 border border-rose-500/40 p-5 text-center space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-rose-300">
              <Lock className="w-4 h-4" />
              Door Locked for Security Cooldown
            </div>
            <div className="font-mono text-3xl font-bold text-white tabular-nums">
              {lockSeconds}s
            </div>
            <p className="text-xs text-slate-400">
              3 wrong answers triggered the 15-second velvet rope lockout.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                disabled={steppingAside}
                placeholder="Type your answer..."
                autoFocus
                className="flex-1 rounded-xl bg-[#080810] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#F5C451]"
              />
              <button
                type="submit"
                disabled={steppingAside}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#F5C451] text-[#080810] text-sm font-semibold hover:bg-[#f7cf6d] transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <ShieldCheck className="w-4 h-4" />
                Enter Casino
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
              <span>
                Wrong attempts: {wrongAttempts} / 3 before 15s lockout
              </span>
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="text-purple-300 hover:underline whitespace-nowrap"
              >
                {showHint ? 'Hide Hint' : 'Need a Hint?'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
