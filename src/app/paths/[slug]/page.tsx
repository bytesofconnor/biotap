import { notFound } from "next/navigation";
import { PathDetail } from "@/components/paths/PathDetail";
import { LEARNING_PATHS, getPath, isPathSlug, PATH_SLUGS } from "@/content/learningPaths";
import { biotapShareMetadata } from "@/lib/og";

type Props = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return PATH_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const path = getPath(slug);
  if (!path) {
    return biotapShareMetadata({
      title: "Path not found · Wallacea",
      description: "That learning path does not exist.",
      path: "/paths",
    });
  }
  return biotapShareMetadata({
    title: `${path.title} · Wallacea Paths`,
    description: path.outcome,
    path: `/paths/${path.slug}`,
  });
}

export default async function PathDetailPage({ params }: Props) {
  const { slug } = await params;
  if (!isPathSlug(slug)) notFound();
  const path = getPath(slug);
  if (!path) notFound();
  // Ensure static generation sees the catalog.
  void LEARNING_PATHS.length;
  return <PathDetail path={path} />;
}
