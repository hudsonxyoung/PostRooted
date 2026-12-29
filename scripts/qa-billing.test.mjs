import assert from "node:assert/strict";
import test from "node:test";

const PAST_DUE_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

function planAllowsPaidFeatures(ctx, now = Date.now()) {
  if (ctx.demo) return true;
  if (ctx.business.plan_status === "active" || ctx.business.plan_status === "trialing") return true;
  if (ctx.business.plan_status !== "past_due" || !ctx.business.plan_past_due_at) return false;
  return now - new Date(ctx.business.plan_past_due_at).getTime() < PAST_DUE_GRACE_MS;
}

test("demo and active plans keep paid features", () => {
  assert.equal(planAllowsPaidFeatures({ demo: true, business: { plan_status: "none" } }), true);
  assert.equal(planAllowsPaidFeatures({ demo: false, business: { plan_status: "active" } }), true);
});

test("past due stays open only during the grace period", () => {
  const started = "2026-12-29T00:00:00.000Z";
  const during = Date.parse(started) + PAST_DUE_GRACE_MS - 1000;
  const after = Date.parse(started) + PAST_DUE_GRACE_MS + 1000;
  assert.equal(planAllowsPaidFeatures({ demo: false, business: { plan_status: "past_due", plan_past_due_at: started } }, during), true);
  assert.equal(planAllowsPaidFeatures({ demo: false, business: { plan_status: "past_due", plan_past_due_at: started } }, after), false);
  assert.equal(planAllowsPaidFeatures({ demo: false, business: { plan_status: "canceled" } }), false);
});
