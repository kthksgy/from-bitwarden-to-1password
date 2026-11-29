import * as v from "valibot";
import { UrlSchema } from "./url";

export function ItemOverviewSchema() {
  return v.object({
    icons: v.null(),
    subtitle: v.string(),
    tags: v.array(v.string()),
    title: v.string(),
    url: v.string(),
    urls: v.array(UrlSchema()),
    watchtowerExclusions: v.null(),
  });
}
