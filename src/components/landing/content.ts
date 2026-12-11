/* ------------------------------------------------------------------ */
/* Static page copy. Products, prices and stock live in Supabase      */
/* (managed in /admin); everything here is editorial content, plus    */
/* what's printed on each pack, keyed by product slug.                */
/* ------------------------------------------------------------------ */

/** The starter box promoted across the site (hero, sticky bar, empty jhola) */
export const TRIO_SLUG = "try-all-3";
/** The product behind the "42g. Next question." section */
export const PROTEIN_SLUG = "edamame-beans-masala";
/** The pack the "Flip us." back-of-pack section opens on */
export const LABEL_SLUG = "jowar-puffs-desi-poppers";

/** Offer bar; the free-delivery line is added from the shipping settings */
export const ANNOUNCEMENTS = ["No maida. No palm oil.", "Ships in 24 hours"];

/** Running bands between sections, straight off the packs */
export const PROMISES_BACK = ["42g protein in Edamame*", "12g fibre in Jowar*", "Roasted, not fried", "Popped jowar", "Real spinach", "0g added sugar"];
export const PROMISES_FRONT = ["Made in small batches", "No maida", "No palm oil", "Grip it", "Zip it", "Dramatically"];

/** Hero stat row */
export const HERO_FACTS: { value: number; unit: string; label: string }[] = [
  { value: 42, unit: "g", label: "Protein · Edamame" },
  { value: 12, unit: "g", label: "Fibre · Jowar" },
  { value: 0, unit: "", label: "Maida" },
  { value: 0, unit: "", label: "Palm oil" },
];

/* ---------- What's printed on each pack ---------- */

export type NutrientKey = "energy" | "protein" | "fibre" | "fat" | "sugar" | "sodium";

export const NUTRIENTS: { key: NutrientKey; label: string; unit: string; decimals: number }[] = [
  { key: "energy", label: "Energy", unit: "kcal", decimals: 1 },
  { key: "protein", label: "Protein", unit: "g", decimals: 1 },
  { key: "fibre", label: "Dietary fibre", unit: "g", decimals: 1 },
  { key: "fat", label: "Total fat", unit: "g", decimals: 1 },
  { key: "sugar", label: "Added sugar", unit: "g", decimals: 0 },
  { key: "sodium", label: "Sodium", unit: "mg", decimals: 0 },
];

export interface PackInfo {
  /** Short name for buttons and chips */
  short: string;
  kicker: string;
  /** Sticker on the product card: the pack's headline claim */
  badge: string;
  claims: [string, string];
  /** The line on the back of the pack */
  pun: string;
  mascot: string;
  story: string;
  allergens: string;
  /** Nutrition per 100g and per 25g serve, from the pack's table */
  nutrition: Record<NutrientKey, [per100: number, perServe: number]>;
  /** Highlights shown next to a nutrient in the decoder */
  flags: Partial<Record<NutrientKey, string>>;
}

export const SERVING = "25g serve · 4 per pack";

export const PACKS: Record<string, PackInfo> = {
  "edamame-beans-masala": {
    short: "Edamame",
    kicker: "Roasted · plant protein",
    badge: "42g protein",
    claims: ["Roasted, not fried", "No added sugar"],
    pun: "Hey, where have you bean?",
    mascot: "/images/mascots/edamame.webp",
    story: "Dry-roasted with chaat masala, aamchur and a pinch of black salt. 42g protein per 100g.",
    allergens: "Contains soy. May contain traces of tree nuts.",
    nutrition: { energy: [431.2, 107.8], protein: [42, 10.5], fibre: [17.22, 4.31], fat: [15.3, 3.83], sugar: [0, 0], sodium: [728.6, 182.2] },
    flags: { protein: "High protein", fibre: "High fibre", sugar: "None added" },
  },
  "spinach-chips-leaf-on-fire": {
    short: "Spinach Chips",
    kicker: "Crispy · real spinach",
    badge: "Real spinach",
    claims: ["Made with real spinach", "No artificial colour"],
    pun: "Don't leaf me hanging!",
    mascot: "/images/mascots/spinach.webp",
    story: "Real palak puree with urad dal and sabudana, then a peri peri kick.",
    allergens: "Packed in a facility that handles wheat, soyabean, mustard, peanuts and tree nuts.",
    nutrition: { energy: [528, 132.1], protein: [9.32, 2.33], fibre: [8.22, 2.06], fat: [28.04, 7.01], sugar: [0, 0], sodium: [692, 173] },
    flags: { protein: "Source of protein", sugar: "None added" },
  },
  "jowar-puffs-desi-poppers": {
    short: "Jowar Puffs",
    kicker: "Popped millet · low fat",
    badge: "Low fat",
    claims: ["Puffed, not fried", "Low in fat"],
    pun: "Jowar you waiting for?",
    mascot: "/images/mascots/jowar.webp",
    story: "Popped jowar millet with tandoori spices. Just 0.8g fat per 100g.",
    allergens: "Packed in a facility that handles wheat, soyabean, mustard, peanuts and tree nuts.",
    nutrition: { energy: [337, 84.3], protein: [11.31, 2.83], fibre: [12.6, 3.15], fat: [0.8, 0.2], sugar: [0, 0], sodium: [452, 113] },
    flags: { fat: "Low fat", fibre: "High fibre", sugar: "None added" },
  },
};

/** Pack options share their flavour's slug plus a suffix: edamame-beans-masala-pack-of-3 → edamame-beans-masala */
export function flavourSlug(slug: string): string {
  return slug.replace(/-pack-of-\d+$/, "");
}

export function packFor(slug: string): PackInfo | undefined {
  return PACKS[slug] ?? PACKS[flavourSlug(slug)];
}

/** What's inside each combo, by flavour slug; build-your-own-box matches a mix to one of these */
export const COMBO_CONTENTS: Record<string, string[]> = {
  "edamame-jowar-combo": ["edamame-beans-masala", "jowar-puffs-desi-poppers"],
  "edamame-spinach-combo": ["edamame-beans-masala", "spinach-chips-leaf-on-fire"],
  "jowar-spinach-combo": ["jowar-puffs-desi-poppers", "spinach-chips-leaf-on-fire"],
  [TRIO_SLUG]: ["edamame-beans-masala", "spinach-chips-leaf-on-fire", "jowar-puffs-desi-poppers"],
};

/* ---------- Back of the pack comparison ---------- */

export const COMPARISON: { label: string; typical: string; ours: string }[] = [
  { label: "Oil", typical: "Often palm oil", ours: "Rice bran oil. No palm oil, ever." },
  { label: "Base", typical: "Maida and potato starch", ours: "Edamame, real palak with urad dal, jowar millet." },
  { label: "Added sugar", typical: "Hiding in the seasoning", ours: "0g in all three." },
  { label: "Label", typical: "Long, and in tiny print", ours: "Short, and printed big." },
];

/* ---------- Craving finder (by product slug) ---------- */

export const MOODS: { id: string; label: string; slug: string; why: string }[] = [
  { id: "gym", label: "Post-gym", slug: "edamame-beans-masala", why: "10.5g protein in a 25g handful. Gym bag, desk drawer, glovebox." },
  { id: "study", label: "Study night", slug: "jowar-puffs-desi-poppers", why: "84 kcal a serve and 0.2g fat, so you can keep going." },
  { id: "chai", label: "Chai time", slug: "spinach-chips-leaf-on-fire", why: "Peri peri crunch made with real palak and urad dal." },
  { id: "movie", label: "Movie night", slug: TRIO_SLUG, why: "One of each, so nobody fights over the bowl." },
  { id: "office", label: "Office desk", slug: "edamame-beans-masala", why: "Grip it, zip it, dramatically. It reseals for later." },
  { id: "tiffin", label: "Tiffin", slug: "jowar-puffs-desi-poppers", why: "Popped jowar millet: puffed, not fried, and low in fat." },
];

/* ---------- Reviews ---------- */
// Replace the placeholders with real quotes from verified orders. An empty list hides the section.

export const REVIEWS: { quote: string; name: string; slug: string; verified: boolean }[] = [
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "edamame-beans-masala", verified: false },
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "spinach-chips-leaf-on-fire", verified: false },
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "jowar-puffs-desi-poppers", verified: false },
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "edamame-beans-masala", verified: false },
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "spinach-chips-leaf-on-fire", verified: false },
  { quote: "[Add a real customer quote here.]", name: "[Name], [City]", slug: "jowar-puffs-desi-poppers", verified: false },
];

/** Average rating across verified reviews. Leave null until there are real reviews to average. */
export const RATING_SUMMARY: { average: number; count: number } | null = null;

export const INSTAGRAM = { handle: "@_therootstory", url: "https://www.instagram.com/_therootstory/" };

/* ---------- FAQ ---------- */

export const CONTACT = {
  email: "support@therootstory.in",
  whatsapp: "+91 95720 01425",
  whatsappLink: "https://wa.me/919572001425",
  address: "Marketed by The Root Story, Jaipur, Rajasthan",
  fssai: "FSSAI Lic. No. [number]",
};

export const FAQS: { q: string; a: string }[] = [
  { q: "Which snack has the most protein?", a: "Edamame Beans: 42g protein per 100g, which is 10.5g in a 25g serve. Jowar Puffs have 11.3g and Spinach Chips 9.3g per 100g." },
  { q: "Are they fried?", a: "Edamame Beans are roasted and Jowar Puffs are puffed, not fried. [Confirm how Spinach Chips are cooked.] None of them use palm oil or maida." },
  { q: "What about allergens?", a: "Edamame Beans contain soy and may contain traces of tree nuts. Spinach Chips and Jowar Puffs are packed in a facility that handles wheat, soyabean, mustard, peanuts and tree nuts." },
  { q: "How long do they stay fresh?", a: "Best before 6 months from manufacture. Store in a cool, dry place and reseal after opening. Or just finish it." },
  { q: "Can I buy just one pack?", a: "The smallest order is two packs. Pick a pack of 2, 3 or 4 of one flavour, a two-flavour combo or Try All 3, or mix your own box. Bigger packs work out cheaper per pack." },
  { q: "How fast do you deliver?", a: "Orders ship within 24 hours. Delivery inside Jaipur takes [X days]; the rest of India takes [X to Y days]." },
  { q: "How do I track my order?", a: "Open Track order in the footer and enter your order number and email, or see every order under Account → Orders." },
  { q: "What if my pack arrives damaged?", a: `Send your order ID and a photo to ${CONTACT.email} or WhatsApp ${CONTACT.whatsapp} within 24 hours of delivery, and we'll replace it.` },
];
