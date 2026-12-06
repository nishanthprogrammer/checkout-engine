import type { CartItem } from "./types";

export const DEFAULT_CART_ITEMS: CartItem[] = [
  {
    id: "elec-earbuds",
    name: "boAt Nirvana ANC Earbuds",
    category: "ELECTRONICS",
    price: 1700,
    qty: 1,
  },
  {
    id: "groc-pantry",
    name: "Organic Staples & Olive Oil Pack",
    category: "GROCERY",
    price: 750,
    qty: 1,
  },
  {
    id: "snack-bars",
    name: "Whole Truth Protein Bars (Pack)",
    category: "SNACKS",
    price: 180,
    qty: 2,
  },
];

export const CATALOG_ITEMS: Omit<CartItem, "qty">[] = [
  {
    id: "elec-earbuds",
    name: "boAt Nirvana ANC Earbuds",
    category: "ELECTRONICS",
    price: 1700,
  },
  {
    id: "elec-powerbank",
    name: "Anker 20000mAh Power Bank",
    category: "ELECTRONICS",
    price: 1200,
  },
  {
    id: "groc-pantry",
    name: "Organic Staples & Olive Oil Pack",
    category: "GROCERY",
    price: 750,
  },
  {
    id: "groc-coffee",
    name: "Blue Tokai Artisanal Coffee 500g",
    category: "GROCERY",
    price: 550,
  },
  {
    id: "snack-bars",
    name: "Whole Truth Protein Bars (Pack)",
    category: "SNACKS",
    price: 180,
  },
  {
    id: "snack-makhana",
    name: "Roasted Peri-Peri Makhana Tub",
    category: "SNACKS",
    price: 150,
  },
  {
    id: "fash-tee",
    name: "Supima Cotton Oversized Tee",
    category: "FASHION",
    price: 699,
  },
  {
    id: "fash-sneakers",
    name: "Minimalist Canvas Sneakers",
    category: "FASHION",
    price: 1499,
  },
];
