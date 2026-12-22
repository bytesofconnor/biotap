import { Suspense } from "react";
import { AtlasView } from "@/components/AtlasView";

export default function AtlasPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-[#9aaba3]">Loading atlas…</div>}>
      <AtlasView />
    </Suspense>
  );
}
