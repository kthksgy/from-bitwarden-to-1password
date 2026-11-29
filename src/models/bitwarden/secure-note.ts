import * as v from "valibot";

export function SecureNoteSchema() {
  return v.object({ type: v.literal(0) });
}
