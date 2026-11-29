import * as v from "valibot";
import { FieldSchema } from "./field";

export type Section = v.InferOutput<ReturnType<typeof SectionSchema>>;

export function SectionSchema() {
  return v.object({
    fields: v.array(FieldSchema()),
    hideAddAnotherField: v.exactOptional(v.boolean()),
    name: v.exactOptional(v.string()),
    title: v.string(),
  });
}
