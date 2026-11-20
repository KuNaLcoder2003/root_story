/* ------------------------------------------------------------------ */
/* Static page copy. Products, prices and stock live in Supabase      */
/* (managed in /admin); everything here is editorial content.          */
/* ------------------------------------------------------------------ */

import type { Category, Tone } from "@/lib/types";

export const TAB_GROUPS: { label: string; tabs: { id: Category; label: string }[] }[] = [
  {
    label: "Peanut butter",
    tabs: [
      { id: "creamy", label: "Creamy" },
      { id: "crunchy", label: "Crunchy" },
      { id: "flavoured", label: "Flavoured" },
    ],
  },
  {
    label: "Snacks · ₹49",
    tabs: [
      { id: "edamame", label: "Edamame" },
      { id: "chips", label: "Veggie chips" },
    ],
  },
];

export const DRAFT_NOTE = "Draft recipe. Final list comes from the lab report.";

export const CRUNCH_BOX_SLUG = "first-crunch-box";

export const ANNOUNCEMENTS = ["Free delivery above ₹399", "First Crunch Box ₹199", "Ships from Jaipur in 24 hours"];

/** Running band between sections */
export const PROMISES = ["12g plant protein*", "No palm oil", "No maida", "Stone-ground in small batches", "Made in Jaipur", "₹49 a pack"];

/* ---------- Back of the pack comparison ---------- */

export const COMPARISON: { label: string; typical: string; ours: string }[] = [
  { label: "Oil", typical: "Often palm oil", ours: "No palm oil, ever" },
  { label: "Base", typical: "Potato, starch or maida", ours: "Whole edamame, real veg and roasted peanuts" },
  { label: "Flavour", typical: "Flavour enhancers and powders", ours: "Real spices and Sambhar salt" },
  { label: "Ingredient list", typical: "Long, and in small print", ours: "Short, printed big on the front" },
];

/* ---------- Made in Jaipur ---------- */

export const ORIGINS = [
  { title: "Salt from Sambhar", body: "India's largest inland salt lake, a short drive from our kitchen.", img: "/images/jaipur-sambhar-salt.svg" },
  { title: "Veg from Muhana Mandi", body: "Real beetroot, okra and palak, not powders from a sack.", img: "/images/jaipur-muhana-mandi.svg" },
  { title: "Packs in Sanganeri print", body: "Every flavour gets its own block-print pattern, inspired by Sanganer.", img: "/images/jaipur-sanganeri-print.svg" },
];

/* ---------- Shop by mood (by product slug) ---------- */

export const MOODS: { id: string; label: string; slug: string }[] = [
  { id: "study", label: "Study night", slug: "jaipuri-masala-edamame" },
  { id: "gym", label: "Post-gym", slug: "sambhar-salted-edamame" },
  { id: "chai", label: "Chai time", slug: "mandi-mix-chips" },
  { id: "tiffin", label: "Tiffin", slug: "palak-patta-chips" },
  { id: "breakfast", label: "Breakfast", slug: "classic-creamy" },
  { id: "gifting", label: "Gifting", slug: CRUNCH_BOX_SLUG },
];

/* ---------- Crunch Wall ---------- */
// Leave this list empty to hide the section until real, verified reviews come in.

export const REVIEWS: { quote: string; handle: string; product: string; img: string }[] = [
  { quote: "[Add a real customer quote here.]", handle: "@[handle]", product: "Masala Edamame", img: "/images/customer-placeholder.svg" },
  { quote: "[Add a real customer quote here.]", handle: "@[handle]", product: "Salted Edamame", img: "/images/customer-placeholder.svg" },
  { quote: "[Add a real customer quote here.]", handle: "@[handle]", product: "Vegetable Chips", img: "/images/customer-placeholder.svg" },
  { quote: "[Add a real customer quote here.]", handle: "@[handle]", product: "Spinach Chips", img: "/images/customer-placeholder.svg" },
];

export const INSTAGRAM = { handle: "@_therootstory", url: "https://www.instagram.com/_therootstory/" };

/* ---------- Snack school ---------- */

export const ARTICLES: { kicker: string; tone: Tone; title: string; body: string; img: string; href: string }[] = [
  { kicker: "Edamame 101", tone: "green", title: "What is edamame? (Edamame kya hai?)", body: "The green bean behind our protein snack, in plain Hindi and English.", img: "/images/article-placeholder.svg", href: "#learn" },
  { kicker: "Compare", tone: "mustard", title: "Edamame vs makhana: which has more protein?", body: "Two crunchy snacks, side by side, per pack and per rupee.", img: "/images/article-placeholder.svg", href: "#learn" },
  { kicker: "Label check", tone: "rose", title: "Are vegetable chips actually healthy?", body: "What to look for on the label: oil, base and how they're cooked.", img: "/images/article-placeholder.svg", href: "#learn" },
];

/* ---------- FAQ ---------- */

export const CONTACT = {
  email: "support@therootstory.in",
  whatsapp: "+91 95720 01425",
  whatsappLink: "https://wa.me/919572001425",
  address: "[Kitchen address], Jaipur, Rajasthan",
  fssai: "FSSAI Lic. No. [number]",
};

export const FAQS: { q: string; a: string }[] = [
  { q: "What is edamame?", a: "Young green soybeans, picked before they harden. We dry-roast them till they snap, so you get a crunchy snack that's high in plant protein." },
  { q: "Which snacks are Jain-friendly?", a: "Both edamame flavours and Palak Patta are made without onion or garlic. Mandi Mix Vegetable Chips use root vegetables, so they are not Jain-friendly." },
  { q: "Are the chips fried or baked?", a: "Palak Patta chips are baked. Mandi Mix chips are [vacuum-cooked / baked]. Both edamame flavours are dry-roasted. None use palm oil." },
  { q: "How fast do you deliver?", a: "Orders leave our Jaipur kitchen within 24 hours. Delivery inside Jaipur takes [X days]; the rest of India takes [X to Y days]. Free delivery above ₹399." },
  { q: "How do I track my order?", a: "Open Track order in the footer and enter your order number and email, or see every order under Account → Orders." },
  { q: "What if my pack arrives damaged?", a: `Send your order ID and a photo to ${CONTACT.email} or WhatsApp ${CONTACT.whatsapp} within 24 hours of delivery, and we'll replace it.` },
];
