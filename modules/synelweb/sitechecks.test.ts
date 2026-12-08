import { describe, expect, it } from "vitest";
import { emptyData } from "@/src/crm/types";
import { companyFor, hostOf, scoresNote, type SiteCheckRow } from "./sitechecks";

const row: SiteCheckRow = {
  id: "chk-1",
  createdAt: "2026-12-08T09:22:00Z",
  updatedAt: "2026-12-08T09:22:00Z",
  url: "https://saratermal.hu/",
  host: "saratermal.hu",
  strategy: "mobile",
  language: "hu",
  scores: { performance: 84, accessibility: null, bestPractices: 96, seo: 91 },
  checkedAt: "2026-12-08T09:22:00Z",
};

describe("site checks", () => {
  it("compares web addresses by host", () => {
    expect(hostOf("https://www.Saratermal.hu/rolunk")).toBe("saratermal.hu");
    expect(hostOf("saratermal.hu")).toBe("saratermal.hu");
    expect(hostOf("")).toBe("");
  });

  it("finds the company already in the CRM", () => {
    const data = emptyData();
    expect(companyFor(data, row)).toBeUndefined();
    const company = {
      id: "c1",
      createdAt: "",
      updatedAt: "",
      custom: {},
      name: "Sára Termál",
      website: "www.saratermal.hu",
      email: "",
      phone: "",
      address: "",
      industry: "",
      notes: "",
    };
    expect(companyFor({ ...data, companies: [company] }, row)?.id).toBe("c1");
  });

  it("writes the measured scores into the note", () => {
    expect(scoresNote(row)).toBe("Teljesítmény 84 · Bevált gyakorlatok 96 · SEO 91");
  });
});
