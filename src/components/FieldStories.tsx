"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { getSpecies } from "@/data";
import { photoFramingFor } from "@/domain/photoFraming";
import { storiesUnlocked, storyCardForRound } from "@/domain/stories";
import type { RunResult } from "@/domain/types";
import { safeImageSrc } from "@/lib/safeUrl";

export type FieldStoryRound = {
  index: number;
  speciesId: string;
};

type Props = {
  rounds: FieldStoryRound[];
  todayRun: RunResult | undefined;
};

function storyPhotoPosition(speciesId: string, featured: boolean): string {
  const { focusX, focusY, width, height } = photoFramingFor(speciesId);
  if (height <= width) return `${focusX}% ${focusY}%`;
  // Portrait plates crop top and bottom under object-cover; keep heads and eyes
  // in the upper-center band instead of the default mid-body focus.
  const ceiling = featured ? 24 : 28;
  return `${focusX}% ${Math.min(focusY, ceiling)}%`;
}

function FieldStoryPhoto({
  speciesId,
  src,
  alt,
  featured,
}: {
  speciesId: string;
  src: string;
  alt: string;
  featured: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const safeSrc = safeImageSrc(src);

  if (failed || !safeSrc) {
    return <div className="absolute inset-0 bg-[#0c1412]" aria-hidden />;
  }

  return (
    // External Wikimedia photos; a dark plate covers load failures.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={safeSrc}
      alt={alt}
      className="absolute inset-0 h-full w-full object-cover"
      style={{ objectPosition: storyPhotoPosition(speciesId, featured) }}
      data-photo-fit="cover"
      data-photo-species={speciesId}
      onError={() => setFailed(true)}
      loading="lazy"
      referrerPolicy="no-referrer"
    />
  );
}

function StoryPhotoFrame({
  featured,
  children,
}: {
  featured: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative mb-2 overflow-hidden rounded-xl bg-[#0c1412] ${
        featured ? "aspect-[16/9] md:aspect-[4/3]" : "aspect-[4/3]"
      }`}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_0_1px_rgba(6,10,8,0.55),inset_0_18px_36px_rgba(0,0,0,0.28),inset_0_-22px_40px_rgba(0,0,0,0.42)]"
      />
    </div>
  );
}

function RoundBadge({ roundNumber }: { roundNumber: number }) {
  return (
    <span
      aria-hidden
      className="absolute left-2 top-2 z-[1] flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-xs"
    >
      {roundNumber}
    </span>
  );
}

export function FieldStories({ rounds, todayRun }: Props) {
  const unlocked = storiesUnlocked(todayRun);

  return (
    <section
      data-testid="field-stories"
      className="topo-card ds-card min-w-0 overflow-x-clip"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-[length:var(--text-lg)]">Today&apos;s Field Stories</h2>
        <p className="text-[length:var(--text-xs)] text-[var(--ink-secondary)]">
          {unlocked ? "Unlocked — tap a story" : "Locked until you finish today's Daily 5"}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {rounds.map((round) => {
          const species = getSpecies(round.speciesId);
          const card = storyCardForRound(species, round.index, unlocked);
          const featured = round.index === 0;
          const layoutClass = featured ? "col-span-2 md:col-span-1" : "min-w-0";

          if (card.kind === "revealed") {
            return (
              <Link
                key={species.id}
                href={`/atlas?species=${card.speciesId}`}
                aria-label={`Open ${card.commonName} field story: ${card.title}`}
                data-testid={featured ? "field-story-featured" : "field-story-card"}
                className={`card-interactive flex h-full min-w-0 cursor-pointer flex-col rounded-[var(--radius-card)] p-2 ${layoutClass}`}
              >
                <StoryPhotoFrame featured={featured}>
                  <FieldStoryPhoto
                    speciesId={card.speciesId}
                    src={card.photoUrl}
                    alt=""
                    featured={featured}
                  />
                  <RoundBadge roundNumber={card.roundNumber} />
                </StoryPhotoFrame>
                <p
                  className={`mt-auto font-serif leading-snug text-[var(--ink-primary)] ${
                    featured ? "text-base md:text-sm" : "text-sm"
                  }`}
                >
                  {card.title}
                </p>
              </Link>
            );
          }

          return (
            <article
              key={`locked-${round.index}`}
              aria-label={`Locked field story ${card.roundNumber}: ${card.title}. Finish today's Daily 5 to unlock.`}
              data-testid={featured ? "field-story-featured" : "field-story-card"}
              className={`card-locked flex h-full min-w-0 flex-col rounded-[var(--radius-card)] p-2 ${layoutClass}`}
            >
              <StoryPhotoFrame featured={featured}>
                <div className="story-lock-plate absolute inset-0 flex items-center justify-center">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e6a84c]/35 bg-black/35 text-[#e6a84c]">
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                      <rect x="5" y="11" width="14" height="9" rx="2" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </svg>
                  </span>
                </div>
                <RoundBadge roundNumber={card.roundNumber} />
              </StoryPhotoFrame>
              <p
                className={`mt-auto font-serif leading-snug text-[var(--ink-primary)] ${
                  featured ? "text-base md:text-sm" : "text-sm"
                }`}
              >
                {card.title}
              </p>
            </article>
          );
        })}
      </div>
      {!todayRun && <p className="mt-4 text-sm text-[var(--ink-muted)]">Finish Daily 5 to unlock →</p>}
    </section>
  );
}
