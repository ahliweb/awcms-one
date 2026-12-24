/**
 * The request bodies of the shopper's account operations: the contract beside
 * the validator that reads them (issue #724). A client that follows the
 * contract can send every body that works, is told what a body must hold, and
 * is offered no field that is always refused.
 *
 * Bodies only. Where the route reads the body itself (sign-in, profile,
 * wishlist, privacy, decision), its side is tested in
 * `integration/commerce-storefront-account-contract.integration.test.ts`.
 */
import { describe, expect, test } from "bun:test";

import { validateAccountAddressInput } from "../src/modules/commerce/domain/address-validation";
import {
  validateOpenConversationInput,
  validateConversationMessageInput
} from "../src/modules/commerce/domain/conversation-validation";
import {
  CUSTOMER_PUSH_CONSENT_TEXT_VERSION,
  parsePreferencesBody,
  parseRegisterBodyShape
} from "../src/modules/commerce/domain/customer-push";
import {
  requestFields,
  requestProblem
} from "./support/commerce-request-conformance";

const BASE = "/api/v1/commerce/storefront/account";
const ID = "11111111-1111-4111-8111-111111111111";
const EMAIL = "pelanggan@example.com";
const ADDRESS = {
  label: "Rumah",
  recipientName: "Contoh Pelanggan",
  phone: "081234567890",
  provinceCode: "61",
  provinceName: "Kalimantan Barat",
  cityCode: "61.71",
  cityName: "Kota Pontianak",
  districtCode: "61.71.01",
  districtName: "Pontianak Selatan",
  postalCode: "78121",
  street: "Jalan Contoh 1"
};

type Operation = {
  method: string;
  route: string;
  /** Missing where the route reads the body itself. */
  validate?: (body: unknown) => { valid: boolean };
  /** Bodies that work. Together they name every field the contract offers. */
  accepted: Record<string, unknown>[];
  /** Bodies that never work: a required field is missing, nothing changes, or a value is wrong. */
  refused: Record<string, unknown>[];
};

const byResult = (validate: (body: unknown) => { ok: boolean }) => {
  return (body: unknown) => ({ valid: validate(body).ok });
};

const address = {
  validate: validateAccountAddressInput,
  accepted: [
    ADDRESS,
    { ...ADDRESS, notes: "Pagar hijau", latitude: -0.02, longitude: 109.33 },
    { ...ADDRESS, notes: null, latitude: null, longitude: null }
  ],
  refused: [
    {},
    { ...ADDRESS, label: "" },
    { ...ADDRESS, postalCode: undefined },
    { ...ADDRESS, latitude: "-0.02" },
    { ...ADDRESS, notes: 5 }
  ]
};

const code = {
  accepted: [{ code: "123456" }],
  refused: [{}, { code: 123456 }]
};

const OPERATIONS: Operation[] = [
  {
    method: "post",
    route: `${BASE}/otp/request`,
    accepted: [
      { email: EMAIL, purpose: "login" },
      {
        email: EMAIL,
        purpose: "register",
        name: "Contoh Pelanggan",
        phone: "081234567890"
      },
      { phone: "081234567890", purpose: "login", via: "whatsapp" }
    ],
    refused: [{}, { email: EMAIL, purpose: "daftar" }]
  },
  {
    method: "post",
    route: `${BASE}/otp/verify`,
    accepted: [
      { email: EMAIL, code: "123456", purpose: "register" },
      { phone: "081234567890", code: "123456", purpose: "login" }
    ],
    refused: [{ email: EMAIL, purpose: "login" }, { code: "123456" }]
  },
  {
    method: "patch",
    route: `${BASE}/me`,
    accepted: [{ name: "Contoh Pelanggan" }, { marketingConsent: true }, {}],
    refused: [{ name: 5 }, { marketingConsent: "ya" }]
  },
  {
    method: "post",
    route: `${BASE}/push/subscriptions`,
    validate: byResult(parseRegisterBodyShape),
    accepted: [
      {
        endpoint: "https://fcm.googleapis.com/fcm/send/contoh",
        keys: { p256dh: "contoh", auth: "contoh" },
        expirationTime: null,
        consent: {
          purposes: ["order_updates"],
          textVersion: CUSTOMER_PUSH_CONSENT_TEXT_VERSION
        }
      }
    ],
    refused: [{}]
  },
  {
    method: "put",
    route: `${BASE}/push/preferences`,
    validate: byResult(parsePreferencesBody),
    accepted: [
      { purposes: { order_updates: false } },
      {
        purposes: { order_updates: true },
        textVersion: CUSTOMER_PUSH_CONSENT_TEXT_VERSION,
        textLocale: "id"
      }
    ],
    refused: [{}, { purposes: {} }, { purposes: { marketing: true } }]
  },
  { method: "post", route: `${BASE}/addresses`, ...address },
  { method: "patch", route: `${BASE}/addresses/{id}`, ...address },
  {
    method: "put",
    route: `${BASE}/wishlist`,
    accepted: [{ productIds: [] }, { productIds: [ID, "produk-lama"] }],
    refused: [{}, { productIds: ID }, { productIds: [1] }]
  },
  {
    method: "post",
    route: `${BASE}/conversations`,
    validate: validateOpenConversationInput,
    accepted: [{ subject: "Pesanan saya", body: "Kapan dikirim?" }],
    refused: [{}, { subject: "Pesanan saya" }, { subject: "", body: "Halo" }]
  },
  {
    method: "post",
    route: `${BASE}/conversations/{id}/messages`,
    validate: validateConversationMessageInput,
    accepted: [{ body: "Terima kasih" }],
    refused: [{}, { body: "" }]
  },
  {
    method: "post",
    route: `${BASE}/privacy/otp`,
    accepted: [{ type: "export" }, { type: "erasure" }],
    refused: [{}, { type: "semua" }]
  },
  { method: "post", route: `${BASE}/privacy/export`, ...code },
  { method: "post", route: `${BASE}/privacy/erasure`, ...code },
  {
    method: "post",
    route: "/api/v1/commerce/customer-subject-requests/{id}/decide",
    accepted: [{ decision: "approve" }, { decision: "reject" }],
    refused: [{}, { decision: "tunda" }]
  }
];

describe("the shopper account request bodies: contract and validator", () => {
  for (const operation of OPERATIONS) {
    const { method, route, validate, accepted, refused } = operation;
    const name = `${method.toUpperCase()} ${route.replace("/api/v1/commerce", "")}`;
    // Read here and not in a test: the first call parses the whole contract.
    const offered = requestFields(method, route);
    const server = (body: unknown, otherwise: boolean): boolean =>
      validate ? validate(body).valid : otherwise;

    test(`${name}: a body that works is in the contract`, () => {
      expect(accepted.map((body) => server(body, true))).toEqual(
        accepted.map(() => true)
      );
      expect(
        accepted.map((body) => requestProblem(method, route, body))
      ).toEqual(accepted.map(() => null));
    });

    test(`${name}: every field on offer works`, () => {
      expect(offered).toEqual(
        [...new Set(accepted.flatMap((body) => Object.keys(body)))].sort()
      );
    });

    test(`${name}: a body that never works is refused by both`, () => {
      expect(
        refused.map((body) => ({
          validator: server(body, false),
          contract: requestProblem(method, route, body) === null
        }))
      ).toEqual(refused.map(() => ({ validator: false, contract: false })));
    });
  }
});
