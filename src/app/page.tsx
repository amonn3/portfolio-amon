import type { Metadata } from "next";
import { Portfolio } from "@/components/portfolio";

export const metadata: Metadata = {
  alternates: { canonical: "/", languages: { en: "/", "pt-BR": "/pt" } },
};

export default function Home() {
  return <Portfolio locale="en" />;
}
