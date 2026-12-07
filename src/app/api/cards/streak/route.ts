import { connection } from "next/server";
import { cardResponse } from "@/lib/cards/respond";
import { streakCard } from "@/lib/cards/svg";

/** GET /api/cards/streak?theme=dark|light: total, current and longest streak as an SVG card. */
export async function GET(request: Request) {
  await connection(); // always run at request time; caching is handled in the service
  return cardResponse(request, "streak", 195, streakCard);
}
