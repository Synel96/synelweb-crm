/*
 * Merengő-rendelések (Django: merengo.Order): amit a merengo.eu űrlapján
 * leadtak. A vevő adatai csak olvashatók, itt az állapot állítható. A képek és
 * a zenék privátok, a backend adja ki őket (merengo/crm.py).
 */
import { GiftIcon } from "lucide-react";
import { defineAddon } from "@/src/crm/addons";
import { formatMoney } from "@/src/crm/i18n";

export const MERENGO_ID = "merengo";

/** Az állapotok sorrendben: név és jelvényszín. */
export const STATUSES = {
  new: { label: "Új", badge: "accent" },
  awaiting: { label: "Fizetésre vár", badge: "warning" },
  paid: { label: "Fizetve", badge: "accent" },
  in_progress: { label: "Készül", badge: "warning" },
  delivered: { label: "Átadva", badge: "success" },
  cancelled: { label: "Lemondva", badge: "outline" },
} as const;

export type OrderStatus = keyof typeof STATUSES;

export type OrderFile = {
  id: number;
  kind: "memory" | "place" | "model" | "audio";
  name: string;
  note: string;
  /** Hányadik helyszíné, illetve szereplőé (1-től). Zenénél üresen: a fő helyszíné. */
  place: number | null;
  figure: number | null;
  size: number;
};

export type MerengoOrder = {
  id: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  email: string;
  phone: string;
  status: OrderStatus;
  occasion: string;
  neededBy: string | null;
  recipient: string;
  scene: string;
  sceneIdea: string;
  sceneTitle: string;
  /** Jogdíjmentes zene neve, ha nem sajátot küldött. */
  sceneMusic: string;
  places: { title: string; story: string; music: string }[];
  figures: { kind: "person" | "pet"; name: string; about: string }[];
  /** Ami felárral jár, szavakkal. */
  extras: string[];
  /** Amit a vevő rendeléskor látott (null: még nem voltak kiírva árak). */
  price: {
    lines: { name: string; amount: number }[];
    total: number;
    /** Egyedi helyszínnél a pontos árat külön kell megbeszélni. */
    atLeast: boolean;
  } | null;
  /** Rendelésszám, a vevő és az utalás közleménye is ezt használja. */
  number: string;
  billing: {
    name: string;
    taxNumber: string;
    country: string;
    zip: string;
    city: string;
    address: string;
  } | null;
  /** Amilyen nyelvű oldalon rendelt; a leveleink is ezen mennek neki. */
  language: Language;
  /** A fizetés módja, szavakkal. */
  payment: string;
  /** Kérte, hogy a 14 napos elállási idő előtt kezdjük el. */
  earlyStart: boolean;
  /** Amit az elfogadó levélben írtunk. */
  finalPrice: number | null;
  workDays: number | null;
  offeredAt: string | null;
  paidAt: string | null;
  /** Mikor jelöltük be, hogy elment a számla. */
  invoicedAt: string | null;
  letter: string;
  /** A választott QR-kártya neve. */
  card: string;
  reference: boolean;
  submittedAt: string | null;
  finishedAt: string | null;
  /** A vevő megkapta a levelet az ajándékkal. */
  handedOver: boolean;
  filesDeletedAt: string | null;
  /** Eddig érhető el biztosan az átadott emlék (2 év, vagy ameddig meghosszabbítottuk). */
  onlineUntil: string | null;
  /** Mikor írtuk meg a vevőnek, hogy lejár. */
  expiryWarnedAt: string | null;
  /** Lezárás után ennyi nappal törlődnek a fájlok. */
  keepDays: number;
  dealId: string | null;
  files: OrderFile[];
};

/** Hány kép és zene jött, és mekkorák együtt. */
export function fileSummary(files: OrderFile[]): string {
  const songs = files.filter(({ kind }) => kind === "audio").length;
  const megabytes = files.reduce((sum, { size }) => sum + size, 0) / 1024 / 1024;
  return [
    files.length > songs && `${files.length - songs} kép`,
    songs > 0 && `${songs} zene`,
    `összesen ${megabytes.toLocaleString("hu-HU", { maximumFractionDigits: 1 })} MB`,
  ]
    .filter(Boolean)
    .join(", ");
}

export const LANGUAGES = { hu: "magyar", en: "angol", de: "német" } as const;
export type Language = keyof typeof LANGUAGES;

/** A levélbe írt üzenetet nem fordítjuk le, ezért a vevő nyelvén kell megírni. */
export const noteLabel = (order: MerengoOrder, label: string) =>
  order.language === "hu"
    ? `${label} (nem kötelező)`
    : `${label} (nem kötelező, ${{ en: "angolul", de: "németül" }[order.language]} írd)`;

export type MerengoData = { orders: MerengoOrder[] };

const empty = (): MerengoData => ({ orders: [] });

function normalize(raw: unknown): MerengoData {
  const orders = (raw as Partial<MerengoData> | null)?.orders;
  return { orders: Array.isArray(orders) ? orders : [] };
}

export const priceText = (price: MerengoOrder["price"]) =>
  price ? formatMoney(price.total) + (price.atLeast ? "-tól" : "") : "—";

/** A listában: a megírt végleges ár, addig a várható. */
export const orderPrice = (order: MerengoOrder) =>
  order.finalPrice ? formatMoney(order.finalPrice) : priceText(order.price);

/** Kézzel csak az állítható be, amihez nem tartozik levél, vagy a levél már elment. */
export const canSetStatus = (order: MerengoOrder, status: OrderStatus) =>
  status === order.status ||
  {
    new: true,
    awaiting: order.offeredAt !== null,
    // Fizetés után rögtön „Készül” lesz, ezt már nem kell kézzel választani.
    paid: false,
    in_progress: order.paidAt !== null,
    delivered: order.handedOver,
    cancelled: true,
  }[status];

/** Elfogadó levél: amíg nincs kifizetve vagy lezárva. */
export const canOffer = (order: MerengoOrder) => isOpen(order) && !order.paidAt;

/** Kifizetett rendelés ajándékának már van jelszava. */
export const hasGift = ({ status }: MerengoOrder) =>
  status === "paid" || status === "in_progress" || status === "delivered";

/** Kifizették, de a számlát még nem küldtük el; az állapottól független, hogy munka közben se vesszen el. */
export const needsInvoice = (order: MerengoOrder) => Boolean(order.paidAt) && !order.invoicedAt;

/** Ugyanezt a szerver is ellenőrzi; így a rossz fájl fel sem megy. */
export function invoiceProblem({ name, size }: { name: string; size: number }): string {
  if (!/\.pdf$/i.test(name)) return "Ez nem PDF. A számlát PDF-ben töltsd fel!";
  return size > 5 * 1024 * 1024 ? "A számla legfeljebb 5 MB lehet." : "";
}

/** Az utolsó 45 napban, amikor a szerver már szól a vevőnek is. */
export const expiresSoon = ({ onlineUntil }: MerengoOrder, now = new Date()) =>
  Boolean(onlineUntil) && Date.parse(onlineUntil!) - now.getTime() <= 45 * 24 * 60 * 60 * 1000;

/** Egy év hosszabbítás ára; a merengo.eu és a lejárati levél is ezt írja. */
export const EXTENSION_PER_YEAR = 2_500;

/** A mostani lejárattól, vagy ha az elmúlt, mától számítva; ahogy a szerveren is. */
export function extendedUntil(until: string, years: number, now = new Date()): string {
  const date = new Date(Math.max(Date.parse(until), now.getTime()));
  date.setUTCFullYear(date.getUTCFullYear() + years);
  return date.toISOString();
}

/** Egy sorban vagy több sorban, ahogy a számlára kell. */
export function billingLines({ billing }: MerengoOrder): string[] {
  if (!billing) return [];
  return [
    billing.name,
    `${billing.zip} ${billing.city}, ${billing.address}`,
    ...(billing.country === "Magyarország" ? [] : [billing.country]),
    ...(billing.taxNumber ? [`Adószám: ${billing.taxNumber}`] : []),
  ];
}

export const isOpen = (order: MerengoOrder) =>
  order.status !== "delivered" && order.status !== "cancelled";

/** Elöl a nyitottak, a legsürgősebbel; utánuk a lezártak, a legfrissebbel. */
export function byUrgency(a: MerengoOrder, b: MerengoOrder): number {
  if (isOpen(a) !== isOpen(b)) return isOpen(a) ? -1 : 1;
  const newest = (b.submittedAt ?? "").localeCompare(a.submittedAt ?? "");
  if (!isOpen(a)) return newest;
  return (a.neededBy ?? "9999").localeCompare(b.neededBy ?? "9999") || newest;
}

/** A lezárás ideje az állapothoz igazodik, ahogy a szerveren is. */
export function withStatus(order: MerengoOrder, status: OrderStatus, now: Date): MerengoOrder {
  const next = { ...order, status };
  return { ...next, finishedAt: isOpen(next) ? null : (order.finishedAt ?? now.toISOString()) };
}

/** Mikor törlődnek a fájlok (null: még nincs lezárva). */
export function filesExpireAt(order: MerengoOrder): string | null {
  if (!order.finishedAt) return null;
  const date = new Date(order.finishedAt);
  date.setDate(date.getDate() + order.keepDays);
  return date.toISOString();
}

export default defineAddon<MerengoData>({
  id: MERENGO_ID,
  name: "Merengő",
  group: "business",
  nav: () => [{ id: "merengo", href: "/merengo", label: "Merengő", icon: GiftIcon }],
  emptyData: empty,
  normalize,
  summary: (data) => [{ label: "Merengő-rendelés", count: data.orders.length }],
});
