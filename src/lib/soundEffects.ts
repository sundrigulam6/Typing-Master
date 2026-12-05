let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playKeyClick(isCorrect: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isCorrect ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(isCorrect ? 620 : 190, ctx.currentTime);
    gain.gain.setValueAtTime(isCorrect ? 0.045 : 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isCorrect ? 0.045 : 0.09));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isCorrect ? 0.05 : 0.095));
  } catch {
    // Ignore audio context restrictions
  }
}

export function playLevelCompleteChime(passed: boolean) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const notes = passed ? [523.25, 659.25, 783.99] : [329.63, 277.18];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = ctx.currentTime + idx * 0.08;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(0.06, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.23);
    });
  } catch {
    // Ignore audio restrictions
  }
}
