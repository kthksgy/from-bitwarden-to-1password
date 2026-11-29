import * as v from "valibot";
import { AccountAttributesSchema } from "./account-attributes";
import { VaultSchema } from "./vault";

export function AccountSchema() {
  return v.object({
    attrs: AccountAttributesSchema(),
    vaults: v.array(VaultSchema()),
  });
}
