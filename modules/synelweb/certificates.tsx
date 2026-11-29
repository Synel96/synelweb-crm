/*
 * Tanúsítványok – a weboldal Tanúsítványok oldala (Django: certificates.Certificate).
 * A kép a jelvény (badge_image_url).
 */
import { AwardIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { defineContentAddon } from "@/src/crm/content/define";
import type { ContentTypeDef } from "@/src/crm/content/types";
import { formatDate } from "@/src/crm/i18n";
import { field, optionLabel } from "./shared";

export const CERTIFICATE_CATEGORIES = [
  { value: "frontend", label: "Frontend webfejlesztés" },
  { value: "backend", label: "Backend" },
  { value: "fullstack", label: "Fullstack" },
  { value: "marketing", label: "Search Ads és marketing" },
];
export const CERTIFICATE_KINDS = [
  { value: "exam", label: "Vizsgával szerzett tanúsítvány" },
  { value: "course", label: "Elvégzett kurzus" },
];

const today = () => new Date().toISOString().slice(0, 10);
const expired = (value: unknown) => typeof value === "string" && value !== "" && value < today();

export const certificatesDef: ContentTypeDef = {
  addonId: "certificates",
  entity: "certificate",
  icon: AwardIcon,
  labels: () => ({ plural: "Tanúsítványok", singular: "tanúsítvány", title: "Megnevezés" }),
  hasPage: false,
  maxImages: 1,
  defaults: () => ({ kind: "exam", status: "published" }),
  fields: () => [
    field({
      name: "issuer",
      label: "Kiállító",
      type: "text",
      required: true,
      hint: "Pl. Google Skillshop, vagy Udemy · oktató neve",
    }),
    field({
      name: "category",
      label: "Kategória",
      type: "select",
      required: true,
      options: CERTIFICATE_CATEGORIES,
    }),
    field({
      name: "kind",
      label: "Típus",
      type: "select",
      required: true,
      options: CERTIFICATE_KINDS,
    }),
    field({ name: "issuedOn", label: "Kiállítás dátuma", type: "date", required: true }),
    field({
      name: "expiresOn",
      label: "Lejárat",
      type: "date",
      hint: "Üresen hagyva: nem jár le.",
    }),
    field({
      name: "hours",
      label: "Óraszám",
      type: "number",
      nullable: true,
      hint: "Kurzusnál a hossza órában (pl. 7,5)",
    }),
    field({
      name: "credentialUrl",
      label: "Ellenőrző link",
      type: "url",
      wide: true,
      help: "A kiállító oldala, ahol a tanúsítvány ellenőrizhető.",
    }),
    field({ name: "credentialId", label: "Tanúsítvány-azonosító", type: "text" }),
    field({
      name: "skills",
      label: "Képességek",
      type: "tags",
      wide: true,
      hint: "Vesszővel elválasztva, pl. Python, Django, REST API",
    }),
  ],
  columns: () => [
    {
      key: "category",
      header: "Kategória",
      hideOnMobile: true,
      cell: (i) => optionLabel(CERTIFICATE_CATEGORIES, i.category),
    },
    {
      key: "issued",
      header: "Kiállítva",
      hideOnMobile: true,
      cell: (i) => (
        <span className="flex items-center gap-1.5">
          {typeof i.issuedOn === "string" ? formatDate(i.issuedOn) : "—"}
          {expired(i.expiresOn) && <Badge>lejárt</Badge>}
        </span>
      ),
    },
  ],
  preview: (i) => String(i.issuer ?? ""),
  stats: (items) => {
    const n = items.filter((i) => expired(i.expiresOn)).length;
    return n ? [{ label: "lejárt", value: String(n) }] : [];
  },
};

export default defineContentAddon(certificatesDef);
