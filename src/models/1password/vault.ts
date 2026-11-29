import * as v from "valibot";
import { ItemSchema } from "./item";
import { VaultAttributesSchema } from "./vault-attributes";

export function VaultSchema() {
  return v.object({
    attrs: VaultAttributesSchema(),
    items: v.array(ItemSchema()),
  });
}
