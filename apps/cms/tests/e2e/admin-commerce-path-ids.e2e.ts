/**
 * A store screen or route that gets an id which is no UUID (Issue #755) behaves as for an id that nobody has: the order is "not found",
 * the list is there with nothing opened, and the API answers `RESOURCE_NOT_FOUND`. Before, the database ended the request with an error:
 * the screens asked staff to try again later, and the API answered as for any failure on the server.
 *
 * READ wave: it only reads.
 */
import { expect, test } from "./support/e2e-read-wave";

const seeded = Boolean(
  process.env.E2E_TENANT_ID &&
  process.env.E2E_LOGIN_IDENTIFIER &&
  process.env.E2E_PASSWORD
);

for (const { address, shows, hides } of [
  {
    address: "/admin/commerce-orders/not-a-uuid",
    shows: "#order-detail-not-found",
    hides: "#order-detail-error"
  },
  {
    address: "/admin/commerce-campaigns?id=not-a-uuid",
    shows: "#commerce-campaigns-table",
    hides: "#campaigns-error"
  },
  {
    address: "/admin/commerce-inbox?id=not-a-uuid",
    shows: ".admin-segmented",
    hides: "#inbox-error"
  },
  {
    address: "/admin/commerce?categoryId=not-a-uuid",
    shows: "#commerce-products-table",
    hides: "#commerce-error"
  }
]) {
  test(`${address} is no failure of the screen`, async ({ page }) => {
    test.skip(!seeded, "requires a seeded tenant");
    await page.goto(address);
    await expect(page.locator(shows).first()).toBeVisible();
    await expect(page.locator(hides)).toHaveCount(0);
  });
}

test("the API answers that the product was not found", async ({ page }) => {
  test.skip(!seeded, "requires a seeded tenant");
  const response = await page.request.get(
    "/api/v1/commerce/products/not-a-uuid",
    { headers: { "x-awcms-tenant-id": process.env.E2E_TENANT_ID! } }
  );
  expect({ status: response.status(), body: await response.text() }).toEqual({
    status: 404,
    body: expect.stringContaining("RESOURCE_NOT_FOUND")
  });
});
