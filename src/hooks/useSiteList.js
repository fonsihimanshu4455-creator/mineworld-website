// Static JSON-slot reader. Keeps the same contract as before: returns
// the list of VISIBLE items, falling back to the caller's default when
// the slot is empty or absent.

import { CMS_JSON } from "../data/cmsExport";

export function useSiteList(slotKey, fallback = []) {
  const items = CMS_JSON[slotKey];
  if (!Array.isArray(items)) return fallback;
  const visible = items.filter((item) => item && item.visible !== false);
  return visible.length > 0 ? visible : fallback;
}
