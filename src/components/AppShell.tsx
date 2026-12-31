import { Suspense, type ReactNode } from "react";
import { ScrollToTopOnRoute } from "@/components/ScrollToTopOnRoute";
import { SiteFooter } from "@/components/SiteFooter";
import { TopNav } from "@/components/TopNav";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col overflow-x-hidden">
      <ScrollToTopOnRoute />
      <Suspense fallback={<header className="ds-header" style={{ height: "var(--header-h)" }} />}>
        <TopNav />
      </Suspense>
      <main id="main-content" tabIndex={-1} className="page-shell flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
