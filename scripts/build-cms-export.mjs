// One-off migration script: reads the Firestore export JSON and emits
// src/data/cmsExport.js — the single source of truth for every CMS slot
// the components still read through useSiteContent / useSiteList /
// useSiteAsset / useSiteSettings / useCollection.
//
// Rules applied here:
// - /assets/<name>-<hash>.<ext>  → import of src/assets/<name>.<ext>
// - data:image/...;base64,...   → saved as a real file beforehand and
//   referenced like /assets URLs. Only one such image existed in the
//   export: service-graphic-design-cover.jpg (already decoded).
// - Cloudinary and i.ibb.co URLs are kept verbatim.
// - Overrides from the owner (applied at bake time, no edits later):
//     * sectionVisibility.editingShowcase = false
//     * sectionVisibility.resultsSection  = false
//     * contact.email                     = info@mineworldproduction.com
//     * hero.subhead                      = owner-written line
//     * hero.eyebrow                      = DROPPED (element removed)
//     * stores stay empty                 = badges hidden
//
// Run: node scripts/build-cms-export.mjs

import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");

const SOURCE = path.join(
  root,
  "..",
  "..",
  "root",
  ".claude",
  "uploads",
  "d92cbddc-9d6f-566d-82fa-09013b2dbe8b",
  "3f4ccf86-mineworld-live-content.json"
);
// The script is normally run with the path passed in; fall back to the
// uploads path above if no arg is given.
const sourcePath = process.argv[2] || SOURCE;
const outPath = path.join(root, "src", "data", "cmsExport.js");

const raw = JSON.parse(fs.readFileSync(sourcePath, "utf8"));

// Map every known /assets/<name>-<hash>.<ext> URL in the export to the
// bundled asset the site currently ships. Extend here if new assets are
// added to src/assets.
const ASSETS_MAP = {
  "/assets/portfolio-1-ZUXBWhkO.mp4": "portfolio-1.mp4",
  "/assets/portfolio-2-DNl9zApN.mp4": "portfolio-2.mp4",
  "/assets/portfolio-3-r4DKswLN.mp4": "portfolio-3.mp4",
  "/assets/portfolio-4-Bc6b5dQ8.mp4": "portfolio-4.mp4",
  "/assets/reels-showcase-CpxVr1GJ.jpg": "reels-showcase.jpg",
  "/assets/ads-showcase-Bw5-q177.jpg": "ads-showcase.jpg",
  "/assets/podcast-showcase-aE6M9ykp.jpg": "podcast-showcase.jpg",
};

// Any string value that looks like a base64 blob for an image was
// decoded separately; we only need to swap the value for the real file.
const BASE64_SWAPS = [
  {
    match: (s) => typeof s === "string" && s.startsWith("data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wCEAAQGBwcGBAcHBwcICAcJCwIMCwoKCw8ODQ0ODxIREBAREBIRExQUFBMRFxgaGhgXHh0dHR4iIiIiIiIiIiIi"),
    file: "service-graphic-design-cover.jpg",
  },
];

// Assets we need to `import` from src/assets. We collect them during
// walk, then emit named imports at the top of cmsExport.js.
const assetFilesUsed = new Set();
function assetIdent(file) {
  return (
    "asset_" +
    file.replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "")
  );
}

function remapString(s) {
  if (typeof s !== "string") return s;
  if (ASSETS_MAP[s]) {
    const file = ASSETS_MAP[s];
    assetFilesUsed.add(file);
    return { __assetImport: assetIdent(file) };
  }
  for (const swap of BASE64_SWAPS) {
    if (swap.match(s)) {
      assetFilesUsed.add(swap.file);
      return { __assetImport: assetIdent(swap.file) };
    }
  }
  return s;
}

function walk(node) {
  if (Array.isArray(node)) return node.map(walk);
  if (node && typeof node === "object") {
    const out = {};
    for (const [k, v] of Object.entries(node)) out[k] = walk(v);
    return out;
  }
  return remapString(node);
}

// --- Build maps ---

const CMS_TEXT = {};
const CMS_COLOR = {};
const CMS_JSON = {};
const CMS_ASSET = {};

for (const [slotKey, doc] of Object.entries(raw.site_content || {})) {
  if (slotKey === "hero.eyebrow") continue; // dropped element

  if (doc.slot_type === "text") {
    let v = doc.text_value;
    if (slotKey === "hero.subhead") {
      v =
        "Websites, apps, reels and Meta ads, all from one team in Delhi.";
    }
    CMS_TEXT[slotKey] = v ?? "";
  } else if (doc.slot_type === "color") {
    CMS_COLOR[slotKey] = doc.color_value ?? null;
  } else if (doc.slot_type === "json") {
    const items = doc.json_value?.items ?? doc.json_value ?? null;
    CMS_JSON[slotKey] = walk(items);
  } else if (doc.slot_type === "asset") {
    CMS_ASSET[slotKey] = {
      publicId: doc.cloudinary_id || null,
      url: doc.cloudinary_url || "",
      type: doc.asset_type || null,
    };
  }
}

// --- Collections (content.*) ---

const CMS_COLLECTIONS = {};
for (const [key, body] of Object.entries(raw.content || {})) {
  if (key === "settings") continue;
  if (key === "userSubmissions") continue; // handled below
  const items = body?.items ?? body ?? null;
  if (Array.isArray(items)) {
    CMS_COLLECTIONS[key] = walk(items);
  }
}

// Replace third-party branded covers (Impreza Consulting on meta-ads;
// a Loginov Designs / "Ignite World Design Day" poster on graphic-design)
// with stock Unsplash URLs already shipping elsewhere in the repo.
// Owner can hand us real covers later; see CLAUDE.md §2.
const COVER_REPLACEMENTS = {
  "meta-ads-lead-generation":
    "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80",
  "graphic-design":
    "https://images.unsplash.com/photo-1561070791-2526d30994b8?auto=format&fit=crop&w=1600&q=80",
};
if (Array.isArray(CMS_COLLECTIONS.serviceCategories)) {
  for (const s of CMS_COLLECTIONS.serviceCategories) {
    const url = COVER_REPLACEMENTS[s?.slug];
    if (url) {
      s.cover = { ...(s.cover || {}), type: "image", src: url, poster: url };
    }
  }
}

// Merge approved userSubmissions into testimonials, so the add-review
// form can be removed without losing the one approved entry (Prashant).
{
  const subs = raw.content?.userSubmissions?.items || [];
  const approved = subs
    .filter((s) => s?.status === "approved")
    .map((s) => ({
      id: s.id,
      type: "text",
      author: s.name,
      role: s.role || "",
      location: s.location || "",
      quote: s.quote,
      rating: s.rating,
      accent: "gold",
      industry: "",
    }));
  CMS_COLLECTIONS.testimonials = [
    ...(CMS_COLLECTIONS.testimonials || []),
    ...approved,
  ];
}

// --- Settings (owner overrides applied) ---

const settings = walk(raw.content?.settings || {});
settings.contact = {
  ...(settings.contact || {}),
  email: "info@mineworldproduction.com",
};
settings.sectionVisibility = {
  ...(settings.sectionVisibility || {}),
  editingShowcase: false,
  resultsSection: false,
  portfolio: false,
  testimonials: false,
};
// Stores stay empty — badges hide in TrustStrip.

// --- Emit ---

function stringify(value, indent = 2) {
  // Same as JSON.stringify but un-quotes { __assetImport: "foo" } into
  // the bare identifier `foo`, so Vite resolves the import at build time.
  return JSON.stringify(
    value,
    (_k, v) => (v && typeof v === "object" && "__assetImport" in v ? `__IMPORT:${v.__assetImport}__` : v),
    indent
  ).replace(/"__IMPORT:([a-zA-Z0-9_]+)__"/g, "$1");
}

const sortedAssets = [...assetFilesUsed].sort();
const importLines = sortedAssets
  .map((file) => `import ${assetIdent(file)} from "../assets/${file}";`)
  .join("\n");

const out = `// AUTO-GENERATED from the Firestore export (${new Date().toISOString().slice(0, 10)}).
// Do NOT edit by hand. Re-run \`node scripts/build-cms-export.mjs <export.json>\`
// if the owner delivers a fresh export. Everything site-visible lives
// here; see CLAUDE.md for the recipe.

${importLines}

export const CMS_TEXT = ${stringify(CMS_TEXT)};

export const CMS_COLOR = ${stringify(CMS_COLOR)};

export const CMS_JSON = ${stringify(CMS_JSON)};

export const CMS_ASSET = ${stringify(CMS_ASSET)};

export const CMS_SETTINGS = ${stringify(settings)};

export const CMS_COLLECTIONS = ${stringify(CMS_COLLECTIONS)};
`;

fs.writeFileSync(outPath, out);
console.log(
  `Wrote ${outPath} — ${Object.keys(CMS_TEXT).length} text, ${Object.keys(CMS_COLOR).length} color, ${Object.keys(CMS_JSON).length} json, ${Object.keys(CMS_ASSET).length} asset, ${Object.keys(CMS_COLLECTIONS).length} collections, ${sortedAssets.length} bundled assets referenced.`
);
