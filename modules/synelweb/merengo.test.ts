import { describe, expect, it } from "vitest";
import { byUrgency, filesExpireAt, withStatus, type MerengoOrder } from "./merengo";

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
  letter: "",
  card: "",
  reference: false,
  submittedAt: "2027-01-10T10:00:00Z",
  finishedAt: null,
  filesDeletedAt: null,
  keepDays: 30,
  dealId: null,
  files: [],
  ...patch,
});

describe("Merengő-rendelések", () => {
  it("elöl a nyitott és sürgős", () => {
    const orders = [
      order("lezart", { status: "delivered", neededBy: "2027-01-01" }),
      order("ráér"),
      order("később", { neededBy: "2027-02-14", status: "in_progress" }),
      order("sürgős", { neededBy: "2027-02-01" }),
    ];
    expect(orders.sort(byUrgency).map((o) => o.id)).toEqual(["sürgős", "később", "ráér", "lezart"]);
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
});
