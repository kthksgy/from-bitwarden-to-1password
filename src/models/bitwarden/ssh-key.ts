import * as v from "valibot";

export type SshKey = v.InferOutput<ReturnType<typeof SshKeySchema>>;

export function SshKeySchema() {
  const textSchema = v.nullish(v.string());

  return v.object({ fingerprint: textSchema, privateKey: v.string(), publicKey: textSchema });
}
