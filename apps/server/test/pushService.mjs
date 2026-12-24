import {
  createDecipheriv,
  createECDH,
  hkdfSync,
  randomBytes,
} from "node:crypto";

// A device as a browser turns the notifications on, which reads what it is
// sent as RFC 8291 and RFC 8188 say a browser does.
export function newDevice(name, language = "en") {
  const ecdh = createECDH("prime256v1");
  const publicKey = ecdh.generateKeys();
  const auth = randomBytes(16);

  const read = (sent) => {
    const body = Buffer.from(sent);
    const salt = body.subarray(0, 16);
    const keyEnd = 21 + body[20];
    const serverKey = body.subarray(21, keyEnd);
    const derive = (secret, from, info, length) =>
      Buffer.from(hkdfSync("sha256", secret, from, info, length));
    const secret = derive(
      ecdh.computeSecret(serverKey),
      auth,
      Buffer.concat([Buffer.from("WebPush: info\0"), publicKey, serverKey]),
      32,
    );
    const decipher = createDecipheriv(
      "aes-128-gcm",
      derive(secret, salt, "Content-Encoding: aes128gcm\0", 16),
      derive(secret, salt, "Content-Encoding: nonce\0", 12),
    );
    decipher.setAuthTag(body.subarray(-16));
    const padded = Buffer.concat([
      decipher.update(body.subarray(keyEnd, -16)),
      decipher.final(),
    ]);
    // The text ends at the delimiter of the padding
    return JSON.parse(padded.subarray(0, padded.lastIndexOf(2)).toString());
  };

  return {
    subscription: {
      endpoint: `https://web.push.apple.com/${name}`,
      keys: {
        p256dh: publicKey.toString("base64url"),
        auth: auth.toString("base64url"),
      },
      language,
    },
    read,
  };
}
