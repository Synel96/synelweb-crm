/*
 * Szolgáltatások – a weboldal Szolgáltatások oldala (Django: core.Package).
 */
import { BriefcaseBusinessIcon } from "lucide-react";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import { Badge } from "@/components/ui/badge";
import { SITE_LANGUAGES, TRANSLATIONS, field, moneyOrDash, optionLabel, textOf } from "./shared";

export const PACKAGE_CATEGORIES = [
  { value: "website", label: "Weboldal-fejlesztés" },
  { value: "marketing", label: "Láthatóság és marketing" },
  { value: "operations", label: "Üzemeltetés és kiegészítők" },
];

export const packagesDef: ContentTypeDef = {
  addonId: "packages",
  entity: "package",
  icon: BriefcaseBusinessIcon,
  labels: () => ({ plural: "Szolgáltatások", singular: "szolgáltatás", title: "Név (HU)" }),
  hasPage: true,
  maxImages: 1,
  defaults: () => ({ category: "website", isDiscounted: false, tags: [] }),
  fields: () => [
    field({
      name: "titleI18n",
      label: "Név fordításai",
      type: "text",
      wide: true,
      languages: TRANSLATIONS,
      hint: "Üresen hagyva a magyar név jelenik meg.",
    }),
    field({
      name: "category",
      label: "Kategória",
      type: "select",
      required: true,
      options: PACKAGE_CATEGORIES,
      help: "Melyik blokkban jelenjen meg a Szolgáltatások oldalon.",
    }),
    field({
      name: "tags",
      label: "Címkék",
      type: "tags",
      hint: "Vesszővel elválasztva, pl. seo, statikus oldal, pwa",
    }),
    field({
      name: "description",
      label: "Leírás",
      type: "textarea",
      wide: true,
      languages: SITE_LANGUAGES,
      hint: "A „- ” kezdetű sorok pipás felsorolásként jelennek meg a kártyán.",
      help: "Pontokba szedve a kártya rövidebb és jobban átfutható. Ajánlott: egy rövid mondat (kinek szól), utána 3–5 sor „- ” jellel (mit kap az ügyfél). Ami a felsorolás után jön, az a kártya „Több” gombja mögé kerül. Felsorolás nélkül a leírás egy bekezdés marad, mint eddig.",
    }),
    field({ name: "price", label: "Normál ár (Ft)", type: "money", nullable: true }),
    field({
      name: "monthlyPrice",
      label: "Havi díj (Ft)",
      type: "money",
      nullable: true,
      help: "Havi díj, ha van (pl. hirdetéskezelés). Ilyenkor a normál ár az egyszeri beállítási díj.",
    }),
    field({ name: "isDiscounted", label: "Akciós", type: "boolean" }),
    field({ name: "discountedPrice", label: "Akciós ár (Ft)", type: "money", nullable: true }),
    field({
      name: "slugI18n",
      label: "URL fordításai",
      type: "text",
      wide: true,
      languages: TRANSLATIONS,
      hint: "Üresen hagyva a magyar URL-t használja.",
    }),
  ],
  validate: (values): Record<string, string> =>
    values.isDiscounted === true && !String(values.discountedPrice ?? "").trim()
      ? { discountedPrice: "Akciós szolgáltatáshoz add meg az akciós árat." }
      : {},
  columns: () => [
    {
      key: "category",
      header: "Kategória",
      hideOnMobile: true,
      cell: (i) => optionLabel(PACKAGE_CATEGORIES, i.category),
    },
    {
      key: "price",
      header: "Ár",
      cell: (i) => (
        <span className="flex flex-wrap items-center gap-1.5">
          {i.isDiscounted && typeof i.discountedPrice === "number" ? (
            <>
              <span className="text-muted-foreground line-through">{moneyOrDash(i.price)}</span>
              {moneyOrDash(i.discountedPrice)}
              <Badge variant="accent">akció</Badge>
            </>
          ) : (
            moneyOrDash(i.price)
          )}
          {typeof i.monthlyPrice === "number" && (
            <span className="text-muted-foreground">+ {moneyOrDash(i.monthlyPrice)}/hó</span>
          )}
        </span>
      ),
    },
  ],
  preview: (i) => textOf(i.description).slice(0, 140),
};

export default defineContentAddon(packagesDef);
