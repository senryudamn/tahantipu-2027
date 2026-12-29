// Safe, offline-ready Web Audio synthesizer for horror ambience, tactile FNAF foley, and loud screaming beaver meme audio.
let sharedCtx: AudioContext | null = null;
let lastTickAt = 0;
let ambientNodes: { osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode } | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function setHorrorAmbience(active: boolean, muted: boolean, intensity = 0.35): void {
  if (muted || !active) {
    if (ambientNodes) {
      try {
        ambientNodes.gain.gain.setTargetAtTime(0.0001, sharedCtx?.currentTime ?? 0, 0.15);
        ambientNodes.osc1.stop((sharedCtx?.currentTime ?? 0) + 0.22);
        ambientNodes.osc2.stop((sharedCtx?.currentTime ?? 0) + 0.22);
      } catch {
        // ignore stopped oscillators
      }
      ambientNodes = null;
    }
    return;
  }

  const ctx = getCtx();
  if (!ctx) return;
  if (ambientNodes) {
    ambientNodes.gain.gain.setTargetAtTime(0.014 + intensity * 0.022, ctx.currentTime, 0.3);
    return;
  }

  const now = ctx.currentTime;
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = "sine";
  osc1.frequency.setValueAtTime(52, now);
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(78.5, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(160, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(0.014 + intensity * 0.022, now + 0.6);

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  ambientNodes = { osc1, osc2, gain };
}

export function playChairSlide(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.08);
  osc.frequency.exponentialRampToValueAtTime(110, now + 0.16);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playDialTick(muted: boolean): void {
  if (muted) return;
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 45) return;
  lastTickAt = nowMs;

  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(980, now);
  osc.frequency.exponentialRampToValueAtTime(420, now + 0.02);
  gain.gain.setValueAtTime(0.035, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.03);
}

export function playStampThud(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);

  gain.gain.setValueAtTime(0.24, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playXrayScan(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.09);

  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Multi-formant Loud Screaming Beaver / Marmot ("AAAUUUUGHHH!!") audio meme synthesizer.
 */
export function playStickerPrankBlast(
  muted: boolean,
  volumePercent = 85,
  _art: "cat" | "rooster" | "mic" | "beaver" = "beaver"
): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const scale = Math.max(0.08, Math.min(1, volumePercent / 100));
  const peakGain = 0.24 * scale;
  const now = ctx.currentTime;

  // Dual detuned vocal sawtooths shaped by a resonant mouth formant bandpass filter
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const formant = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = "sawtooth";
  osc2.type = "sawtooth";

  // Classic marmot/beaver "Aaa-AAAAUUUUGHHH!" pitch arc
  osc1.frequency.setValueAtTime(340, now);
  osc1.frequency.exponentialRampToValueAtTime(690, now + 0.12);
  osc1.frequency.setValueAtTime(685, now + 0.55);
  osc1.frequency.exponentialRampToValueAtTime(470, now + 0.92);

  osc2.frequency.setValueAtTime(685, now);
  osc2.frequency.exponentialRampToValueAtTime(1360, now + 0.12);
  osc2.frequency.exponentialRampToValueAtTime(935, now + 0.92);

  // Rapid throat vibrato
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(28, now);
  lfoGain.gain.setValueAtTime(22, now);
  lfo.connect(lfoGain);
  lfoGain.connect(osc1.frequency);

  formant.type = "bandpass";
  formant.frequency.setValueAtTime(1150, now);
  formant.frequency.exponentialRampToValueAtTime(1480, now + 0.22);
  formant.Q.setValueAtTime(2.6, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.04);
  gain.gain.setValueAtTime(peakGain, now + 0.62);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.96);

  osc1.connect(formant);
  osc2.connect(formant);
  formant.connect(gain);
  gain.connect(ctx.destination);

  lfo.start(now);
  osc1.start(now);
  osc2.start(now);
  lfo.stop(now + 0.98);
  osc1.stop(now + 0.98);
  osc2.stop(now + 0.98);
}

export function playSafeChime(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  [523.25, 659.25].forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f, now + i * 0.08);
    gain.gain.setValueAtTime(0.11, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.2);
  });
}

export function playBootRelay(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(110, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.12);
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playChatPop(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(760, now);
  osc.frequency.exponentialRampToValueAtTime(1120, now + 0.055);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playThreatBeep(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.setValueAtTime(660, now + 0.07);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
}

export function playDoorSlam(muted: boolean, closed: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(closed ? 145 : 95, now);
  osc.frequency.exponentialRampToValueAtTime(closed ? 42 : 165, now + 0.16);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);
}

export function playFlashlightClick(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(1400, now);
  osc.frequency.exponentialRampToValueAtTime(650, now + 0.025);
  gain.gain.setValueAtTime(0.05, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

export function playCctvBlip(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(1250, now);
  osc.frequency.exponentialRampToValueAtTime(480, now + 0.06);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playIntelFootsteps(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [0, 0.26, 0.54].forEach((offset, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(74 - idx * 6, now + offset);
    osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.09);
    gain.gain.setValueAtTime(0.14, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 0.12);
  });
}

export function playIntelJumpscare(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  [118, 177, 295, 580, 890].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = i % 2 === 0 ? "sawtooth" : "square";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.linearRampToValueAtTime(freq * 1.18, now + 0.25);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.72);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.78);
  });
}
