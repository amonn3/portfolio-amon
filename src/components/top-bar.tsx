import Link from "next/link";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import { ThemeToggle } from "./theme-toggle";

export function TopBar({ locale }: { locale: Locale }) {
  const t = dict[locale].nav;
  return (
    <div className="flex items-center justify-end gap-3 pt-6">
      <nav aria-label={t.language} className="flex rounded-full border border-line p-0.5 font-mono text-xs">
        {(Object.keys(LOCALES) as Locale[]).map((l) => {
          const active = l === locale;
          return (
            <Link
              key={l}
              href={LOCALES[l].path}
              hrefLang={LOCALES[l].htmlLang}
              lang={LOCALES[l].htmlLang}
              aria-current={active ? "page" : undefined}
              aria-label={LOCALES[l].name}
              className={`rounded-full px-3 py-1.5 transition-colors ${
                active ? "bg-ink text-bg" : "text-muted hover:text-ink"
              }`}
            >
              {LOCALES[l].short}
            </Link>
          );
        })}
      </nav>
      <ThemeToggle labels={t} />
    </div>
  );
}
