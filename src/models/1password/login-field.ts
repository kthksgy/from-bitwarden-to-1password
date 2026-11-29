import * as v from "valibot";

export type LoginField = v.InferOutput<ReturnType<typeof LoginFieldSchema>>;

export function LoginFieldSchema() {
  return v.object({
    designation: v.picklist(["password", "username"]),
    fieldType: v.picklist(["P", "T"]),
    id: v.string(),
    name: v.string(),
    value: v.string(),
  });
}
