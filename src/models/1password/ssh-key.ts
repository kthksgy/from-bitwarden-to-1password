import * as v from "valibot";
import { SshKeyMetadataSchema } from "./ssh-key-metadata";

export type SshKey = v.InferOutput<ReturnType<typeof SshKeySchema>>;

export function SshKeySchema() {
  return v.object({
    metadata: SshKeyMetadataSchema(),
    privateKey: v.string(),
  });
}
