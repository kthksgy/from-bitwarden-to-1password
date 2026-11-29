import * as v from "valibot";
import { AccountSchema } from "./account";

export type ExportData = v.InferOutput<ReturnType<typeof ExportDataSchema>>;

export function ExportDataSchema() {
  return v.object({
    accounts: v.array(AccountSchema()),
  });
}
