/**
 * A usable `whatsapp_delivery` channel for commerce tests (ADR-0065: commerce
 * has no WhatsApp channel of its own). The queue's port reads `process.env`
 * inside the caller's transaction, so the variables are set on the process.
 * The hash key is generated per run: only its shape matters.
 */
import { randomBytes } from "node:crypto";

export const USABLE_WHATSAPP_ENV: Readonly<Record<string, string>> = {
  WHATSAPP_ENABLED: "true",
  WHATSAPP_PROVIDER: "log",
  WHATSAPP_RECIPIENT_HASH_KEYS: `test1:${randomBytes(32).toString("base64")}`
};

/** Sets the given variables; the returned function puts the old ones back. */
export function setProcessEnv(
  values: Readonly<Record<string, string>>
): () => void {
  const names = Object.keys(values);
  const saved = new Map(names.map((name) => [name, process.env[name]]));
  Object.assign(process.env, values);

  return () => {
    for (const [name, value] of saved) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  };
}

/** The channel's variables, usable, on the process. */
export const installUsableWhatsappEnv = () =>
  setProcessEnv(USABLE_WHATSAPP_ENV);

/** Turns the tenant's `whatsappSignIn` commerce feature on or off (default off). */
export async function setWhatsappSignIn(
  admin: Bun.SQL,
  tenantId: string,
  whatsappSignIn: boolean
): Promise<void> {
  await admin`
    INSERT INTO awcms_modules (module_key, module_name)
    VALUES ('commerce', 'Commerce') ON CONFLICT DO NOTHING
  `;
  await admin`
    INSERT INTO awcms_module_settings (tenant_id, module_key, settings)
    VALUES (${tenantId}, 'commerce', ${{ features: { whatsappSignIn } }}::jsonb)
    ON CONFLICT (tenant_id, module_key) DO UPDATE SET settings = EXCLUDED.settings
  `;
}
