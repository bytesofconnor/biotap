"use client";

import Link from "next/link";
import { EmblemTrail } from "@/components/paths/PathEmblems";

type Props = {
  href: string;
  label: string;
};

export function ContinueCard({ href, label }: Props) {
  return (
    <Link
      href={href}
      data-testid="paths-continue"
      className="card-interactive topo-card flex min-h-11 items-start gap-4 rounded-[24px] p-4"
    >
      <span className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--accent-brass-tint)] text-[var(--accent-brass)]">
        <EmblemTrail className="h-8 w-8" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[length:var(--text-2xs)] font-semibold tracking-[0.08em] text-[var(--accent-brass)]">
          CONTINUE
        </p>
        <p className="mt-1 line-clamp-2 font-serif text-lg leading-snug text-[var(--ink-primary)] sm:text-xl">
          {label}
        </p>
        <span className="mt-2 inline-flex min-h-11 items-center text-sm text-[var(--accent-brass)]">
          Resume →
        </span>
      </div>
    </Link>
  );
}
