🇬🇧 English (source) · 🇮🇩 [Bahasa Indonesia](research-shipping-provider-equivalence.id.md)

# Shipping-rate provider equivalence — research report (issue #565)

- **Status:** research report, **proposed**. It decides nothing by itself; the decision belongs to the repository owner.
- **Date:** 2 December 2026
- **Issue:** [#565](https://github.com/ahliweb/awcms-one/issues/565)
- **Governing decision:** [ADR-0059](adr/0059-third-party-outages-are-handled-per-operation-with-automatic-cross-provider-failover-off-and-commerce-owns-its-provider-state.md) (automatic cross-provider failover is off), which clarifies [ADR-0017](adr/0017-external-providers-are-commerce-owned-ports-with-env-credentials-and-token-addressed-webhooks.md)
- **Recommendation in one line:** **NO-GO** for automatic failover and for a second-provider proof of concept in this repository today; retain the single configured provider. See section 5.

This document contains no runtime code, no adapter, no migration and no proof of concept, and none was written for it. No vendor account was registered and no vendor API was called: every statement about a vendor comes from a public page named beside it, read on 2 December 2026, and is marked `observed` (read on that page) or `unknown` (looked for, not found).

## 1. Baseline

Read at `main@73da2a40eb60a36a2a7c956f3267ff94e883a002` (1 December 2026). All paths below are under `apps/cms/src/modules/commerce/` unless they start with `apps/`.

### 1.1 What the resolver does today

| Fact                                                                                                                                                                                                                                                              | Where it was read                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| One environment variable, `COMMERCE_SHIPPING_RATE_PROVIDER`, selects the provider for the whole deployment. The accepted values are exactly `rajaongkir` and `log` (`KNOWN_PROVIDERS`); anything else, or `rajaongkir` without `COMMERCE_RAJAONGKIR_API_KEY`, resolves to `null`. | `resolveShippingRateProvider` in `infrastructure/shipping-rate-provider-resolver.ts`                                                               |
| The resolver returns one provider or `null`. There is no list, no order of preference and no second attempt after a failure.                                                                                                                                      | same function; its only callers are `application/cart-quote-service.ts` and `apps/cms/src/pages/api/v1/commerce/shipping/destinations.ts`         |
| `log` is a fixture. `createLogShippingRateProvider` makes no network call, answers every requested courier with one invented service `REG` at 9,000 per started kilogram and a fixed `2-3` day estimate, and invents a destination id `log-<query>` for any search text. | `infrastructure/log-shipping-rate-provider.ts` (`BASE_COST_PER_KG`)                                                                                |
| The only real adapter is RajaOngkir on Komerce's API: `GET /destination/domestic-destination` (name search, limit 5) and `POST /calculate/domestic-cost` (form body `origin`, `destination`, `weight` in grams, `courier` colon-separated), key in a `key` header, default base `https://rajaongkir.komerce.id/api/v1`, 10 s timeout, one circuit breaker keyed `commerce-rajaongkir`. | `createRajaOngkirProvider` in `infrastructure/rajaongkir-provider.ts`                                                                              |
| The port has two methods and five rate fields: `searchDestination(query)` and `getRates({originId, destinationId, weightGrams, couriers})`, returning `{courier, service, name, cost, etd}`. It has no field for currency, tax, insurance, a quote id or a quote expiry. | `ShippingRateProvider`, `ShippingRate` in `domain/shipping-rate-provider.ts`                                                                       |

**The issue's claim about `log` is confirmed, with one addition it does not make.** `log` is not a second production provider. But unlike the payment resolver, which refuses `log` when `NODE_ENV` is `production` (`infrastructure/payment-gateway-provider-resolver.ts`), the shipping resolver has no such refusal: the only guard is the operator-run deploy preflight (`apps/cms/scripts/commerce-deploy-preflight.ts`, the check named "shipping rate provider is not a log/dev adapter in production"). A production deployment that sets `COMMERCE_SHIPPING_RATE_PROVIDER=log` and skips the preflight would quote invented prices and accept orders at them. This is a finding outside the scope of this research (section 8) and it is a second, independent reason never to treat `log` as a fallback target.

### 1.2 How a quote reaches an order

| Step                    | Behaviour                                                                                                                                                                                                                                                                                        | Where it was read                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Destination             | The shopper picks a district from `idn_admin_regions` (a Kemendagri district code). `resolveDestination` turns it into the provider's own opaque id by a **name search** (`"<district> <city>"`), takes the candidate whose district name matches, or else the **first** candidate, and stores it per `(tenant, provider, district_code)` with no expiry. | `resolveDestination` in `application/shipping-rate-directory.ts`; `awcms_commerce_courier_destinations` in `apps/cms/sql/924_awcms_commerce_shipping_rates_schema.sql` |
| Weight                  | The cart weight is rounded up to the next 100 g and floored at 1,000 g before any lookup; the provider never sees the raw weight.                                                                                                                                                                | `computeWeightBucketGrams` in `domain/weight-bucket.ts`                                           |
| Rate                    | `getCourierRates` serves unexpired rows, calls the provider only for couriers with no row, stores what comes back for **6 hours** (`CACHE_TTL_MS`), and answers `available: false` with a reason on a total miss. A provider error is caught.                                                    | `getCourierRates` in `application/shipping-rate-directory.ts`                                     |
| Cache key               | `(tenant_id, provider, origin_id, destination_id, weight_bucket, courier, service)`. The `provider` column is the same string as the environment variable.                                                                                                                                       | unique index `awcms_commerce_shipping_rates_lookup_key`; `resolveShippingRateProviderKey` in `application/cart-quote-service.ts` |
| Identity on the wire    | A shipping option is one string, `"<courier>:<service>"` (for example `jne:REG`), in the provider's own courier and service codes. It carries **no provider key**.                                                                                                                               | `formatCourierServiceId` in `domain/courier-service-id.ts`                                        |
| Order creation          | The order is priced on the server. The shopper's `{serviceId, cost}` must match an unexpired cache row for the configured provider; otherwise the route answers `409 CART_CHANGED` with a fresh quote. No provider is called inside the transaction.                                              | `CreateOrderOutcome` (`cart_changed`) in `application/order-directory.ts`; `findCachedRate`       |

Three consequences matter for everything that follows:

1. **The cache already separates providers** (`provider` is in both keys), so rows from two providers would never overwrite each other.
2. **The wire identity does not.** `jne:REG` from provider A and `jne:REG` from provider B are the same string to the storefront and to order creation. Today that is harmless because one deployment has one provider.
3. **The six-hour expiry is this repository's own choice**, not a validity period any provider granted (section 4, "quote expiry").

## 2. Candidate providers

_Section in progress._

## 3. Semantic equivalence

_Section in progress._

## 4. Decision matrix

_Section in progress._
