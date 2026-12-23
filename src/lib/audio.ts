let context: AudioContext | null = null;
let muted = false;
let unlocked = false;

function ctx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

export function setMuted(next: boolean): void {
  muted = next;
}

export function isMuted(): boolean {
  return muted;
}

export function getAudioContext(): AudioContext | null {
  return ctx();
}

export function isAudioUnlocked(): boolean {
  return unlocked && ctx()?.state === "running";
}

/** Must run synchronously inside a user gesture on iOS Safari. */
export function unlockAudioFromGesture(): AudioContext | null {
  const audio = ctx();
  if (!audio) return null;
  if (audio.state === "suspended") {
    void audio.resume();
  }
  try {
    const buffer = audio.createBuffer(1, 1, 22050);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start(0);
  } catch {
    // Some engines reject a second silent start; resume() is the important part.
  }
  unlocked = audio.state === "running" || audio.state === "suspended";
  return audio;
}

export async function readyAudio(): Promise<AudioContext | null> {
  const audio = ctx();
  if (!audio) return null;
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      return audio;
    }
  }
  return audio;
}

async function ready(): Promise<AudioContext | null> {
  return readyAudio();
}

function tone(
  audio: AudioContext,
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  delay = 0,
): void {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, audio.currentTime + delay);
  gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + delay + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(audio.currentTime + delay);
  osc.stop(audio.currentTime + delay + duration + 0.02);
}

export function playSoundToggleChime(): void {
  if (muted) return;
  const audio = unlockAudioFromGesture();
  if (!audio) return;
  tone(audio, 880, 0.07, "triangle", 0.045);
  tone(audio, 1174.7, 0.09, "sine", 0.03, 0.05);
}

export async function playPin(): Promise<void> {
  if (muted) return;
  const audio = await ready();
  if (!audio) return;
  tone(audio, 740, 0.08, "triangle", 0.05);
}

export async function playHit(): Promise<void> {
  if (muted) return;
  const audio = await ready();
  if (!audio) return;
  tone(audio, 523.25, 0.28, "sine", 0.06, 0);
  tone(audio, 659.25, 0.32, "sine", 0.05, 0.06);
  tone(audio, 783.99, 0.4, "sine", 0.045, 0.12);
}

export async function playMiss(): Promise<void> {
  if (muted) return;
  const audio = await ready();
  if (!audio) return;
  tone(audio, 140, 0.18, "sine", 0.07);
}

export async function playBirdCall(speciesId: string): Promise<void> {
  const { playBirdsong } = await import("@/lib/birdAudio");
  await playBirdsong(speciesId);
}

export function resetAudioEngineForTests(): void {
  context = null;
  muted = false;
  unlocked = false;
}
