import { describe, expect, it } from "vitest";
import {
  billingLines,
  byUrgency,
  canOffer,
  canSetStatus,
  deadline,
  expiresSoon,
  extendedUntil,
  fileSummary,
  filesExpireAt,
  hasGift,
  invoiceProblem,
  needsInvoice,
  noteLabel,
  overview,
  tasksOf,
  withStatus,
  STATUSES,
  type MerengoOrder,
  type OrderStatus,
} from "./merengo";

const order = (id: string, patch: Partial<MerengoOrder> = {}): MerengoOrder => ({
  id,
  createdAt: "",
  updatedAt: "",
  name: "Teszt Elek",
  email: "teszt@pelda.hu",
  phone: "",
  status: "new",
  occasion: "Valentin-nap",
  neededBy: null,
  recipient: "",
  scene: "Rózsakert",
  sceneIdea: "",
  sceneTitle: "Szeretlek",
  sceneMusic: "",
  places: [],
  figures: [],
  extras: [],
  price: null,
  number: "M-1012",
  billing: null,
  payment: "",
  language: "hu",
  earlyStart: false,
  finalPrice: null,
  workDays: null,
  offeredAt: null,
  paidAt: null,
  invoicedAt: null,
  letter: "",
  card: "",
  reference: false,
  submittedAt: "2027-01-10T10:00:00Z",
  finishedAt: null,
  handedOver: false,
  filesDeletedAt: null,
  onlineUntil: null,
  expiryWarnedAt: null,
  keepDays: 30,
  dealId: null,
  files: [],
  ...patch,
});

describe("Merengő-rendelések", () => {
  it("szól, ha hamarosan lejár", () => {
    const now = new Date("2029-01-01T00:00:00Z");
    const until = (onlineUntil: string | null) => expiresSoon(order("a", { onlineUntil }), now);
    expect([until(null), until("2029-02-16T00:00:00Z")]).toEqual([false, false]);
    expect([until("2029-02-15T00:00:00Z"), until("2028-12-30T00:00:00Z")]).toEqual([true, true]);
  });

  it("a lejárattól hosszabbít, vagy mától, ha már lejárt", () => {
    const now = new Date("2029-01-01T00:00:00Z");
    expect(extendedUntil("2029-02-14T10:00:00Z", 1, now)).toBe("2030-02-14T10:00:00.000Z");
    expect(extendedUntil("2028-06-01T10:00:00Z", 2, now)).toBe("2031-01-01T00:00:00.000Z");
  });

  it("összeszámolja a fájlokat", () => {
    const file = { id: 1, name: "", note: "", place: null, figure: null, size: 1.5 * 1024 * 1024 };
    expect(fileSummary([{ ...file, kind: "memory" }])).toBe("1 kép, összesen 1,5 MB");
    expect(
      fileSummary([
        { ...file, kind: "place" },
        { ...file, kind: "audio" },
      ])
    ).toBe("1 kép, 1 zene, összesen 3 MB");
  });

  it("jelszó csak kifizetett rendeléshez van", () => {
    const having = (Object.keys(STATUSES) as OrderStatus[]).filter((status) =>
      hasGift(order("a", { status }))
    );
    expect(having).toEqual(["paid", "in_progress", "delivered"]);
  });

  it("a határidő az ígért munkanap vagy a kért nap, amelyik előbb van", () => {
    // 2027-01-08 péntek, 3 munkanap: szerda
    const paid = { paidAt: "2027-01-08T10:00:00Z", workDays: 3 };
    expect(deadline(order("a", paid))?.slice(0, 10)).toBe("2027-01-13");
    expect(deadline(order("a", { ...paid, neededBy: "2027-01-12" }))).toBe("2027-01-12");
    expect(deadline(order("a", { ...paid, neededBy: "2027-02-14" }))?.slice(0, 10)).toBe(
      "2027-01-13"
    );
    expect(deadline(order("a"))).toBe(null);
  });

  it("összegyűjti a teendőket, elöl a sürgőssel", () => {
    const now = new Date("2027-01-20T12:00:00Z");
    const offered = { status: "awaiting", finalPrice: 20_000 } as const;
    const paid = { paidAt: "2027-01-08T10:00:00Z", workDays: 3, finalPrice: 15_000 };
    const orders = [
      order("új", { neededBy: "2027-02-14" }),
      order("friss ajánlat", { ...offered, offeredAt: "2027-01-18T10:00:00Z" }),
      order("nem fizet", { ...offered, offeredAt: "2027-01-10T10:00:00Z" }),
      order("csúszik", { ...paid, status: "in_progress", invoicedAt: "2027-01-08T11:00:00Z" }),
      order("számla kell", { ...paid, status: "delivered", onlineUntil: "2029-01-13T00:00:00Z" }),
      order("lejár", { status: "delivered", onlineUntil: "2027-02-01T12:00:00Z" }),
      order("lejárt", { status: "delivered", onlineUntil: "2027-01-01T12:00:00Z" }),
      order("lemondta", { ...paid, status: "cancelled", invoicedAt: "2027-01-08T11:00:00Z" }),
    ];
    expect(tasksOf(orders, now).map((t) => [t.order.id, t.kind, t.days])).toEqual([
      ["csúszik", "make", -7],
      ["lejár", "expires", 12],
      ["új", "accept", 25],
      ["nem fizet", "remind", null],
      ["számla kell", "invoice", null],
    ]);
    expect(overview(orders, now)).toEqual({
      open: 4,
      awaiting: 2,
      awaitingMoney: 40_000,
      monthMoney: 30_000,
      allMoney: 30_000,
    });
  });

  it("elöl a nyitott és sürgős", () => {
    const orders = [
      order("lezart", { status: "delivered", neededBy: "2027-01-01" }),
      order("ráér"),
      order("később", { neededBy: "2027-02-14", status: "in_progress" }),
      order("sürgős", { neededBy: "2027-02-01" }),
    ];
    expect(orders.sort(byUrgency).map((o) => o.id)).toEqual(["sürgős", "később", "ráér", "lezart"]);
  });

  it("ami levéllel jár, azt kézzel nem lehet átugrani", () => {
    expect(canSetStatus(order("a"), "awaiting")).toBe(false);
    expect(canSetStatus(order("a"), "in_progress")).toBe(false);
    expect(canSetStatus(order("a"), "delivered")).toBe(false);
    expect(canSetStatus(order("a", { handedOver: true }), "delivered")).toBe(true);
    expect(canSetStatus(order("a", { paidAt: "2027-01-12" }), "in_progress")).toBe(true);
    const offered = order("b", { status: "in_progress", offeredAt: "2027-01-11T10:00:00Z" });
    expect(canSetStatus(offered, "awaiting")).toBe(true);
    expect(canSetStatus(offered, "paid")).toBe(false);
    expect(canOffer(offered)).toBe(true);
    expect(canOffer({ ...offered, paidAt: "2027-01-12T10:00:00Z" })).toBe(false);
    expect(canOffer(order("c", { status: "cancelled" }))).toBe(false);
  });

  it("fizetés után számlát kell küldeni, amíg be nem jelöljük", () => {
    expect(needsInvoice(order("a"))).toBe(false);
    const paid = order("b", { status: "paid", paidAt: "2027-01-12T10:00:00Z" });
    expect(needsInvoice(paid)).toBe(true);
    expect(needsInvoice({ ...paid, status: "in_progress" })).toBe(true);
    expect(needsInvoice({ ...paid, status: "delivered" })).toBe(true);
    expect(needsInvoice({ ...paid, invoicedAt: "2027-01-13T10:00:00Z" })).toBe(false);
  });

  it("számlának csak PDF megy fel, legfeljebb 5 MB", () => {
    expect(invoiceProblem({ name: "E-SZ-2026-1.PDF", size: 90_000 })).toBe("");
    expect(invoiceProblem({ name: "szamla.jpg", size: 90_000 })).toContain("PDF");
    expect(invoiceProblem({ name: "szamla.pdf", size: 6 * 1024 * 1024 })).toContain("5 MB");
  });

  it("a számlázási adatok sorai", () => {
    const billing = {
      name: "Teszt Kft.",
      taxNumber: "12345678-1-08",
      country: "Ausztria",
      zip: "1010",
      city: "Bécs",
      address: "Ring 1.",
    };
    expect(billingLines(order("a"))).toEqual([]);
    expect(billingLines(order("a", { billing }))).toEqual([
      "Teszt Kft.",
      "1010 Bécs, Ring 1.",
      "Ausztria",
      "Adószám: 12345678-1-08",
    ]);
  });

  it("átadáskor indul a fájlok törlési ideje, visszaállításkor megszűnik", () => {
    const now = new Date("2027-02-10T12:00:00Z");
    const delivered = withStatus(order("a"), "delivered", now);
    expect(filesExpireAt(delivered)).toBe("2027-03-12T12:00:00.000Z");
    // Másik lezárt állapotra váltva az első lezárás számít.
    expect(withStatus(delivered, "cancelled", new Date("2027-03-01")).finishedAt).toBe(
      now.toISOString()
    );
    expect(filesExpireAt(withStatus(delivered, "in_progress", now))).toBeNull();
  });

  it("szól, ha az üzenetet a vevő nyelvén kell megírni", () => {
    expect(noteLabel(order("a"), "Üzenet")).toBe("Üzenet (nem kötelező)");
    expect(noteLabel(order("a", { language: "de" }), "Üzenet")).toContain("németül írd");
  });
});
