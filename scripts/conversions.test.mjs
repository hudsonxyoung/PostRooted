import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { planEndsAt } from "../src/lib/billing-subscription.ts";
import { cents, readConversion } from "../src/lib/conversion-input.ts";

const code = readFileSync(new URL("../public/track.js", import.meta.url), "utf8");

function visit(search, store = new Map()) {
  const sent = [];
  const window = {};
  vm.runInNewContext(code, {
    window, URL, URLSearchParams, JSON, Date, Math, Promise,
    location: { search },
    document: { currentScript: { src: "https://postrooted.example/track.js", getAttribute: () => "key1" } },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) },
    fetch: async (url, init) => { sent.push({ url, ...JSON.parse(init.body) }); return { ok: true }; },
  });
  return { api: window.PostRooted, sent, store };
}

test("nothing is stored or sent before the visitor agrees", async () => {
  const page = visit("?pr_click=clk_1");
  assert.equal(await page.api.track("purchase", { value: 5 }), false);
  assert.equal(page.sent.length, 0);
  assert.equal(page.store.size, 0);
});

test("the click is remembered until the thank-you page", async () => {
  const landing = visit("?pr_click=clk_1");
  landing.api.allow();
  const thanks = visit("", landing.store);
  assert.equal(await thanks.api.track("purchase", { value: 14.5, orderId: 1001 }), true);
  assert.deepEqual(thanks.sent[0], { url: "https://postrooted.example/api/conversions", key: "key1", goal: "purchase", clickId: "clk_1", valueCents: 1450, orderId: "1001", consent: true });
});

test("saying no clears what was remembered, and old clicks expire", async () => {
  const page = visit("?pr_click=clk_1");
  page.api.allow();
  page.store.set("postrooted_click", JSON.stringify({ id: "clk_1", at: Date.now() - 31 * 864e5 }));
  assert.equal(page.api.clickId(), null);
  page.api.deny();
  assert.equal(page.store.size, 0);
});

test("odd input from outside is made safe", () => {
  assert.equal(cents("12.4"), 12);
  assert.equal(cents("abc"), 0);
  assert.equal(cents(-5), 0);
  assert.equal(cents(1e12), 10_000_000);
  assert.equal(readConversion(null).key, "");
  assert.equal(readConversion({ key: { a: 1 }, consent: "true" }).consent, false);
  assert.equal(readConversion({ orderId: 7 }).orderId, "7");
});

test("a canceled plan has an end date, a renewing one does not", () => {
  const items = { data: [{ current_period_end: 1801180800 }] };
  assert.equal(planEndsAt({ cancel_at: null, cancel_at_period_end: false, items }), null);
  assert.equal(planEndsAt({ cancel_at: null, cancel_at_period_end: true, items }), new Date(1801180800000).toISOString());
  assert.equal(planEndsAt({ cancel_at: 1801180000, cancel_at_period_end: false, items }), new Date(1801180000000).toISOString());
});
