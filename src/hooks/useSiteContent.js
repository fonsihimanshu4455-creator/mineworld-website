// Static readers that keep the hook names components already import.
// The old Firestore + localStorage wiring is gone: every value now
// comes from src/data/cmsExport.js (baked from the Firestore export).
// See CLAUDE.md for how to regenerate.

import { CMS_TEXT, CMS_COLOR, CMS_ASSET } from "../data/cmsExport";
import { getStaticAsset } from "../lib/staticAssetManifest";

export function useSiteContent(slotKey, fallback) {
  if (Object.prototype.hasOwnProperty.call(CMS_TEXT, slotKey)) {
    const v = CMS_TEXT[slotKey];
    return v === "" || v == null ? fallback : v;
  }
  if (Object.prototype.hasOwnProperty.call(CMS_COLOR, slotKey)) {
    return CMS_COLOR[slotKey] ?? fallback;
  }
  return fallback;
}

export function useSiteAsset(slotKey, fallback) {
  const live = CMS_ASSET[slotKey];
  if (live && live.url) {
    return {
      publicId: live.publicId || null,
      url: live.url,
      type: live.type || null,
      isStatic: false,
    };
  }
  const bundled = getStaticAsset(slotKey);
  if (bundled) {
    return {
      publicId: null,
      url: bundled.url,
      type: bundled.type,
      isStatic: true,
      originalSource: bundled.originalSource,
    };
  }
  return fallback;
}
