"use client";

import { useSyncExternalStore } from "react";
import {
  loadLifeList,
  loadLifeListServerSnapshot,
  subscribeLifeList,
  type LifeListMap,
} from "@/lib/lifeList";

export function useLifeList(): LifeListMap {
  return useSyncExternalStore(subscribeLifeList, loadLifeList, loadLifeListServerSnapshot);
}
