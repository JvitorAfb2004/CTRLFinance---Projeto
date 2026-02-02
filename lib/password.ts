import { pbkdf2Sync, randomBytes, timingSafeEqual } from "crypto";

const ITERATIONS = 120000;
const KEY_LENGTH = 64;
const DIGEST = "sha512";

export const hashPassword = (password: string) => {
  const salt = randomBytes(16).toString("hex");
  const hash = pbkdf2Sync(password, salt, ITERATIONS, KEY_LENGTH, DIGEST).toString(
    "hex",
  );
  return `pbkdf2$${ITERATIONS}$${salt}$${hash}`;
};

export const verifyPassword = (password: string, storedHash: string) => {
  const [prefix, iterationsStr, salt, hash] = storedHash.split("$");
  if (prefix !== "pbkdf2" || !iterationsStr || !salt || !hash) {
    return false;
  }

  const iterations = Number(iterationsStr);
  if (!Number.isFinite(iterations) || iterations <= 0) {
    return false;
  }

  const derivedBuffer = pbkdf2Sync(
    password,
    salt,
    iterations,
    KEY_LENGTH,
    DIGEST,
  );
  const storedBuffer = Buffer.from(hash, "hex");
  const derived = Uint8Array.from(derivedBuffer);
  const stored = Uint8Array.from(storedBuffer);

  if (stored.length !== derived.length) {
    return false;
  }

  return timingSafeEqual(stored, derived);
};
