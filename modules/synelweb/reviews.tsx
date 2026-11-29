/*
 * Vélemények – a weboldalon beküldött értékelések moderálása
 * (Django: core.Review). „Publikált” = jóváhagyva, megjelenik a weboldalon.
 */
import { MessageSquareQuoteIcon } from "lucide-react";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import { formatDate } from "@/src/crm/i18n";
import { Stars } from "@/modules/testimonials/components/Stars";
import { field } from "./shared";

const ratingOf = (value: unknown) => (typeof value === "number" ? value : 0);

export const reviewsDef: ContentTypeDef = {
  addonId: "reviews",
  entity: "review",
  icon: MessageSquareQuoteIcon,
  labels: () => ({ plural: "Vélemények", singular: "vélemény", title: "Név" }),
  hasPage: false,
  maxImages: 0,
  defaults: () => ({ rating: 5 }),
  fields: () => [
    field({ name: "email", label: "E-mail", type: "email", hint: "Nem jelenik meg a weboldalon." }),
    field({ name: "rating", label: "Értékelés (0–5)", type: "number", required: true }),
    field({ name: "comment", label: "Vélemény", type: "textarea", wide: true }),
  ],
  validate: (values): Record<string, string> => {
    const n = Number(String(values.rating ?? "").trim());
    return Number.isInteger(n) && n >= 0 && n <= 5 ? {} : { rating: "0 és 5 közötti egész szám" };
  },
  columns: () => [
    { key: "rating", header: "Értékelés", cell: (i) => <Stars value={ratingOf(i.rating)} /> },
    {
      key: "date",
      header: "Beküldve",
      hideOnMobile: true,
      cell: (i) => formatDate(i.createdAt),
    },
  ],
  preview: (i) => String(i.comment ?? "").slice(0, 140),
  stats: (items) => {
    const pending = items.filter((i) => i.status !== "published").length;
    const rated = items.filter((i) => i.status === "published");
    const avg = rated.length ? rated.reduce((s, i) => s + ratingOf(i.rating), 0) / rated.length : 0;
    return [
      ...(pending ? [{ label: "jóváhagyásra vár", value: String(pending) }] : []),
      ...(rated.length ? [{ label: "átlag", value: avg.toFixed(1).replace(".", ",") }] : []),
    ];
  },
};

export default defineContentAddon(reviewsDef);
