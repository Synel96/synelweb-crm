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
  (status === "awaiting"
    ? order.offeredAt !== null
    : status === "paid"
      ? order.paidAt !== null
      : true);

/** Elfogadó levél: amíg nincs kifizetve vagy lezárva. */
export const canOffer = (order: MerengoOrder) => isOpen(order) && !order.paidAt;

/** Kifizetett rendelés ajándékának már van jelszava. */
export const hasGift = ({ status }: MerengoOrder) =>
  status === "paid" || status === "in_progress" || status === "delivered";

/** Ennyi kép fér a fő helyszínre, a szerveren is. */
export const MAX_POLAROIDS = 10;

/** A merengo.eu kész 3D jelenetei: a fő helyszínek és a további helyszínek. */
export const GIFT_SCENES = {
  rozsakert: "Rózsakert",
  valentin: "Cseresznyefa",
  evfordulo: "Virágos pavilon",
  szuletesnap: "Születésnapi torta",
  anyaknapja: "Buborékos rét",
  nevnap: "Virágos szekér névvel",
  kandallo: "Kandalló zoknikkal",
  karacsony: "Havas karácsonyfa",
};
export const GIFT_PLACES = {
  beach: "Tengerpart",
  dinner: "Vacsora",
  balloon: "Hőlégballon",
  ferris: "Óriáskerék",
  bench: "Pad a tónál",
};

/** Ahol nevek is szerepelnek, és mit kérünk hozzá. */
export const SCENES_WITH_NAMES: Record<string, string | undefined> = {
  nevnap: "Név virágokból",
  kandallo: "Nevek a zoknikon, vesszővel (legfeljebb 5)",
};

/** A feltöltött 3D fájl neve a kiterjesztés nélkül, ha jó (különben null). */
export const modelName = (file: string) =>
  /^([a-z0-9][a-z0-9-]{0,39})\.glb$/.exec(file)?.[1] ?? null;

export const readNames = (text: string) =>
  text
    .split(",")
    .map((name) => name.trim().slice(0, 20))
    .filter(Boolean)
    .slice(0, 5);

/** Kifizették, de a számlát még nem küldtük el; az állapottól független, hogy munka közben se vesszen el. */
export const needsInvoice = (order: MerengoOrder) => Boolean(order.paidAt) && !order.invoicedAt;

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
