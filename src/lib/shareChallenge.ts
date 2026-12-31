import { challengeSharePath } from "@/lib/challenge";

export const CHALLENGE_COPIED_TOAST = "Challenge link copied — send to a friend!";

export async function shareChallengeLink(token: string): Promise<"shared" | "copied" | "aborted"> {
  const path = challengeSharePath(token);
  const url = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const mobile = typeof window !== "undefined" && window.innerWidth < 768;
  if (mobile && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: "Wallacea Challenge", text: "Beat my Wallacea score", url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "aborted";
    }
  }
  await navigator.clipboard.writeText(url);
  return "copied";
}
