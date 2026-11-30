import { loadStats } from "@/lib/github/server";
import { StatsUnavailableError } from "@/lib/github/service";
import type { Stats } from "@/lib/github/types";
import { parseTheme, unavailableCard, type CardTheme } from "./svg";

const SVG = "image/svg+xml; charset=utf-8";

/**
 * Shared GET handler for the README cards. GitHub proxies README images
 * through its camo cache, which honours Cache-Control, so a fresh card is
 * kept for 30 minutes. On failure it still answers 200 with a placeholder
 * card and no-cache, because camo shows a broken image for any error status.
 */
export async function cardResponse(
  request: Request,
  name: string,
  height: number,
  render: (stats: Stats, theme: CardTheme) => string,
) {
  const theme = parseTheme(new URL(request.url).searchParams.get("theme"));
  try {
    const stats = await loadStats();
    return new Response(render(stats, theme), {
      headers: {
        "Content-Type": SVG,
        "Cache-Control": stats.stale
          ? "public, max-age=300, s-maxage=300, stale-while-revalidate=86400"
          : "public, max-age=1800, s-maxage=1800, stale-while-revalidate=86400",
      },
    });
  } catch (err) {
    // Log the error class only: never the token or a GitHub response body.
    const kind = err instanceof StatsUnavailableError ? err.causeKind : "unexpected";
    console.error(`[cards:${name}] unavailable (${kind})`);
    return new Response(unavailableCard(theme, height), {
      headers: { "Content-Type": SVG, "Cache-Control": "no-cache, max-age=0" },
    });
  }
}
