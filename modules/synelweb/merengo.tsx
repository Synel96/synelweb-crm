/*
 * Merengő-rendelések (Django: merengo.Order): amit a merengo.eu űrlapján
 * leadtak. A vevő adatai csak olvashatók, itt az állapot állítható. A képek és
 * a zenék privátok, a backend adja ki őket (merengo/crm.py).
 */
import { GiftIcon } from "lucide-react";
import { defineAddon } from "@/src/crm/addons";

export const MERENGO_ID = "merengo";

/** Az állapotok sorrendben: név és jelvényszín. */
export const STATUSES = {
  new: { label: "Új", badge: "accent" },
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
  places: { title: string; story: string }[];
  figures: { kind: "person" | "pet"; name: string; about: string }[];
  /** Ami felárral jár, szavakkal. */
  extras: string[];
  letter: string;
  /** A választott QR-kártya neve. */
  card: string;
  reference: boolean;
  submittedAt: string | null;
  finishedAt: string | null;
  filesDeletedAt: string | null;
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

export const isOpen = (order: MerengoOrder) =>
  order.status === "new" || order.status === "in_progress";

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
