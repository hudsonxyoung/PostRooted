import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import test from "node:test";
import Stripe from "stripe";
import { capRefunds } from "../src/lib/refund-cap.ts";

// The real Stripe library with a fake network, so nothing here reaches Stripe.
function fakeStripe() {
  const sent = [];
  const network = async (url, init) => {
    sent.push(`${init.method} ${new URL(url).pathname}`);
    return Response.json({ id: "fake", object: "refund" });
  };
  return { sent, stripe: new Stripe("sk_test_fake", { httpClient: Stripe.createFetchHttpClient(capRefunds(network)) }) };
}

test("refunds up to $250 are sent", async () => {
  const { sent, stripe } = fakeStripe();
  await stripe.refunds.create({ payment_intent: "pi_fake", amount: 50_00 });
  await stripe.refunds.create({ payment_intent: "pi_fake", amount: 250_00 });
  assert.deepEqual(sent, ["POST /v1/refunds", "POST /v1/refunds"]);
});

test("larger, unlimited, and disguised refunds never leave the server", async () => {
  const { sent, stripe } = fakeStripe();
  await assert.rejects(stripe.refunds.create({ payment_intent: "pi_fake", amount: 2000_00 }), /limited to \$250/);
  await assert.rejects(stripe.refunds.create({ payment_intent: "pi_fake", amount: 250_01 }), /limited to \$250/);
  await assert.rejects(stripe.refunds.create({ payment_intent: "pi_fake" }), /one exact amount/);
  for (const amount of ["2e5", "-1", "0", "100.5", "0x10"]) {
    await assert.rejects(stripe.refunds.create({ payment_intent: "pi_fake", amount }), /one exact amount/, amount);
  }
  await assert.rejects(stripe.rawRequest("POST", "/v1/charges/ch_fake/refund", { amount: 2000_00 }), /limited to \$250/);
  await assert.rejects(stripe.creditNotes.create({ invoice: "in_fake", refund_amount: 100 }), /turned off/);
  assert.deepEqual(sent, []);
});

test("ordinary billing calls still go through", async () => {
  const { sent, stripe } = fakeStripe();
  await stripe.customers.create({ metadata: { businessId: "b" } });
  await stripe.subscriptions.retrieve("sub_fake");
  await stripe.refunds.list({ limit: 1 });
  assert.equal(sent.length, 3);
});

test("nothing in the app can reach Stripe without the limit", async () => {
  const root = new URL("../src/", import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((file) => /\.tsx?$/.test(file));
  for (const file of files) {
    const code = await readFile(new URL(file, root), "utf8");
    assert.doesNotMatch(code, /api\.stripe\.com/, file);
    const clients = code.split("new Stripe(").length - 1;
    assert.equal(clients, file === "lib/billing.ts" ? 1 : 0, file);
    if (clients) assert.ok(code.includes("new Stripe(key, { httpClient: Stripe.createFetchHttpClient(capRefunds(fetch)) })"));
  }
});
