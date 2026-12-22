"use client";

import { useEffect, useState } from "react";

export function inspectCopyFor(touchLike: boolean): "Tap to inspect" | "Click to inspect" {
  return touchLike ? "Tap to inspect" : "Click to inspect";
}

export function useInspectCopy(): "Tap to inspect" | "Click to inspect" {
  const [copy, setCopy] = useState<"Tap to inspect" | "Click to inspect">("Tap to inspect");

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)");
    const narrow = window.matchMedia("(max-width: 767px)");
    const update = () => setCopy(inspectCopyFor(coarse.matches || narrow.matches));
    update();
    coarse.addEventListener("change", update);
    narrow.addEventListener("change", update);
    return () => {
      coarse.removeEventListener("change", update);
      narrow.removeEventListener("change", update);
    };
  }, []);

  return copy;
}
