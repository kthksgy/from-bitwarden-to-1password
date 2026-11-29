import * as v from "valibot";

export function SshKeyMetadataSchema() {
  return v.object({
    fingerprint: v.string(),
    keyType: v.picklist(["ed25519", "rsa"]),
    privateKey: v.string(),
    publicKey: v.string(),
  });
}
