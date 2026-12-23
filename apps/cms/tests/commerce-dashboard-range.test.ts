/** The days of the revenue chart on the store's dashboard (issue #647). */
import { expect, test } from "bun:test";

import { last14DayRange } from "../src/modules/commerce/application/admin-dashboard";

test.each([
  ["2026-12-22T16:59:59.000Z", "2026-12-09", "2026-12-22"],
  ["2026-12-22T17:00:00.000Z", "2026-12-10", "2026-12-23"],
  ["2026-12-23T12:00:00.000Z", "2026-12-10", "2026-12-23"]
])("at %s they run from %s to %s, the store's today", (now, from, to) => {
  expect(last14DayRange(new Date(now))).toEqual({ from, to });
});
