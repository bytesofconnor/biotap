import { parseDossierShareParams } from "@/lib/shareCardParams";
import { DossierPassportCard } from "@/lib/shareCards/dossierCard";
import { FallbackShareCard } from "@/lib/shareCards/fallbackCard";
import { renderShareCardPngResponse } from "@/lib/shareCards/renderShareCard";
import { originFromRequest, resolvePublicSiteHost } from "@/lib/siteUrl";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const host = resolvePublicSiteHost(originFromRequest(request));
  const card = parseDossierShareParams(new URL(request.url).searchParams, host);
  const image = <DossierPassportCard card={card} />;
  try {
    return await renderShareCardPngResponse(image);
  } catch {
    const fallback = <FallbackShareCard host={host} title="Field Dossier" />;
    return renderShareCardPngResponse(fallback);
  }
}
