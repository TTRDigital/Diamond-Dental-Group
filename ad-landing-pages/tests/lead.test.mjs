// The ad pages' lead form and the TTR OS form guard (TTR-5054): signed and first once TTR_FORM_SECRET is set; as before without it.
//   node --test tests/
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { POST, signedCopy, goesOn } from "../api/lead.js";

const real = globalThis.fetch;
afterEach(() => { globalThis.fetch = real; delete process.env.TTR_FORM_SECRET; delete process.env.GHL_DIAMOND_WEBHOOK_URL; });
const fields = { firstName: "Pat", lastName: "Patient", email: "pat@example.test", phone: "(916) 555-0100", consent: "yes", page: "/offer", offer: "$49 bundle", message: "" };
const request = (o = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ ...fields, ...o })) f.set(k, v);
  return new Request("https://offer.diamonddentalgroups.com/api/lead", { method: "POST", body: f, headers: { origin: "https://offer.diamonddentalgroups.com", "x-forwarded-for": "203.0.113.9" } }); };
/** A fake network: TTR OS answers `ttr`, GoHighLevel answers ok. Returns the calls, in order, with the TTR OS headers and body. */
function network(ttr) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const u = new URL(String(url)); calls.push({ to: u.pathname === "/api/site/form" ? "ttr" : "ghl", headers: init.headers, body: String(init.body) });
    if (u.pathname === "/api/site/form") return new Response(JSON.stringify(ttr ?? {}), { status: ttr?.status ?? 200 });
    return new Response("{}", { status: 200 });
  };
  process.env.GHL_DIAMOND_WEBHOOK_URL = "https://crm.example.test/in";
  return calls;
}

test("signed copy: the guard's fields are added and the signature is HMAC-SHA256 hex of the exact body", () => {
  const c = signedCopy(new URLSearchParams({ k: "K", f_name: "Pat" }), "secret", "203.0.113.9", 1_700_000_000_000);
  const p = new URLSearchParams(c.body);
  assert.deepEqual([p.get("ttr_bot"), p.get("ttr_ip"), p.get("ttr_ts")], ["unknown", "203.0.113.9", "1700000000000"]);
  assert.equal(c.signature, createHmac("sha256", "secret").update(c.body).digest("hex"));
  assert.equal(goesOn({ result: "not_customer" }), false);
  assert.equal(goesOn({ result: "refused", reason: "too_fast" }), false);
  assert.equal(goesOn({ result: "refused", reason: "rate_limit" }), true);
  assert.equal(goesOn({ result: "unknown" }), true);
});

test("no secret yet: exactly as before (GoHighLevel and the unsigned copy at once)", async () => {
  const calls = network({ ok: true });
  const r = await POST(request());
  assert.equal(r.status, 200);
  assert.deepEqual(calls.map((c) => c.to).sort(), ["ghl", "ttr"]);
  assert.equal(calls.find((c) => c.to === "ttr").headers["x-ttr-signature"], undefined);
});

test("with the secret: TTR OS first, signed; a lead goes on to GoHighLevel; a pitch or a bot stops there", async () => {
  process.env.TTR_FORM_SECRET = "s3cret";
  let calls = network({ ok: true, outcome: "lead" });
  assert.equal((await POST(request())).status, 200);
  assert.deepEqual(calls.map((c) => c.to), ["ttr", "ghl"]);
  const t = calls[0];
  assert.equal(t.headers["x-ttr-signature"], createHmac("sha256", "s3cret").update(t.body).digest("hex"));
  calls = network({ ok: true, outcome: "not_customer" });
  assert.deepEqual(await (await POST(request())).json(), { ok: true });
  assert.deepEqual(calls.map((c) => c.to), ["ttr"]);
  calls = network({ ok: false, outcome: "refused", reason: "botid" });
  await POST(request());
  assert.deepEqual(calls.map((c) => c.to), ["ttr"]);
});

test("with the secret: TTR OS down or refusing the signature, GoHighLevel still gets the lead", async () => {
  process.env.TTR_FORM_SECRET = "s3cret";
  const calls = network({ ok: false, outcome: "refused", reason: "signature", status: 401 });
  assert.equal((await POST(request())).status, 200);
  assert.deepEqual(calls.map((c) => c.to), ["ttr", "ghl"]);
});

test("a marked test (\"[TEST]\" from an agency address) goes to TTR OS only, filed as a test", async () => {
  process.env.TTR_FORM_SECRET = "s3cret";
  const calls = network({ ok: true, outcome: "lead" });
  assert.deepEqual(await (await POST(request({ email: "tester@ttrdigitalmarketing.com", message: "[TEST] form guard check" }))).json(), { ok: true, test: true });
  assert.deepEqual(calls.map((c) => c.to), ["ttr"]);
  assert.equal(new URLSearchParams(calls[0].body).get("f_test"), "1");
});
