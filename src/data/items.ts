export type ItemCategory = "outfit" | "hat" | "backpack" | "shoes" | "hair";

export interface ShopItem {
  id: string;
  category: ItemCategory;
  name: string;
  price: number;
  desc: string;
  swatch: string;
}

export type Selection = Record<ItemCategory, string>;

export const ITEMS: ShopItem[] = [
  { id: "outfit_original", category: "outfit", name: "Little Navy", price: 0, desc: "Floral navy top with pearl buttons and ruffled bloomers", swatch: "#1e2a4a" },
  { id: "outfit_hoodie", category: "outfit", name: "Cozy Hoodie", price: 200, desc: "A soft sunshine hoodie", swatch: "#ffcf3f" },
  { id: "outfit_pakistani", category: "outfit", name: "Shalwar Kameez", price: 300, desc: "Emerald kameez with golden trim and a dupatta", swatch: "#1f8a5b" },
  { id: "outfit_racing", category: "outfit", name: "Racing Star", price: 400, desc: "Fast red racing suit with goggles", swatch: "#e63946" },
  { id: "outfit_winter", category: "outfit", name: "Snow Puff", price: 500, desc: "Puffy winter jacket, scarf and a bobble beanie", swatch: "#4dabff" },
  { id: "outfit_animal", category: "outfit", name: "Panda Onesie", price: 600, desc: "A cuddly panda costume", swatch: "#f5f5f5" },
  { id: "outfit_superhero", category: "outfit", name: "Super Baby", price: 800, desc: "Cape, star emblem and super boots", swatch: "#d62828" },

  { id: "hat_none", category: "hat", name: "No hat", price: 0, desc: "Show off the hair", swatch: "#cccccc" },
  { id: "hat_cap", category: "hat", name: "Sporty Cap", price: 100, desc: "A red baseball cap", swatch: "#e63946" },
  { id: "hat_bunny", category: "hat", name: "Bunny Ears", price: 150, desc: "Floppy pink-and-white ears", swatch: "#ffb3c6" },
  { id: "hat_crown", category: "hat", name: "Royal Crown", price: 400, desc: "For the little princess", swatch: "#ffd23a" },

  { id: "pack_none", category: "backpack", name: "No backpack", price: 0, desc: "Travel light", swatch: "#cccccc" },
  { id: "pack_blue", category: "backpack", name: "Blue Pack", price: 150, desc: "A tiny school backpack", swatch: "#3a86ff" },
  { id: "pack_star", category: "backpack", name: "Star Pack", price: 250, desc: "Sparkly yellow star bag", swatch: "#ffd23a" },
  { id: "pack_wings", category: "backpack", name: "Angel Wings", price: 400, desc: "Fluffy white wings", swatch: "#ffffff" },

  { id: "shoes_white", category: "shoes", name: "White Sneakers", price: 0, desc: "Classic running shoes", swatch: "#ffffff" },
  { id: "shoes_red", category: "shoes", name: "Red Runners", price: 80, desc: "Speedy red shoes", swatch: "#e63946" },
  { id: "shoes_blue", category: "shoes", name: "Sky Kicks", price: 100, desc: "Light blue shoes", swatch: "#6ec6ff" },
  { id: "shoes_gold", category: "shoes", name: "Golden Boots", price: 250, desc: "Shiny gold shoes", swatch: "#ffcf3f" },

  { id: "hair_swoop", category: "hair", name: "Side Swoop", price: 0, desc: "Soft swept hair", swatch: "#2a1c14" },
  { id: "hair_pigtails", category: "hair", name: "Pigtails", price: 120, desc: "Two bouncy pigtails", swatch: "#2a1c14" },
  { id: "hair_topknot", category: "hair", name: "Top Knot", price: 120, desc: "A cute little bun", swatch: "#2a1c14" },
];

export const ITEM_BY_ID: Record<string, ShopItem> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const DEFAULT_SELECTION: Selection = {
  outfit: "outfit_original",
  hat: "hat_none",
  backpack: "pack_none",
  shoes: "shoes_white",
  hair: "hair_swoop",
};
export const DEFAULT_UNLOCKED = Object.values(DEFAULT_SELECTION);
export const itemsOf = (c: ItemCategory) => ITEMS.filter((i) => i.category === c);
