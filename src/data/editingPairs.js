// Before/after editing pairs shown in the "Editing Showcase" slider.
// This is the bundled default. It's editable from the admin in two
// places:
//   • Legacy → Editing Before/After  (CollectionEditor, URL/drag-drop)
//   • CMS · Content → Editing Showcase (Cloudinary upload, live sync)
// EditingShowcase.jsx resolves in priority: CMS slot → legacy
// collection override → this bundled default.
//
// NOTE on `after`: the previous bundled `*-showcase1.jpg` files were
// three identical copies of a "Site under maintenance" placeholder, so
// every default pair showed that placeholder on the right. The `after`
// field is intentionally blank here — the Editing Showcase section
// hides any pair without a real `after`, and the whole section hides
// when no valid pair exists. Upload real after-edit images from
// /admin/cms/editing-showcase to bring the section back.

import reelsShowcase from "../assets/reels-showcase.jpg";
import podcastShowcase from "../assets/podcast-showcase.jpg";
import adsShowcase from "../assets/ads-showcase.jpg";

export const beforeAfterPairs = [
  {
    id: "reel",
    eyebrow: "Brand Reel",
    title: "Raw clip vs retention-first edit",
    description:
      "Same raw footage — rebuilt around first-frame attention, motion pacing, and a loop-ready finish that pushes re-watches.",
    before: reelsShowcase,
    after: "",
  },
  {
    id: "podcast",
    eyebrow: "Podcast Cutdown",
    title: "Long recording vs platform-ready clip",
    description:
      "From a 60-minute recording to a 40-second clip engineered for authority and shareability across Reels, Shorts, and LinkedIn.",
    before: podcastShowcase,
    after: "",
  },
  {
    id: "ads",
    eyebrow: "Meta Ad",
    title: "Generic creative vs conversion creative",
    description:
      "Product-heavy visual reshaped into an offer-led ad — stronger hook, clearer claim, visible outcome, explicit CTA.",
    before: adsShowcase,
    after: "",
  },
];
