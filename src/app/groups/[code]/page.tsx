import { GroupDetailView } from "@/components/GroupDetailView";
import { biotapShareMetadata } from "@/lib/og";

type Props = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ created?: string; joined?: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { code } = await params;
  return biotapShareMetadata({
    title: "Group · Wallacea",
    description: "A free private Wallacea group saved on this device.",
    path: `/groups/${code}`,
  });
}

export default async function GroupDetailPage({ params, searchParams }: Props) {
  const { code } = await params;
  const query = await searchParams;
  return <GroupDetailView code={code} created={query.created === "1"} joined={query.joined === "1"} />;
}
