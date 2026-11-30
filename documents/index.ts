/*
 * A Dokumentumok alapsablonjai (crm.config → addonSettings.documents.templates).
 * A CRM-ben átírhatók; az átírt változat az adatbázisba kerül, az itteni
 * szöveg az „Alapsablon visszaállítása” gombbal hozható vissza.
 *
 * A saját (kiállító) adatok közül csak az impresszumban is nyilvánosak
 * vannak a crm.config.ts-ben (a repó nyilvános); a bankszámlaszámot a
 * CRM-ben add meg (Dokumentumok → Sablonok → „Saját adatok”), az az
 * adatbázisba mentődik.
 */
import offerBody from "./arajanlat-weboldal-crm.md?raw";
import contractBody from "./szerzodes-weboldal-karbantartas.md?raw";

export const documentTemplates = [
  {
    id: "offer-website-crm",
    name: "Árajánlat – weboldal + CRM",
    kind: "offer",
    title: "Árajánlat",
    headerMeta: "Kelt: {{date}}\nÉrvényes: {{validUntil}}",
    fields: [
      { key: "setupFee", label: "Bevezetési díj (akciós)", type: "money", default: "150000" },
      { key: "listPrice", label: "Bevezetés listaára", type: "money", default: "350000" },
      { key: "saving", label: "Megtakarítás", type: "money", default: "200000" },
      { key: "monthlyFee", label: "Havi díj", type: "money", default: "35000" },
      {
        key: "domainFee",
        label: "Domain átregisztrálás díja",
        type: "text",
        default: "nagyjából 5 000–10 000 Ft",
      },
      { key: "validUntil", label: "Érvényes eddig", type: "date", default: "+6m" },
    ],
    body: offerBody,
  },
  {
    id: "contract-website-maintenance",
    name: "Szerződés – weboldal-karbantartás",
    kind: "contract",
    title: "Szerződés",
    headerMeta: "Weboldal-karbantartás és üzemeltetés",
    fields: [
      { key: "site", label: "Weboldal címe (pl. https://pelda.hu)", type: "text", default: "" },
      { key: "domain", label: "Domain (pl. pelda.hu)", type: "text", default: "" },
      { key: "monthlyFee", label: "Havi díj", type: "money", default: "25000" },
      {
        key: "monthlyFeeWords",
        label: "Havi díj betűvel",
        type: "text",
        default: "huszonötezer",
      },
      { key: "startDate", label: "Díjfizetés kezdőnapja", type: "date", default: "" },
      { key: "place", label: "Aláírás helye", type: "text", default: "Sopron" },
    ],
    body: contractBody,
  },
];

/** A nyomtatott fejléc: a synelweb.hu navigációs sávjának szóvédjegye. */
export const letterhead = {
  brand: "SynelWeb",
  tagline: "Weboldal · CRM · üzemeltetés — synelweb.hu",
  footer: "SynelWeb · synelweb.hu · info@synelweb.hu",
  background: "#0b0f19",
  foreground: "#f4f5f7",
  gradient: ["#f59e0b", "#f43f5e", "#f59e0b"],
  accent: "#f43f5e",
  wordmarkFont: "Orbitron",
  bodyFont: "Geist",
  fonts: [
    { family: "Orbitron", src: "/fonts/orbitron-5.2.8-600.ttf", weight: 600 },
    { family: "Geist", src: "/fonts/geist-1.8.2-regular.ttf", weight: 400 },
    { family: "Geist", src: "/fonts/geist-1.8.2-bold.ttf", weight: 700 },
  ],
};
