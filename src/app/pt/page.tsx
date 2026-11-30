import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio";
import { dict } from "@/content/i18n";

const t = dict.pt.meta;

export const metadata: Metadata = {
  title: t.title,
  description: t.description,
  openGraph: { title: t.title, description: t.description, type: "website", locale: "pt_BR" },
  alternates: { canonical: "/pt", languages: { en: "/", "pt-BR": "/pt" } },
};

export default function HomePt() {
  return <Portfolio locale="pt" />;
}
