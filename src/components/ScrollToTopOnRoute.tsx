"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { scrollViewportToTopInstant } from "@/lib/scrollToTop";

export function ScrollToTopOnRoute() {
  const pathname = usePathname();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    if (previousPath.current === null) {
      previousPath.current = pathname;
      return;
    }
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (typeof window === "undefined") return;
    if (window.location.hash) return;
    scrollViewportToTopInstant();
  }, [pathname]);

  return null;
}
