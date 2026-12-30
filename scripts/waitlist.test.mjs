import assert from "node:assert/strict";
import test from "node:test";
import { clientIp } from "../src/lib/client-ip.ts";
import { signupsOpen } from "../src/lib/signups.ts";

const from = (headers, env) => clientIp(new Request("https://postrooted.example/", { headers }), env);

test("the hosted site only opens sign-ups when the owner says so", () => {
  assert.equal(signupsOpen({ RENDER: "true" }), false);
  assert.equal(signupsOpen({ RENDER: "true", SIGNUPS_OPEN: "true" }), false);
  assert.equal(signupsOpen({ RENDER: "true", SIGNUPS_OPEN: " 1 " }), true);
  assert.equal(signupsOpen({}), true);
  assert.equal(signupsOpen({ SIGNUPS_OPEN: "0" }), false);
});

test("the hosted site tells visitors apart and ignores addresses they can fake", () => {
  const render = { RENDER: "true" };
  assert.equal(from({ "cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "1.1.1.1" }, render), "203.0.113.9");
  assert.equal(from({ "x-forwarded-for": "1.1.1.1", "true-client-ip": "1.1.1.1" }, render), "direct");
  assert.equal(from({ "cf-connecting-ip": "203.0.113.9" }, {}), "direct");
  assert.equal(from({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }, { TRUST_PROXY_HEADERS: "1" }), "203.0.113.9");
});

test("one IPv6 customer counts as one visitor", () => {
  const render = { RENDER: "true" };
  const home = from({ "cf-connecting-ip": "2001:db8:1:2:aaaa::1" }, render);
  assert.equal(home, "2001:db8:1:2::/64");
  assert.equal(from({ "cf-connecting-ip": "2001:DB8:1:2:bbbb:0:0:9" }, render), home);
  assert.equal(from({ "cf-connecting-ip": "2001:db8::1" }, render), "2001:db8:0:0::/64");
  assert.notEqual(from({ "cf-connecting-ip": "2001:db8:1:3::1" }, render), home);
});
