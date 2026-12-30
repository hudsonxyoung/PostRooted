import assert from "node:assert/strict";
import test from "node:test";
import { calendarHref, calendarView, CALENDAR_VIEWS, inView } from "../src/lib/calendar-views.ts";

const views = (status, failedOn = []) => CALENDAR_VIEWS.map((view) => view.id).filter((id) => inView({ status, failedOn }, id));

test("each post lands in the right calendar lists", () => {
  assert.deepEqual(views("scheduled"), ["all", "scheduled"]);
  assert.deepEqual(views("publishing"), ["all", "scheduled"]);
  assert.deepEqual(views("pending_approval"), ["all", "approval"]);
  assert.deepEqual(views("published"), ["all", "published"]);
  assert.deepEqual(views("published", ["x"]), ["all", "published", "failed"]);
  assert.deepEqual(views("failed", ["x"]), ["all", "failed"]);
  assert.deepEqual(views("draft"), ["all"]);
});

test("menu links open their own view and unknown ones open the calendar", () => {
  for (const { id } of CALENDAR_VIEWS) {
    assert.equal(calendarView(new URL(calendarHref(id), "https://postrooted.example").searchParams.get("show")), id);
  }
  assert.equal(calendarView("nope"), "all");
  assert.equal(calendarView(["failed", "x"]), "all");
});
