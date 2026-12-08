/*
 * Weboldal-ellenőrzések – a synelweb.hu ingyenes ellenőrzőjével lemért oldalak
 * (Django: sitecheck.SiteCheck), csak olvasva. Aki egy oldalt lemér, az gyakran
 * a saját cégéét nézi: egy kattintással felvehető cégként + üzletként.
 */
import { SearchCheckIcon } from "lucide-react";
import { defineAddon } from "@/src/crm/addons";
import type { Company, CrmData } from "@/src/crm/types";

export const SITECHECKS_ID = "sitechecks";

export type SiteCheckScores = {
  performance: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
};

export type SiteCheckRow = {
  id: string;
  createdAt: string;
  updatedAt: string;
  url: string;
  host: string;
  strategy: "mobile" | "desktop";
  language: string;
  scores: SiteCheckScores;
  checkedAt: string;
};

export type SiteChecksData = { items: SiteCheckRow[] };

const empty = (): SiteChecksData => ({ items: [] });

function normalize(raw: unknown): SiteChecksData {
  const items = (raw as Partial<SiteChecksData> | null)?.items;
  return { items: Array.isArray(items) ? items : [] };
}

/** "https://www.pelda.hu/x" → "pelda.hu" (összevetéshez). */
export function hostOf(value: string): string {
  const raw = value.trim().toLowerCase();
  if (!raw) return "";
  try {
    const url = new URL(raw.includes("://") ? raw : `https://${raw}`);
    return url.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** A már felvett cég ugyanazzal a weboldallal, ha van. */
export function companyFor(data: CrmData, row: SiteCheckRow): Company | undefined {
  const host = row.host || hostOf(row.url);
  return host ? data.companies.find((c) => hostOf(c.website) === host) : undefined;
}

/** A pontszámok egy sorban a jegyzetbe, pl. „Teljesítmény 84 · SEO 91”. */
export function scoresNote(row: SiteCheckRow): string {
  const labels: [keyof SiteCheckScores, string][] = [
    ["performance", "Teljesítmény"],
    ["accessibility", "Akadálymentesség"],
    ["bestPractices", "Bevált gyakorlatok"],
    ["seo", "SEO"],
  ];
  return labels
    .filter(([key]) => typeof row.scores?.[key] === "number")
    .map(([key, label]) => `${label} ${row.scores[key]}`)
    .join(" · ");
}

export default defineAddon<SiteChecksData>({
  id: SITECHECKS_ID,
  name: "Weboldal-ellenőrzések",
  group: "business",
  nav: () => [
    {
      id: "sitechecks",
      href: "/sitechecks",
      label: "Weboldal-ellenőrzések",
      icon: SearchCheckIcon,
    },
  ],
  emptyData: empty,
  normalize,
  summary: (data) => [{ label: "weboldal-ellenőrzés", count: data.items.length }],
});
