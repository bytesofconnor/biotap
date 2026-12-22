let context: AudioContext | null = null;
let muted = false;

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

async function ready(): Promise<AudioContext | null> {
  const audio = ctx();
  if (!audio) return null;
  if (audio.state === "suspended") {
    await audio.resume();
  }
  return audio;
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

function motifFor(speciesId: string): number[] {
  let hash = 0;
  for (let i = 0; i < speciesId.length; i++) {
    hash = (hash * 33 + speciesId.charCodeAt(i)) >>> 0;
  }
  const base = 620 + (hash % 480);
  return [base, base * 1.18, base * 0.92, base * 1.32, base * 1.08];
}

export async function playBirdCall(speciesId: string): Promise<void> {
  if (muted) return;
  const audio = await ready();
  if (!audio) return;
  const notes = motifFor(speciesId);
  notes.forEach((freq, index) => {
    tone(audio, freq, 0.16, index % 2 === 0 ? "sine" : "triangle", 0.045, index * 0.18);
    tone(audio, freq * 2.01, 0.08, "sine", 0.015, index * 0.18 + 0.04);
  });
}

export async function playBirdsong(
  speciesId: string,
  audioUrl?: string,
): Promise<{ stop: () => void; source: "clip" | "synth" }> {
  if (audioUrl) {
    try {
      const element = new Audio(audioUrl);
      element.crossOrigin = "anonymous";
      await element.play();
      return {
        source: "clip",
        stop: () => {
          element.pause();
          element.currentTime = 0;
        },
      };
    } catch {
      // Fall through to synthesized motif.
    }
  }
  await playBirdCall(speciesId);
  return { source: "synth", stop: () => undefined };
}
