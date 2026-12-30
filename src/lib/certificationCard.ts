import { TIER_META, type PathTier } from "@/content/learningPaths";
import type { CertificationProgress, ExamProgress } from "@/lib/paths/pathProgress";

export type CertificationCardStatus = "ready" | "in-progress" | "earned";

export type CertificationCardModel = {
  status: CertificationCardStatus;
  href: string;
  actionLabel: string;
  statusLabel: string;
  detail: string;
};

const TRAIL_LABEL: Record<PathTier, string> = {
  easy: "Easy Trail",
  medium: "Medium Trail",
  hard: "Hard Trail",
};

export function certificationCardModel(options: {
  tier: PathTier;
  cert?: CertificationProgress;
  exam?: ExamProgress;
  trailPercent: number;
}): CertificationCardModel {
  const meta = TIER_META[options.tier];
  const trailPercent = Math.max(0, Math.min(100, Math.round(options.trailPercent)));
  const attempts = options.exam?.attempts ?? 0;

  if (options.cert) {
    return {
      status: "earned",
      href: meta.examHref,
      actionLabel: "Review Exam →",
      statusLabel: "CERTIFIED",
      detail: `Earned at ${options.cert.percent}% · ${new Date(options.cert.earnedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })}`,
    };
  }

  if (trailPercent > 0 || attempts > 0) {
    return {
      status: "in-progress",
      href: `/paths?tier=${options.tier}`,
      actionLabel: "Continue Trail →",
      statusLabel: "IN PROGRESS",
      detail: `${trailPercent}% · ${TRAIL_LABEL[options.tier]}`,
    };
  }

  return {
    status: "ready",
    href: meta.examHref,
    actionLabel: "Take Exam →",
    statusLabel: "SEAL",
    detail: `Pass the ${meta.title} Field Exam to earn this seal.`,
  };
}
