// Settings for talking to Google. They come from environment variables
// (backend/.env locally) so the client secret never lives in the code.
export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  // Where Google sends the browser back after consent. Must match one of
  // the "Authorized redirect URIs" on the OAuth client exactly.
  redirectUri: string;
}

// Returns undefined when the Google settings are missing, so the server can
// still start (e.g. for /health or tests) before OAuth is configured.
export function loadGoogleConfig(
  env: NodeJS.ProcessEnv = process.env,
): GoogleConfig | undefined {
  const clientId = env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET;
  const redirectUri = env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) return undefined;
  return { clientId, clientSecret, redirectUri };
}

export interface AuthConfig {
  // "scrypt:<salt>:<hash>", made with `npm run hash-password -w backend`.
  passwordHash: string;
  // Signs the session cookie. Changing it logs every browser out.
  sessionSecret: string;
}

// Undefined when either setting is missing. The app then treats every
// protected route as locked, so a missing setting can't leave it open.
export function loadAuthConfig(
  env: NodeJS.ProcessEnv = process.env,
): AuthConfig | undefined {
  const passwordHash = env.AUTH_PASSWORD_HASH;
  const sessionSecret = env.SESSION_SECRET;
  if (!passwordHash || !sessionSecret) return undefined;
  if (sessionSecret.length < 32) {
    throw new Error("SESSION_SECRET must be at least 32 characters");
  }
  return { passwordHash, sessionSecret };
}
