import { parseResultShareParams } from "@/lib/shareCardParams";
import { FallbackShareCard } from "@/lib/shareCards/fallbackCard";
import { renderShareCardPngResponse } from "@/lib/shareCards/renderShareCard";
import { ResultDispatchCard } from "@/lib/shareCards/resultCard";
import { originFromRequest, resolvePublicSiteHost } from "@/lib/siteUrl";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const host = resolvePublicSiteHost(originFromRequest(request));
  const card = parseResultShareParams(new URL(request.url).searchParams, host);
  const image = <ResultDispatchCard card={card} />;
  try {
    return await renderShareCardPngResponse(image);
  } catch {
    const fallback = <FallbackShareCard host={host} title="Expedition Dispatch" />;
    return renderShareCardPngResponse(fallback);
  }
}
