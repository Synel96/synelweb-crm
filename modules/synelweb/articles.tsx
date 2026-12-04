/*
 * Blog – a weboldal blogposztjai (Django: blog.Article). Magyarul kötelező,
 * angolul és németül nem: üresen hagyva ott a magyar szöveg jelenik meg.
 */
import { NewspaperIcon } from "lucide-react";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import { langKey, type FormValues } from "@/src/crm/fields";
import { formatDate } from "@/src/crm/i18n";
import { altOf } from "@/src/crm/media";
import { splitCoverImages } from "@/src/crm/content/logic";
import {
  SITE_LANGUAGES,
  TRANSLATIONS,
  field,
  filledLanguages,
  optionLabel,
  textOf,
} from "./shared";

export const ARTICLE_CATEGORIES = [
  { value: "professional", label: "Szakmai" },
  { value: "casual", label: "Hétköznapi" },
  { value: "dirty-financials", label: "Piszkos anyagiak" },
];

const MARKDOWN_HELP =
  "Markdown. A „## Alcím” sorok mentén az oldal külön kártyákra bontja a szöveget; az első alcím előtti rész a bevezető. Kép a szövegben: töltsd fel a „Képek a szövegbe” részhez (a borítókép külön van), majd a szerkesztő Kép gombjával szúrd be oda, ahová szeretnéd – saját sorba, üres sorral elválasztva. A kép leírása (alt) a weboldalon képaláírásként jelenik meg.";

const filled = (values: FormValues, name: string, lang: string) =>
  String(values[langKey(name, lang)] ?? "").trim() !== "";

export const articlesDef: ContentTypeDef = {
  addonId: "articles",
  entity: "article",
  icon: NewspaperIcon,
  labels: () => ({ plural: "Blog", singular: "blogposzt", title: "Cím (HU)" }),
  hasPage: true,
  // Külön borítókép, és legfeljebb 10 kép a szövegbe.
  coverImage: true,
  maxImages: 10,
  // Teljes oldalas szerkesztő: széles szöveg, a képek mellette.
  editor: "page",
  defaults: () => ({ category: "professional" }),
  fields: (_core, item) => [
    field({
      name: "titleI18n",
      label: "Cím fordításai",
      type: "text",
      wide: true,
      languages: TRANSLATIONS,
      hint: "Fordításhoz cím és szöveg is kell; üresen hagyva a magyar poszt jelenik meg.",
    }),
    field({
      name: "category",
      label: "Kategória",
      type: "select",
      required: true,
      options: ARTICLE_CATEGORIES,
    }),
    field({
      name: "publishedAt",
      label: "Megjelenés",
      type: "datetime",
      help: "A poszt dátuma a weboldalon. Üresen hagyva a publikálás pillanata.",
    }),
    field({
      name: "excerpt",
      label: "Rövid leírás",
      type: "textarea",
      wide: true,
      languages: SITE_LANGUAGES,
      hint: "A listában és a keresőben megjelenő 1–2 mondat.",
    }),
    field({
      name: "body",
      label: "Szöveg",
      type: "markdown",
      required: true,
      wide: true,
      languages: SITE_LANGUAGES,
      help: MARKDOWN_HELP,
      // A bejegyzéshez feltöltött képek beszúrhatók (a leírásuk a képaláírás).
      images: splitCoverImages(item?.images ?? []).inline.map((img) => ({
        id: img.id,
        url: img.url,
        alt: altOf(img),
      })),
    }),
  ],
  validate: (values) => {
    // A félig kitöltött fordítás csendben a magyar szöveget mutatná.
    const errors: Record<string, string> = {};
    for (const [lang, name] of [
      ["en", "angol"],
      ["de", "német"],
    ]) {
      const title = filled(values, "titleI18n", lang);
      const body = filled(values, "body", lang);
      if (title !== body) {
        errors[langKey(title ? "body" : "titleI18n", lang)] =
          `Az ${name} fordításhoz cím és szöveg is kell – töltsd ki ezt is, vagy hagyd mindkettőt üresen.`;
      }
    }
    return errors;
  },
  columns: () => [
    {
      key: "category",
      header: "Kategória",
      hideOnMobile: true,
      cell: (i) => optionLabel(ARTICLE_CATEGORIES, i.category),
    },
    {
      key: "languages",
      header: "Fordítás",
      hideOnMobile: true,
      cell: (i) => filledLanguages(i.body) || "—",
    },
    {
      key: "published",
      header: "Megjelenés",
      hideOnMobile: true,
      cell: (i) => (i.publishedAt ? formatDate(i.publishedAt) : "—"),
    },
  ],
  preview: (i) => textOf(i.excerpt).slice(0, 140),
};

export default defineContentAddon(articlesDef);
