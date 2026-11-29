import * as v from "valibot";

export type ExportAttributes = v.InferOutput<ReturnType<typeof ExportAttributesSchema>>;

export function ExportAttributesSchema() {
  return v.object({
    description: v.literal("1Password Unencrypted Export"),
    // 1Password 8 のバージョン 3 の実ファイルでは、仕様ページの createdAt に相当するキーが timestamp。
    timestamp: v.pipe(v.number(), v.integer()),
    version: v.literal(3),
  });
}
