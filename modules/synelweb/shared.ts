/*
 * Synelweb – közös segédek a tartalomtípusokhoz. A mezők a Django-backend
 * modelljeit követik (synelweb/backend: core, blog, certificates), a
 * mentést a backend crm appja fordítja le a meglévő táblákra.
 */
import type { FormField } from "@/src/crm/fields";
import { formatMoney } from "@/src/crm/i18n";

/** A weboldal nyelvei; a magyar kötelező, a többi üresen a magyart mutatja. */
export const SITE_LANGUAGES = ["hu", "en", "de"];
export const TRANSLATIONS = ["en", "de"];

export const field = (f: Omit<FormField, "required"> & { required?: boolean }): FormField => ({
  required: false,
  ...f,
});

/** Többnyelvű érték egy nyelve (régi, sima szöveges értéknél az maga). */
export function textOf(value: unknown, lang = "hu"): string {
  if (typeof value === "string") return lang === "hu" ? value : "";
  if (value && typeof value === "object") {
    const v = (value as Record<string, unknown>)[lang];
    return typeof v === "string" ? v : "";
  }
  return "";
}

/** Mely fordítások vannak kitöltve, pl. „EN, DE”. */
export function filledLanguages(value: unknown, languages = TRANSLATIONS): string {
  return languages
    .filter((lang) => textOf(value, lang).trim())
    .map((lang) => lang.toUpperCase())
    .join(", ");
}

export const moneyOrDash = (value: unknown) =>
  typeof value === "number" ? formatMoney(value) : "—";

export const optionLabel = (options: { value: string; label: string }[], value: unknown) =>
  options.find((o) => o.value === value)?.label ?? String(value ?? "—");
