import * as v from "valibot";
import { BankAccountSchema } from "./bank-account";
import { CardSchema } from "./card";
import { DriversLicenseSchema } from "./drivers-license";
import { FieldSchema } from "./field";
import { IdentitySchema } from "./identity";
import { LoginSchema } from "./login";
import { PassportSchema } from "./passport";
import { PasswordHistoryEntrySchema } from "./password-history-entry";
import { SecureNoteSchema } from "./secure-note";
import { SshKeySchema } from "./ssh-key";

export type BitwardenItem = v.InferOutput<ReturnType<typeof BitwardenItemSchema>>;

export function BitwardenItemSchema() {
  const textSchema = v.nullish(v.string());
  const timestampSchema = v.pipe(v.string(), v.isoTimestamp());
  const commonEntries = {
    archivedDate: v.nullish(timestampSchema),
    attachments: v.nullish(v.array(v.object({})), []),
    collectionIds: v.nullish(v.array(v.string()), []),
    creationDate: v.nullish(timestampSchema),
    deletedDate: v.nullish(timestampSchema),
    favorite: v.optional(v.boolean(), false),
    fields: v.nullish(v.array(FieldSchema()), []),
    folderId: textSchema,
    name: v.string(),
    notes: textSchema,
    passwordHistory: v.nullish(v.array(PasswordHistoryEntrySchema()), []),
    reprompt: v.optional(v.picklist([0, 1]), 0),
    revisionDate: v.nullish(timestampSchema),
  };

  return v.variant("type", [
    v.object({ ...commonEntries, login: LoginSchema(), type: v.literal(1) }),
    v.object({ ...commonEntries, secureNote: v.optional(SecureNoteSchema()), type: v.literal(2) }),
    v.object({ ...commonEntries, card: CardSchema(), type: v.literal(3) }),
    v.object({ ...commonEntries, identity: IdentitySchema(), type: v.literal(4) }),
    v.object({ ...commonEntries, sshKey: SshKeySchema(), type: v.literal(5) }),
    v.object({ ...commonEntries, bankAccount: BankAccountSchema(), type: v.literal(6) }),
    v.object({ ...commonEntries, driversLicense: DriversLicenseSchema(), type: v.literal(7) }),
    v.object({ ...commonEntries, passport: PassportSchema(), type: v.literal(8) }),
  ]);
}
