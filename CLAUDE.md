# CLAUDE.md — How content works now

The site has **no database and no admin panel.** Every string, every list,
every colour, every logo URL that was previously editable from `/admin`
now lives in files inside `src/`. Changes come through code in Claude
Code, not through a web UI.

---

## 1. Where things live

| What | File |
|---|---|
| Baked snapshot of the old Firestore (hero text, portfolio, team, services, settings, testimonials, nav, section order, SEO, chat quick replies, newsletter copy, etc.) | `src/data/cmsExport.js` — **auto-generated, do not hand-edit** |
| Bundled fallback content shipped with the repo | `src/data/*.js` (serviceCategories, caseStudies, portfolioItems, testimonials, siteConfig, teamRoles, techStack, insights, faqItems, pricingPlans, etc.) |
| Bundled images / video that components fall back to when no Cloudinary URL exists | `src/assets/` + `src/lib/staticAssetManifest.js` |

Everything the components ship reads one of those three sources, through
these hooks:

- `useSiteContent(slot, fallback)` — text and colour slots
- `useSiteList(slot, fallback=[])` — JSON list slots (only `visible !== false` items)
- `useSiteAsset(slot, fallback)` — image / video URLs
- `useSiteToggle(slot, defaultVisible=true)` — on/off switches
- `useSiteSettings(defaultConfig)` — merged siteConfig
- `useCollection(key, defaults)` — the old legacy collections (testimonials, serviceCategories, etc.)
- `useSectionOrder(defaultOrder)` — homepage order

All five live in `src/hooks/`. They are pure functions over
`src/data/cmsExport.js`; nothing touches the network.

---

## 2. Updating content

**Any text, image URL or list change:** edit `src/data/cmsExport.js`
directly, OR edit the matching default file in `src/data/` if the slot
is empty in cmsExport. (A slot missing from `cmsExport` falls through to
the component default, which usually comes from `src/data/`.)

**A new image the site should ship:** drop it in `src/assets/` and
reference it in `src/data/cmsExport.js` through an `import`, the same
way the portfolio videos and showcase JPEGs already are.

**A new editing-showcase before/after pair:** replace the placeholder
images and flip `CMS_SETTINGS.sectionVisibility.editingShowcase` to
`true` in `src/data/cmsExport.js`.

**A new testimonial:** add it to `CMS_COLLECTIONS.testimonials` in
`src/data/cmsExport.js` (preferred) or to `src/data/testimonials.js`.

---

## 3. Regenerating from a fresh Firestore export

If the owner ever delivers a new JSON export from the old Firestore
project (`mineworld-production`) with `site_content` + `content`:

```bash
node scripts/build-cms-export.mjs /absolute/path/to/export.json
```

This rewrites `src/data/cmsExport.js`. The script applies these
owner-side overrides each run — they are not picked up from the export:

- `hero.subhead` → `"Websites, apps, reels and Meta ads, all from one team in Delhi."`
- `hero.eyebrow` → dropped (the UI element was removed)
- `contact.email` → `info@mineworldproduction.com`
- `sectionVisibility.editingShowcase` → `false`
- `sectionVisibility.resultsSection` → `false`
- `sectionVisibility.portfolio` → `false`
- `sectionVisibility.testimonials` → `false`
- Approved `userSubmissions` are merged into testimonials
- `/assets/<name>-<hash>.<ext>` URLs are rebound to `src/assets/<name>.<ext>`
- Base64 images are written to `src/assets/` and referenced there

Re-run `npm run build` after, inspect the diff, commit.

---

## 4. What is NOT here anymore

- **No** `/admin` route, admin login, Firestore, Cloudinary SDK, or
  `@dnd-kit`. The `firebase`, `cloudinary`, and `@dnd-kit/*` packages
  are no longer installed.
- **No** `cms-snapshot.json`, `FIRESTORE_RULES.md`, or `scripts/cms-audit.mjs`.
- **No** `/api/cloudinary-delete`. The only serverless function left is
  `api/chat.js` (the AI chat widget).
- **No** `+ Add your review` form. Reviews are now curated in code.

What still works unchanged: the contact modal (EmailJS + Google Sheet
webhook), the newsletter signup, the floating WhatsApp button, and the
AI chat widget (`api/chat.js`, OpenAI/Anthropic-style endpoint).

---

## 5. Branch hygiene

- `main` is production.
- Branches that still reference the old admin (`fix/homepage-cleanup`,
  `pr-hotfix-visibility-and-cms-snapshot`, `security/urgent-delete-api`,
  the `pr-portfolio-detail-visual-editor` family) predate this change
  and are kept only for history. Do not merge them after `remove-admin`
  lands — they would resurrect the admin panel.
