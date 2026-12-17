import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { withOfferPrices, withOfferUpdates } from "../lib/data/offer-updates.ts";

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

  it("sets the implant and whitening prices only on the offers as they still are in Sanity", () => {
    assert.deepEqual(withOfferPrices({ amount: "$500 OFF", title: "Dental Implants – $2,500" }), { amount: "$500 OFF", title: "Dental Implants", regular: "$2,500", price: "$2,000" });
    assert.deepEqual(withOfferPrices({ amount: "$300 OFF", title: "Teeth Whitening" }), { amount: "$250 OFF", title: "In-Office Teeth Whitening", value: "$700 value" });
    // Edited in /cms: left as it is.
    assert.equal(withOfferPrices({ amount: "$500 OFF", title: "Implants from $1,800" }).title, "Implants from $1,800");
    assert.deepEqual(withOfferPrices({ amount: "$500 OFF", title: "Dental Implants", price: "$1,900" }), { amount: "$500 OFF", title: "Dental Implants", price: "$1,900" });
    // A service offer merged over the built-in one (price fields from the code) still gets the new title.
    assert.equal(withOfferPrices({ amount: "$300 OFF", title: "Teeth Whitening", value: "$700 value" }).title, "In-Office Teeth Whitening");
    assert.equal(withOfferPrices(undefined), undefined);
  });
});
