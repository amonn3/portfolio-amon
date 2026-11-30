import { connection } from "next/server";
import { loadStats } from "@/lib/github/server";
import { StatsUnavailableError } from "@/lib/github/service";

export async function GET() {
  await connection(); // always run at request time; caching is handled in the service

  try {
    const stats = await loadStats();
    return Response.json(stats, {
      headers: {
        "Cache-Control": stats.stale
          ? "public, s-maxage=60, stale-while-revalidate=600"
          : "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    // Log the error class only: never the token or a GitHub response body.
    const kind = err instanceof StatsUnavailableError ? err.causeKind : "unexpected";
    console.error(`[github-stats] unavailable (${kind})`);
    return Response.json(
      { error: "unavailable", message: "GitHub stats are temporarily unavailable." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
