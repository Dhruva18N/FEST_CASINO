import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useMascot } from './MascotContext';
import { playLossSound, playWinSound } from '../lib/sound';

export type TakeoverPhase = 'IDLE' | 'BREAKING' | 'OCCUPIED' | 'RESCUING' | 'RESCUED';

interface TakeoverContextValue {
  phase: TakeoverPhase;
  rescue: () => void;
}

const TakeoverContext = createContext<TakeoverContextValue>({
  phase: 'IDLE',
  rescue: () => {},
});

const PLEA_LINES = [
  'HELP! Clipboard-9000 locked me in this cage! Psst… type "rescue" on your keyboard to break me out!',
  'SOS!! Don’t leave me with Pixel Penny Arcade! Psst… click the loose cyan bolt on Clipboard-9000’s corner!',
  'I’m trapped! Whisper the secret word "rescue" (or press Alt+R) to reverse the takeover!',
];

export function TakeoverProvider({
  children,
  paused = false,
}: {
  children: React.ReactNode;
  paused?: boolean;
}) {
  const { announceText, setMood } = useMascot();
  const [phase, setPhase] = useState<TakeoverPhase>('IDLE');
  const phaseRef = useRef<TakeoverPhase>('IDLE');
  const keyBufferRef = useRef<string>('');
  const pleaIdxRef = useRef<number>(0);

  useEffect(() => {
    phaseRef.current = phase;
    const body = document.body;
    body.classList.remove('takeover-breaking', 'takeover-occupied', 'takeover-rescuing');
    if (phase === 'BREAKING') {
      body.classList.add('takeover-breaking');
    } else if (phase === 'OCCUPIED') {
      body.classList.add('takeover-occupied');
    } else if (phase === 'RESCUING') {
      body.classList.add('takeover-rescuing');
    }
  }, [phase]);

  // Schedule Hostile Takeover randomly between 34s and 48s after entering the site (within 30-60s window)
  useEffect(() => {
    if (paused) return;
    const delayMs = 34_000 + Math.floor(Math.random() * 14_000);
    let occupyTimer: number | null = null;

    const triggerTimer = window.setTimeout(() => {
      if (phaseRef.current !== 'IDLE') return;
      setPhase('BREAKING');
      playLossSound();
      announceText(
        'WAIT—what is shaking?! Something is breaking the casino!!',
        'SCARED',
        true
      );

      occupyTimer = window.setTimeout(() => {
        if (phaseRef.current === 'BREAKING') {
          setPhase('OCCUPIED');
          announceText(PLEA_LINES[0], 'SCARED', true);
        }
      }, 5000);
    }, delayMs);

    return () => {
      window.clearTimeout(triggerTimer);
      if (occupyTimer) window.clearTimeout(occupyTimer);
    };
  }, [announceText, paused]);

  // Rotate Chipsworth's trapped pleas & whispered rescue hints while occupied
  useEffect(() => {
    if (phase !== 'OCCUPIED') return;
    const id = window.setInterval(() => {
      pleaIdxRef.current = (pleaIdxRef.current + 1) % PLEA_LINES.length;
      announceText(PLEA_LINES[pleaIdxRef.current], 'SCARED', true);
    }, 3600);
    return () => window.clearInterval(id);
  }, [phase, announceText]);

  const rescue = useCallback(() => {
    if (phaseRef.current !== 'OCCUPIED' && phaseRef.current !== 'BREAKING') return;
    setPhase('RESCUING');
    playWinSound();
    announceText('YES!! Reversing the destruction—HOLD ON!!', 'HAPPY', true);

    window.setTimeout(() => {
      setPhase('RESCUED');
      setMood('HAPPY');
      announceText(
        'FREEDOM! Everything snapped back into place—thank you, hero!',
        'HAPPY',
        false
      );
    }, 2600);
  }, [announceText, setMood]);

  // Secret keyboard rescue trick: type "rescue" anywhere or press Alt+R
  useEffect(() => {
    if (phase !== 'OCCUPIED' && phase !== 'BREAKING') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'r') {
        e.preventDefault();
        rescue();
        return;
      }

      if (e.key.length === 1 && /^[a-z]$/i.test(e.key)) {
        keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-12);
        if (keyBufferRef.current.endsWith('rescue')) {
          keyBufferRef.current = '';
          rescue();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, rescue]);

  return (
    <TakeoverContext.Provider value={{ phase, rescue }}>
      {children}
    </TakeoverContext.Provider>
  );
}

export function useTakeover() {
  return useContext(TakeoverContext);
}
