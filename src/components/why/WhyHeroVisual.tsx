export function WhyHeroVisual() {
  return (
    <div className="why-hero-visual" data-live="true" aria-hidden="true">
      <svg viewBox="0 0 640 340" role="presentation">
        <defs>
          <radialGradient id="why-hero-sea" cx="50%" cy="46%" r="62%">
            <stop offset="0%" stopColor="#123026" />
            <stop offset="100%" stopColor="#08110d" />
          </radialGradient>
        </defs>
        <rect width="640" height="340" fill="url(#why-hero-sea)" />
        <g className="why-orbit">
          <ellipse className="why-contour why-contour-draw" pathLength={1} cx="320" cy="168" rx="248" ry="118" />
          <ellipse
            className="why-contour why-contour-soft why-contour-draw"
            pathLength={1}
            cx="320"
            cy="168"
            rx="198"
            ry="92"
            style={{ ["--why-draw-delay" as string]: "120ms" }}
          />
          <ellipse
            className="why-contour why-contour-draw"
            pathLength={1}
            cx="320"
            cy="168"
            rx="146"
            ry="64"
            style={{ ["--why-draw-delay" as string]: "220ms" }}
          />
        </g>
        <path
          className="why-land why-contour-draw"
          pathLength={1}
          d="M118 188c8-46 46-86 96-96 22-4 38 8 46 26 6 14 2 30-10 40-8 28-4 52 10 70-28 10-62 8-90-8-28-16-48-20-52-32Z"
        />
        <path
          className="why-land"
          d="M268 214c8-28 18-62 22-92 2-16 12-24 24-18 10 6 12 28 8 52-4 28-10 58-22 78-12-4-24-10-32-20Z"
        />
        <path
          className="why-land"
          d="M392 176c18-10 46-8 62 8 12 12 10 32-6 42-20 12-50 8-64-8-10-12-8-32 8-42Z"
        />
        <path
          className="why-contour why-contour-draw"
          pathLength={1}
          d="M96 250c58 22 124 30 188 24 78-8 140-34 196-74"
          style={{ ["--why-draw-delay" as string]: "280ms" }}
        />
        <path d="M448 78c22 18 34 46 28 74" className="why-contour why-contour-soft" />
        <path d="M468 70c26 22 40 54 32 86" className="why-contour why-contour-soft" />
        <path d="M372 108v118" stroke="rgba(229,179,92,0.78)" strokeDasharray="4 6" strokeWidth="1.5" />
        <circle cx="196" cy="168" r="3.4" fill="#E5B35C" />
        <circle cx="286" cy="168" r="3.4" fill="#4CD68A" />
        <circle cx="424" cy="196" r="3.4" fill="#E5B35C" />
        <text x="168" y="156" fill="#B8C7BC" fontSize="11">
          Africa
        </text>
        <text x="292" y="154" fill="#4CD68A" fontSize="11">
          Madagascar
        </text>
        <text x="378" y="102" fill="#E5B35C" fontSize="11">
          Wallace Line
        </text>
      </svg>
      <p className="why-hero-caption">A LIVING MAP · RANGES, ISLANDS, AND THE LINES BETWEEN THEM</p>
    </div>
  );
}
