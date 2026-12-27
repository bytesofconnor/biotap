"use client";

import Link from "next/link";
import { scrollViewportToTopInstant } from "@/lib/scrollToTop";

type Props = {
  href: string;
  eyebrow?: string;
  title: string;
  detail: string;
};

export function NextDailyMode({ href, eyebrow = "PLAY NEXT DAILY MODE", title, detail }: Props) {
  return (
    <Link
      href={href}
      data-testid="play-next-daily"
      className="card-interactive mt-4 flex min-h-14 cursor-pointer flex-col justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] px-4 py-3"
      onClick={() => scrollViewportToTopInstant()}
    >
      <span className="text-[length:var(--text-2xs)] font-semibold tracking-[0.1em] text-[var(--accent-brass)]">{eyebrow}</span>
      <span className="mt-0.5 font-serif text-lg leading-tight text-[var(--ink-primary)]">{title}</span>
      <span className="mt-0.5 text-sm text-[var(--ink-secondary)]">{detail}</span>
    </Link>
  );
}
