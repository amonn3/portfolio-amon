import { connection } from "next/server";
import { cardResponse } from "@/lib/cards/respond";
import { languagesCard } from "@/lib/cards/svg";

/** GET /api/cards/languages?theme=dark|light: commits by language in public repos as an SVG card. */
export async function GET(request: Request) {
  await connection(); // always run at request time; caching is handled in the service
  return cardResponse(request, "languages", 140, (stats, theme) => languagesCard(stats, theme));
}
