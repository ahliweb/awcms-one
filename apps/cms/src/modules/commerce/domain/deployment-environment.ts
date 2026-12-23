/**
 * Whether this process serves real customers, for the providers that must never
 * do so (`log`: no network, and a payment that turns "paid" after a minute).
 *
 * `APP_ENV` is this codebase's own switch, and both production images set it
 * (`Dockerfile.production`). No image sets `NODE_ENV`; it counts as well because
 * the earlier rule read it, so a deployment that set it stays protected.
 */
export function isProductionDeployment(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return (
    env.APP_ENV?.trim().toLowerCase() === "production" ||
    env.NODE_ENV === "production"
  );
}
