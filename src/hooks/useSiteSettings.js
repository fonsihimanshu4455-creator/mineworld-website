// Static replacements for what used to live in src/admin/hooks.
// Shape is preserved so every component import is a one-line redirect
// and nothing else changes at the call sites.

import { CMS_SETTINGS, CMS_COLLECTIONS } from "../data/cmsExport";

export function useSiteSettings(defaultConfig) {
  const saved = CMS_SETTINGS || {};
  return {
    brand: { ...defaultConfig.brand, ...(saved.brand || {}) },
    contact: { ...defaultConfig.contact, ...(saved.contact || {}) },
    social: { ...defaultConfig.social, ...(saved.social || {}) },
    logo: {
      src: "",
      width: 40,
      scale: 1.7,
      position: "center",
      ...(saved.logo || {}),
    },
    stores: {
      appStore: "",
      playStore: "",
      ...(saved.stores || {}),
    },
    integrations: { ...(defaultConfig.integrations || {}) },
    sectionVisibility: {
      ...(defaultConfig.sectionVisibility || {}),
      ...(saved.sectionVisibility || {}),
    },
    sectionOrder: Array.isArray(saved.sectionOrder)
      ? saved.sectionOrder
      : defaultConfig.sectionOrder || [],
    navbar: { ...(defaultConfig.navbar || {}), ...(saved.navbar || {}) },
    seo: { ...(defaultConfig.seo || {}), ...(saved.seo || {}) },
    chat: { ...(defaultConfig.chat || {}), ...(saved.chat || {}) },
    newsletter: {
      ...(defaultConfig.newsletter || {}),
      ...(saved.newsletter || {}),
    },
  };
}

export function useCollection(key, defaults) {
  const override = CMS_COLLECTIONS[key];
  const list = Array.isArray(override) ? override : defaults;
  return list.filter((item) => !item?.__hidden);
}

export function useSectionOrder(defaultOrder) {
  const saved = CMS_SETTINGS?.sectionOrder;
  if (Array.isArray(saved) && saved.length) {
    const valid = saved.filter((k) => defaultOrder.includes(k));
    const missing = defaultOrder.filter((k) => !valid.includes(k));
    return [...valid, ...missing];
  }
  return defaultOrder;
}
