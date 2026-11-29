import * as v from "valibot";

export function GroupSchema() {
  return v.object({ id: v.string(), name: v.string() });
}
