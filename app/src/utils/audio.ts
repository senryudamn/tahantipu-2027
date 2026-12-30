// Real YouTube FNAF & screaming beaver MP3 audio engine using Web Audio API gain buses with instant HTMLAudio fallback.
let sharedCtx: AudioContext | null = null;
let sfxBus: GainNode | null = null;
let ambienceBus: GainNode | null = null;
let lastTickAt = 0;

const BASE_URL =
  (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.BASE_URL) || "/";

type ClipKey =
  | "beaver"
  | "door"
  | "cam"
  | "light"
  | "jumpscare"
  | "ambience"
  | "footsteps";

const CLIP_FILES: Record<ClipKey, string> = {
  beaver: `${BASE_URL}audio/beaver-scream.mp3`,
  door: `${BASE_URL}audio/fnaf-door.mp3`,
  cam: `${BASE_URL}audio/fnaf-cam.mp3`,
  light: `${BASE_URL}audio/fnaf-light.mp3`,
  jumpscare: `${BASE_URL}audio/fnaf-jumpscare.mp3`,
  ambience: `${BASE_URL}audio/fnaf-ambience.mp3`,
  footsteps: `${BASE_URL}audio/fnaf-footsteps.mp3`,
};

const decodedBuffers = new Map<ClipKey, AudioBuffer>();
const pendingFetches = new Map<ClipKey, Promise<AudioBuffer | null>>();
let activeAmbienceSource: AudioBufferSourceNode | null = null;
let activeAmbienceEl: HTMLAudioElement | null = null;
let activeBeaverSource: AudioBufferSourceNode | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
    sfxBus = sharedCtx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(sharedCtx.destination);

    ambienceBus = sharedCtx.createGain();
    ambienceBus.gain.value = 0.25;
    ambienceBus.connect(sharedCtx.destination);
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

async function loadClipBuffer(key: ClipKey): Promise<AudioBuffer | null> {
  const existing = decodedBuffers.get(key);
  if (existing) return existing;
  const inflight = pendingFetches.get(key);
  if (inflight) return inflight;

  const ctx = getCtx();
  if (!ctx || typeof fetch === "undefined") return null;

  const task = fetch(CLIP_FILES[key])
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
    .then((buf) => {
      if (buf) decodedBuffers.set(key, buf);
      return buf;
    })
    .catch(() => null);

  pendingFetches.set(key, task);
  return task;
}

export function preloadGameAudio(): void {
  if (typeof window === "undefined") return;
  (Object.keys(CLIP_FILES) as ClipKey[]).forEach((k) => {
    void loadClipBuffer(k);
  });
}

function playSample(
  key: ClipKey,
  gainAmount: number,
  muted: boolean,
  onSourceCreated?: (src: AudioBufferSourceNode) => void
): boolean {
  if (muted) return false;
  const ctx = getCtx();
  if (!ctx || !sfxBus) return false;

  const cached = decodedBuffers.get(key);
  if (cached) {
    const src = ctx.createBufferSource();
    src.buffer = cached;
    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.02, Math.min(1.5, gainAmount)), ctx.currentTime);
    src.connect(g);
    g.connect(sfxBus);
    src.start(0);
    onSourceCreated?.(src);
    return true;
  }

  // Kick off buffer decode for future calls and play directly via Audio element immediately
  void loadClipBuffer(key);
  if (typeof Audio !== "undefined") {
    try {
      const el = new Audio(CLIP_FILES[key]);
      el.volume = Math.max(0.05, Math.min(1, gainAmount));
      void el.play();
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function setHorrorAmbience(active: boolean, muted: boolean, intensity = 0.35): void {
  if (muted || !active) {
    if (activeAmbienceSource) {
      try {
        activeAmbienceSource.stop();
      } catch {
        // ignore stopped source
      }
      activeAmbienceSource = null;
    }
    if (activeAmbienceEl) {
      activeAmbienceEl.pause();
      activeAmbienceEl.currentTime = 0;
      activeAmbienceEl = null;
    }
    return;
  }

  const ctx = getCtx();
  const targetVol = 0.14 + Math.min(1, Math.max(0, intensity)) * 0.18;

  if (ctx && ambienceBus) {
    ambienceBus.gain.setTargetAtTime(targetVol, ctx.currentTime, 0.25);
  }

  if (activeAmbienceSource || activeAmbienceEl) return;

  void loadClipBuffer("ambience").then((buf) => {
    if (!buf || !sharedCtx || !ambienceBus || activeAmbienceSource) return;
    const src = sharedCtx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(ambienceBus);
    src.start(0);
    activeAmbienceSource = src;
  });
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
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.07);
  osc.frequency.exponentialRampToValueAtTime(105, now + 0.14);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.16);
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
  gain.gain.setValueAtTime(0.08, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}

/**
 * Plays the real YouTube Screaming Beaver audio clip (https://youtu.be/eEnZNGHQFNI from 0:02 to end),
 * scaled by speaker volume or muted quietly down to headphone level.
 */
export function playStickerPrankBlast(
  muted: boolean,
  volumePercent = 85,
  _art: "cat" | "rooster" | "mic" | "beaver" = "beaver"
): void {
  if (muted) return;
  if (activeBeaverSource) {
    try {
      activeBeaverSource.stop();
    } catch {
      // ignore
    }
    activeBeaverSource = null;
  }
  const scale = Math.max(0.08, Math.min(1, volumePercent / 100));
  playSample("beaver", 0.95 * scale, muted, (src) => {
    activeBeaverSource = src;
  });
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
  preloadGameAudio();
  if (muted) return;
  playSample("cam", 0.45, muted);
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

export function playDoorSlam(muted: boolean, _closed: boolean): void {
  playSample("door", 0.72, muted);
}

export function playFlashlightClick(muted: boolean): void {
  playSample("light", 0.55, muted);
}

export function playCctvBlip(muted: boolean): void {
  playSample("cam", 0.62, muted);
}

export function playIntelFootsteps(muted: boolean): void {
  playSample("footsteps", 0.65, muted);
}

export function playIntelJumpscare(muted: boolean): void {
  playSample("jumpscare", 0.85, muted);
}

/**
 * Synthesizes loud close-mic black plastic bag crinkling & muffled breathing struggle
 * as the Intel abducts the player by pulling a plastic sack over the camera.
 */
export function playPlasticBagRustle(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const duration = 1.65;
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const t = i / ctx.sampleRate;
    const burst =
      Math.sin(t * 28) * 0.4 + Math.sin(t * 63) * 0.35 + (Math.random() * 2 - 1) * 0.65;
    const env = Math.min(1, t * 8) * Math.max(0.15, 1 - t / duration);
    data[i] = burst * env * (Math.random() > 0.35 ? 1 : 0.3);
  }

  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const bandpass = ctx.createBiquadFilter();
  bandpass.type = "bandpass";
  bandpass.frequency.setValueAtTime(2400, ctx.currentTime);
  bandpass.frequency.exponentialRampToValueAtTime(1100, ctx.currentTime + duration);
  bandpass.Q.setValueAtTime(1.4, ctx.currentTime);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.42, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + duration);

  src.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playPosterHonk(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(490, now + 0.08);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
  gain.gain.setValueAtTime(0.14, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.17);
}

export function playPowerDown(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(34, now + 1.15);
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 1.25);
}

export function playWindowScare(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  [185, 277, 415].forEach((freq) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.92, now + 0.35);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  });
}

export function playBreakerClack(muted: boolean, powerRestored: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(powerRestored ? 150 : 95, now);
  osc.frequency.exponentialRampToValueAtTime(powerRestored ? 380 : 48, now + 0.09);
  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

export function playScanComplete(muted: boolean): void {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(990, now + 0.08);
  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.12);
}
