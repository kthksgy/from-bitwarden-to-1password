import * as v from "valibot";

export function PassportSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    birthPlace: textSchema,
    dateOfBirth: textSchema,
    expirationDate: textSchema,
    givenName: textSchema,
    issueDate: textSchema,
    issuingAuthority: textSchema,
    issuingCountry: textSchema,
    nationalIdentificationNumber: textSchema,
    nationality: textSchema,
    passportNumber: textSchema,
    passportType: textSchema,
    sex: textSchema,
    surname: textSchema,
  });
}
