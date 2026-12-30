import assert from "node:assert/strict";
import test from "node:test";
import { customerKind, monthlyRevenue } from "../src/lib/customer-state.ts";

const row = (plan_status, extra = {}) => ({ plan_status, subscribed: true, plan_ends_at: null, price: 150, ...extra });

test("each billing state gets one plain label", () => {
  assert.equal(customerKind(row("active")), "paying");
  assert.equal(customerKind(row("trialing")), "trial");
  assert.equal(customerKind(row("past_due")), "late");
  assert.equal(customerKind(row("active", { plan_ends_at: "2026-07-01" })), "leaving");
  assert.equal(customerKind(row("canceled")), "left");
  assert.equal(customerKind(row("active", { subscribed: false })), "free");
  assert.equal(customerKind(row("none", { subscribed: false })), "none");
});

test("revenue counts only real, current subscriptions", () => {
  const rows = [
    row("active"),
    row("active", { price: 50, plan_ends_at: "2026-07-01" }),
    row("active", { price: 250, subscribed: false }),
    row("trialing"),
    row("trialing", { plan_ends_at: "2026-07-01" }),
    row("past_due"),
    row("canceled"),
  ];
  assert.deepEqual(monthlyRevenue(rows), { current: 200, late: 150 });
});
