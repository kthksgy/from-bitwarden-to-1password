import { createHash, generateKeyPairSync } from "node:crypto";
import * as v from "valibot";
import { expect, test } from "vitest";
import { OnePassword } from "~/models";
import { convertSshKey } from "./ssh-key";

test.each(["ed25519", "rsa"] as const)(
  "converts a generated OpenSSH %s key into a 1PUX SSH key",
  async function (keyType) {
    const { privateKey } =
      keyType === "rsa"
        ? generateKeyPairSync("rsa", { modulusLength: 2048 })
        : generateKeyPairSync("ed25519");
    const jwk = privateKey.export({ format: "jwk" });
    const algorithm = "ssh-" + keyType;
    const publicPart =
      keyType === "rsa"
        ? Buffer.concat([sshString(algorithm), sshInteger(jwk.e!), sshInteger(jwk.n!)])
        : Buffer.concat([sshString(algorithm), sshString(Buffer.from(jwk.x!, "base64url"))]);
    const privatePart =
      keyType === "rsa"
        ? [jwk.n!, jwk.e!, jwk.d!, jwk.qi!, jwk.p!, jwk.q!].map(sshInteger)
        : [
            sshString(Buffer.from(jwk.x!, "base64url")),
            sshString(
              Buffer.concat([Buffer.from(jwk.d!, "base64url"), Buffer.from(jwk.x!, "base64url")]),
            ),
          ];
    const payload = Buffer.concat([
      Buffer.alloc(8, 7),
      sshString(algorithm),
      ...privatePart,
      sshString("test key"),
    ]);
    const padding = Buffer.from(
      Array.from({ length: (8 - (payload.length % 8)) % 8 }, (_, i) => i + 1),
    );
    const openSsh = Buffer.concat([
      Buffer.from("openssh-key-v1\0"),
      sshString("none"),
      sshString("none"),
      sshString(""),
      Buffer.from([0, 0, 0, 1]),
      sshString(publicPart),
      sshString(Buffer.concat([payload, padding])),
    ]);
    const source = {
      privateKey: `-----BEGIN OPENSSH PRIVATE KEY-----\n${openSsh.toString("base64")}\n-----END OPENSSH PRIVATE KEY-----\n`,
    };

    const converted = await convertSshKey(source);
    expect(v.is(OnePassword.SshKeySchema(), converted)).toBe(true);
    const der = Buffer.from(converted.privateKey.split("\n").slice(1, -2).join(""), "base64");
    const expectedDer = privateKey.export({ format: "der", type: "pkcs8" });
    if (keyType === "ed25519") {
      // 1PUX extends the OpenSSL version-0 PKCS#8 output with the public key.
      expectedDer[1] = 81;
      expectedDer[4] = 1;
      expect(der).toEqual(
        Buffer.concat([expectedDer, Buffer.from([0x81, 33, 0]), Buffer.from(jwk.x!, "base64url")]),
      );
    } else {
      expect(der).toEqual(expectedDer);
    }
    expect(converted.metadata).toEqual({
      fingerprint:
        "SHA256:" + createHash("sha256").update(publicPart).digest("base64").replace(/=+$/, ""),
      keyType,
      privateKey: converted.privateKey,
      publicKey: `${algorithm} ${publicPart.toString("base64")}`,
    });
  },
);

test("rejects a malformed SSH key", async function () {
  await expect(convertSshKey({ privateKey: "invalid" })).rejects.toThrow(
    /SSH キーを変換できません/,
  );
});

function sshInteger(encoded: string): Buffer {
  const bytes = Buffer.from(encoded, "base64url");
  return sshString(bytes[0]! >= 128 ? Buffer.concat([Buffer.alloc(1), bytes]) : bytes);
}

function sshString(value: Buffer | string): Buffer {
  const bytes = Buffer.from(value);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  return Buffer.concat([length, bytes]);
}
