import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "./app.js";
import { hashPassword } from "./password.js";
import { auth as testAuth, google, sessionCookie } from "./testing.js";

const PASSWORD = "correct horse battery";
const auth = {
  passwordHash: await hashPassword(PASSWORD),
  sessionSecret: testAuth.sessionSecret
};

test("POST /auth/login rejects a wrong password", async () => {
  const app = buildApp({ logger: false, auth });
  const res = await app.inject({ method: "POST", url: "/auth/login", payload: { password: "wrong" } });
  assert.equal(res.statusCode, 401);
  assert.equal(res.cookies.length, 0);
});

test("POST /auth/login sets a locked-down session cookie", async () => {
  const app = buildApp({ logger: false, auth });
  const res = await app.inject({ method: "POST", url: "/auth/login", payload: { password: PASSWORD } });
  assert.equal(res.statusCode, 200);
  const cookie = res.cookies.find((c) => c.name === "session");
  assert.ok(cookie);
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, true);
  assert.equal(cookie.sameSite, "Lax");

  const session = await app.inject({ url: "/auth/session", cookies: { session: cookie.value } });
  assert.deepEqual(session.json(), { loggedIn: true });
});

test("GET /auth/session ignores missing and tampered cookies", async () => {
  const app = buildApp({ logger: false, auth });
  const none = await app.inject({ url: "/auth/session" });
  assert.deepEqual(none.json(), { loggedIn: false });

  const login = await app.inject({ method: "POST", url: "/auth/login", payload: { password: PASSWORD } });
  const value = login.cookies.find((c) => c.name === "session")!.value;
  // Push the expiry far into the future without re-signing it.
  const forged = value.replace(/^\d+/, "99999999999999");
  const res = await app.inject({ url: "/auth/session", cookies: { session: forged } });
  assert.deepEqual(res.json(), { loggedIn: false });
});

test("POST /auth/logout clears the cookie", async () => {
  const app = buildApp({ logger: false, auth });
  const res = await app.inject({ method: "POST", url: "/auth/logout" });
  assert.equal(res.cookies.find((c) => c.name === "session")?.value, "");
});

test("login is unavailable when auth isn't configured", async () => {
  const app = buildApp({ logger: false });
  const res = await app.inject({ method: "POST", url: "/auth/login", payload: { password: "anything" } });
  assert.equal(res.statusCode, 503);
});

const LOCKED = [
  ["GET", "/api/status"],
  ["GET", "/api/steps"],
  ["GET", "/api/calories"],
  ["POST", "/api/sync"],
  ["GET", "/auth/google"],
  ["GET", "/auth/google/callback"],
] as const;

test("locked routes answer 401 without a session", async () => {
  // The second app has no auth settings: it must be locked too, not open.
  for (const app of [buildApp({ logger: false, google, auth }), buildApp({ logger: false, google })]) {
    for (const [method, url] of LOCKED) {
      const res = await app.inject({ method, url });
      assert.equal(res.statusCode, 401, url);
    }
  }
});

test("a valid session opens a locked route and an expired one doesn't", async () => {
  const app = buildApp({ logger: false, auth });
  const valid = await app.inject({ url: "/api/status", cookies: sessionCookie() });
  assert.equal(valid.statusCode, 200);
  const expired = await app.inject({ url: "/api/status", cookies: sessionCookie(Date.now() - 1000) });
  assert.equal(expired.statusCode, 401);
});

test("GET /health stays public", async () => {
  const app = buildApp({ logger: false, auth });
  const res = await app.inject({ url: "/health" });
  assert.equal(res.statusCode, 200);
});