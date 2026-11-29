import * as v from "valibot";
import { ItemDetailsSchema } from "./item-details";
import { ItemOverviewSchema } from "./item-overview";

export type Item = v.InferOutput<ReturnType<typeof ItemSchema>>;

export function ItemSchema() {
  const timestampSchema = v.pipe(v.number(), v.integer());

  return v.object({
    categoryUuid: v.string(),
    createdAt: timestampSchema,
    details: ItemDetailsSchema(),
    favIndex: v.pipe(v.number(), v.integer()),
    overview: ItemOverviewSchema(),
    state: v.picklist(["active", "archived"]),
    updatedAt: timestampSchema,
    uuid: v.string(),
  });
}
