import { test } from "node:test";
import assert from "node:assert/strict";
import { hashPassword, verifyPassword } from "./password.js";

test("a hashed password verifies and a wrong one doesn't", async () => {
  const stored = await hashPassword("correct horse");
  assert.equal(await verifyPassword("correct horse", stored), true);
  assert.equal(await verifyPassword("wrong", stored), false);
  assert.equal(await verifyPassword("pw", "scrypt:aa:bb"), false);
});

test("the same password hashes differently each time", async () => {
  assert.notEqual(await hashPassword("pw"), await hashPassword("pw"));
});

test("a malformed stored hash is rejected, not thrown", async () => {
  assert.equal(await verifyPassword("pw", "not-a-hash"), false);
  assert.equal(await verifyPassword("pw", "bcrypt:aa:bb"), false);
});