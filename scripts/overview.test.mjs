import assert from "node:assert/strict";
import test from "node:test";
import { canCompare, percentChange, postLimitNear, setupSteps } from "../src/lib/overview-rules.ts";

const now = Date.parse("2026-06-30T12:00:00Z");
const daysAgo = (days) => new Date(now - days * 86400000);

test("a change is only shown when there is something to compare with", () => {
  assert.equal(percentChange(150, 100), 50);
  assert.equal(percentChange(0, 80), -100);
  assert.equal(percentChange(40, 0), null);
});

test("new businesses and 30-day plans get no comparison", () => {
  assert.equal(canCompare({ createdAt: daysAgo(59), analyticsDays: 365, now }), false);
  assert.equal(canCompare({ createdAt: daysAgo(60), analyticsDays: 365, now }), true);
  assert.equal(canCompare({ createdAt: daysAgo(400), analyticsDays: null, now }), true);
  assert.equal(canCompare({ createdAt: daysAgo(400), analyticsDays: 30, now }), false);
});

test("setup steps follow what the business has done", () => {
  const steps = setupSteps({ verified: true, accounts: 1, posts: 0, links: 0 });
  assert.deepEqual(steps.map((step) => step.done), [true, true, false, false]);
});

test("the post limit warning starts at 80% and never shows on unlimited plans", () => {
  assert.equal(postLimitNear(23, 30), false);
  assert.equal(postLimitNear(24, 30), true);
  assert.equal(postLimitNear(9000, null), false);
});
