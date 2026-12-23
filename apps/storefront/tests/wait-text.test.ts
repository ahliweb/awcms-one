import { expect, test } from "bun:test";

import { waitText } from "../src/lib/wait-text";

test("a wait is read in seconds, then in whole minutes, then in whole hours", () => {
  expect([1, 42, 89].map(waitText)).toEqual(["1 detik", "42 detik", "89 detik"]);
  expect([90, 3412, 5340].map(waitText)).toEqual(["2 menit", "57 menit", "89 menit"]);
  expect([5341, 7201, 86_400].map(waitText)).toEqual(["2 jam", "3 jam", "24 jam"]);
});
