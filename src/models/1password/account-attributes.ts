import * as v from "valibot";

export function AccountAttributesSchema() {
  return v.object({
    accountName: v.string(),
    avatar: v.string(),
    domain: v.string(),
    email: v.string(),
    name: v.string(),
    uuid: v.string(),
  });
}
