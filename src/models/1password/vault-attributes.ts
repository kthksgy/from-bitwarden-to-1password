import * as v from "valibot";

export function VaultAttributesSchema() {
  return v.object({
    avatar: v.string(),
    desc: v.string(),
    name: v.string(),
    type: v.string(),
    uuid: v.string(),
  });
}
