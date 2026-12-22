import { HAPTIC_DIRECT_HIT, HAPTIC_PIN_DROP } from "@/domain/haptics";
import type { RevealSfxCue } from "@/domain/reveal-feedback";
import { isMuted } from "@/lib/audio";

let context: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!context) {
    const Ctor =
      window.AudioContext ||
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  return context;
}

async function ready(): Promise<AudioContext | null> {
  const audio = audioContext();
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
  const start = audio.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.016);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function vibrateSafe(pattern: number | number[]): void {
  try {
    if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    navigator.vibrate(pattern);
  } catch {
    // Unsupported or blocked vibration APIs should never break play.
  }
}

export async function playPinDrop(): Promise<void> {
  vibrateSafe([...HAPTIC_PIN_DROP]);
  if (isMuted()) return;
  const audio = await ready();
  if (!audio) return;
  tone(audio, 1180, 0.045, "triangle", 0.035);
  tone(audio, 1760, 0.03, "sine", 0.018, 0.018);
}

export async function playRevealCue(cue: RevealSfxCue): Promise<void> {
  if (cue === "direct-hit") vibrateSafe([...HAPTIC_DIRECT_HIT]);
  if (isMuted()) return;
  const audio = await ready();
  if (!audio) return;

  if (cue === "direct-hit") {
    tone(audio, 659.25, 0.22, "sine", 0.05, 0);
    tone(audio, 830.61, 0.26, "sine", 0.045, 0.07);
    tone(audio, 987.77, 0.34, "triangle", 0.04, 0.14);
    tone(audio, 1318.5, 0.28, "sine", 0.028, 0.2);
    return;
  }

  if (cue === "close") {
    tone(audio, 392.0, 0.22, "sine", 0.045, 0);
    tone(audio, 493.88, 0.26, "sine", 0.04, 0.08);
    tone(audio, 587.33, 0.32, "sine", 0.038, 0.16);
    return;
  }

  if (cue === "warm") {
    tone(audio, 329.63, 0.2, "sine", 0.04, 0);
    tone(audio, 392.0, 0.22, "triangle", 0.03, 0.09);
    return;
  }

  tone(audio, 146.83, 0.22, "sine", 0.055, 0);
  tone(audio, 110.0, 0.18, "triangle", 0.03, 0.04);
}

export async function playRoundAdvance(): Promise<void> {
  if (isMuted()) return;
  const audio = await ready();
  if (!audio) return;
  tone(audio, 640, 0.05, "square", 0.018);
  tone(audio, 420, 0.04, "triangle", 0.012, 0.03);
}
