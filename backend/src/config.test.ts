import { test } from "node:test";
import assert from "node:assert/strict";
import { loadAuthConfig } from "./config.js";

test("loadAuthConfig is undefined until both settings are present", () => {
  assert.equal(loadAuthConfig({}), undefined);
  assert.equal(loadAuthConfig({ AUTH_PASSWORD_HASH: "scrypt:aa:bb" }), undefined);
});

test("loadAuthConfig rejects a short session secret", () => {
  assert.throws(
    () => loadAuthConfig({ AUTH_PASSWORD_HASH: "scrypt:aa:bb", SESSION_SECRET: "short" }),
    /at least 32/,
  );
});