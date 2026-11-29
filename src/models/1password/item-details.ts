import * as v from "valibot";
import { LoginFieldSchema } from "./login-field";
import { PasswordHistoryEntrySchema } from "./password-history-entry";
import { SectionSchema } from "./section";

export function ItemDetailsSchema() {
  return v.object({
    loginFields: v.array(LoginFieldSchema()),
    notesPlain: v.string(),
    passwordHistory: v.array(PasswordHistoryEntrySchema()),
    sections: v.array(SectionSchema()),
  });
}
