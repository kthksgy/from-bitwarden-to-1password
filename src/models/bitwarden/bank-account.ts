import * as v from "valibot";

export function BankAccountSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    accountNumber: textSchema,
    accountType: textSchema,
    bankContactPhone: textSchema,
    bankName: textSchema,
    branchNumber: textSchema,
    iban: textSchema,
    nameOnAccount: textSchema,
    pin: textSchema,
    routingNumber: textSchema,
    swiftCode: textSchema,
  });
}
