import { safeModelSrc } from "@/lib/safeUrl";

const inflight = new Map<string, Promise<ArrayBuffer>>();

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

function connectionInfo(): NetworkInformationLike | undefined {
  if (typeof navigator === "undefined") return undefined;
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
}

/** How many upcoming GLBs to warm. Slow or data-saver links stay at one. */
export function specimenPrefetchBudget(): number {
  const connection = connectionInfo();
  if (connection?.saveData) return 1;
  if (connection?.effectiveType === "slow-2g" || connection?.effectiveType === "2g") return 1;
  return 2;
}

export function upcomingModelUrls(
  urls: Array<string | null | undefined>,
  currentIndex: number,
  count = specimenPrefetchBudget(),
): string[] {
  const next: string[] = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const safe = safeModelSrc(urls[currentIndex + offset] ?? null);
    if (safe) next.push(safe);
  }
  return next;
}

export function prefetchSpecimenModel(url: string | null | undefined): Promise<ArrayBuffer> | null {
  const safe = safeModelSrc(url);
  if (!safe) return null;
  const existing = inflight.get(safe);
  if (existing) return existing;
  const request = fetch(safe, { cache: "force-cache" })
    .then((response) => {
      if (!response.ok) throw new Error(`model ${response.status}`);
      return response.arrayBuffer();
    })
    .catch((error) => {
      inflight.delete(safe);
      throw error;
    });
  inflight.set(safe, request);
  return request;
}

export async function loadSpecimenModel(url: string): Promise<ArrayBuffer> {
  const pending = prefetchSpecimenModel(url);
  if (!pending) throw new Error("model url rejected");
  const buffer = await pending;
  // GLTFLoader may transfer the buffer; keep the cached copy intact for later rounds.
  return buffer.slice(0);
}

export function prefetchUpcomingSpecimenModels(
  urls: Array<string | null | undefined>,
  currentIndex: number,
  count = specimenPrefetchBudget(),
) {
  for (const url of upcomingModelUrls(urls, currentIndex, count)) {
    void prefetchSpecimenModel(url)?.catch(() => undefined);
  }
}

export function resetSpecimenModelCacheForTests() {
  inflight.clear();
}
