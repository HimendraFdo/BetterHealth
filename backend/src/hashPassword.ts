import { createInterface } from "node:readline/promises";
import { hashPassword } from "./password.js";

// Asks for the password instead of taking it as an argument, so it never
// ends up in your shell history.
const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Password: ");
rl.close();

if (password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
console.log(await hashPassword(password));