/**
 * Whether WhatsApp is available for a tenant (issue #394, ADR-0065 D4): the one
 * answer about the channel. The document delivery asks it directly; WhatsApp
 * sign-in (the OTP request and the storefront's `whatsappOtpEnabled` flag) adds
 * the tenant's `whatsappSignIn` switch
 * (`whatsapp-otp-channel-adapter.ts#isWhatsappOtpChannelAvailableForTenant`).
 *
 * Commerce owns no WhatsApp queue, so the facts are those of the
 * `whatsapp_delivery` channel, read through that module's own functions.
 * WhatsApp is available when all of these hold:
 *
 *   * `WHATSAPP_ENABLED` is on;
 *   * the recipient hash keys parse (without them the queue refuses everything
 *     as `MISCONFIGURED`);
 *   * the `whatsapp_delivery` module is enabled for the tenant;
 *   * the sender that the queue will choose can carry commerce's messages. For a
 *     tenant whose policy names a default number, that is this number and never
 *     another one: it counts while the deployment allows such numbers
 *     (`CHANNEL_ACCOUNTS_ENABLED`). For every other tenant it is the
 *     deployment's provider, which counts when it is known, can carry commerce's
 *     templates (Meta cannot yet, issue #675) and is not `log` in production,
 *     which only records a line.
 *
 * It does not ask whether the tenant's number can send at this moment: the queue
 * answers that per message, and the storefront reads the flag at build time, so
 * a momentary state must not be baked in. Nor does it check the provider's
 * credentials: that is a deployment question for `commerce:deploy:preflight`.
 */
import { resolveModuleEnabled } from "../../identity-access/application/auth-context";
import { listSenderPolicies } from "../../whatsapp-delivery/application/whatsapp-sender-directory";
import {
  isKnownWhatsappProvider,
  isWhatsappEnabled
} from "../../whatsapp-delivery/domain/whatsapp-config";
import { parseRecipientHashKeys } from "../../whatsapp-delivery/domain/whatsapp-recipient";
import { pickPolicy } from "../../whatsapp-delivery/domain/whatsapp-sender";
import { isProductionDeployment } from "../domain/deployment-environment";
import { canProviderSendCommerceTemplates } from "../domain/whatsapp-upstream-templates";

const WHATSAPP_DELIVERY_MODULE_KEY = "whatsapp_delivery";

export type WhatsappChannelFacts = {
  /** `WHATSAPP_ENABLED` is `"true"`. */
  channelEnabled: boolean;
  /** The `whatsapp_delivery` module is enabled for the tenant. */
  moduleEnabled: boolean;
  /** `WHATSAPP_RECIPIENT_HASH_KEYS` parses into a usable key ring. */
  recipientHashKeysUsable: boolean;
  /** The tenant-wide sender policy names a number of the tenant's own. */
  tenantHasOwnSender: boolean;
  /** `CHANNEL_ACCOUNTS_ENABLED` is `"true"`; without it the queue refuses such a number. */
  ownSendersAllowed: boolean;
  /** `WHATSAPP_PROVIDER` as configured. */
  provider: string | undefined;
  /** `isProductionDeployment`. */
  production: boolean;
};

/** The rule itself. Pure. */
export function isWhatsappChannelUsable(facts: WhatsappChannelFacts): boolean {
  const providerCanCarry =
    isKnownWhatsappProvider(facts.provider) &&
    canProviderSendCommerceTemplates(facts.provider) &&
    (facts.provider !== "log" || !facts.production);

  return (
    facts.channelEnabled &&
    facts.recipientHashKeysUsable &&
    facts.moduleEnabled &&
    (facts.tenantHasOwnSender ? facts.ownSendersAllowed : providerCanCarry)
  );
}

/**
 * Commerce passes no business scope, so the tenant-wide policy row decides.
 * `listSenderPolicies` sorts that row first, so its 500-row cap cannot hide it.
 */
async function hasOwnDefaultSender(
  tx: Bun.SQL,
  tenantId: string
): Promise<boolean> {
  const policy = pickPolicy(await listSenderPolicies(tx, tenantId), null);

  return Boolean(policy?.defaultSenderAccountId);
}

/**
 * The tenant's answer. The environment is read first (no query when it already
 * says no), then the module, and the sender policy only when it decides.
 */
export async function isWhatsappChannelAvailable(
  tx: Bun.SQL,
  tenantId: string,
  env: NodeJS.ProcessEnv = process.env
): Promise<boolean> {
  const facts: WhatsappChannelFacts = {
    channelEnabled: isWhatsappEnabled(env),
    // Asked below, once the environment allows WhatsApp at all.
    moduleEnabled: true,
    recipientHashKeysUsable: parseRecipientHashKeys(env).ok,
    tenantHasOwnSender: false,
    ownSendersAllowed: env.CHANNEL_ACCOUNTS_ENABLED === "true",
    provider: env.WHATSAPP_PROVIDER,
    production: isProductionDeployment(env)
  };
  const throughProvider = isWhatsappChannelUsable(facts);
  const throughOwnSender = isWhatsappChannelUsable({
    ...facts,
    tenantHasOwnSender: true
  });

  if (!throughProvider && !throughOwnSender) return false;

  if (!(await resolveModuleEnabled(tx, tenantId, WHATSAPP_DELIVERY_MODULE_KEY)))
    return false;

  if (throughProvider && throughOwnSender) return true;

  return (await hasOwnDefaultSender(tx, tenantId))
    ? throughOwnSender
    : throughProvider;
}
