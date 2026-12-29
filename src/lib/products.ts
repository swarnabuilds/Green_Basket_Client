export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  rating: number;
  reviews: number;
  emoji: string;
  tint: string;
  badge?: string;
  description: string;
  // Optional fields returned by the backend product API.
  slug?: string;
  image?: string | null;
  stock?: number;
  discountedPrice?: number | null;
  effectivePrice?: number;
  storeId?: string | null;
  storeName?: string;
};

export type Category = {
  name: string;
  emoji: string;
  tint: string;
  description: string;
  tagline: string;
  image: string;
};

export const categories: Category[] = [
  {
    name: "Fruits & Veggies",
    emoji: "🥬",
    tint: "from-lime-100 to-emerald-100",
    description: "Crisp, seasonal and picked at peak ripeness.",
    tagline: "Farm fresh",
    image:
      "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1400&q=80",
  },
  {
    name: "Dairy & Eggs",
    emoji: "🥛",
    tint: "from-sky-100 to-blue-100",
    description: "Creamy classics from pasture-raised farms.",
    tagline: "Creamery",
    image:
      "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=1000&q=80",
  },
  {
    name: "Bakery",
    emoji: "🥐",
    tint: "from-amber-100 to-orange-100",
    description: "Warm loaves and flaky pastries baked daily.",
    tagline: "Freshly baked",
    image:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1000&q=80",
  },
  {
    name: "Beverages",
    emoji: "☕",
    tint: "from-rose-100 to-pink-100",
    description: "Small-batch coffee, teas and cold-pressed juices.",
    tagline: "Small batch",
    image:
      "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=1000&q=80",
  },
  {
    name: "Pantry",
    emoji: "🍯",
    tint: "from-yellow-100 to-amber-100",
    description: "Honest staples that make every meal shine.",
    tagline: "Everyday staples",
    image:
      "https://images.unsplash.com/photo-1587049352851-8d4e89133924?auto=format&fit=crop&w=1000&q=80",
  },
  {
    name: "Meat & Seafood",
    emoji: "🐟",
    tint: "from-teal-100 to-cyan-100",
    description: "Responsibly sourced cuts, fresh to your door.",
    tagline: "Ocean & farm",
    image:
      "https://images.unsplash.com/photo-1603048297172-c92544798d5a?auto=format&fit=crop&w=1400&q=80",
  },
];

export const products: Product[] = [
  {
    id: "hass-avocados",
    name: "Hass Avocados",
    category: "Fruits & Veggies",
    price: 4.8,
    unit: "3 pcs",
    rating: 4.9,
    reviews: 214,
    emoji: "🥑",
    tint: "from-lime-100 via-emerald-50 to-teal-100",
    badge: "Organic",
    description: "Buttery, ripe and ready for toast or guacamole.",
  },
  {
    id: "organic-broccoli",
    name: "Organic Broccoli",
    category: "Fruits & Veggies",
    price: 3.2,
    unit: "500 g",
    rating: 4.8,
    reviews: 168,
    emoji: "🥦",
    tint: "from-green-100 via-emerald-50 to-lime-100",
    badge: "Farm fresh",
    description: "Hand-harvested florets with a sweet, crisp bite.",
  },
  {
    id: "strawberries",
    name: "Garden Strawberries",
    category: "Fruits & Veggies",
    price: 5.5,
    unit: "250 g",
    rating: 4.9,
    reviews: 302,
    emoji: "🍓",
    tint: "from-rose-100 via-pink-50 to-red-100",
    badge: "-15%",
    description: "Sun-ripened berries bursting with natural sweetness.",
  },
  {
    id: "heirloom-tomatoes",
    name: "Heirloom Tomatoes",
    category: "Fruits & Veggies",
    price: 3.9,
    unit: "500 g",
    rating: 4.7,
    reviews: 141,
    emoji: "🍅",
    tint: "from-red-100 via-orange-50 to-amber-100",
    badge: "Local",
    description: "Juicy, colorful tomatoes grown just outside the city.",
  },
  {
    id: "whole-milk",
    name: "Fresh Whole Milk",
    category: "Dairy & Eggs",
    price: 2.4,
    unit: "1 L",
    rating: 4.8,
    reviews: 189,
    emoji: "🥛",
    tint: "from-sky-100 via-blue-50 to-indigo-100",
    description: "Creamy, grass-fed milk bottled less than 24 hours ago.",
  },
  {
    id: "free-range-eggs",
    name: "Free-Range Eggs",
    category: "Dairy & Eggs",
    price: 4.6,
    unit: "12 pcs",
    rating: 4.9,
    reviews: 254,
    emoji: "🥚",
    tint: "from-amber-100 via-yellow-50 to-orange-100",
    badge: "Best seller",
    description: "Golden yolks from happy, pasture-raised hens.",
  },
  {
    id: "sourdough-loaf",
    name: "Sourdough Loaf",
    category: "Bakery",
    price: 5.2,
    unit: "650 g",
    rating: 4.9,
    reviews: 221,
    emoji: "🍞",
    tint: "from-orange-100 via-amber-50 to-yellow-100",
    badge: "Baked today",
    description: "Slow-fermented with a crackly crust and tangy crumb.",
  },
  {
    id: "butter-croissants",
    name: "Butter Croissants",
    category: "Bakery",
    price: 4.2,
    unit: "4 pcs",
    rating: 4.8,
    reviews: 176,
    emoji: "🥐",
    tint: "from-amber-100 via-yellow-50 to-orange-100",
    description: "Layered, flaky and made with real cultured butter.",
  },
  {
    id: "cold-brew-coffee",
    name: "Cold Brew Coffee",
    category: "Beverages",
    price: 6.8,
    unit: "750 ml",
    rating: 4.7,
    reviews: 132,
    emoji: "☕",
    tint: "from-stone-100 via-amber-50 to-rose-100",
    badge: "Small batch",
    description: "Smooth 18-hour steep with notes of cocoa and citrus.",
  },
  {
    id: "wildflower-honey",
    name: "Wildflower Honey",
    category: "Pantry",
    price: 8.9,
    unit: "350 g",
    rating: 4.9,
    reviews: 97,
    emoji: "🍯",
    tint: "from-yellow-100 via-amber-50 to-orange-100",
    badge: "Raw",
    description: "Unfiltered honey from nearby meadows and orchards.",
  },
  {
    id: "atlantic-salmon",
    name: "Atlantic Salmon",
    category: "Meat & Seafood",
    price: 12.5,
    unit: "400 g",
    rating: 4.8,
    reviews: 118,
    emoji: "🐟",
    tint: "from-teal-100 via-cyan-50 to-sky-100",
    description: "Line-caught fillets, trimmed and ready for the pan.",
  },
  {
    id: "grass-fed-beef",
    name: "Grass-Fed Beef",
    category: "Meat & Seafood",
    price: 11.9,
    unit: "500 g",
    rating: 4.7,
    reviews: 103,
    emoji: "🥩",
    tint: "from-rose-100 via-red-50 to-orange-100",
    badge: "Local",
    description: "Tender, grass-fed cuts from a family-run ranch.",
  },
];

export function getProduct(id: string) {
  return products.find((product) => product.id === id);
}
