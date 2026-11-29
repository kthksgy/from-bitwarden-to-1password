import * as v from "valibot";
import { FieldValueSchema } from "./field-value";
import { InputTraitsSchema } from "./input-traits";

export type Field = v.InferOutput<ReturnType<typeof FieldSchema>>;

export function FieldSchema() {
  return v.object({
    dontGenerate: v.boolean(),
    guarded: v.boolean(),
    id: v.string(),
    inputTraits: InputTraitsSchema(),
    multiline: v.boolean(),
    title: v.string(),
    value: FieldValueSchema(),
  });
}
