import { getRandomValues } from "crypto";

export function generateRandomString(entropyBytes: number) {
  const entropy = getRandomValues(new Uint8Array(entropyBytes));
  return Buffer.from(entropy).toString("base64url");
}
