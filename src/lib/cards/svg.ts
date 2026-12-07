import { STREAK_TIME_ZONE, localDate } from "@/lib/github/dates";
import type { Stats } from "@/lib/github/types";

/**
 * SVG cards for embedding in a GitHub profile README. They draw on a
 * transparent background, so the README picks the palette with
 * `<picture>` and `?theme=dark|light`.
 */
export type CardTheme = "light" | "dark";

const PALETTES: Record<CardTheme, { title: string; label: string; value: string; track: string }> = {
  light: { title: "#8250df", label: "#59636e", value: "#1f2328", track: "#eaeef2" },
  dark: { title: "#a371f7", label: "#9198a1", value: "#f0f6fc", track: "#30363d" },
};

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif";
const WIDTH = 495;
const PAD = 25;

export function parseTheme(value: string | null): CardTheme {
  return value === "dark" ? "dark" : "light";
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);
}

const fmt = (n: number) => n.toLocaleString("en-US");

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * "Nov 30 – Dec 6" for YYYY-MM-DD dates. Years show only when the range
 * crosses one or lies outside `currentYear`; a one-day range is one date.
 */
export function formatRange(start: string, end: string, currentYear: number) {
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const withYear = sy !== ey || ey !== currentYear;
  const date = (y: number, m: number, d: number) => `${MONTHS[m - 1]} ${d}${withYear ? `, ${y}` : ""}`;
  return start === end ? date(ey, em, ed) : `${date(sy, sm, sd)} – ${date(ey, em, ed)}`;
}

/** Only #rgb / #rrggbb survive; anything else falls back to grey. */
function safeColor(c: string) {
  return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c) ? c : "#8b8b8b";
}

function frame(height: number, title: string, body: string, opts: { theme: CardTheme; note?: string }) {
  const p = PALETTES[opts.theme];
  const note = opts.note
    ? `<text x="${WIDTH - PAD}" y="35" text-anchor="end" font-size="12" fill="${p.label}">${esc(opts.note)}</text>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<g font-family="${FONT}">
<text x="${PAD}" y="35" font-size="18" font-weight="600" fill="${p.title}">${esc(title)}</text>
${note}
${body}
</g>
</svg>`;
}

export function statsCard(stats: Stats, theme: CardTheme) {
  const p = PALETTES[theme];
  const t = stats.totals;
  const rows: [string, number][] = [
    ["Total contributions", t.contributionsAllTime],
    ["Commits", t.commits],
    ["Pull requests", t.pullRequests],
    ["Code reviews", t.reviews],
    ["Repositories contributed to", t.reposContributedTo],
  ];
  const body = rows
    .map(([label, value], i) => {
      const y = 72 + i * 25;
      return `<circle cx="${PAD + 4}" cy="${y - 5}" r="4" fill="${p.title}"/>
<text x="${PAD + 16}" y="${y}" font-size="14" fill="${p.label}">${label}</text>
<text x="${WIDTH - PAD}" y="${y}" text-anchor="end" font-size="14" font-weight="600" fill="${p.value}">${fmt(value)}</text>`;
    })
    .join("\n");
  return frame(195, "GitHub Stats", body, { theme, note: "all time" });
}

export function languagesCard(stats: Stats, theme: CardTheme, max = 6) {
  const p = PALETTES[theme];
  const total = stats.languages.reduce((s, l) => s + l.commits, 0);
  const shown = stats.languages.slice(0, max);
  const barW = WIDTH - 2 * PAD;

  if (total === 0) {
    const body = `<text x="${PAD}" y="75" font-size="14" fill="${p.label}">No public commits yet.</text>`;
    return frame(140, "Most Used Languages", body, { theme });
  }

  let x = PAD;
  const segments = stats.languages
    .map((l) => {
      const w = (l.commits / total) * barW;
      const rect = `<rect x="${x.toFixed(2)}" y="52" width="${w.toFixed(2)}" height="8" fill="${safeColor(l.color)}"/>`;
      x += w;
      return rect;
    })
    .join("");

  const colW = barW / 3;
  const legend = shown
    .map((l, i) => {
      const cx = PAD + (i % 3) * colW;
      const y = 92 + Math.floor(i / 3) * 25;
      const pct = (l.commits / total) * 100;
      const label = pct < 1 ? "<1%" : `${Math.round(pct)}%`;
      return `<circle cx="${(cx + 5).toFixed(2)}" cy="${y - 4}" r="5" fill="${safeColor(l.color)}"/>
<text x="${(cx + 16).toFixed(2)}" y="${y}" font-size="12.5" fill="${p.value}">${esc(l.name)} <tspan fill="${p.label}">${esc(label)}</tspan></text>`;
    })
    .join("\n");

  const body = `<clipPath id="bar"><rect x="${PAD}" y="52" width="${barW}" height="8" rx="4"/></clipPath>
<rect x="${PAD}" y="52" width="${barW}" height="8" rx="4" fill="${p.track}"/>
<g clip-path="url(#bar)">${segments}</g>
${legend}`;
  return frame(140, "Most Used Languages", body, { theme, note: "by commits, public repos" });
}

export function streakCard(stats: Stats, theme: CardTheme) {
  const p = PALETTES[theme];
  const { currentStreak: cur, longestStreak: best } = stats.highlights;
  const year = Number(localDate(new Date(stats.updatedAt), STREAK_TIME_ZONE).slice(0, 4));
  const range = (s: { start: string | null; end: string | null }) =>
    s.start && s.end ? formatRange(s.start, s.end, year) : "no active streak";

  const colW = WIDTH / 3;
  const columns: { value: string; label: string; sub: string }[] = [
    { value: fmt(stats.totals.contributionsAllTime), label: "Total contributions", sub: "all time" },
    { value: fmt(cur.days), label: "Current streak", sub: range(cur) },
    { value: fmt(best.days), label: "Longest streak", sub: range(best) },
  ];
  const body = columns
    .map((c, i) => {
      const cx = (colW * (i + 0.5)).toFixed(2);
      return `<text x="${cx}" y="112" text-anchor="middle" font-size="28" font-weight="600" fill="${p.value}">${esc(c.value)}</text>
<text x="${cx}" y="160" text-anchor="middle" font-size="14" fill="${p.title}">${esc(c.label)}</text>
<text x="${cx}" y="180" text-anchor="middle" font-size="12" fill="${p.label}">${esc(c.sub)}</text>`;
    })
    .join("\n");
  const ring = `<circle cx="${(colW * 1.5).toFixed(2)}" cy="102" r="34" fill="none" stroke="${p.title}" stroke-width="4"/>`;
  const dividers = [1, 2]
    .map((i) => `<line x1="${(colW * i).toFixed(2)}" y1="62" x2="${(colW * i).toFixed(2)}" y2="182" stroke="${p.track}"/>`)
    .join("");
  return frame(195, "Contribution Streak", `${dividers}\n${ring}\n${body}`, { theme, note: "São Paulo time" });
}

export function unavailableCard(theme: CardTheme, height: number) {
  const p = PALETTES[theme];
  const body = `<text x="${PAD}" y="75" font-size="14" fill="${p.label}">GitHub stats are temporarily unavailable.</text>`;
  return frame(height, "GitHub Stats", body, { theme });
}
