import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withOfferTitles, withOfferUpdates } from "../lib/data/offer-updates.ts";
import { fallbackHome as home, fallbackPatientCare as patientCare } from "../lib/data/pages.ts";
import { fallbackServices as services } from "../lib/data/services.ts";

describe("offer updates (client's $99 special, treatment offers without prices)", () => {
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

  it("leaves the price out of the implant title and names the whitening offer, only as they still are in Sanity", () => {
    assert.deepEqual(withOfferTitles({ amount: "$500 OFF", title: "Dental Implants – $2,500" }), { amount: "$500 OFF", title: "Dental Implants" });
    assert.deepEqual(withOfferTitles({ amount: "$300 OFF", title: "Teeth Whitening" }), { amount: "$250 OFF", title: "In-Office Teeth Whitening" });
    // Edited in /cms: left as it is.
    assert.equal(withOfferTitles({ amount: "$500 OFF", title: "Implants from $1,800" }).title, "Implants from $1,800");
    assert.deepEqual(withOfferTitles({ amount: "$500 OFF", title: "Dental Implants", price: "$1,900" }), { amount: "$500 OFF", title: "Dental Implants", price: "$1,900" });
    assert.equal(withOfferTitles(undefined), undefined);
  });

  it("shows no treatment price on any built-in offer", () => {
    const offers = [...home.offers.others, ...patientCare.offers.items, ...services.flatMap((s) => (s.offer ? [s.offer] : []))];
    assert.ok(offers.length > 6);
    for (const o of offers) assert.deepEqual([o.regular, o.price, o.value, /\$/.test(o.title)], [undefined, undefined, undefined, false], `${o.amount} ${o.title}`);
  });
});
