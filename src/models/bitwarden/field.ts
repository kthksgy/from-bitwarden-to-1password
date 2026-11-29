import * as v from "valibot";

export function FieldSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    linkedId: v.nullish(v.number()),
    name: textSchema,
    type: v.picklist([0, 1, 2, 3]),
    value: textSchema,
  });
}
