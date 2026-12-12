import { useEffect, useMemo, useRef, useState } from 'react';
import { Award, Flame, RotateCcw, ShieldAlert, Sparkles, Timer, Zap } from 'lucide-react';
import { useMascot } from '../context/MascotContext';
import { TimeEra, useEra } from '../context/EraContext';
import { playChipSound, playLossSound, playWinSound } from '../lib/sound';

type Difficulty = 'EASY' | 'NORMAL' | 'HARD';
type ReplyKind = 'WITTY' | 'SAFE' | 'CRINGE';

interface ReplyOption {
  text: string;
  kind: ReplyKind;
  damage: number; // positive = damages interviewer Patience; negative = damages candidate Confidence
  reaction: string;
}

interface InterviewQuestion {
  id: string;
  hardOnly?: boolean;
  question: string;
  timeoutReaction: string;
  replies: [ReplyOption, ReplyOption, ReplyOption];
}

const QUESTIONS_POOL: InterviewQuestion[] = [
  {
    id: 'toaster',
    question: 'Why should Pixel Penny Arcade hire you over a toaster that outputs random numbers?',
    timeoutReaction: 'Silence? Even a toaster pops up after ten seconds.',
    replies: [
      {
        text: 'A toaster burns bread; I shuffle 52-card Blackjack decks on the server without burning a single chip.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 sputters: "Touché. Our last toaster failed security audit."',
      },
      {
        text: 'I am a reliable team player who follows standard festival procedures.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 sighs: "Polite, beige, and mildly acceptable."',
      },
      {
        text: 'Wait—can your toaster play Coin Flip? Because I can lose 500 chips twice as fast!',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 stamps REJECT: "Self-sabotage is not a bullet point."',
      },
    ],
  },
  {
    id: 'runaway',
    question: 'Explain why your "ENTER THE CASINO" button literally runs away from visitors.',
    timeoutReaction: 'Just like your button, your answer ran away from the clock.',
    replies: [
      {
        text: 'It builds character—if you cannot catch a button three times, good luck catching a 35:1 Roulette number.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 narrows visor: "Annoyingly persuasive. Stop making sense."',
      },
      {
        text: 'It only dodges three times and supports full keyboard Tab and Enter access.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 notes: "Accessibility compliance noted. Carry on."',
      },
      {
        text: 'Honestly, the button is shy and scared of student debt.',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 scoffs: "We are hiring a mascot, not a therapy client."',
      },
    ],
  },
  {
    id: 'virtual_chips',
    question: 'Your virtual chips cannot even buy a campus samosa. How do you defend zero cash prizes?',
    timeoutReaction: 'No reply? Did your virtual wallet run out of excuses?',
    replies: [
      {
        text: 'Samosas vanish in five minutes; a Gold Crown on our live leaderboard lives rent-free in the entire CS department.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 sparks: "Bragging rights as currency... weirdly valid."',
      },
      {
        text: 'We are a college festival play-money platform designed for safe competition.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 nods stiffly: "Textbook answer. Boring, yet legal."',
      },
      {
        text: 'Have you tried printing screenshots of 1,000 chips and handing them to the canteen?',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 groans: "Please step away from the cafeteria immediately."',
      },
    ],
  },
  {
    id: 'starting_bonus',
    question: 'Every freshman gets 1,000 chips once and you block duplicate claims. Where is the chaos?',
    timeoutReaction: 'Frozen up? Seems your security rules locked your mouth too.',
    replies: [
      {
        text: 'Real chaos happens at the Blackjack felt—not in someone farming ten fake Gmail accounts.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 blinks: "Ouch. Our last giveaway DID get farmed by bots."',
      },
      {
        text: 'Atomic transactions ensure fair competition and accurate leaderboard rankings.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 writes: "Competent, if slightly dry."',
      },
      {
        text: 'Wait, you are telling me I cannot sneak myself an extra 50,000 chips?',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 alarms blare: "HR would like a word about embezzlement."',
      },
    ],
  },
  {
    id: 'missed_you',
    question: 'A visitor switches browser tabs for two seconds and you go full "MISSED YOU". Clingy much?',
    timeoutReaction: 'Checking another tab during an interview? Bold and fatal.',
    replies: [
      {
        text: 'Not clingy—just confident enough in 3D CSS to remind them which tab actually has style.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 winces: "Our 2D PNG logo just felt personally attacked."',
      },
      {
        text: 'It uses the visibilitychange event to give returning visitors a lively greeting.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 shrugs: "Technically accurate, emotionally lukewarm."',
      },
      {
        text: 'Look, I have separation anxiety and an idle timer set to fifteen seconds, okay?!',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 backs away: "Too much information, candidate."',
      },
    ],
  },
  {
    id: 'roulette_zero',
    question: 'Pixel Penny Arcade uses plastic tokens. What makes your European Roulette green zero so special?',
    timeoutReaction: 'Zero seconds left—just like the odds on your resume.',
    replies: [
      {
        text: 'That emerald zero keeps 35:1 exact-number dreams alive without turning the wheel into a spreadsheet.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 mutters: "Fine. Green zero DOES look sharp on obsidian."',
      },
      {
        text: 'Numbers 0 to 36 follow classic European odds with server-verified spins.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 clicks pen: "Standard spec. Moving on."',
      },
      {
        text: 'Zero is actually my favorite number because it matches my GPA after midterms.',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 winces: "Honesty is admirable. Hiring you is not."',
      },
    ],
  },
  {
    id: 'live_tables',
    question: 'Your Live Tables cap out at 5 or 8 players. Is that a VIP lounge or a broom closet?',
    timeoutReaction: 'Table full—of awkward silence.',
    replies: [
      {
        text: 'Velvet exclusivity! When a table hits FULL, the whole campus races for the next open seat.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 grumbles: "Scarcity marketing... infuriatingly effective."',
      },
      {
        text: 'Smaller capacities keep real-time occupancy clear and easy to manage.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 sighs: "Safe, tidy, zero spark."',
      },
      {
        text: 'We only had five folding chairs left in the student union basement.',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 shakes head: "Low-budget energy detected."',
      },
    ],
  },
  {
    id: 'five_minutes',
    question: 'Where do you see yourself in 5 minutes if Pixel Penny Arcade hires you?',
    timeoutReaction: 'Five minutes? You could not even survive ten seconds!',
    replies: [
      {
        text: 'Rebranding your cyan clipboard to brushed 24k gold and doubling your daily leaderboard traffic.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 clutches clipboard: "Stay away from my chassis!"',
      },
      {
        text: 'Reviewing onboarding docs and greeting new visitors at the lobby.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 yawns: "Congratulations on describing a doormat."',
      },
      {
        text: 'Taking a 15-second nap until my BORED mood kicks in.',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 fumes: "Napping on company time?! Unacceptable!"',
      },
    ],
  },
  {
    id: 'hard_audit',
    hardOnly: true,
    question: 'HARD MODE AUDIT: Why should anyone trust a shiny round chip with server-side RNG?',
    timeoutReaction: 'Audit failed by timeout! Clipboard-9000 takes the point.',
    replies: [
      {
        text: 'Because every spin uses Node crypto.randomInt plus an HMAC signature—your penny arcade uses Math.random.',
        kind: 'WITTY',
        damage: 25,
        reaction: 'Clipboard-9000 short-circuits: "How did you know about our Math.random()?!"',
      },
      {
        text: 'We verify Firebase ID tokens and log immutable transactions for every bet.',
        kind: 'SAFE',
        damage: 10,
        reaction: 'Clipboard-9000 nods: "Solid engineering, modest banter."',
      },
      {
        text: 'Trust me bro, my monocle is certified fair-trade.',
        kind: 'CRINGE',
        damage: -20,
        reaction: 'Clipboard-9000 laughs coldly: "Security audit rejected on sight."',
      },
    ],
  },
];

const DIFFICULTY_CONFIG: Record<
  Difficulty,
  { label: string; seconds: number; cringeMult: number; timeoutPenalty: number; desc: string }
> = {
  EASY: {
    label: 'Easy',
    seconds: 14,
    cringeMult: 0.75,
    timeoutPenalty: 10,
    desc: '14s timer · Softer penalties',
  },
  NORMAL: {
    label: 'Normal',
    seconds: 10,
    cringeMult: 1,
    timeoutPenalty: 15,
    desc: '10s timer · Standard showdown rules',
  },
  HARD: {
    label: 'Hard',
    seconds: 7,
    cringeMult: 1.25,
    timeoutPenalty: 20,
    desc: '7s timer · Nastier questions & penalties',
  },
};

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function buildRoundDeck(diff: Difficulty): { question: string; timeoutReaction: string; replies: ReplyOption[] }[] {
  const pool =
    diff === 'HARD' ? QUESTIONS_POOL : QUESTIONS_POOL.filter((q) => !q.hardOnly);
  return shuffleArray(pool).map((q) => ({
    question: q.question,
    timeoutReaction: q.timeoutReaction,
    replies: shuffleArray([...q.replies]),
  }));
}

type CandidateMood = 'CONFIDENT' | 'NERVOUS' | 'PANICKING';

function Candidate3DAvatar({
  mood,
  ceoUnlocked,
  era,
}: {
  mood: CandidateMood;
  ceoUnlocked: boolean;
  era: TimeEra;
}) {
  const animClass =
    mood === 'PANICKING'
      ? 'candidate-3d-panicking'
      : mood === 'NERVOUS'
      ? 'candidate-3d-nervous'
      : 'mascot-mood-happy';

  const rim =
    era === '2077'
      ? 'from-cyan-400 via-fuchsia-500 to-cyan-500'
      : era === '1999'
      ? 'from-yellow-300 via-amber-400 to-yellow-600'
      : mood === 'PANICKING'
      ? 'from-red-500 via-amber-400 to-red-600'
      : mood === 'NERVOUS'
      ? 'from-yellow-300 via-[#F5C451] to-amber-600'
      : 'from-[#F5C451] via-yellow-300 to-amber-600';

  return (
    <div className="mascot-3d-scene flex flex-col items-center">
      <div className={`mascot-3d-body relative w-24 h-24 ${animClass}`}>
        {ceoUnlocked && (
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
            <div className="w-9 h-5 bg-[#121215] border border-[#F5C451] rounded-t-sm flex items-end">
              <div className="w-full h-1.5 bg-[#F5C451]" />
            </div>
            <div className="w-14 h-1.5 bg-black border border-[#F5C451] rounded-full" />
          </div>
        )}
        <div
          className={`w-24 h-24 p-2 bg-gradient-to-br ${rim} shadow-2xl border ${
            era === '1999'
              ? 'era-1999-pixel-mascot rounded-sm border-4 border-yellow-200'
              : era === '2077'
              ? 'rounded-full era-2077-hologram border-cyan-300 opacity-95'
              : era === '2010'
              ? 'rounded-full border-white/75 ring-2 ring-sky-300/60'
              : 'rounded-full border-white/25'
          }`}
          style={{ transform: 'translateZ(8px)' }}
        >
          <div
            className={`w-full h-full ${
              era === '1999'
                ? 'rounded-none border-2 border-black bg-[#000080]'
                : era === '2077'
                ? 'rounded-full border-2 border-cyan-400/50 bg-[#071826]'
                : 'rounded-full border-2 border-dashed border-black/70 bg-[#0B0B0D]'
            } flex flex-col items-center justify-center relative overflow-hidden`}
          >
            {era === '2010' && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-full bg-gradient-to-b from-white/50 to-transparent" />
            )}
            {era === '2077' && (
              <div className="pointer-events-none absolute inset-0 era-2077-hologram opacity-50" />
            )}
            <div className="text-xs mb-1">
              {era === '2077'
                ? '🤖'
                : era === '1999'
                ? '👾'
                : mood === 'PANICKING'
                ? '💦'
                : mood === 'NERVOUS'
                ? '😬'
                : '👑'}
            </div>
            <div className="flex items-center gap-3.5">
              {mood === 'CONFIDENT' && (
                <>
                  <span className={`w-2.5 h-3 ${era === '1999' ? 'rounded-none bg-lime-300' : era === '2077' ? 'rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]' : 'rounded-full bg-[#F5C451] shadow-[0_0_8px_#F5C451]'}`} />
                  <span className={`w-2.5 h-3 ${era === '2077' ? 'rounded-sm bg-fuchsia-400 border border-cyan-200' : era === '1999' ? 'rounded-none bg-lime-300 border border-white' : 'rounded-full bg-[#F5C451] border border-white'}`} />
                </>
              )}
              {mood === 'NERVOUS' && (
                <>
                  <span className="w-3 h-2 rounded-full bg-amber-300" />
                  <span className="w-3 h-2 rounded-full bg-amber-300" />
                </>
              )}
              {mood === 'PANICKING' && (
                <>
                  <span className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                  </span>
                  <span className="w-3.5 h-3.5 rounded-full bg-white flex items-center justify-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                  </span>
                </>
              )}
            </div>
            <div className="mt-2">
              {mood === 'CONFIDENT' && (
                <div className={`w-6 h-2.5 border-b-2 ${era === '2077' ? 'border-cyan-300' : 'border-[#F5C451]'} rounded-b-full`} />
              )}
              {mood === 'NERVOUS' && <div className="w-5 h-1 bg-amber-300 rounded-full" />}
              {mood === 'PANICKING' && (
                <div className="w-4 h-4 rounded-full border-2 border-rose-400 bg-rose-950/60" />
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 text-center">
        <div className="font-display text-sm font-bold text-white">Chipsworth</div>
        <div
          className={`font-mono text-[11px] font-semibold ${
            mood === 'PANICKING'
              ? 'text-red-400'
              : mood === 'NERVOUS'
              ? 'text-yellow-300'
              : 'text-[#F5C451]'
          }`}
        >
          {mood}
        </div>
      </div>
    </div>
  );
}

function Interviewer3DAvatar({ patience, era }: { patience: number; era: TimeEra }) {
  const rattled = patience <= 40;
  return (
    <div className="mascot-3d-scene flex flex-col items-center">
      <div
        className={`mascot-3d-body relative w-24 h-24 ${
          rattled ? 'candidate-3d-nervous' : 'mascot-mood-happy'
        }`}
      >
        <div
          className={`w-24 h-24 p-2 shadow-2xl border relative overflow-hidden ${
            era === '1999'
              ? 'rounded-none era-1999-pixel-mascot bg-gradient-to-br from-slate-300 to-slate-600 border-4 border-white'
              : era === '2077'
              ? 'rounded-2xl era-2077-hologram bg-gradient-to-br from-fuchsia-500 via-cyan-400 to-slate-900 border-fuchsia-300/60'
              : era === '2010'
              ? 'rounded-2xl bg-gradient-to-br from-sky-300 via-cyan-500 to-blue-800 border-white/60 ring-2 ring-sky-200/50'
              : 'rounded-2xl bg-gradient-to-br from-cyan-400 via-teal-500 to-slate-800 border-cyan-200/30'
          }`}
        >
          {era === '2010' && (
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/45 to-transparent" />
          )}
          <div
            className={`w-full h-full flex flex-col items-center justify-center relative ${
              era === '1999' ? 'rounded-none bg-black border-2 border-lime-400' : 'rounded-xl bg-[#0F172A]'
            }`}
          >
            <div className="w-2 h-2 rounded-full bg-cyan-400 mb-1.5 shadow-[0_0_8px_#22d3ee]" />
            {/* Visor */}
            <div className="w-14 h-5 rounded-md bg-slate-950 border border-cyan-400/60 flex items-center justify-around px-2">
              <span
                className={`h-2 rounded-full ${
                  rattled ? 'w-3.5 bg-rose-400 rotate-12' : era === '1999' ? 'w-3 bg-lime-400' : 'w-3 bg-cyan-300'
                }`}
              />
              <span
                className={`h-2 rounded-full ${
                  rattled ? 'w-3.5 bg-rose-400 -rotate-12' : era === '1999' ? 'w-3 bg-lime-400' : 'w-3 bg-cyan-300'
                }`}
              />
            </div>
            {/* Mouth / Voice Grille */}
            <div className="mt-2 flex items-center gap-1">
              <span className="w-1.5 h-2 bg-cyan-500/70 rounded-sm" />
              <span className="w-1.5 h-3 bg-cyan-400 rounded-sm" />
              <span className="w-1.5 h-2 bg-cyan-500/70 rounded-sm" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-2 text-center">
        <div className="font-display text-sm font-bold text-cyan-300">Clipboard-9000</div>
        <div className="font-mono text-[11px] font-semibold text-cyan-400/80">
          PIXEL PENNY ARCADE
        </div>
      </div>
    </div>
  );
}

export function InterviewShowdownPage() {
  const { interviewRecord, recordInterviewOutcome, setMood } = useMascot();
  const { era } = useEra();

  const [difficulty, setDifficulty] = useState<Difficulty>('NORMAL');
  const [deck, setDeck] = useState(() => buildRoundDeck('NORMAL'));
  const [roundIdx, setRoundIdx] = useState(0);

  const [confidence, setConfidence] = useState(100);
  const [patience, setPatience] = useState(100);
  const [wittyStreak, setWittyStreak] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);

  const [typedText, setTypedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [timeLeft, setTimeLeft] = useState(DIFFICULTY_CONFIG.NORMAL.seconds);
  const [phase, setPhase] = useState<'FIGHT' | 'REACTION' | 'HIRED' | 'FIRED'>('FIGHT');

  const [lastReaction, setLastReaction] = useState<{
    badge: string;
    detail: string;
    interviewerLine: string;
    isGood: boolean;
  } | null>(null);

  const [confidenceHit, setConfidenceHit] = useState(false);
  const [patienceHit, setPatienceHit] = useState(false);

  const recordedEndRef = useRef(false);

  const currentQ = deck[roundIdx % deck.length];
  const cfg = DIFFICULTY_CONFIG[difficulty];

  const candidateMood: CandidateMood = useMemo(() => {
    if (confidence >= 65) return 'CONFIDENT';
    if (confidence >= 35) return 'NERVOUS';
    return 'PANICKING';
  }, [confidence]);

  // Sync main site mascot mood during showdown
  useEffect(() => {
    if (phase === 'HIRED') {
      setMood('HAPPY');
    } else if (phase === 'FIRED') {
      setMood('BORED');
    } else if (confidence < 35) {
      setMood('ANNOYED');
    }
  }, [confidence, phase, setMood]);

  // Typewriter effect: adds 1 letter at a time
  useEffect(() => {
    if (phase !== 'FIGHT' || !currentQ) return;
    const fullText = currentQ.question;
    setTypedText('');
    setIsTyping(true);
    setTimeLeft(cfg.seconds);

    let cursor = 0;
    const id = window.setInterval(() => {
      cursor += 1;
      setTypedText(fullText.slice(0, cursor));
      if (cursor >= fullText.length) {
        window.clearInterval(id);
        setIsTyping(false);
      }
    }, 20);

    return () => window.clearInterval(id);
  }, [roundIdx, phase, currentQ, cfg.seconds]);

  // Countdown timer via setInterval
  useEffect(() => {
    if (phase !== 'FIGHT' || isTyping) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, isTyping]);

  // Trigger timeout penalty when timer hits 0
  useEffect(() => {
    if (phase !== 'FIGHT' || isTyping || timeLeft > 0) return;

    playLossSound();
    setWittyStreak(0);
    setRoundsPlayed((r) => r + 1);
    const nextConf = Math.max(0, confidence - cfg.timeoutPenalty);
    setConfidence(nextConf);
    setConfidenceHit(true);
    setTimeout(() => setConfidenceHit(false), 450);

    setLastReaction({
      badge: `TIME UP! Confidence −${cfg.timeoutPenalty}`,
      detail: 'You froze under the spotlight.',
      interviewerLine: currentQ.timeoutReaction,
      isGood: false,
    });

    if (nextConf <= 0) {
      setPhase('FIRED');
    } else {
      setPhase('REACTION');
    }
  }, [timeLeft, phase, isTyping, confidence, cfg.timeoutPenalty, currentQ]);

  // Persist Win/Loss record once per match finish
  useEffect(() => {
    if ((phase === 'HIRED' || phase === 'FIRED') && !recordedEndRef.current) {
      recordedEndRef.current = true;
      recordInterviewOutcome(phase === 'HIRED' ? 'WIN' : 'LOSS');
    }
  }, [phase, recordInterviewOutcome]);

  const startRematch = (nextDiff: Difficulty = difficulty) => {
    recordedEndRef.current = false;
    setDifficulty(nextDiff);
    setDeck(buildRoundDeck(nextDiff));
    setRoundIdx(0);
    setConfidence(100);
    setPatience(100);
    setWittyStreak(0);
    setRoundsPlayed(0);
    setLastReaction(null);
    setPhase('FIGHT');
  };

  const handleReply = (option: ReplyOption) => {
    if (phase !== 'FIGHT' || isTyping) return;
    setRoundsPlayed((r) => r + 1);

    if (option.kind === 'WITTY') {
      const nextStreak = wittyStreak + 1;
      const isDoubleCombo = nextStreak >= 3;
      const dmg = isDoubleCombo ? option.damage * 2 : option.damage;
      const nextPatience = Math.max(0, patience - dmg);

      setWittyStreak(nextStreak >= 3 ? 0 : nextStreak);
      setPatience(nextPatience);
      setPatienceHit(true);
      setTimeout(() => setPatienceHit(false), 450);
      playWinSound();

      setLastReaction({
        badge: isDoubleCombo
          ? `3x WITTY COMBO! Double Damage · Patience −${dmg}`
          : `WITTY HIT! Patience −${dmg}`,
        detail: isDoubleCombo
          ? 'Three sharp comebacks in a row rattled Clipboard-9000!'
          : nextStreak === 2
          ? '2 in a row! SUPER "Counter-Question" is now unlocked!'
          : 'Great comeback!',
        interviewerLine: option.reaction,
        isGood: true,
      });

      setPhase(nextPatience <= 0 ? 'HIRED' : 'REACTION');
    } else if (option.kind === 'SAFE') {
      setWittyStreak(0);
      const nextPatience = Math.max(0, patience - option.damage);
      setPatience(nextPatience);
      setPatienceHit(true);
      setTimeout(() => setPatienceHit(false), 450);
      playChipSound();

      setLastReaction({
        badge: `SAFE ANSWER · Patience −${option.damage}`,
        detail: 'Steady, though your witty streak reset.',
        interviewerLine: option.reaction,
        isGood: true,
      });

      setPhase(nextPatience <= 0 ? 'HIRED' : 'REACTION');
    } else {
      setWittyStreak(0);
      const penalty = Math.round(Math.abs(option.damage) * cfg.cringeMult);
      const nextConf = Math.max(0, confidence - penalty);
      setConfidence(nextConf);
      setConfidenceHit(true);
      setTimeout(() => setConfidenceHit(false), 450);
      playLossSound();

      setLastReaction({
        badge: `CRINGE BACKFIRE! Confidence −${penalty}`,
        detail: 'Ouch. That landed sideways in the interview room.',
        interviewerLine: option.reaction,
        isGood: false,
      });

      setPhase(nextConf <= 0 ? 'FIRED' : 'REACTION');
    }
  };

  const handleCounterQuestion = () => {
    if (phase !== 'FIGHT' || isTyping || wittyStreak < 2) return;
    setRoundsPlayed((r) => r + 1);
    const dmg = wittyStreak >= 3 ? 50 : 35;
    const nextPatience = Math.max(0, patience - dmg);
    setWittyStreak(0);
    setPatience(nextPatience);
    setPatienceHit(true);
    setTimeout(() => setPatienceHit(false), 450);
    playWinSound();

    setLastReaction({
      badge: `SUPER: COUNTER-QUESTION! Patience −${dmg}`,
      detail: 'Chipsworth asked: "What is Pixel Penny Arcade’s policy on losing to a 3D casino chip?"',
      interviewerLine:
        'Clipboard-9000 overheats: "Wait—I am supposed to ask the questions here! Error 418!"',
      isGood: true,
    });

    setPhase(nextPatience <= 0 ? 'HIRED' : 'REACTION');
  };

  const nextRound = () => {
    const nextIdx = roundIdx + 1;
    if (nextIdx >= deck.length) {
      setDeck(buildRoundDeck(difficulty));
      setRoundIdx(0);
    } else {
      setRoundIdx(nextIdx);
    }
    setPhase('FIGHT');
  };

  const isDarkEra = era !== 'now';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      {/* Header & Difficulty / Persistent Record */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <p className="text-xs font-semibold tracking-wider text-cyan-400 uppercase">
              FEST CASINO NIGHT vs. PIXEL PENNY ARCADE
            </p>
            {era === '1999' && (
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-black text-lime-400 border border-lime-400">
                PIXEL OFFICE · HR-DOS v1.99
              </span>
            )}
            {era === '2010' && (
              <span className="era-2010-badge px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white">
                Web 2.0 Glossy Office
              </span>
            )}
            {era === '2077' && (
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-cyan-400/60">
                NEON CYBER OFFICE 2077
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold text-white">
            Hire or Fire — Interview Showdown
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Survive Clipboard-9000’s grilling. Drain Interviewer Patience to 0 to get hired!
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-[#0B0B0D] border border-white/10 px-4 py-2 text-xs font-mono tabular-nums">
            <span className="text-slate-400">Record: </span>
            <span className="text-[#F5C451] font-bold">{interviewRecord.wins}W</span>
            <span className="text-slate-600"> / </span>
            <span className="text-red-400 font-bold">{interviewRecord.losses}L</span>
          </div>

          <div className="flex items-center gap-1 bg-[#0B0B0D] p-1 rounded-lg border border-white/10">
            {(['EASY', 'NORMAL', 'HARD'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => startRematch(d)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  difficulty === d
                    ? 'bg-cyan-500 text-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {DIFFICULTY_CONFIG[d].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Battle Meters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className={`rounded-2xl border p-5 transition-colors ${
            confidenceHit
              ? 'border-red-500 bg-red-500/15 animate-meter-hit'
              : 'bg-[#0B0B0D] border-[#F5C451]/35'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-[#F5C451]">CANDIDATE CONFIDENCE</span>
            <span className="font-mono font-bold text-white tabular-nums">{confidence} / 100</span>
          </div>
          <div className="h-3.5 rounded-full bg-black border border-white/10 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                confidence >= 65
                  ? 'bg-[#F5C451]'
                  : confidence >= 35
                  ? 'bg-yellow-400'
                  : 'bg-red-500'
              }`}
              style={{ width: `${confidence}%` }}
            />
          </div>
        </div>

        <div
          className={`rounded-2xl border p-5 transition-colors ${
            patienceHit
              ? 'border-cyan-400 bg-cyan-500/15 animate-meter-hit'
              : 'bg-[#0B0B0D] border-cyan-500/35'
          }`}
        >
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-semibold text-cyan-300">INTERVIEWER PATIENCE</span>
            <span className="font-mono font-bold text-white tabular-nums">{patience} / 100</span>
          </div>
          <div className="h-3.5 rounded-full bg-black border border-cyan-500/25 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
              style={{ width: `${patience}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Battle Arena */}
      <div
        className={`rounded-3xl p-6 sm:p-8 space-y-8 border ${
          era === '1999'
            ? 'bg-[#000040] border-white/30'
            : era === '2077'
            ? 'bg-gradient-to-b from-[#070B1D] to-[#130624] border-cyan-400/50 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
            : era === '2010'
            ? 'bg-gradient-to-b from-sky-900/50 to-slate-900 border-sky-300/40'
            : 'bg-[#0B0B0D] border-white/10'
        }`}
      >
        {/* Avatars + Timer Row */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 border-b border-white/10 pb-6">
          <Candidate3DAvatar mood={candidateMood} ceoUnlocked={interviewRecord.hiredUnlocked} era={era} />

          <div className="flex flex-col items-center gap-2">
            <div className="text-xs font-mono text-slate-400">
              Round {roundsPlayed + 1} · {cfg.desc}
            </div>
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-mono text-lg font-bold tabular-nums ${
                timeLeft <= 3 && phase === 'FIGHT' && !isTyping
                  ? 'bg-red-500/15 border-red-500/50 text-red-400'
                  : 'bg-black border-white/15 text-white'
              }`}
            >
              <Timer className="w-4 h-4 text-cyan-400" />
              {phase === 'FIGHT' ? `${timeLeft}s` : '—'}
            </div>
            {wittyStreak > 0 && (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F5C451]">
                <Flame className="w-3.5 h-3.5" />
                Witty Streak: {wittyStreak} {wittyStreak === 2 ? '(Double Next!)' : ''}
              </div>
            )}
          </div>

          <Interviewer3DAvatar patience={patience} era={era} />
        </div>

        {/* End Screen: HIRED */}
        {phase === 'HIRED' && (
          <div className="rounded-2xl bg-[#F5C451]/10 border border-[#F5C451]/40 p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#F5C451]/20 border border-[#F5C451]/40 flex items-center justify-center mx-auto">
              <Award className="w-8 h-8 text-[#F5C451]" />
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#F5C451]">
              YOU'RE HIRED!
            </h2>
            <p className="text-sm text-slate-300 max-w-lg mx-auto">
              Clipboard-9000 ran out of patience in {roundsPlayed} rounds with {confidence} Confidence remaining. Chipsworth unlocked the{' '}
              <span className="text-[#F5C451] font-semibold">Employee of the Month CEO Outfit</span> across the entire platform!
            </p>
            {lastReaction && (
              <p className="text-xs italic text-cyan-300">{lastReaction.interviewerLine}</p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => startRematch()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Rematch
              </button>
            </div>
          </div>
        )}

        {/* End Screen: FIRED / REJECTED */}
        {phase === 'FIRED' && (
          <div className="rounded-2xl bg-red-500/10 border border-red-500/40 p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-500/20 border border-red-500/40 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-8 h-8 text-red-400" />
            </div>
            <h2 className="font-display text-3xl font-bold text-white">
              We'll get back to you…
            </h2>
            <p className="text-sm text-slate-300 max-w-lg mx-auto">
              Chipsworth’s confidence hit 0 after {roundsPlayed} rounds (Clipboard-9000 had {patience} Patience left). Shake off the cringe and demand a rematch!
            </p>
            {lastReaction && (
              <p className="text-xs italic text-cyan-300">{lastReaction.interviewerLine}</p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => startRematch()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-cyan-500 text-black font-semibold text-sm hover:bg-cyan-400 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Rematch
              </button>
            </div>
          </div>
        )}

        {/* Active Fight Phase */}
        {phase === 'FIGHT' && currentQ && (
          <div className="space-y-6">
            <div
              className={`rounded-2xl border p-5 sm:p-6 ${
                era === '1999'
                  ? 'bg-black border-lime-400'
                  : era === '2077'
                  ? 'bg-[#050C1B] border-fuchsia-400/50 shadow-[0_0_16px_rgba(217,70,239,0.2)]'
                  : era === '2010'
                  ? 'bg-slate-900 border-sky-400/50'
                  : 'bg-black border-cyan-500/40'
              }`}
            >
              <div
                className={`text-xs font-mono font-semibold mb-2 ${
                  era === '1999'
                    ? 'text-lime-400'
                    : era === '2077'
                    ? 'text-fuchsia-300'
                    : era === '2010'
                    ? 'text-cyan-300'
                    : 'text-cyan-400'
                }`}
              >
                {era === '1999'
                  ? 'C:\\HR\\CLIPBOARD9000.EXE >'
                  : era === '2077'
                  ? 'NETLINK // CLIPBOARD-9000:'
                  : 'CLIPBOARD-9000 ASKS:'}
              </div>
              <p
                className={`text-base sm:text-lg font-medium leading-relaxed min-h-[3.5rem] ${
                  era === '1999'
                    ? 'text-lime-300 font-mono'
                    : 'text-white'
                }`}
              >
                {typedText}
                {isTyping && <span className="inline-block w-2 h-5 bg-cyan-400 ml-1 align-middle animate-pulse" />}
              </p>
            </div>

            {wittyStreak >= 2 && (
              <button
                type="button"
                disabled={isTyping}
                onClick={handleCounterQuestion}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-emerald-400 via-[#F5C451] to-red-400 text-black font-bold text-sm shadow-md hover:brightness-105 transition-all flex items-center justify-center gap-2 disabled:opacity-40"
              >
                <Zap className="w-4 h-4" />
                SUPER MOVE: Counter-Question (Deals {wittyStreak >= 3 ? 50 : 35} Patience!)
              </button>
            )}

            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Choose Chipsworth’s reply before the timer expires:
              </div>
              <div className="grid grid-cols-1 gap-3">
                {currentQ.replies.map((reply, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isTyping}
                    onClick={() => handleReply(reply)}
                    className="text-left rounded-xl border px-5 py-4 text-sm transition-colors disabled:opacity-45 bg-black border-white/15 text-slate-100 hover:border-[#F5C451]/60 hover:bg-[#121216]"
                  >
                    <span className="font-mono text-xs font-bold text-[#F5C451] mr-2.5">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {reply.text}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reaction Phase */}
        {phase === 'REACTION' && lastReaction && (
          <div className="rounded-2xl bg-black border border-white/10 p-6 space-y-4">
            <div
              className={`inline-flex items-center gap-2 text-xs font-bold tracking-wider uppercase ${
                lastReaction.isGood ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              {lastReaction.badge}
            </div>
            <p className="text-sm text-slate-300">{lastReaction.detail}</p>
            <div className="rounded-xl bg-[#0B0B0D] border border-cyan-500/35 p-4 text-sm text-cyan-200">
              {lastReaction.interviewerLine}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={nextRound}
                className="px-6 py-2.5 rounded-lg bg-[#F5C451] text-black font-semibold text-sm hover:bg-yellow-300 transition-colors"
              >
                Next Question
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
