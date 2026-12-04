let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  return audioCtx;
}

export function setSoundMuted(value: boolean) {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

export function playTone(freq: number, duration = 0.09, type: OscillatorType = 'sine', gainVal = 0.05) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch {
    // ignore audio failure
  }
}

export function playChipSound() {
  playTone(880, 0.06, 'triangle', 0.04);
}

export function playWinSound() {
  playTone(523.25, 0.1, 'sine', 0.05);
  setTimeout(() => playTone(659.25, 0.1, 'sine', 0.05), 80);
  setTimeout(() => playTone(783.99, 0.18, 'sine', 0.06), 160);
}

export function playLossSound() {
  playTone(260, 0.14, 'triangle', 0.04);
  setTimeout(() => playTone(196, 0.18, 'triangle', 0.04), 100);
}
