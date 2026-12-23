import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getAudioContext,
  playSoundToggleChime,
  resetAudioEngineForTests,
  setMuted,
  unlockAudioFromGesture,
} from "./audio";

class FakeAudioContext {
  state: AudioContextState = "suspended";
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => {
    this.state = "running";
  });
  createBuffer() {
    return { duration: 0 };
  }
  createBufferSource() {
    return {
      buffer: null,
      connect: vi.fn(),
      start: vi.fn(),
    };
  }
  createOscillator() {
    return {
      type: "sine",
      frequency: { value: 0 },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
  }
  createGain() {
    return {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    };
  }
}

describe("audio engine unlock", () => {
  afterEach(() => {
    resetAudioEngineForTests();
    vi.unstubAllGlobals();
  });

  it("resumes a suspended AudioContext synchronously from a gesture", () => {
    const fake = new FakeAudioContext();
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          return fake;
        }
      },
    );
    const audio = unlockAudioFromGesture();
    expect(audio).toBe(fake);
    expect(fake.resume).toHaveBeenCalledTimes(1);
    expect(getAudioContext()).toBe(fake);
  });

  it("plays the unmute confirmation chime after unlocking", () => {
    const fake = new FakeAudioContext();
    vi.stubGlobal(
      "AudioContext",
      class {
        constructor() {
          return fake;
        }
      },
    );
    setMuted(false);
    playSoundToggleChime();
    expect(fake.resume).toHaveBeenCalled();
  });
});
