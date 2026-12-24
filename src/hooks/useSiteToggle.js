// Static boolean reader. Slot stores "on" / "off" as text.

import { CMS_TEXT } from "../data/cmsExport";

export function useSiteToggle(slotKey, defaultVisible = true) {
  const raw = CMS_TEXT[slotKey];
  if (typeof raw !== "string" || raw === "") return defaultVisible;
  const n = raw.trim().toLowerCase();
  if (n === "off" || n === "false" || n === "hide" || n === "0") return false;
  return true;
}
