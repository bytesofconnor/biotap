import {
  histogramCurvePoints,
  scoreMarkerX,
  smoothCurvePath,
} from "@/lib/homeFieldCopy";

const WIDTH = 320;
const HEIGHT = 92;

export function HomeDistributionChart({
  buckets,
  score,
  avgScore,
}: {
  buckets: number[];
  score: number | null;
  avgScore: number | null;
}) {
  const points = histogramCurvePoints(buckets, WIDTH, HEIGHT);
  const line = smoothCurvePath(points);
  const area = `${line} L ${points[points.length - 1]?.x ?? WIDTH} ${HEIGHT - 6} L ${points[0]?.x ?? 0} ${HEIGHT - 6} Z`;
  const youX = score == null ? null : scoreMarkerX(score, WIDTH);
  const avgX = avgScore == null ? null : scoreMarkerX(avgScore, WIDTH);

  return (
    <figure className="home-curve" data-testid="home-score-curve">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Today's Daily 5 score distribution">
        <defs>
          <linearGradient id="home-curve-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(76, 214, 138, 0.38)" />
            <stop offset="100%" stopColor="rgba(76, 214, 138, 0.02)" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#home-curve-fill)" />
        <path d={line} fill="none" stroke="var(--accent-emerald)" strokeWidth="2" strokeLinejoin="round" />
        {avgX != null ? (
          <g>
            <line
              x1={avgX}
              x2={avgX}
              y1={8}
              y2={HEIGHT - 8}
              stroke="var(--accent-brass)"
              strokeDasharray="3 3"
              strokeWidth="1.25"
            />
            <text x={Math.min(WIDTH - 28, Math.max(18, avgX))} y={12} textAnchor="middle" className="home-curve-label">
              Avg {avgScore}
            </text>
          </g>
        ) : null}
        {youX != null ? (
          <g>
            <line x1={youX} x2={youX} y1={16} y2={HEIGHT - 8} stroke="var(--accent-brass)" strokeWidth="1.5" />
            <circle cx={youX} cy={HEIGHT - 10} r="4.5" fill="var(--accent-brass)" />
            <text x={Math.min(WIDTH - 18, Math.max(16, youX))} y={HEIGHT - 16} textAnchor="middle" className="home-curve-you">
              You
            </text>
          </g>
        ) : null}
      </svg>
    </figure>
  );
}
