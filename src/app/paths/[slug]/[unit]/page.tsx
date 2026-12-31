import { notFound } from "next/navigation";
import { PathSession } from "@/components/paths/PathSession";
import { getPath, getUnit, isPathSlug, PATH_SLUGS } from "@/content/learningPaths";
import { biotapShareMetadata } from "@/lib/og";

const UNIT_SLUGS = ["unit-1", "unit-2", "unit-3", "unit-4", "check"] as const;

type Props = {
  params: Promise<{ slug: string; unit: string }>;
};

export function generateStaticParams() {
  const params: Array<{ slug: string; unit: string }> = [];
  for (const slug of PATH_SLUGS) {
    for (const unit of UNIT_SLUGS) {
      params.push({ slug, unit });
    }
  }
  return params;
}

export async function generateMetadata({ params }: Props) {
  const { slug, unit } = await params;
  const path = getPath(slug);
  const unitDef = path ? getUnit(path, unit) : undefined;
  if (!path || !unitDef) {
    return biotapShareMetadata({
      title: "Lesson not found · Wallacea",
      description: "That path lesson does not exist.",
      path: "/paths",
    });
  }
  return biotapShareMetadata({
    title: `${unitDef.title} · ${path.shortTitle}`,
    description: path.outcome,
    path: `/paths/${slug}/${unit}`,
  });
}

export default async function PathUnitPage({ params }: Props) {
  const { slug, unit } = await params;
  if (!isPathSlug(slug)) notFound();
  const path = getPath(slug);
  if (!path) notFound();
  const unitDef = getUnit(path, unit);
  if (!unitDef) notFound();
  return <PathSession mode="unit" pathSlug={slug} unitSlug={unit} />;
}
