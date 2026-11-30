import { connection } from "next/server";
import { cardResponse } from "@/lib/cards/respond";
import { statsCard } from "@/lib/cards/svg";

/** GET /api/cards/stats?theme=dark|light: all-time totals as an SVG card. */
export async function GET(request: Request) {
  await connection(); // always run at request time; caching is handled in the service
  return cardResponse(request, "stats", 195, statsCard);
}
