/**
 * Lets a provider client reach a server that a test started on this machine.
 * Without it the guard for outgoing requests (`src/lib/auth/ssrf-guard.ts`)
 * refuses the request before it is sent, and a test that expects a failure
 * passes for the wrong reason. A deployment leaves this setting empty.
 */
export const LOCAL_PROVIDER_ENV = {
  AUTH_SSO_ALLOW_INSECURE_HOSTS: "127.0.0.1,localhost"
} as NodeJS.ProcessEnv;
