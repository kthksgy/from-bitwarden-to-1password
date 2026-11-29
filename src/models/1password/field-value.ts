import * as v from "valibot";
import { AddressSchema } from "./address";
import { SshKeySchema } from "./ssh-key";

export type FieldValue = v.InferOutput<ReturnType<typeof FieldValueSchema>>;

export function FieldValueSchema() {
  return v.union([
    v.strictObject({ address: AddressSchema() }),
    v.strictObject({ concealed: v.string() }),
    v.strictObject({ creditCardNumber: v.string() }),
    v.strictObject({ creditCardType: v.string() }),
    v.strictObject({ date: v.pipe(v.number(), v.integer()) }),
    v.strictObject({ monthYear: v.pipe(v.number(), v.integer()) }),
    v.strictObject({ phone: v.string() }),
    v.strictObject({ sshKey: SshKeySchema() }),
    v.strictObject({ string: v.string() }),
    v.strictObject({ totp: v.string() }),
  ]);
}
