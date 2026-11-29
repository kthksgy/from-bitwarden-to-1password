import * as v from "valibot";

export function PasswordHistoryEntrySchema() {
  return v.object({
    time: v.pipe(v.number(), v.integer()),
    value: v.string(),
  });
}
