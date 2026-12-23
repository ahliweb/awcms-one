import { ok } from "../../../../../modules/_shared/api-response";
import { defineTenantRoute } from "../../../../../modules/_shared/tenant-route";
import { mediaLibraryPortAdapter } from "../../../../../modules/media-library/application/media-library-port-adapter";
import {
  fetchAffiliateCommissionRate,
  fetchStoreSettings,
  toPublicRecord
} from "../../../../../modules/commerce/application/store-settings-directory";
import { COMMERCE_SETTINGS_ACTIVITY_CODE } from "../../../../../modules/commerce/domain/commerce-permissions";
import { isShippingRateProviderConfigured } from "../../../../../modules/commerce/infrastructure/shipping-rate-provider-resolver";
import { isPaymentGatewayProviderConfigured } from "../../../../../modules/commerce/infrastructure/payment-gateway-provider-resolver";
import { isWhatsappOtpChannelAvailableForTenant } from "../../../../../modules/commerce/application/whatsapp-otp-channel-adapter";
import { fetchCommerceFeatures } from "../../../../../modules/commerce/application/commerce-feature-gate";
import { fetchTaxAdapterConfig } from "../../../../../modules/commerce/application/tax-adapter-directory";

const READ_GUARD = {
  moduleKey: "commerce",
  activityCode: COMMERCE_SETTINGS_ACTIVITY_CODE,
  action: "read"
} as const;

/**
 * `GET /api/v1/commerce/store-settings/public` — the storefront's identity/
 * shipping/payment-availability read model (contract:
 * `commerce-public-read-models.md`). Bank account numbers, account holder
 * names, and the QRIS media id NEVER cross into this shape —
 * `toPublicRecord` strips them before this route ever sees them.
 */
export const GET = defineTenantRoute({
  workClass: "interactive",
  authorize: READ_GUARD,
  handler: async ({ tx, tenantId }) => {
    const [
      settings,
      affiliateCommissionRate,
      features,
      taxConfig,
      whatsappSignInAvailable
    ] = await Promise.all([
      fetchStoreSettings(tx, tenantId),
      fetchAffiliateCommissionRate(tx, tenantId),
      fetchCommerceFeatures(tx, tenantId),
      fetchTaxAdapterConfig(tx, tenantId),
      isWhatsappOtpChannelAvailableForTenant(tx, tenantId)
    ]);
    return ok(
      await toPublicRecord(
        tx,
        tenantId,
        settings,
        mediaLibraryPortAdapter,
        affiliateCommissionRate !== null,
        isShippingRateProviderConfigured(),
        isPaymentGatewayProviderConfigured(),
        features,
        whatsappSignInAvailable,
        taxConfig.mode
      )
    );
  }
});
