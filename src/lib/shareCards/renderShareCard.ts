import type { ReactElement } from "react";
import { ImageResponse } from "next/og";
import { SHARE_CARD_HEIGHT, SHARE_CARD_WIDTH } from "@/lib/shareCardParams";

const PNG_HEADERS = {
  "Cache-Control": "public, max-age=120",
  "Content-Type": "image/png",
};

export async function renderShareCardPngResponse(element: ReactElement): Promise<Response> {
  const image = new ImageResponse(element, {
    width: SHARE_CARD_WIDTH,
    height: SHARE_CARD_HEIGHT,
  });
  const bytes = await image.arrayBuffer();
  return new Response(bytes, { status: 200, headers: PNG_HEADERS });
}
