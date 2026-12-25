import { test } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "./app.js";
import { hashPassword } from "./password.js";

const PASSWORD = "correct horse battery";
const auth = {
  passwordHash: await hashPassword(PASSWORD),
  sessionSecret: "x".repeat(32),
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