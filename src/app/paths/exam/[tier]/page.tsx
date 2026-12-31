import { notFound } from "next/navigation";
import { PathSession } from "@/components/paths/PathSession";
import { isPathTier, TIER_META, type PathTier } from "@/content/learningPaths";
import { EXAM_DEFINITIONS } from "@/lib/paths/examRules";
import { biotapShareMetadata } from "@/lib/og";

const TIERS: PathTier[] = ["easy", "medium", "hard"];

type Props = {
  params: Promise<{ tier: string }>;
};

export function generateStaticParams() {
  return TIERS.map((tier) => ({ tier }));
}

export async function generateMetadata({ params }: Props) {
  const { tier } = await params;
  if (!isPathTier(tier)) {
    return biotapShareMetadata({
      title: "Exam not found · Wallacea",
      description: "That field exam does not exist.",
      path: "/paths",
    });
  }
  const exam = EXAM_DEFINITIONS[tier];
  return biotapShareMetadata({
    title: `${exam.title} · ${TIER_META[tier].badge}`,
    description: exam.subtitle,
    path: `/paths/exam/${tier}`,
  });
}

export default async function PathExamPage({ params }: Props) {
  const { tier } = await params;
  if (!isPathTier(tier)) notFound();
  return <PathSession mode="exam" tier={tier} />;
}
