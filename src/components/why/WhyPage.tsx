"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { WhyHeroVisual } from "@/components/why/WhyHeroVisual";
import { prefersReducedMotion } from "@/lib/atlas/fieldGuideCopy";

type PuzzleId = "lemurs" | "wallace" | "rainforest" | "sky";

const PUZZLES: {
  id: PuzzleId;
  index: string;
  tab: string;
  title: string;
  body: string;
  fact: string;
}[] = [
  {
    id: "lemurs",
    index: "01",
    tab: "Madagascar lemurs",
    title: "Why lemurs live only on Madagascar",
    body: "Madagascar has been an island for tens of millions of years. Early primates reached it, then lived apart from the monkeys and apes of Africa and Asia. In that long quiet, they became the lemurs — a family found in the wild on Madagascar alone.",
    fact: "Isolation is a sculptor. Give life enough time on its own island, and it writes a new chapter.",
  },
  {
    id: "wallace",
    index: "02",
    tab: "Wallace Line",
    title: "Why two sides of a strait hold different worlds",
    body: "Bali and Lombok sit only about 35 kilometers apart, yet their wildlife feels like two continents. West of that narrow water, the animals are Asian. East of it, cockatoos and marsupials begin. Even when ice ages lowered the seas, the strait stayed too deep to walk across.",
    fact: "A short swim on a map can be a wall in real life. Deep water kept two living worlds from mixing.",
  },
  {
    id: "rainforest",
    index: "03",
    tab: "Rainforest hectare",
    title: "Why one rainforest hectare can outshine a whole temperate forest",
    body: "Near the equator, warmth and rain barely take a season off. More kinds of trees, insects, and birds can share the same patch of ground. In places like Ecuador’s Yasuní, a single hectare of forest can hold more tree species than the United States and Canada combined.",
    fact: "Richness is not random. Climate, time, and room to specialize pack life tightly in the wet tropics.",
  },
  {
    id: "sky",
    index: "04",
    tab: "Islands in the sky",
    title: "How mountains act as islands in the sky",
    body: "Climb a mountain and the air cools the way it does when you travel toward the poles. Plants and animals that love that cool climate live on the peaks, cut off from other peaks by warm valleys below. Each summit can become its own small world.",
    fact: "You do not need an ocean to make an island. A change in elevation can do the same quiet work.",
  },
];

function revealStyle(delay: number): CSSProperties {
  return { ["--why-delay" as string]: `${delay}ms` };
}

export function WhyPage() {
  const tablistId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [puzzleId, setPuzzleId] = useState<PuzzleId>("lemurs");
  const [iceAge, setIceAge] = useState(false);
  const [hectareView, setHectareView] = useState<"rainforest" | "temperate">("rainforest");
  const [elevation, setElevation] = useState(62);
  const puzzle = useMemo(() => PUZZLES.find((item) => item.id === puzzleId) ?? PUZZLES[0]!, [puzzleId]);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    try {
      window.scrollTo({ top: 0, left: 0, behavior: reduce ? "auto" : "smooth" });
    } catch {
      window.scrollTo(0, 0);
    }
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersReducedMotion()) return;
    const nodes = [...root.querySelectorAll<HTMLElement>("[data-why-reveal]")];
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) node.classList.add("is-visible");
    }
    root.dataset.motion = "on";
    const revealIfNear = () => {
      for (const node of nodes) {
        const rect = node.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98 && rect.bottom > -24) node.classList.add("is-visible");
      }
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.01, rootMargin: "0px 0px 18% 0px" },
    );
    for (const node of nodes) observer.observe(node);
    window.addEventListener("scroll", revealIfNear, { passive: true });
    window.addEventListener("resize", revealIfNear);
    const fallback = window.setTimeout(() => {
      for (const node of nodes) node.classList.add("is-visible");
    }, 1400);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", revealIfNear);
      window.removeEventListener("resize", revealIfNear);
      window.clearTimeout(fallback);
    };
  }, []);

  return (
    <div ref={rootRef} className="why-page" data-motion="off" data-testid="why-page">
      <section className="why-hero topo-card why-reveal is-visible" aria-labelledby="why-hero-title">
        <div className="why-hero-grid">
          <div>
            <p className="why-kicker">WHY LIFE LIVES WHERE IT DOES</p>
            <h1 id="why-hero-title">Why does life live where it does?</h1>
            <p className="why-lede">
              Earth has been at this for nearly four billion years. Every forest, reef, desert, and mountain peak is a
              clue in the greatest living puzzle on the planet — and you can start reading it today.
            </p>
          </div>
          <WhyHeroVisual />
        </div>
      </section>

      <section className="why-section why-reveal" data-why-reveal style={revealStyle(40)} aria-labelledby="why-puzzle-title">
        <p className="why-kicker">THE LIVING PUZZLE</p>
        <h2 id="why-puzzle-title">Four moments that make the map click</h2>
        <p className="why-copy">
          Biogeography is simply the story of who lives where, and why. Tap a moment. Each one is a real pattern you can
          see on a globe.
        </p>
        <div className="why-puzzle" style={{ marginTop: "1.1rem" }}>
          <div className="why-tabs" role="tablist" aria-label="Living puzzle moments" id={tablistId}>
            {PUZZLES.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`${tablistId}-${item.id}`}
                aria-selected={puzzleId === item.id}
                aria-controls={`${tablistId}-panel`}
                className="why-tab"
                onClick={() => setPuzzleId(item.id)}
              >
                <span className="why-tab-index">{item.index}</span>
                <span className="why-tab-label">{item.tab}</span>
              </button>
            ))}
          </div>
          <article
            className="why-stage topo-card why-stage-swap"
            role="tabpanel"
            id={`${tablistId}-panel`}
            aria-labelledby={`${tablistId}-${puzzle.id}`}
            data-testid="why-puzzle-panel"
          >
            <div className="why-stage-visual">
              <PuzzleVisual
                puzzleId={puzzle.id}
                iceAge={iceAge}
                hectareView={hectareView}
                elevation={elevation}
              />
            </div>
            <div>
              <h3>{puzzle.title}</h3>
              <p>{puzzle.body}</p>
              <p className="why-fact">{puzzle.fact}</p>
              {puzzle.id === "wallace" ? (
                <div className="why-moment">
                  <button type="button" className="why-chip" aria-pressed={!iceAge} onClick={() => setIceAge(false)}>
                    Seas as they are now
                  </button>
                  <button type="button" className="why-chip" aria-pressed={iceAge} onClick={() => setIceAge(true)}>
                    Ice-age seas, still too deep
                  </button>
                </div>
              ) : null}
              {puzzle.id === "rainforest" ? (
                <div className="why-moment">
                  <button
                    type="button"
                    className="why-chip"
                    aria-pressed={hectareView === "rainforest"}
                    onClick={() => setHectareView("rainforest")}
                  >
                    One rainforest hectare
                  </button>
                  <button
                    type="button"
                    className="why-chip"
                    aria-pressed={hectareView === "temperate"}
                    onClick={() => setHectareView("temperate")}
                  >
                    A temperate forest stand
                  </button>
                </div>
              ) : null}
              {puzzle.id === "sky" ? (
                <div className="why-range">
                  <label htmlFor="why-elevation">Climb the slope</label>
                  <input
                    id="why-elevation"
                    type="range"
                    min={0}
                    max={100}
                    value={elevation}
                    onChange={(event) => setElevation(Number(event.target.value))}
                    aria-valuetext={elevationLabel(elevation)}
                  />
                  <p>{elevationLabel(elevation)}</p>
                </div>
              ) : null}
            </div>
          </article>
        </div>
      </section>

      <section className="why-section why-reveal" data-why-reveal style={revealStyle(80)} aria-labelledby="why-field-title">
        <p className="why-kicker">FIELD SCIENCE IS FOR EVERYONE</p>
        <h2 id="why-field-title">You do not need a lab coat to begin</h2>
        <p className="why-copy">
          A field naturalist starts by noticing. The bird on the wire. The moss that prefers the shady side. The plants
          that stop at a ridgeline. Learning to read habitats, ranges, and family resemblances turns every walk or trip
          into a living atlas.
        </p>
        <div className="why-notes" style={{ marginTop: "1.1rem" }}>
          <article className="why-note topo-card">
            <h3>Look closely</h3>
            <p>Name what you see, even roughly. A thrush, a fern, a tide pool. Attention is the first field tool.</p>
          </article>
          <article className="why-note topo-card">
            <h3>Ask where</h3>
            <p>Is this species only here, or does it travel? A range is a story about climate, food, and history.</p>
          </article>
          <article className="why-note topo-card">
            <h3>Follow the clues</h3>
            <p>Relatives, lookalikes, and neighbors reveal how life solved the same problem in different places.</p>
          </article>
        </div>
      </section>

      <section className="why-section why-reveal" data-why-reveal style={revealStyle(60)} aria-labelledby="why-wonder-title">
        <p className="why-kicker">WHY PAYING ATTENTION MATTERS</p>
        <h2 id="why-wonder-title">A long story, still unfolding</h2>
        <p className="why-copy">
          Life on Earth stretches back about 3.8 billion years. From the first microbes and the slow gift of
          photosynthesis, through the Cambrian burst of animal bodies, to today’s web of forests, reefs, and grasslands —
          curiosity is the strongest foundation for caring. Wonder first. Then the wish to keep the story going.
        </p>
        <ol className="why-timeline">
          <li>
            <time>~3.8 billion years</time>
            <p>The first microbial life appears in Earth’s oceans.</p>
          </li>
          <li>
            <time>Photosynthesis</time>
            <p>Tiny living cells begin remaking the air, slowly filling it with oxygen.</p>
          </li>
          <li>
            <time>Cambrian Explosion</time>
            <p>Around 540 million years ago, animal life branches into a dazzling variety of bodies.</p>
          </li>
          <li>
            <time>Today</time>
            <p>Every habitat you can walk through is a living library of that long experiment.</p>
          </li>
        </ol>
      </section>

      <section className="why-maker topo-card why-reveal" data-why-reveal aria-labelledby="why-maker-title">
        <p className="why-kicker">MAKER’S NOTE</p>
        <h2 id="why-maker-title">A journey through life’s web</h2>
        <blockquote>
          <p>
            I started sitting with how living systems work, and how we protect them. Online, the information often felt
            overwhelming and broken into fragments. I built BioTap with a simple goal: not to lecture anyone on how to
            think, but to spark genuine appreciation and intuition for the living world.
          </p>
        </blockquote>
        <p className="why-signoff">— Connor</p>
        <a
          className="why-essay"
          href="https://bytesofconnor.online/biodiversity.html"
          target="_blank"
          rel="noopener noreferrer"
        >
          The March 2025 essay that started this
        </a>
      </section>

      <section className="why-cta why-reveal" data-why-reveal aria-labelledby="why-cta-title">
        <p className="why-kicker">STEP INTO THE ATLAS</p>
        <h2 id="why-cta-title">Try the puzzle for yourself</h2>
        <p>Play a round, wander the Field Atlas, or scan a wildlife photo and learn its field marks.</p>
        <div className="why-cta-row">
          <Link href="/play" className="btn-primary">
            Play Today&apos;s Daily 5
          </Link>
          <Link href="/atlas" className="btn-ghost">
            Explore the Field Atlas
          </Link>
          <Link href="/scan" className="btn-ghost">
            Try the Bio-Scanner
          </Link>
        </div>
      </section>
    </div>
  );
}

function elevationLabel(value: number): string {
  if (value < 28) return "Warm valley floor — many kinds of life share the lowlands.";
  if (value < 58) return "Cooling slopes — the forest changes as the air thins.";
  if (value < 82) return "High ridges — cool-loving plants and animals take over.";
  return "Island in the sky — a peak cut off by the warm world below.";
}

function PuzzleVisual({
  puzzleId,
  iceAge,
  hectareView,
  elevation,
}: {
  puzzleId: PuzzleId;
  iceAge: boolean;
  hectareView: "rainforest" | "temperate";
  elevation: number;
}) {
  if (puzzleId === "lemurs") return <LemurVisual />;
  if (puzzleId === "wallace") return <WallaceVisual iceAge={iceAge} />;
  if (puzzleId === "rainforest") return <RainforestVisual hectareView={hectareView} />;
  return <SkyIslandVisual elevation={elevation} />;
}

function LemurVisual() {
  return (
    <svg viewBox="0 0 360 220" role="img" aria-label="Madagascar as an island apart from Africa, home of wild lemurs">
      <rect width="360" height="220" fill="#08110d" />
      <path d="M36 58c28-22 78-28 112-8 20 12 28 36 18 56-16 30-58 46-96 38C38 136 18 108 24 80c2-10 6-16 12-22Z" fill="rgba(76,214,138,0.16)" stroke="rgba(214,232,220,0.28)" />
      <path d="M236 48c10-8 22-6 28 6 8 16 10 48 4 78-4 22-16 40-30 46-12-8-18-28-16-52 2-30 6-62 14-78Z" fill="rgba(229,179,92,0.16)" stroke="rgba(229,179,92,0.5)" />
      <path d="M168 118c22 6 40 16 54 30" stroke="rgba(229,179,92,0.55)" strokeDasharray="3 5" />
      <text x="70" y="118" fill="#B8C7BC" fontSize="12">
        Africa
      </text>
      <text x="214" y="196" fill="#E5B35C" fontSize="12">
        Madagascar
      </text>
      <circle cx="250" cy="96" r="4" fill="#E5B35C" />
    </svg>
  );
}

function WallaceVisual({ iceAge }: { iceAge: boolean }) {
  return (
    <svg viewBox="0 0 360 220" role="img" aria-label="Bali and Lombok separated by a deep strait on the Wallace Line">
      <rect width="360" height="220" fill="#08110d" />
      <path d="M0 168c80-18 140-10 180 8 50 22 110 18 180-6v50H0Z" fill={iceAge ? "rgba(76,214,138,0.08)" : "rgba(76,214,138,0.16)"} />
      <ellipse cx="118" cy="108" rx="52" ry="28" fill="rgba(229,179,92,0.18)" stroke="rgba(229,179,92,0.5)" />
      <ellipse cx="246" cy="112" rx="46" ry="26" fill="rgba(76,214,138,0.16)" stroke="rgba(76,214,138,0.45)" />
      <path d="M180 48v124" stroke="#E5B35C" strokeDasharray="5 6" />
      <text x="96" y="112" fill="#F2F5F0" fontSize="12">
        Bali
      </text>
      <text x="226" y="116" fill="#F2F5F0" fontSize="12">
        Lombok
      </text>
      <text x="148" y="42" fill="#E5B35C" fontSize="11">
        Wallace Line
      </text>
      <text x="36" y="198" fill="#8FA696" fontSize="11">
        {iceAge ? "Lower seas, deep gap remains" : "Asian wildlife"}
      </text>
      <text x="214" y="198" fill="#8FA696" fontSize="11">
        Australasian wildlife
      </text>
    </svg>
  );
}

function RainforestVisual({ hectareView }: { hectareView: "rainforest" | "temperate" }) {
  const marks =
    hectareView === "rainforest"
      ? [18, 42, 66, 90, 114, 138, 162, 186, 210, 234, 258, 282, 36, 78, 126, 174, 222, 270, 54, 150, 246]
      : [70, 150, 230];
  return (
    <svg
      viewBox="0 0 360 220"
      role="img"
      aria-label={
        hectareView === "rainforest"
          ? "A rainforest hectare packed with many kinds of trees"
          : "A temperate forest stand with fewer kinds of trees"
      }
    >
      <rect width="360" height="220" fill="#08110d" />
      <rect x="28" y="28" width="304" height="164" rx="16" fill="rgba(76,214,138,0.08)" stroke="rgba(214,232,220,0.2)" />
      {marks.map((x, index) => (
        <g key={`${hectareView}-${x}-${index}`}>
          <circle cx={x + 24} cy={70 + (index % 5) * 22} r={hectareView === "rainforest" ? 7 : 11} fill={index % 2 ? "#4CD68A" : "#E5B35C"} opacity="0.85" />
        </g>
      ))}
      <text x="40" y="210" fill="#8FA696" fontSize="11">
        {hectareView === "rainforest" ? "Many tree species in one hectare" : "Fewer tree species across a wider stand"}
      </text>
    </svg>
  );
}

function SkyIslandVisual({ elevation }: { elevation: number }) {
  const markerY = 176 - elevation * 1.28;
  return (
    <svg viewBox="0 0 360 220" role="img" aria-label="A mountain slope rising from warm valley to a cool island peak">
      <rect width="360" height="220" fill="#08110d" />
      <path d="M20 188 118 78l46 52 52-86 124 144Z" fill="rgba(76,214,138,0.12)" stroke="rgba(214,232,220,0.28)" />
      <path d="M164 96c18-28 40-28 58 0" fill="rgba(229,179,92,0.2)" />
      <line x1="28" y1={markerY} x2="332" y2={markerY} stroke="#E5B35C" strokeDasharray="4 5" />
      <circle cx="48" cy={markerY} r="5" fill="#E5B35C" />
      <text x="28" y="28" fill="#8FA696" fontSize="11">
        Cool peak
      </text>
      <text x="28" y="208" fill="#8FA696" fontSize="11">
        Warm valley
      </text>
    </svg>
  );
}
