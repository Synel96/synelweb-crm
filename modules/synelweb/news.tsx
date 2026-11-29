/*
 * Hírek (Django: core.News + NewsParagraph). A bekezdéseket üres sor választja el.
 */
import { MegaphoneIcon } from "lucide-react";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import { formatDate } from "@/src/crm/i18n";
import { field } from "./shared";

export const newsDef: ContentTypeDef = {
  addonId: "news",
  entity: "news",
  icon: MegaphoneIcon,
  labels: () => ({ plural: "Hírek", singular: "hír", title: "Cím" }),
  hasPage: false,
  maxImages: 0,
  fields: () => [
    field({
      name: "body",
      label: "Szöveg",
      type: "textarea",
      wide: true,
      hint: "Bekezdésenként: a bekezdéseket egy üres sorral válaszd el.",
    }),
  ],
  columns: () => [
    { key: "date", header: "Dátum", hideOnMobile: true, cell: (i) => formatDate(i.createdAt) },
  ],
  preview: (i) => String(i.body ?? "").slice(0, 140),
};

export default defineContentAddon(newsDef);
