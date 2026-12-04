import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { TimeEra, useEra } from './EraContext';

export type MascotMood = 'HAPPY' | 'BORED' | 'MISSED YOU' | 'ANNOYED' | 'NEUTRAL' | 'SAD' | 'SCARED' | 'SMUG';

export type MascotAction =
  | 'CLICK'
  | 'SCROLL_BOTTOM'
  | 'TYPING'
  | 'HOVER_IMAGE'
  | 'COPY'
  | 'DOUBLE_CLICK'
  | 'RESIZE';

export interface InterviewRecord {
  wins: number;
  losses: number;
  hiredUnlocked: boolean;
}

interface MascotContextValue {
  mood: MascotMood;
  moodVersion: number;
  comment: string;
  bubbleVisible: boolean;
  interviewRecord: InterviewRecord;
  ceoOutfitEnabled: boolean;
  setMood: (next: MascotMood) => void;
  speakForAction: (action: MascotAction) => void;
  announceText: (text: string, nextMood?: MascotMood, persist?: boolean) => void;
  notifyRunaway: (stage: 'EVADE' | 'SURRENDER') => void;
  recordInterviewOutcome: (result: 'WIN' | 'LOSS') => void;
  toggleCeoOutfit: () => void;
}

const INTERVIEW_STORAGE_KEY = 'fcn_interview_record_v1';

function loadInterviewRecord(): InterviewRecord {
  try {
    const raw = localStorage.getItem(INTERVIEW_STORAGE_KEY);
    if (!raw) return { wins: 0, losses: 0, hiredUnlocked: false };
    const parsed = JSON.parse(raw) as Partial<InterviewRecord>;
    return {
      wins: typeof parsed.wins === 'number' ? parsed.wins : 0,
      losses: typeof parsed.losses === 'number' ? parsed.losses : 0,
      hiredUnlocked: Boolean(parsed.hiredUnlocked),
    };
  } catch {
    return { wins: 0, losses: 0, hiredUnlocked: false };
  }
}

const MascotContext = createContext<MascotContextValue>({
  mood: 'HAPPY',
  moodVersion: 0,
  comment: '',
  bubbleVisible: false,
  interviewRecord: { wins: 0, losses: 0, hiredUnlocked: false },
  ceoOutfitEnabled: false,
  setMood: () => {},
  speakForAction: () => {},
  announceText: () => {},
  notifyRunaway: () => {},
  recordInterviewOutcome: () => {},
  toggleCeoOutfit: () => {},
});

const MOOD_LINES: Record<MascotMood, Record<MascotAction, string[]>> = {
  HAPPY: {
    CLICK: [
      'Bold click! That felt like a high-roller move.',
      'Ooh, decisive! The velvet tables approve.',
      'Click, clack, stack those virtual chips!',
    ],
    SCROLL_BOTTOM: [
      'Bottom of the felt already? Ready to play?',
      'You checked the fine print—now let the cards fly!',
      'Down at the footer! Fancy a round of Blackjack?',
    ],
    TYPING: [
      'Typing furiously—crafting your winning alias?',
      'Those keystrokes sound lucky tonight!',
      'Looking for someone on the leaderboard?',
    ],
    HOVER_IMAGE: [
      'Admiring the house photography? Classy taste.',
      'Careful, staring at the felt too long is hypnotic.',
      'Shine bright like 24-karat virtual gold!',
    ],
    COPY: [
      'Copying that? Must be top-secret VIP strategy.',
      'Ctrl+C! Sharing the festival hype with friends?',
      'Save that receipt—every chip counts!',
    ],
    DOUBLE_CLICK: [
      'Double-click! Going all-in with that mouse?',
      'Twice the clicks, twice the festival spirit!',
    ],
    RESIZE: [
      'Stretching the velvet floor to fit your screen!',
      'Re-angling the casino lights for your viewport.',
    ],
  },
  BORED: {
    CLICK: [
      'Oh look, a pulse! Thanks for finally clicking something.',
      'Wait, you DO know how the mouse works!',
      'A click! Should I throw confetti or deal a card?',
    ],
    SCROLL_BOTTOM: [
      'Scrolling all the way down just to avoid placing a bet?',
      'Nothing hidden down there except my dwindling patience.',
    ],
    TYPING: [
      'Searching for your dignity too, or just a username?',
      'Oh, typing now? Take your time, I only waited 15 seconds.',
      'Writing a novel instead of flipping a coin?',
    ],
    HOVER_IMAGE: [
      'Staring at pictures when the Roulette wheel is right there...',
      'Yes, it is a very pretty picture. Now play something!',
    ],
    COPY: [
      'Copying text? Is this a library or a casino?',
      'Stealing my lines won’t win you virtual chips, pal.',
    ],
    DOUBLE_CLICK: [
      'Double-clicking out of sheer boredom? Same.',
      'Clicking twice won’t wake me up faster.',
    ],
    RESIZE: [
      'Resizing the window as a hobby now? Bold.',
      'Squishing me won’t make me less bored.',
    ],
  },
  'MISSED YOU': {
    CLICK: [
      'Yes! Keep clicking right here—don’t leave me again!',
      'Every click since you returned is music to my rim!',
    ],
    SCROLL_BOTTOM: [
      'Checking every corner now that you’re back? Adorable.',
      'Stay right here at the bottom with me for a bit!',
    ],
    TYPING: [
      'Tell me you missed me while you were in that other tab!',
      'Typing sweet nothings to your favorite Pit Boss?',
    ],
    HOVER_IMAGE: [
      'Looking at our tables again? I knew you’d come back.',
      'Admit it—those other browser tabs lacked our sparkle.',
    ],
    COPY: [
      'Taking notes now that you returned? I’m flattered.',
      'Copying memories from our reunion!',
    ],
    DOUBLE_CLICK: [
      'Double-click! You really ARE excited to be back!',
      'So eager since coming back from that other tab!',
    ],
    RESIZE: [
      'Making room for our grand reunion!',
      'Adjusting the spotlight now that you’re home.',
    ],
  },
  ANNOYED: {
    CLICK: [
      'Click, click, click—easy on the felt, tiger.',
      'Are you clicking with purpose or just harassing the UI?',
      'Still mashing buttons after chasing mine around?',
    ],
    SCROLL_BOTTOM: [
      'Running away to the footer now? Hmph.',
      'Scrolling away won’t make me forget that button chase.',
    ],
    TYPING: [
      'Typing an apology to the button you chased?',
      'Let me guess—complaining about my button reflexes?',
    ],
    HOVER_IMAGE: [
      'Hands off the table art while I’m grumpy.',
      'Look with your eyes, not your jittery cursor.',
    ],
    COPY: [
      'Don’t copy my attitude, I trademarked it.',
      'Archiving evidence of our little chase?',
    ],
    DOUBLE_CLICK: [
      'Aggressive double-clicking? Take a breath.',
      'Two clicks won’t intimidate a solid-gold chip.',
    ],
    RESIZE: [
      'Stop shaking the room! My monocle almost slipped.',
      'Resizing the whole casino now? Unbelievable.',
    ],
  },
  NEUTRAL: {
    CLICK: [
      'Noted. Average rating is right in the middle—could go either way.',
      'Steady click. Let us earn a 5-star review next!',
    ],
    SCROLL_BOTTOM: [
      'Checking every review on the ledger? Reasonable.',
      'Down at the bottom—3.8 stars means room to shine.',
    ],
    TYPING: [
      'Writing a review to push us to 4.0 stars?',
      'Keystrokes noted in the Feedback Ledger.',
    ],
    HOVER_IMAGE: [
      'Inspecting the player portraits on the ledger?',
      'Base64 photos decoded cleanly—pretty sharp, right?',
    ],
    COPY: [
      'Copying feedback quotes? Make sure to include the 5-star ones!',
      'Ctrl+C on the ledger. Fair and balanced.',
    ],
    DOUBLE_CLICK: [
      'Double-click! Trying to bump our star rating up?',
      'Two clicks—solid, unhurried energy.',
    ],
    RESIZE: [
      'Realigning the Feedback Ledger columns cleanly.',
      'Resizing the window—keeping a level head.',
    ],
  },
  SAD: {
    CLICK: [
      'Sigh… thanks for clicking while I recover from those low stars.',
      'Under 3 stars hurts a solid-gold chip right in the rim.',
    ],
    SCROLL_BOTTOM: [
      'Scrolling away from the low ratings? Same…',
      'Even down here, 2-star loading spinner jokes sting.',
    ],
    TYPING: [
      'Please tell me you are typing a nice 5-star review…',
      'Hopefully that is kind feedback.',
    ],
    HOVER_IMAGE: [
      'Checking who gave us 2 stars? It was the loading spinner fan.',
      'Looking at the portraits while I sulk in 3D.',
    ],
    COPY: [
      'Copying the critical reviews? Go easy on me!',
      'Archiving my humbling Feedback Ledger moment.',
    ],
    DOUBLE_CLICK: [
      'Even two clicks cannot fix a sub-3.0 average alone…',
      'Gentle with the mouse, my confidence is fragile.',
    ],
    RESIZE: [
      'Shrinking the screen won’t shrink those 2-star reviews.',
      'Adjusting the room while I mop up my virtual tears.',
    ],
  },
  SCARED: {
    CLICK: [
      'HELP! Type "rescue" or click Clipboard-9000’s loose cyan bolt!',
      'Don’t just click—get me out of this pixel cage!',
    ],
    SCROLL_BOTTOM: [
      'Even the footer fell off! Please type "rescue"!',
      'Help! Everything is tilting—whisper "rescue"!',
    ],
    TYPING: [
      'Keep typing! Whisper "rescue" to unlock this cage!',
      'Almost there—the secret word is "rescue"!',
    ],
    HOVER_IMAGE: [
      'Clipboard-9000 is watching! Click its glowing loose power bolt!',
      'Save me! Type "rescue" or click the cage padlock!',
    ],
    COPY: [
      'No time for copying—type "rescue" to save me!',
      'SOS! Clipboard-9000 locked me in here!',
    ],
    DOUBLE_CLICK: [
      'Double-click won’t cut these bars—type "rescue" or hit the cyan bolt!',
      'Help! Help! Type "rescue"!',
    ],
    RESIZE: [
      'Stop shaking the cage!! Type "rescue" to free me!',
      'My golden rim is rattling—please rescue me!',
    ],
  },
  SMUG: {
    CLICK: [
      'Clicking submit without fixing that typo? Bold strategy.',
      'Mmm, still eyeing those red-outlined fields, are we?',
    ],
    SCROLL_BOTTOM: [
      'Scrolling away won’t validate your form fields, VIP!',
      'Running down to the footer from a little form roast?',
    ],
    TYPING: [
      'Ooh, fixing that input! Let’s see if this one passes muster.',
      'Type carefully—my monocle catches every stray character.',
    ],
    HOVER_IMAGE: [
      'Admiring the tables while your form still needs a quick fix?',
      'That photography is 10/10. Unlike that date field.',
    ],
    COPY: [
      'Copying my best roasts? Feel free to frame them.',
      'Ctrl+C! Saving that tip for next time?',
    ],
    DOUBLE_CLICK: [
      'Two clicks still won’t turn gibberish into an email address.',
      'Double-clicking won’t intimidate a smug Pit Boss!',
    ],
    RESIZE: [
      'Making the window wider won’t stretch a 2-letter name!',
      'Nice viewport resize—still waiting on clean form data.',
    ],
  },
};

const BORED_WINBACK_LINES = [
  'Hello? Did you fall asleep at the felt? Toss a chip!',
  'Fifteen seconds of silence... I am literally spinning in 3D for you!',
  'Excuse me, VIP! These virtual chips aren’t going to wager themselves.',
];

const MISSED_YOU_LINES = [
  'You came back! I thought you eloped with another tab!',
  'Missed me? Admit it—no other tab shines like this.',
  'Welcome back! My 3D gold rim was getting lonely.',
];

const RUNAWAY_MOCK_LINES = [
  'Too slow! That button has commitment issues.',
  'Whoa—missed! Try chasing a Roulette ball instead.',
  'Nice try! Have you considered keyboard Tab + Enter?',
  'Stop poking it! It clearly needs personal space.',
];

const ERA_TRANSITION_LINES: Record<TimeEra, string> = {
  '1999': 'Hold on, this is loading on dial-up… please don’t pick up the landline!',
  '2010': 'Ooh, glossy Web 2.0 gradients and drop shadows! Look how shiny my rim is!',
  '2077': 'Hologram link online. Welcome to Neon Casino 2077, choom.',
  now: 'Back to the present! Crisp felt, 24k gold, zero dial-up static.',
};

const ERA_ACTION_LINES: Record<Exclude<TimeEra, 'now'>, Record<MascotAction, string[]>> = {
  '1999': {
    CLICK: [
      'Hold on, this is loading on dial-up… that click rides a 56k modem!',
      'Click logged in Netscape Navigator! Wait 3 business days for chips.',
    ],
    SCROLL_BOTTOM: [
      'Scrolled past the guestbook and visitor #000042! Sign the ledger!',
      'Down below the <BLINK> banner! Pure 1999 HTML table magic.',
    ],
    TYPING: [
      'Typing at 14.4 kbps? Watch out for the Y2K bug!',
      'Comic Sans makes every single keystroke 200% more dramatic.',
    ],
    HOVER_IMAGE: [
      'Hold on, this JPG is still interlacing line by line on dial-up…',
      '256-color dithering! Peak 1999 casino luxury.',
    ],
    COPY: [
      'Copying HTML? Guarding our guestbook with my pixelated life!',
      'Ctrl+C straight into Notepad.exe! Classic webmaster move.',
    ],
    DOUBLE_CLICK: [
      'Double-clicking like it is a Windows 98 desktop shortcut!',
      'Whoa—two clicks! My Pentium II fan just spun up!',
    ],
    RESIZE: [
      'Best viewed at 800x600! Careful resizing those nested frames!',
      'Resizing the window in 1999? Bold CRT energy.',
    ],
  },
  '2010': {
    CLICK: [
      'So glossy! Clicking Aero glass buttons feels straight out of 2010.',
      'Tap that shiny Web 2.0 bevel—extra drop shadow included!',
    ],
    SCROLL_BOTTOM: [
      'All the way down the glossy gradient page! Needs more lens flare.',
      'Bottom of the Web 2.0 lounge! Very Frutiger Aero.',
    ],
    TYPING: [
      'Posting your chip streak to your 2010 blogroll? #Winning',
      'Typing with maximum glossy specular highlight!',
    ],
    HOVER_IMAGE: [
      'Look at those smooth 2010 reflections and drop shadows!',
      'High-definition rounded corners—future of the web right here.',
    ],
    COPY: [
      'Copying that for a glossy forum signature?',
      'Ctrl+C! Certified Web 2.0 fresh.',
    ],
    DOUBLE_CLICK: [
      'Double-click! Extra Aero shine unlocked!',
      'Two taps on the glass—careful not to smudge my gloss!',
    ],
    RESIZE: [
      'Reflowing glossy gradients for your widescreen monitor!',
      'Stretching the Web 2.0 chrome across the viewport.',
    ],
  },
  '2077': {
    CLICK: [
      'Neural click logged on the neon grid. High-roller cyberware!',
      'Photon switch engaged! Stacking quantum virtual chips.',
    ],
    SCROLL_BOTTOM: [
      'Scanning lower sectors of Neon Casino 2077. Jack into Blackjack?',
      'Holo-deck floor reached—glowing cyan borders holding steady.',
    ],
    TYPING: [
      'Routing keystrokes straight through the cyber-mainframe?',
      'Careful, netrunner—that field has encrypted casino ICE.',
    ],
    HOVER_IMAGE: [
      'Inspecting the holo-tables? Real-time raytraced virtual felt.',
      'Pure cyber-gold projection. Zero physical pixels harmed.',
    ],
    COPY: [
      'Downloading encrypted chip telemetry to your neural deck?',
      'Data-shard copied! Keep those 2077 odds classified.',
    ],
    DOUBLE_CLICK: [
      'Double-pulse cyber click! Overclocking the neon grid!',
      'Two taps at light speed—my cyborg monocle just zoomed in!',
    ],
    RESIZE: [
      'Recalibrating holographic viewport matrix!',
      'Resizing the cyber-grid—all neon scanlines locked.',
    ],
  },
};

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const { era } = useEra();
  const [mood, setMoodState] = useState<MascotMood>('HAPPY');
  const [moodVersion, setMoodVersion] = useState(0);
  const [comment, setComment] = useState('Welcome to FEST CASINO NIGHT! Tap anything to start.');
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [interviewRecord, setInterviewRecord] = useState<InterviewRecord>(() => loadInterviewRecord());
  const [ceoOutfitEnabled, setCeoOutfitEnabled] = useState<boolean>(() => loadInterviewRecord().hiredUnlocked);
  const eraRef = useRef<TimeEra>(era);
  const prevEraRef = useRef<TimeEra>(era);

  const moodRef = useRef<MascotMood>('HAPPY');
  const lastCommentAtRef = useRef<number>(0);
  const lastLineByKeyRef = useRef<Record<string, string>>({});
  const fadeTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const queuedTimerRef = useRef<number | null>(null);
  const wasHiddenRef = useRef<boolean>(false);
  const atBottomRef = useRef<boolean>(false);
  const boredSinceRef = useRef<number>(0);

  const setMood = useCallback((next: MascotMood) => {
    if (moodRef.current !== next) {
      moodRef.current = next;
      setMoodState(next);
      setMoodVersion((v) => v + 1);
      if (next === 'BORED') {
        boredSinceRef.current = Date.now();
      }
    }
  }, []);

  const pickNonRepeating = useCallback((key: string, pool: string[]): string => {
    const prev = lastLineByKeyRef.current[key];
    const candidates = pool.length > 1 ? pool.filter((l) => l !== prev) : pool;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
    lastLineByKeyRef.current[key] = chosen;
    return chosen;
  }, []);

  const showBubbleNow = useCallback((text: string, persist = false) => {
    lastCommentAtRef.current = Date.now();
    setComment(text);
    setBubbleVisible(true);

    if (fadeTimerRef.current) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (!persist) {
      fadeTimerRef.current = window.setTimeout(() => {
        setBubbleVisible(false);
      }, 3000);
    }
  }, []);

  const speakRateLimited = useCallback(
    (text: string, allowQueue = false) => {
      const elapsed = Date.now() - lastCommentAtRef.current;
      if (elapsed >= 2000) {
        if (queuedTimerRef.current) {
          window.clearTimeout(queuedTimerRef.current);
          queuedTimerRef.current = null;
        }
        showBubbleNow(text);
      } else if (allowQueue) {
        if (queuedTimerRef.current) {
          window.clearTimeout(queuedTimerRef.current);
        }
        queuedTimerRef.current = window.setTimeout(() => {
          showBubbleNow(text);
          queuedTimerRef.current = null;
        }, 2000 - elapsed);
      }
    },
    [showBubbleNow]
  );

  const speakForAction = useCallback(
    (action: MascotAction) => {
      const activeMood = moodRef.current;
      if (activeMood === 'SCARED') return;
      const activeEra = eraRef.current;
      const useEraPool =
        activeEra !== 'now' && (activeMood === 'HAPPY' || Math.random() < 0.7);
      const pool = useEraPool
        ? ERA_ACTION_LINES[activeEra][action]
        : MOOD_LINES[activeMood][action];
      const key = useEraPool ? `${activeEra}_${action}` : `${activeMood}_${action}`;
      const line = pickNonRepeating(key, pool);
      speakRateLimited(line, false);

      // If Chipsworth was BORED or MISSED YOU and user engages, restore HAPPY after delivering mood-matched line
      if ((activeMood === 'BORED' && Date.now() - boredSinceRef.current > 1200) || activeMood === 'MISSED YOU') {
        window.setTimeout(() => {
          if (moodRef.current === activeMood) {
            setMood('HAPPY');
          }
        }, 2400);
      }
    },
    [pickNonRepeating, setMood, speakRateLimited]
  );

  useEffect(() => {
    eraRef.current = era;
    if (prevEraRef.current !== era) {
      prevEraRef.current = era;
      setMoodVersion((v) => v + 1);
      if (moodRef.current !== 'SCARED') {
        showBubbleNow(ERA_TRANSITION_LINES[era]);
      }
    }
  }, [era, showBubbleNow]);

  const announceText = useCallback(
    (text: string, nextMood?: MascotMood, persist = false) => {
      if (nextMood) {
        setMood(nextMood);
      }
      showBubbleNow(text, persist);
    },
    [setMood, showBubbleNow]
  );

  const notifyRunaway = useCallback(
    (stage: 'EVADE' | 'SURRENDER') => {
      if (stage === 'EVADE') {
        setMood('ANNOYED');
        const line = pickNonRepeating('RUNAWAY_MOCK', RUNAWAY_MOCK_LINES);
        speakRateLimited(line, false);
      } else {
        setMood('HAPPY');
        speakRateLimited('Fine. You win.', true);
      }
    },
    [pickNonRepeating, setMood, speakRateLimited]
  );

  const recordInterviewOutcome = useCallback(
    (result: 'WIN' | 'LOSS') => {
      setInterviewRecord((prev) => {
        const next: InterviewRecord = {
          wins: prev.wins + (result === 'WIN' ? 1 : 0),
          losses: prev.losses + (result === 'LOSS' ? 1 : 0),
          hiredUnlocked: prev.hiredUnlocked || result === 'WIN',
        };
        try {
          localStorage.setItem(INTERVIEW_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage quota errors
        }
        return next;
      });
      if (result === 'WIN') {
        setCeoOutfitEnabled(true);
        setMood('HAPPY');
        showBubbleNow('I GOT HIRED! CEO Outfit & Employee of the Month unlocked!');
      } else {
        setMood('BORED');
        showBubbleNow('They said "We will get back to you"... Rematch time!');
      }
    },
    [setMood, showBubbleNow]
  );

  const toggleCeoOutfit = useCallback(() => {
    setCeoOutfitEnabled((prev) => !prev);
  }, []);

  // Initial welcome bubble fade after 3 seconds
  useEffect(() => {
    fadeTimerRef.current = window.setTimeout(() => {
      setBubbleVisible(false);
    }, 3000);
    return () => {
      if (fadeTimerRef.current) window.clearTimeout(fadeTimerRef.current);
      if (queuedTimerRef.current) window.clearTimeout(queuedTimerRef.current);
    };
  }, []);

  // 15-second idle timer -> BORED mood + visibilitychange -> MISSED YOU mood
  useEffect(() => {
    const resetIdleTimer = () => {
      if (idleTimerRef.current) {
        window.clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = window.setTimeout(() => {
        if (!document.hidden && moodRef.current !== 'SCARED') {
          setMood('BORED');
          const line = pickNonRepeating('BORED_WINBACK', BORED_WINBACK_LINES);
          speakRateLimited(line, true);
        }
      }, 15_000);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        wasHiddenRef.current = true;
      } else if (wasHiddenRef.current) {
        wasHiddenRef.current = false;
        if (moodRef.current !== 'SCARED') {
          setMood('MISSED YOU');
          setMoodVersion((v) => v + 1);
          const line = pickNonRepeating('MISSED_YOU', MISSED_YOU_LINES);
          speakRateLimited(line, true);
        }
        resetIdleTimer();
      }
    };

    resetIdleTimer();
    window.addEventListener('mousemove', resetIdleTimer, { passive: true });
    window.addEventListener('keydown', resetIdleTimer, { passive: true });
    window.addEventListener('scroll', resetIdleTimer, { passive: true });
    window.addEventListener('click', resetIdleTimer, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      window.removeEventListener('mousemove', resetIdleTimer);
      window.removeEventListener('keydown', resetIdleTimer);
      window.removeEventListener('scroll', resetIdleTimer);
      window.removeEventListener('click', resetIdleTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [pickNonRepeating, setMood, speakRateLimited]);

  // Global action listeners: click, scroll, input, mouseover (images), copy, dblclick, resize
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-mascot-widget="true"]')) return;
      if (target.closest('[data-runaway-evading="true"]')) return;
      if (target.closest('button, a')) {
        speakForAction('CLICK');
      }
    };

    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 100) return;
      const nearBottom = window.scrollY >= scrollable - 40;
      if (nearBottom && !atBottomRef.current) {
        atBottomRef.current = true;
        speakForAction('SCROLL_BOTTOM');
      } else if (!nearBottom) {
        atBottomRef.current = false;
      }
    };

    const onInput = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
        speakForAction('TYPING');
      }
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'IMG' || target.closest('[role="img"]')) {
        speakForAction('HOVER_IMAGE');
      }
    };

    const onCopy = () => {
      speakForAction('COPY');
    };

    const onDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-mascot-widget="true"]')) return;
      speakForAction('DOUBLE_CLICK');
    };

    const onResize = () => {
      speakForAction('RESIZE');
    };

    document.addEventListener('click', onClick, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('input', onInput, true);
    document.addEventListener('mouseover', onMouseOver, true);
    document.addEventListener('copy', onCopy, true);
    document.addEventListener('dblclick', onDblClick, true);
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('input', onInput, true);
      document.removeEventListener('mouseover', onMouseOver, true);
      document.removeEventListener('copy', onCopy, true);
      document.removeEventListener('dblclick', onDblClick, true);
      window.removeEventListener('resize', onResize);
    };
  }, [speakForAction]);

  return (
    <MascotContext.Provider
      value={{
        mood,
        moodVersion,
        comment,
        bubbleVisible,
        interviewRecord,
        ceoOutfitEnabled,
        setMood,
        speakForAction,
        announceText,
        notifyRunaway,
        recordInterviewOutcome,
        toggleCeoOutfit,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
}

export function useMascot() {
  return useContext(MascotContext);
}
