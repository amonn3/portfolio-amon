import Image from "next/image";
import photo from "../../public/amon.jpg";
import { LOCALES, dict, type Locale } from "@/content/i18n";
import { Highlights } from "./highlights";
import { LiveStats, StatusLine } from "./live-stats";
import { TopBar } from "./top-bar";
import { FooterUpdated, TopRepos } from "./top-repos";

function Section({ id, index, title, aside, children }: { id: string; index: string; title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-6 border-t border-line py-10 md:grid-cols-[12rem_1fr] md:gap-10 md:py-14">
      <header className="flex flex-row flex-wrap items-baseline justify-between gap-x-3 gap-y-1 md:flex-col md:flex-nowrap md:justify-start">
        <h2 id={id} className="flex items-baseline gap-3 text-sm font-medium">
          <span className="font-mono text-xs text-muted">{index}</span>
          {title}
        </h2>
        {aside}
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function Portfolio({ locale }: { locale: Locale }) {
  const t = dict[locale];
  return (
    <div lang={LOCALES[locale].htmlLang} className="page-gutter mx-auto max-w-5xl">
      <TopBar locale={locale} />

      <header className="grid items-end gap-6 pt-8 pb-10 sm:gap-8 sm:pt-14 sm:pb-14 md:grid-cols-[1fr_auto] md:gap-12">
        <Image
          src={photo}
          alt={t.portraitAlt}
          priority
          placeholder="blur"
          sizes="(min-width: 768px) 240px, 96px"
          className="size-24 rounded-full object-cover ring-1 ring-line md:order-last md:size-60 md:rounded-2xl"
        />
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
            {t.role} · {t.location}
          </p>
          <h1 className="mt-4 font-display text-[clamp(3.5rem,19vw,4.5rem)] leading-[0.9] tracking-tight sm:mt-5 sm:text-9xl">
            Amon <em className="text-accent">Lima</em>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted sm:mt-8 sm:text-lg">{t.bio}</p>
          <nav aria-label={t.nav.profiles} className="mt-6 flex flex-wrap gap-3 sm:mt-8">
            {t.links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                rel="me noopener"
                className="inline-flex items-center gap-1 rounded-full border border-line px-4 py-2 text-sm transition-colors hover:border-ink focus-visible:border-ink pointer-coarse:min-h-11 pointer-coarse:px-5"
              >
                {l.label} <span aria-hidden>↗</span>
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main>
        <Section id="activity" index="01" title={t.sections.activity} aside={<StatusLine locale={locale} />}>
          <LiveStats locale={locale} />
        </Section>

        <Section id="highlights" index="02" title={t.sections.highlights}>
          <Highlights locale={locale} />
        </Section>

        <Section id="repos" index="03" title={t.sections.repos}>
          <TopRepos locale={locale} />
        </Section>

        <Section id="experience" index="04" title={t.sections.experience}>
          <ol className="space-y-8 sm:space-y-10">
            {t.experience.map((job) => (
              <li key={job.company} className="grid gap-1 sm:grid-cols-[1fr_auto] sm:gap-2">
                <div>
                  <h3 className="font-display text-[1.75rem] leading-tight sm:text-3xl">{job.company}</h3>
                  <p className="text-sm text-muted">{job.title}</p>
                </div>
                <p className="font-mono text-xs text-muted sm:pt-2 sm:text-right">{job.period}</p>
                <ul className="mt-2 space-y-1.5 text-[15px] leading-relaxed sm:col-span-2">
                  {job.highlights.map((h) => (
                    <li key={h} className="flex gap-3">
                      <span className="mt-[0.7em] h-px w-3 shrink-0 bg-muted" aria-hidden />
                      {h}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="skills" index="05" title={t.sections.skills}>
          <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {t.skills.map((s) => (
              <div key={s.group}>
                <dt className="text-xs uppercase tracking-[0.14em] text-muted">{s.group}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed">{s.items.join(" · ")}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </main>

      <footer className="flex flex-col gap-2 border-t border-line pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] font-mono text-xs text-muted sm:flex-row sm:justify-between">
        <span>© Amon Lima</span>
        <FooterUpdated locale={locale} />
      </footer>
    </div>
  );
}
