import * as v from "valibot";

export type Url = v.InferOutput<ReturnType<typeof UrlSchema>>;

export function UrlSchema() {
  return v.object({
    label: v.string(),
    mode: v.literal("default"),
    url: v.string(),
  });
}
