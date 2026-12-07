import { test } from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { PHONE_TAP_SCRIPT } from "../lib/conversions.ts";

/** Runs the phone tap script in a fake page and returns a click function plus what reached gtag and dataLayer. */
function page(withGtag: boolean) {
  const listeners: ((e: unknown) => void)[] = [];
  const calls: unknown[][] = [];
  const win: Record<string, unknown> = {
    location: { pathname: "/contact/" },
    document: { addEventListener: (_t: string, fn: (e: unknown) => void) => listeners.push(fn) },
    dataLayer: [] as unknown[],
  };
  if (withGtag) win.gtag = (...a: unknown[]) => calls.push(a);
  win.window = win;
  vm.runInNewContext(PHONE_TAP_SCRIPT, win);
  const link = (href: string) => ({ closest: (sel: string) => (sel.includes("tel:") && href.startsWith("tel:") ? { href } : null) });
  const click = (href: string) => listeners.forEach((fn) => fn({ target: link(href) }));
  // Objects made inside the fake page come from another realm: compare them as plain JSON.
  const plain = (v: unknown) => JSON.parse(JSON.stringify(v));
  return { click, get calls() { return plain(calls) as unknown[][]; }, get dataLayer() { return plain(win.dataLayer) as unknown[]; } };
}

test("a normal link sends nothing", () => {
  const p = page(true);
  p.click("/services/");
  assert.equal(p.calls.length, 0);
});

test("one tap on a phone link sends one phone_call_click, with no number in it", () => {
  const p = page(true);
  p.click("tel:+15555550100");
  assert.deepEqual(p.calls, [["event", "phone_call_click", { page_path: "/contact/" }]]);
  assert.equal(p.dataLayer.length, 0);
});

test("more taps in the same page view are the same call", () => {
  const p = page(true);
  p.click("tel:+15555550100");
  p.click("tel:+15555550100");
  assert.equal(p.calls.length, 1);
});

test("without the Google tag it goes to the Tag Manager dataLayer once", () => {
  const p = page(false);
  p.click("tel:+15555550100");
  p.click("tel:+15555550100");
  assert.deepEqual(p.dataLayer, [{ event: "phone_call_click", page_path: "/contact/" }]);
});
