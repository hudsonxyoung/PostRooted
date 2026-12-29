import assert from "node:assert/strict";
import test from "node:test";
import { countWrong, isOpenPath, lockPage, sameToken, siteLock, tooManyWrong, unlockToken } from "../src/lib/site-lock.ts";

const PASSWORD = "a-long-test-password";

test("the hosted site is locked unless the owner opens it", () => {
  assert.deepEqual(siteLock({ RENDER: "true" }), { locked: true, password: null });
  assert.deepEqual(siteLock({ RENDER: "true", SITE_PASSWORD: "short" }), { locked: true, password: null });
  assert.deepEqual(siteLock({ RENDER: "true", SITE_PASSWORD: PASSWORD }), { locked: true, password: PASSWORD });
  assert.equal(siteLock({ RENDER: "true", SITE_PUBLIC: "true" }).locked, true);
  assert.equal(siteLock({ RENDER: "true", SITE_PASSWORD: PASSWORD, SITE_PUBLIC: "1" }).locked, false);
  assert.equal(siteLock({}).locked, false);
});

test("only the health check and signed webhooks skip the lock", () => {
  for (const path of ["/api/health", "/api/billing/webhook", "/api/email/webhook"]) assert.equal(isOpenPath(path), true, path);
  for (const path of ["/", "/pricing", "/api/help", "/api/auth/signup", "/api/health/x", "/API/health"]) assert.equal(isOpenPath(path), false, path);
});

test("the cookie does not hold the password and changes with it", async () => {
  const value = await unlockToken(PASSWORD);
  assert.match(value, /^[0-9a-f]{64}$/);
  assert.equal(sameToken(value, await unlockToken(PASSWORD)), true);
  assert.equal(sameToken(value, await unlockToken(`${PASSWORD}2`)), false);
  assert.equal(sameToken("", value), false);
});

test("wrong tries are limited, then allowed again", () => {
  for (let i = 0; i < 30; i += 1) countWrong(1000);
  assert.equal(tooManyWrong(2000), true);
  assert.equal(tooManyWrong(1000 + 10 * 60 * 1000), false);
});

test("without a usable password there is no form", () => {
  assert.match(lockPage(), /<form/);
  assert.doesNotMatch(lockPage("Set one", false), /<form/);
});
