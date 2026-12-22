"use client";

import Link from "next/link";

type Props = {
  message: string;
};

export function ChallengeError({ message }: Props) {
  return (
    <div className="relative grid h-[100dvh] place-items-center bg-[#00000f] p-4">
      <div className="topo-card w-full max-w-md rounded-[28px] p-5">
        <p className="text-xs tracking-[0.18em] text-[#e6a84c]">CHALLENGE LINK</p>
        <h1 className="font-serif mt-2 text-3xl text-white">This challenge could not be opened</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#d5e0da]">{message}</p>
        <Link
          href="/play"
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#e6a84c] px-4 py-2 text-sm font-semibold text-[#1a1408]"
        >
          Play Today&apos;s Globe
        </Link>
      </div>
    </div>
  );
}
