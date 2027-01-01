/*
 * A Synelweb-űrlapok rekordjai pontosan azokat a kulcsokat adják, amelyeket
 * a Django-backend crm appja (backend/synelweb/crm/mappers.py) olvas.
 */
import { describe, expect, it } from "vitest";
import crmConfig from "@/crm.config";
import { activeAddons } from "@/src/crm/addon-registry";
import { contentFields } from "@/src/crm/content/fields";
import { fromFormValues, toFormValues } from "@/src/crm/fields";
import { emptyData } from "@/src/crm/types";
import { articlesDef } from "./articles";
import { certificatesDef } from "./certificates";
import { newsDef } from "./news";
import { packagesDef } from "./packages";
import { portfolioDef } from "./portfolio";
import { reviewsDef } from "./reviews";

const keysOf = (def: typeof packagesDef, source: Record<string, unknown> = {}) => {
  const fields = contentFields(def, crmConfig, emptyData(), null);
  const patch = fromFormValues(
    toFormValues({ custom: {}, ...def.defaults?.(), ...source }, fields),
    fields
  );
  return { patch, keys: Object.keys(patch).sort() };
};

describe("Synelweb tartalomtípusok", () => {
  it("be vannak kapcsolva, a közös tartalmi bővítmények nem", () => {
    expect(activeAddons().map((a) => a.id)).toEqual([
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
    ]);
  });

  it("szolgáltatás: a Package mezői", () => {
    const { patch, keys } = keysOf(packagesDef, { description: { hu: "Leírás", en: "Text" } });
    expect(keys).toEqual(
      expect.arrayContaining([
        "title",
        "titleI18n",
        "slug",
        "slugI18n",
        "description",
        "category",
        "price",
        "discountedPrice",
        "isDiscounted",
        "monthlyPrice",
        "tags",
        "status",
      ])
    );
    expect(patch.description).toEqual({ hu: "Leírás", en: "Text", de: "" });
    expect(patch.titleI18n).toEqual({ en: "", de: "" });
    expect(patch.price).toBeNull();
  });

  it("projekt: stack, Lighthouse-pontok, videó", () => {
    const { patch, keys } = keysOf(portfolioDef);
    expect(keys).toEqual(
      expect.arrayContaining([
        "projectType",
        "liveUrl",
        "ownProject",
        "previewVideo",
        "stack",
        "description",
        "details",
      ])
    );
    expect(patch.lhMobilePerformance).toBe(100);
    expect(patch.lhDesktopSeo).toBe(100);
    expect(patch.stack).toHaveLength(6);
  });

  it("projekt: a képei beszúrhatók a részletes leírásba", () => {
    const item = {
      images: [
        { id: "a", url: "https://res.cloudinary.com/x/a.webp", publicId: "a", alt: "Borító" },
        { id: "b", url: "https://res.cloudinary.com/x/b.webp", publicId: "b", alt: "" },
      ],
    } as unknown as Parameters<typeof portfolioDef.fields>[1];
    const details = portfolioDef
      .fields({} as Parameters<typeof portfolioDef.fields>[0], item)
      .find((f) => f.name === "details");
    expect(details?.type).toBe("markdown");
    expect(details?.images?.map((img) => img.id)).toEqual(["a", "b"]);
    expect(details?.images?.[0].alt).toBe("Borító");
  });

  it("blog: többnyelvű cím, kivonat, szöveg; félig kitöltött fordítás hibás", () => {
    const { keys } = keysOf(articlesDef);
    expect(keys).toEqual(
      expect.arrayContaining(["titleI18n", "excerpt", "body", "category", "publishedAt"])
    );
    const errors = articlesDef.validate!({ "titleI18n@en": "Title", "body@en": "" });
    expect(Object.keys(errors)).toEqual(["body@en"]);
    expect(articlesDef.validate!({ "titleI18n@en": "Title", "body@en": "Text" })).toEqual({});
  });

  it("tanúsítvány, vélemény, hír", () => {
    expect(keysOf(certificatesDef).keys).toEqual(
      expect.arrayContaining([
        "issuer",
        "category",
        "kind",
        "issuedOn",
        "expiresOn",
        "hours",
        "credentialUrl",
        "credentialId",
        "skills",
      ])
    );
    expect(keysOf(reviewsDef).keys).toEqual(expect.arrayContaining(["email", "rating", "comment"]));
    expect(reviewsDef.validate!({ rating: "6" })).toHaveProperty("rating");
    expect(keysOf(newsDef).keys).toEqual(expect.arrayContaining(["body"]));
  });
});
