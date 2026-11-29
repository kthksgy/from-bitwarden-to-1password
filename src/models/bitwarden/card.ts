import * as v from "valibot";

export type Card = v.InferOutput<ReturnType<typeof CardSchema>>;

export function CardSchema() {
  const textSchema = v.nullish(v.string());

  return v.object({
    brand: textSchema,
    cardholderName: textSchema,
    code: textSchema,
    expMonth: textSchema,
    expYear: textSchema,
    number: textSchema,
  });
}
