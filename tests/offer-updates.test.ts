import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withImplantPrice, withOfferUpdates } from "../lib/data/offer-updates.ts";

describe("offer updates (client's $99 special and $2,500 implant price)", () => {
  it("swaps the old Sanity text and the old item list", () => {
    const out = withOfferUpdates({
      special: { price: "$49", savings: "Save Over $276", button: "Claim My $49 Special" },
      items: ["Comprehensive dental exam", "Digital X-rays", "Cleaning", "Oral cancer screening", "Doctor consultation & personalized treatment plan"],
    });
    assert.deepEqual(out.special, { price: "$99", savings: "Save Over $226", button: "Claim My $99 Special" });
    assert.deepEqual(out.items.slice(4, 6), ["Individual whitening trays", "Personal-size mouthwash"]);
  });

  it("leaves a value edited in /cms alone", () => {
    assert.equal(withOfferUpdates("$79"), "$79");
    assert.deepEqual(withOfferUpdates(["Exam", "Cleaning"]), ["Exam", "Cleaning"]);
  });

  it("adds the price to the implant offer only when it is still the old one", () => {
    assert.equal(withImplantPrice({ amount: "$500 OFF", title: "Dental Implants" }).title, "Dental Implants – $2,500");
    assert.equal(withImplantPrice({ amount: "$500 OFF", title: "Implants from $2,000" }).title, "Implants from $2,000");
    assert.equal(withImplantPrice(undefined), undefined);
  });
});
