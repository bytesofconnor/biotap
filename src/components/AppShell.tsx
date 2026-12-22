import { Suspense, type ReactNode } from "react";
import { TopNav } from "@/components/TopNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] overflow-x-hidden">
      <Suspense fallback={<header className="safe-pad-top relative z-20 h-14" />}>
        <TopNav />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="page-shell">
        {children}
      </main>
    </div>
  );
}
