"use client";

import { useEffect, useRef } from "react";
import { getBirdAnalyser } from "@/lib/birdAudio";

type Props = {
  playing: boolean;
  className?: string;
};

const BARS = 24;

function logSpacedBins(analyser: AnalyserNode, sampleRate: number): number[] {
  const nyquist = sampleRate / 2;
  const minHz = 80;
  const maxHz = 8000;
  const bins: number[] = [];
  for (let i = 0; i < BARS; i++) {
    const t = i / (BARS - 1);
    const hz = minHz * (maxHz / minHz) ** t;
    const index = Math.min(
      analyser.frequencyBinCount - 1,
      Math.max(0, Math.round((hz / nyquist) * analyser.frequencyBinCount)),
    );
    bins.push(index);
  }
  return bins;
}

export function BirdWaveform({ playing, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const data = new Uint8Array(1024);

    const draw = (now: number) => {
      const width = canvas.clientWidth || 320;
      const height = canvas.clientHeight || 40;
      if (canvas.width !== width * 2) {
        canvas.width = width * 2;
        canvas.height = height * 2;
      }
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const analyser = getBirdAnalyser();
      const bars: number[] = [];
      if (playing && analyser) {
        analyser.getByteFrequencyData(data);
        const bins = logSpacedBins(analyser, analyser.context.sampleRate);
        for (const bin of bins) {
          bars.push((data[bin] ?? 0) / 255);
        }
      } else {
        for (let i = 0; i < BARS; i++) {
          const breath = reduced ? 0.28 : 0.22 + Math.sin(now / 700 + i * 0.35) * 0.08;
          bars.push(breath);
        }
      }

      const gap = 3;
      const barWidth = (width - gap * (BARS - 1)) / BARS;
      bars.forEach((value, index) => {
        const barHeight = Math.max(4, value * (height - 6));
        const x = index * (barWidth + gap);
        const y = height - barHeight;
        ctx.fillStyle = playing ? "#e6a84c" : "rgba(230, 168, 76, 0.38)";
        ctx.fillRect(x, y, barWidth, barHeight);
      });

      if (!reduced || playing) frame = requestAnimationFrame(draw);
    };

    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return <canvas ref={canvasRef} className={className ?? "mt-3 h-10 w-full rounded-lg bg-black/30"} aria-hidden />;
}
