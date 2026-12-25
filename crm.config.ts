/*
 * ─── ÜGYFÉL-KONFIGURÁCIÓ ─────────────────────────────────────────────────
 * 1. Válaszd ki az üzlettípust (`industry`) – ez adja a modulokat,
 *    bővítményeket, menüneveket, pipeline-t, címkéket és egyedi mezőket:
 *      "general"      – általános CRM
 *      "agency"       – webstúdió / ügynökség (szolgáltatások, projektek, blog…)
 *      "real-estate"  – ingatlaniroda (ingatlanok, keresési igények…)
 *      "hospitality"  – vendéglátóhely (étlap, szezonális ajánlatok…)
 * 2. Írd át, ami az ügyfélnél más (minden kulcs felülírja a profilét).
 * A profilok: src/crm/industries.ts · a séma: src/crm/config.ts
 * Kész példák: presets/ (pl. `export { default } from "./presets/hospitality";`)
 */
import { defineCrmConfig } from "./src/crm/config";
import { documentTemplates, letterhead } from "./documents";

export default defineCrmConfig({
  industry: "agency",

  brand: {
    name: "Synelweb CRM",
    // A synelweb.hu kiemelőszíne (pink), fehér háttéren is olvashatóan.
    // A többi arculati elem (sötét navy téma, borostyán-pink logó, Orbitron
    // márkanév) a pages/brand.css-ben.
    accentColor: "#e6007a",
  },
  pwa: {
    themeColor: "#0b0f19",
    backgroundColor: "#0b0f19",
  },
  locale: "hu",
  currency: "HUF",
  storageKey: "synelweb-crm",
  // Élesben a VITE_API_URL (a Django-backend) be van állítva: ilyenkor a CRM
  // bejelentkezést kér, a szerverre ment, és nincs mintaadat. Enélkül (helyi
  // kipróbálás) a böngészőben tárol, mintaadatokkal.
  seedDemoData: true,

  // A weboldal tartalma a Django-backend sémája szerint (modules/synelweb,
  // regisztrálva a crm.addons.ts-ben).
  addons: [
    "subscriptions",
    "expenses",
    "documents",
    "packages",
    "portfolio",
    "articles",
    "certificates",
    "reviews",
    "news",
    "sitechecks",
    "merengo",
  ],
  // Szerződések: a szolgáltatás a weboldal Szolgáltatásai közül választható.
  addonSettings: {
    subscriptions: {
      serviceAddon: "packages",
      // Gyors választás új tételnél (név, díj, számlázás – minden átírható).
      presets: [
        { name: "Weblap karbantartás", fee: 25000, billing: "monthly" },
        { name: "Hirdetéskezelés", billing: "monthly" },
      ],
    },
    // Árajánlatok és szerződések: SynelWeb fejléc + alapsablonok (documents/).
    // Itt csak az impresszumban is nyilvános adatok vannak; a bankszámlaszám
    // (és bármi más nem nyilvános) a CRM-ben: Dokumentumok → Sablonok → Saját adatok.
    documents: {
      letterhead,
      provider: {
        name: "Németh Szilveszter egyéni vállalkozó (SynelWeb)",
        shortName: "Németh Szilveszter e.v. (SynelWeb)",
        address: "9400 Sopron, Hajnal tér 14.",
        taxNumber: "92506769-1-28",
        registrationNumber: "63006362",
        email: "info@synelweb.hu",
        phone: "+36 30 364 5516",
        website: "synelweb.hu",
      },
      templates: documentTemplates,
    },
  },

  // A weboldal ajánlatkéréseiből automatikusan üzlet lesz (az „Érdeklődő”
  // fázisban); ezek a mezők a kérés adatait mutatják.
  customFields: {
    // A szerződés ügyféladataihoz ({{client.taxNumber}}, {{client.registrationNumber}}).
    company: [
      { key: "taxNumber", label: "Adószám", type: "text" },
      { key: "registrationNumber", label: "Cégjegyzékszám", type: "text" },
    ],
    deal: [
      {
        key: "projectType",
        label: "Projekt típusa",
        type: "select",
        options: ["Weboldal", "Webshop", "CRM", "Arculat", "Karbantartás", "SEO", "Google Ads"],
        showInList: true,
      },
      { key: "service", label: "Kért szolgáltatás", type: "text", showInList: true },
      { key: "budget", label: "Keretösszeg", type: "text" },
      { key: "timeline", label: "Határidő", type: "text" },
      { key: "quoteRequest", label: "Ajánlatkérés azonosító", type: "number" },
    ],
  },

  // Képek Cloudinary-mappája (a hozzáférés a .env-ben: VITE_CLOUDINARY_*)
  media: { folder: "synelweb" },

  // Példák felülírásra (a profil értékei helyett):
  // addons: ["services", "projects", "testimonials", "blog", "gallery", "real-estate"],
  // labels: { deals: "Projektek", "group.content": "Weboldal" },
  // modules: { companies: false },
});
