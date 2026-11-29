import * as v from "valibot";
import { UriSchema } from "./uri";

export function LoginSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    fido2Credentials: v.nullish(v.array(v.object({})), []),
    password: textSchema,
    totp: textSchema,
    uri: textSchema,
    uris: v.nullish(v.array(UriSchema()), []),
    username: textSchema,
  });
}
