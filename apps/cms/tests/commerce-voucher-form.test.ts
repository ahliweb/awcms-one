/**
 * What the voucher form sends: amounts in the notation of the reader, only the
 * figures that the chosen type has, and on an edit only what was changed. Pure.
 */
import { describe, expect, test } from "bun:test";

import {
  voucherRequest,
  type VoucherFormValues
} from "../src/lib/ui/commerce-voucher-form";
import {
  validateCreateVoucherInput,
  validateUpdateVoucherInput
} from "../src/modules/commerce/domain/voucher-validation";

const FORM: VoucherFormValues = {
  code: "HEMAT10",
  name: "Gajian",
  type: "percentage",
  value: "10",
  minOrder: "100.000",
  maxDiscount: "20.000",
  quota: "50",
  isPublic: true,
  startsAt: "2026-01-01T00:00:00.000Z",
  endsAt: "2026-02-01T00:00:00.000Z"
};

describe("voucherRequest", () => {
  test("a new voucher is sent whole, and the server takes it", () => {
    const request = voucherRequest(FORM, "id");
    expect(request).toEqual({
      ok: true,
      body: {
        ...FORM,
        minOrder: "100000",
        maxDiscount: "20000",
        quota: 50
      }
    });
    expect(
      validateCreateVoucherInput(request.ok ? request.body : null).valid
    ).toBe(true);
  });

  test("empty optional figures mean no minimum, no upper limit and no quota", () => {
    expect(
      voucherRequest(
        { ...FORM, minOrder: "", maxDiscount: " ", quota: "" },
        "id"
      )
    ).toMatchObject({
      body: { minOrder: "0.00", maxDiscount: null, quota: 0 }
    });
  });

  test("a figure that the type does not have is not read, not even to refuse it", () => {
    expect(
      voucherRequest({ ...FORM, type: "nominal", maxDiscount: "x" }, "id")
    ).toMatchObject({ body: { value: "10", maxDiscount: null } });
    expect(
      voucherRequest(
        { ...FORM, type: "free_shipping", value: "", maxDiscount: "x" },
        "id"
      )
    ).toMatchObject({ body: { value: "0.00", maxDiscount: null } });
  });

  test("an amount in another notation is refused by name, never guessed", () => {
    expect(
      voucherRequest(
        { ...FORM, minOrder: "100,000.00", maxDiscount: "20.00" },
        "id"
      )
    ).toEqual({ ok: false, fields: ["minOrder", "maxDiscount"] });
  });

  test("a discount without a value is left to the server, which refuses it", () => {
    const request = voucherRequest({ ...FORM, value: "" }, "id");
    expect(request).toMatchObject({ ok: true, body: { value: "" } });
    expect(
      validateCreateVoucherInput(request.ok ? request.body : null)
    ).toMatchObject({ valid: false, errors: [{ field: "value" }] });
  });

  test("an edit sends the changed fields only", () => {
    const request = voucherRequest({ ...FORM, status: "inactive" }, "id", [
      "status",
      "minOrder"
    ]);
    expect(request).toEqual({
      ok: true,
      body: { status: "inactive", minOrder: "100000" }
    });
    expect(
      validateUpdateVoucherInput(request.ok ? request.body : null).valid
    ).toBe(true);
  });

  test("an edit is not refused for a field that nobody touched", () => {
    expect(
      voucherRequest({ ...FORM, minOrder: "?", name: "Baru" }, "id", ["name"])
    ).toEqual({ ok: true, body: { name: "Baru" } });
  });
});
