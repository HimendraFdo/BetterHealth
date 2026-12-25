import { randomBytes, scrypt, timingSafeEqual} from "node:crypto"
import { promisify } from "node:util"

// scrypt takes a callback; promisify turns it into a function that returns
// a Promise, so we can `await` it. The cast picks the one overload we use,
// because TypeScript can't choose between scrypt's overloads by itself.
const scryptAsync = promisify(scrypt) as (
    password: string,
    salt: Buffer,
    keyLength: number
) => Promise<Buffer>;

const KEY_LENGTH = 64;

// Returns "scrypt:<salt hex>:<hash hex>". This string goes in the env var.
export async function hashPassword(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await scryptAsync(password, salt, KEY_LENGTH);
    return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
    const [scheme, saltHex, keyHex] = stored.split(":");
    if (scheme !== "scrypt" || !saltHex || !keyHex) return false;
    const expected = Buffer.from(keyHex, "hex");
    const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
    return timingSafeEqual(actual, expected);
}