import { validateDeepTimeRun } from "@/domain/deepTime";
import { convexConfigured, getPlayerKey } from "@/lib/storage";

export async function persistDeepTimeRunRemote(input: {
  dateKey: string;
  score: number;
  maxScore: number;
  speciesIds: string[];
  detailJson?: string;
  completedAt: string;
}): Promise<void> {
  if (!convexConfigured()) return;
  const playerKey = getPlayerKey();
  const validation = validateDeepTimeRun({ ...input, playerKey });
  if (!validation.ok) return;
  try {
    await fetch("/api/biotap/deep-time", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, playerKey }),
    });
  } catch {
    // Local progress still stands if the network is down.
  }
}
