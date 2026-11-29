import * as v from "valibot";

export function DriversLicenseSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    dateOfBirth: textSchema,
    expirationDate: textSchema,
    firstName: textSchema,
    issueDate: textSchema,
    issuingAuthority: textSchema,
    issuingCountry: textSchema,
    issuingState: textSchema,
    lastName: textSchema,
    licenseClass: textSchema,
    licenseNumber: textSchema,
    middleName: textSchema,
  });
}
