import assert from "node:assert/strict";
import { test } from "node:test";
import { bestTimes, hourIn, nextAt } from "../src/lib/best-times.ts";
import { captionLimit, usableCaptions } from "../src/lib/caption-rules.ts";

const NY = "America/New_York";
const post = (id, day, utcHour, interactions, platform = "instagram") => ({
  post_id: id, platform, published_at: `2026-06-${String(day).padStart(2, "0")}T${String(utcHour).padStart(2, "0")}:10:00Z`, interactions, impressions: 100,
});

test("ranks the business's own hours in its own time zone", () => {
  const result = bestTimes([post("a", 1, 13, 90), post("b", 2, 13, 90), post("c", 3, 13, 90), post("d", 4, 22, 10), post("e", 5, 22, 10), post("f", 6, 22, 10)], NY);
  assert.equal(result.status, "ready");
  assert.deepEqual(result.times.map((time) => time.hour), [9]);
});

test("does not guess without enough posts or enough different hours", () => {
  assert.equal(bestTimes([post("a", 1, 13, 5)], NY).status, "more-posts");
  assert.equal(bestTimes([1, 2, 3, 4, 5, 6].map((day) => post(`p${day}`, day, 13, day)), NY).status, "more-variety");
});

test("ignores results a network never reported, and counts a post once across platforms", () => {
  const empty = [1, 2, 3, 4, 5, 6].map((day) => ({ ...post(`p${day}`, day, 13, 0), impressions: 0 }));
  assert.equal(bestTimes(empty, NY).posts, 0);
  assert.equal(bestTimes([post("a", 1, 13, 5), post("a", 1, 13, 5, "facebook")], NY).posts, 1);
});

test("a big platform does not drown out a small one", () => {
  const rows = [post("a", 1, 13, 20, "x"), post("b", 2, 13, 20, "x"), post("c", 3, 22, 5, "x"), post("d", 4, 22, 5, "x"), post("e", 5, 22, 5000, "facebook"), post("f", 6, 22, 5000, "facebook")];
  assert.equal(bestTimes(rows, NY).times[0].hour, 9);
});

test("the next slot is in the future and correct across clock changes", () => {
  for (const now of ["2026-03-07T20:00:00Z", "2026-10-31T20:00:00Z", "2026-06-01T13:00:00Z"]) {
    const next = nextAt(9, NY, new Date(now));
    assert.ok(next > new Date(now));
    assert.equal(hourIn(next, NY), 9);
    assert.equal(next.getUTCMinutes(), 0);
  }
});

test("captions are only used when they fit", () => {
  assert.equal(captionLimit(["instagram", "x"]), 280);
  assert.deepEqual(usableCaptions(JSON.stringify({ captions: [" Good one ", "Good one", "x".repeat(281), 4, ""] }), 280), ["Good one"]);
  assert.deepEqual(usableCaptions("not json", 280), []);
  assert.deepEqual(usableCaptions("null", 280), []);
});
