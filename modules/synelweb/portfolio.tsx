/*
 * Projektek – a weboldal referenciái (Django: core.Project + ProjectImage).
 * Az első kép a borító (preview_image), a többi a galéria.
 */
import { FolderKanbanIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import type { FormField } from "@/src/crm/fields";
import { altOf } from "@/src/crm/media";
import { SITE_LANGUAGES, field, textOf } from "./shared";

export const STACK_OPTIONS = [
  { value: "react", label: "React" },
  { value: "tailwind", label: "TailwindCSS" },
  { value: "typescript", label: "TypeScript" },
  { value: "python", label: "Python" },
  { value: "django", label: "Django" },
  { value: "postgresql", label: "PostgreSQL" },
];

const SCORES = [
  ["Performance", "Teljesítmény"],
  ["Accessibility", "Akadálymentesség"],
  ["BestPractices", "Bevált gyakorlatok"],
  ["Seo", "SEO"],
] as const;

const lighthouseFields = (prefix: "lhMobile" | "lhDesktop", device: string): FormField[] =>
  SCORES.map(([suffix, label]) =>
    field({
      name: `${prefix}${suffix}`,
      label: `Lighthouse ${device}: ${label}`,
      type: "number",
      required: true,
    })
  );

const lighthouseDefaults = () =>
  Object.fromEntries(
    (["lhMobile", "lhDesktop"] as const).flatMap((prefix) =>
      SCORES.map(([suffix]) => [`${prefix}${suffix}`, 100])
    )
  );

export const portfolioDef: ContentTypeDef = {
  addonId: "portfolio",
  entity: "portfolioProject",
  icon: FolderKanbanIcon,
  labels: () => ({ plural: "Projektek", singular: "projekt", title: "Név" }),
  hasPage: true,
  maxImages: 13,
  defaults: () => ({
    stack: STACK_OPTIONS.map((o) => o.value),
    ownProject: false,
    ...lighthouseDefaults(),
  }),
  fields: (_core, item) => [
    field({
      name: "projectType",
      label: "Projekt típusa",
      type: "text",
      required: true,
      hint: "Pl. Landing Page, Webshop, Social Media",
    }),
    field({ name: "liveUrl", label: "Élő link", type: "url" }),
    field({
      name: "description",
      label: "Rövid leírás",
      type: "textarea",
      wide: true,
      languages: SITE_LANGUAGES,
      hint: "A projektlistán a kártyán megjelenő 1–2 mondat, és ez kerül a keresőbe is.",
    }),
    field({
      name: "details",
      label: "Részletes leírás",
      type: "markdown",
      wide: true,
      languages: SITE_LANGUAGES,
      help: "Markdown. A projekt saját oldalán jelenik meg, a képgaléria alatt: „## Alcím”, felsorolás („- ”), **félkövér**, *dőlt*, [link](https://…). Kép a szövegben: a projekthez feltöltött képek közül a szerkesztő Kép gombjával szúrhatsz be, saját sorba, üres sorral elválasztva; a kép leírása (alt) képaláírásként jelenik meg. Üresen hagyva a rövid leírás látszik ott is.",
      // A projekt képei (borító és galéria) a szövegbe is beszúrhatók.
      images: (item?.images ?? []).map((img) => ({ id: img.id, url: img.url, alt: altOf(img) })),
    }),
    field({
      name: "stack",
      label: "Technológiák",
      type: "tags",
      required: true,
      wide: true,
      optionsOnly: true,
      options: STACK_OPTIONS,
    }),
    ...lighthouseFields("lhMobile", "mobil"),
    ...lighthouseFields("lhDesktop", "asztali"),
    field({
      name: "ownProject",
      label: "Saját projekt",
      type: "boolean",
      help: "Bejelölve a kártyán „Saját fejlesztés” címke jelenik meg (nem ügyfélmunka).",
    }),
    field({
      name: "previewVideo",
      label: "Bemutató videó (Cloudinary)",
      type: "text",
      wide: true,
      help: "A Cloudinary-re feltöltött videó azonosítója (public ID) vagy címe. Üresen hagyva nincs videó.",
    }),
  ],
  validate: (values) => {
    const errors: Record<string, string> = {};
    for (const prefix of ["lhMobile", "lhDesktop"]) {
      for (const [suffix] of SCORES) {
        const name = `${prefix}${suffix}`;
        const raw = String(values[name] ?? "").trim();
        const n = Number(raw);
        if (raw && (!Number.isInteger(n) || n < 0 || n > 100))
          errors[name] = "0–100 közötti egész szám";
      }
    }
    return errors;
  },
  columns: () => [
    { key: "type", header: "Típus", hideOnMobile: true, cell: (i) => String(i.projectType ?? "") },
    {
      key: "own",
      header: "",
      hideOnMobile: true,
      cell: (i) => (i.ownProject ? <Badge variant="accent">saját</Badge> : null),
    },
  ],
  preview: (i) => textOf(i.description).slice(0, 140),
};

export default defineContentAddon(portfolioDef);
