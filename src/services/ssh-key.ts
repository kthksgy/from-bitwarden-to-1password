import type { Bitwarden, OnePassword } from "~/models";

type Bytes = Uint8Array<ArrayBuffer>;

// 1PUX stores a PEM-encoded PKCS#8 key. Bitwarden exports unencrypted OpenSSH keys.
export async function convertSshKey(source: Bitwarden.SshKey): Promise<OnePassword.SshKey> {
  try {
    const key = readOpenSshKey(source.privateKey);
    const fields = key.privateFields;
    const algorithm = fields.readText();
    let der: Bytes;
    let keyType: OnePassword.SshKey["metadata"]["keyType"];
    switch (algorithm) {
      case "ssh-ed25519":
        der = encodeEd25519(fields);
        keyType = "ed25519";
        break;
      case "ssh-rsa":
        der = encodeRsa(fields);
        keyType = "rsa";
        break;
      default:
        throw new Error("Unsupported key algorithm");
    }
    fields.readString(); // Comment.
    fields.readPadding();

    const base64 = der
      .toBase64()
      .match(/.{1,64}/g)!
      .join("\n");
    const privateKey = `-----BEGIN PRIVATE KEY-----\n${base64}\n-----END PRIVATE KEY-----\n`;
    const publicKey = `${algorithm} ${encodeBase64(key.publicFields)}`;
    const originalPublicKey = source.publicKey?.trim();
    const fullPublicKey = originalPublicKey?.startsWith(publicKey + " ")
      ? originalPublicKey
      : publicKey;
    const fingerprint =
      source.fingerprint ||
      `SHA256:${encodeBase64(new Uint8Array(await crypto.subtle.digest("SHA-256", key.publicFields))).replace(/=+$/, "")}`;

    return { metadata: { fingerprint, keyType, privateKey, publicKey: fullPublicKey }, privateKey };
  } catch {
    throw new Error(
      "SSH キーを変換できませんでした。暗号化されていない Ed25519 または RSA 鍵が必要です。",
    );
  }
}

class OpenSshReader {
  readonly #bytes: Bytes;
  #offset = 0;

  constructor(bytes: Bytes) {
    this.#bytes = bytes;
  }

  readBytes(length: number): Bytes {
    const start = this.#offset;
    const end = start + length;
    if (end > this.#bytes.length) {
      throw new Error("Truncated OpenSSH key");
    }
    this.#offset = end;
    return this.#bytes.slice(start, end);
  }

  readPadding() {
    const padding = this.readBytes(this.#bytes.length - this.#offset);
    if (padding.length > 7 || padding.some((byte, index) => byte !== index + 1)) {
      throw new Error("Invalid OpenSSH padding");
    }
  }

  readString(): Bytes {
    return this.readBytes(this.readUint32());
  }

  readText(): string {
    return new TextDecoder().decode(this.readString());
  }

  readUint32(): number {
    return new DataView(this.readBytes(4).buffer).getUint32(0);
  }
}

function encodeBase64(bytes: Bytes): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function encodeDer(tag: number, ...parts: Bytes[]): Bytes {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const encodedLength = length < 0x80 ? [length] : [...unsignedBytes(BigInt(length))];
  const lengthPrefix = length < 0x80 ? [] : [0x80 | encodedLength.length];
  const result = new Uint8Array(1 + lengthPrefix.length + encodedLength.length + length);
  result.set([tag, ...lengthPrefix, ...encodedLength]);

  let offset = result.length - length;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function encodeEd25519(fields: OpenSshReader): Bytes {
  const publicKey = fields.readString();
  const privateKey = fields.readString();
  if (
    publicKey.length !== 32 ||
    privateKey.length !== 64 ||
    !publicKey.every((byte, index) => privateKey[index + 32] === byte)
  ) {
    throw new Error("Invalid Ed25519 key");
  }
  // RFC 8410 OneAsymmetricKey, with the public key as an implicitly tagged BIT STRING.
  return encodeDer(
    0x30,
    Uint8Array.of(0x02, 0x01, 0x01),
    Uint8Array.of(0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70),
    encodeDer(0x04, encodeDer(0x04, privateKey.subarray(0, 32))),
    encodeDer(0x81, Uint8Array.of(0), publicKey),
  );
}

function encodeRsa(fields: OpenSshReader): Bytes {
  const modulus = fields.readString();
  const publicExponent = fields.readString();
  const privateExponent = fields.readString();
  const coefficient = fields.readString();
  const prime1 = fields.readString();
  const prime2 = fields.readString();
  const exponent = readPositiveInteger(privateExponent);
  const exponent1 = unsignedBytes(exponent % (readPositiveInteger(prime1) - 1n));
  const exponent2 = unsignedBytes(exponent % (readPositiveInteger(prime2) - 1n));
  // The OpenSSH mpints already use the same signed, big-endian form as DER INTEGERs.
  const key = encodeDer(
    0x30,
    ...[
      Uint8Array.of(0),
      modulus,
      publicExponent,
      privateExponent,
      prime1,
      prime2,
      signedPositive(exponent1),
      signedPositive(exponent2),
      coefficient,
    ].map((part) => encodeDer(0x02, part)),
  );

  return encodeDer(
    0x30,
    Uint8Array.of(0x02, 0x01, 0x00),
    Uint8Array.of(
      0x30,
      0x0d,
      0x06,
      0x09,
      0x2a,
      0x86,
      0x48,
      0x86,
      0xf7,
      0x0d,
      0x01,
      0x01,
      0x01,
      0x05,
      0x00,
    ),
    encodeDer(0x04, key),
  );
}

function readOpenSshKey(pem: string) {
  const encoded =
    /^-----BEGIN OPENSSH PRIVATE KEY-----\s+([\s\S]+?)\s+-----END OPENSSH PRIVATE KEY-----$/.exec(
      pem.trim(),
    )?.[1];
  if (!encoded) {
    throw new Error("Invalid OpenSSH PEM");
  }
  const reader = new OpenSshReader(
    Uint8Array.from(atob(encoded), (character) => character.charCodeAt(0)),
  );
  if (
    new TextDecoder().decode(reader.readBytes(15)) !== "openssh-key-v1\0" ||
    reader.readText() !== "none" ||
    reader.readText() !== "none" ||
    reader.readString().length !== 0 ||
    reader.readUint32() !== 1
  ) {
    throw new Error("Unsupported OpenSSH key format");
  }
  const publicFields = reader.readString();
  const privateFields = new OpenSshReader(reader.readString());
  const check = privateFields.readUint32();
  if (check !== privateFields.readUint32()) {
    throw new Error("OpenSSH check integers do not match");
  }
  return { privateFields, publicFields };
}

function readPositiveInteger(bytes: Bytes): bigint {
  if (!bytes.length || bytes[0]! >= 128) {
    throw new Error("Invalid OpenSSH mpint");
  }
  let value = 0n;
  for (const byte of bytes) {
    value = (value << 8n) | BigInt(byte);
  }
  return value;
}

function signedPositive(bytes: Bytes): Bytes {
  return bytes[0]! >= 128 ? Uint8Array.of(0, ...bytes) : bytes;
}

function unsignedBytes(value: bigint): Bytes {
  const hex = value.toString(16);
  const evenHex = hex.length % 2 ? `0${hex}` : hex;
  return Uint8Array.from(evenHex.match(/../g)!, (byte) => Number.parseInt(byte, 16));
}
