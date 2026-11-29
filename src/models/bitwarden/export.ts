import * as v from "valibot";
import { GroupSchema } from "./group";
import { BitwardenItemSchema } from "./item";

export function BitwardenExportSchema() {
  const groupSchema = GroupSchema();

  return v.object({
    collections: v.nullish(v.array(groupSchema), []),
    encrypted: v.optional(v.literal(false)),
    folders: v.nullish(v.array(groupSchema), []),
    items: v.array(BitwardenItemSchema()),
  });
}
