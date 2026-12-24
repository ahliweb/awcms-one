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
import { describe } from "bun:test";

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
  testRequestBodies,
  type RequestBodies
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

const byResult = (validate: (body: unknown) => { ok: boolean }) => {
  return (body: unknown) => ({ valid: validate(body).ok });
};

const address = {
  validate: validateAccountAddressInput,
  accepted: [
    ADDRESS,
    { ...ADDRESS, notes: "Pagar hijau", latitude: -0.02, longitude: 109.33 },
    { ...ADDRESS, notes: null, latitude: null, longitude: null },
    { ...ADDRESS, notes: "x".repeat(1000) }
  ],
  refused: [
    {},
    { ...ADDRESS, label: "" },
    { ...ADDRESS, postalCode: undefined },
    { ...ADDRESS, latitude: "-0.02" },
    { ...ADDRESS, notes: 5 },
    { ...ADDRESS, notes: "x".repeat(1001) }
  ]
};

const code = {
  accepted: [{ code: "123456" }],
  refused: [{}, { code: 123456 }]
};

const OPERATIONS: RequestBodies[] = [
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
  testRequestBodies(OPERATIONS);
});
