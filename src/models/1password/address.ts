import * as v from "valibot";

export function AddressSchema() {
  return v.object({
    city: v.string(),
    country: v.string(),
    state: v.string(),
    street: v.string(),
    zip: v.string(),
  });
}
