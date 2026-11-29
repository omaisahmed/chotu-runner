export interface OutfitStyle {
  top: string;
  bottom: string;
  /** 0 = bare arms, 1 = short sleeves, 2 = long sleeves */
  sleeves: 0 | 1 | 2;
  /** 0 = bare legs, 1 = shorts/bloomers, 2 = long trousers */
  pants: 0 | 1 | 2;
  sleeve?: string;
  extras: string[];
}

export const OUTFIT_STYLES: Record<string, OutfitStyle> = {
  outfit_original: { top: "#1e2a4a", bottom: "#232d52", sleeves: 0, pants: 1, extras: ["peplum", "pearls", "ruffles"] },
  outfit_hoodie: { top: "#ffcf3f", bottom: "#3d6fb5", sleeves: 2, pants: 2, extras: ["hood", "pocket"] },
  outfit_pakistani: { top: "#1f8a5b", bottom: "#f4efe3", sleeves: 2, pants: 2, extras: ["kameez", "dupatta"] },
  outfit_racing: { top: "#e63946", bottom: "#e63946", sleeves: 2, pants: 2, extras: ["stripe", "goggles"] },
  outfit_winter: { top: "#4dabff", bottom: "#2f5d9e", sleeves: 2, pants: 2, extras: ["puffy", "scarf", "beanie"] },
  outfit_animal: { top: "#f6f6f6", bottom: "#222222", sleeves: 2, pants: 2, sleeve: "#222222", extras: ["pandaEars", "tail", "belly"] },
  outfit_superhero: { top: "#d62828", bottom: "#1d3fa8", sleeves: 2, pants: 2, sleeve: "#1d3fa8", extras: ["cape", "emblem", "headband"] },
};

export const SHOE_COLORS: Record<string, { main: string; accent: string; emissive?: string }> = {
  shoes_white: { main: "#ffffff", accent: "#ff8fab" },
  shoes_red: { main: "#e63946", accent: "#ffffff" },
  shoes_blue: { main: "#6ec6ff", accent: "#ffffff" },
  shoes_gold: { main: "#ffcf3f", accent: "#fff3b0", emissive: "#6b4a00" },
};

export const SKIN = "#e9b895";
export const SKIN_SHADE = "#e0a583";
export const HAIR = "#2a1c14";
