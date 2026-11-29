import * as v from "valibot";

export function InputTraitsSchema() {
  return v.object({
    capitalization: v.string(),
    correction: v.string(),
    keyboard: v.string(),
  });
}
