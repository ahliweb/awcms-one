/**
 * The browser suite must run against its OWN two servers. When another program
 * holds one of the ports, that program answers every request, and the suite
 * reports results about a site that nobody built here.
 */
import { expect, test } from "bun:test";

import { buildAndServe } from "./e2e/build-and-serve";
import { startStub } from "./stub-lifecycle";

test("a run whose stub cannot take its port stops, although another stub answers there", async () => {
  const other = await startStub();
  try {
    const outcome = await buildAndServe("landing", { stubPort: other.port }).then(
      async (site) => {
        await site.stop();
        return "served a site that read the other run's stub";
      },
      (error: Error) => error.message
    );

    expect(outcome).toMatch(/^stub-awcms exited \(code 1\) before it was ready\./);
    expect(outcome).toContain("EADDRINUSE");
  } finally {
    await other.stop();
  }
}, 180_000);
