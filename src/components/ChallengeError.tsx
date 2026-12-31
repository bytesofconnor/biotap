"use client";

import Link from "next/link";

type Props = {
  message: string;
};

export function ChallengeError({ message }: Props) {
  return (
    <div className="relative grid h-[100dvh] place-items-center bg-[#00000f] p-4">
      <main id="main-content" tabIndex={-1} className="topo-card w-full max-w-md rounded-[var(--radius-card)] p-5">
        <p className="text-xs tracking-[0.18em] text-[var(--accent-brass)]">CHALLENGE LINK</p>
        <h1 className="font-serif mt-2 text-3xl text-white">This challenge could not be opened</h1>
        <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">{message}</p>
        <Link
          href="/play/daily"
          className="btn-primary mt-5 inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm"
        >
          Play Today&apos;s 5
        </Link>
      </main>
    </div>
  );
}
