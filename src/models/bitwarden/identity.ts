import * as v from "valibot";

export type Identity = v.InferOutput<ReturnType<typeof IdentitySchema>>;

export function IdentitySchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    address1: textSchema,
    address2: textSchema,
    address3: textSchema,
    city: textSchema,
    company: textSchema,
    country: textSchema,
    email: textSchema,
    firstName: textSchema,
    lastName: textSchema,
    licenseNumber: textSchema,
    middleName: textSchema,
    passportNumber: textSchema,
    phone: textSchema,
    postalCode: textSchema,
    ssn: textSchema,
    state: textSchema,
    title: textSchema,
    username: textSchema,
  });
}
