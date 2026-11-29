import * as v from "valibot";

export function UriSchema() {
  return v.object({
    match: v.nullish(v.picklist([0, 1, 2, 3, 4, 5])),
    uri: v.nullish(v.string()),
  });
}
