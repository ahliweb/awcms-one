/**
 * What a page says when the store did not hand over the order or the conversation it asked for (issue #695).
 *
 * "Not found" is the one neutral answer for a wrong code and for somebody else's order. A store that was asked too
 * often, or that did not answer, has said nothing about the order.
 */
import { describe, expect, test } from "bun:test";
import { loadFailureText } from "../src/lib/load-failure";
import { TokoApiError } from "../src/lib/toko-permintaan";

const NOT_FOUND = "Pesanan tidak ditemukan.";
const failure = (status: number, code: string, message = "English text of the API") =>
  loadFailureText(new TokoApiError(message, status, code), NOT_FOUND);

describe("loadFailureText", () => {
  test("a refused lookup keeps the page's one neutral sentence", () => {
    expect(failure(404, "NOT_FOUND")).toBe(NOT_FOUND);
    expect(failure(400, "VALIDATION_ERROR")).toBe(NOT_FOUND);
  });

  test.each([
    [429, "RATE_LIMITED", "Terlalu banyak percobaan. Coba lagi dalam 42 detik."],
    [0, "NETWORK_ERROR", "Tidak bisa terhubung ke toko."],
    [502, "INVALID_RESPONSE", "Jawaban toko tidak bisa dibaca."]
  ])("%i %s says what happened instead", (status, code, message) => {
    expect(failure(status, code, message)).toBe(message);
  });

  test("a store that failed is not 'not found', and its English text stays out of the page", () => {
    expect(failure(500, "INTERNAL_ERROR")).toBe("Terjadi gangguan. Coba lagi.");
    expect(loadFailureText(new Error("boom"), NOT_FOUND)).toBe("Terjadi gangguan. Coba lagi.");
  });
});
