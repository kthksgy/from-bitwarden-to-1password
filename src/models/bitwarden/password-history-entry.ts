import * as v from "valibot";

export function PasswordHistoryEntrySchema() {
  return v.object({
    lastUsedDate: v.pipe(v.string(), v.isoTimestamp()),
    password: v.string(),
  });
}
