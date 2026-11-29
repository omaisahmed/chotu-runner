import { BAND, BLEND } from "./config";
import type { ThemeId } from "@/game/core/types";

export interface ThemeDef {
  id: ThemeId;
  name: string;
  sky: string;
  fog: string;
  ground: string;
  road: string;
  curb: string;
  line: string;
  palette: string[];
}

export const THEMES: ThemeDef[] = [
  {
    id: "city",
    name: "Baby City",
    sky: "#7ed0ff",
    fog: "#c4e8ff",
    ground: "#b9c3cf",
    road: "#4b5160",
    curb: "#f4f0e6",
    line: "#ffffff",
    palette: ["#ff8fa3", "#ffd166", "#7bdff2", "#b8f2e6", "#cdb4db", "#ffafcc", "#a0e8af"],
  },
  {
    id: "toy",
    name: "Toy World",
    sky: "#ffc8ee",
    fog: "#ffe4f5",
    ground: "#8fe0ff",
    road: "#ffbe55",
    curb: "#ff6b6b",
    line: "#ffffff",
    palette: ["#ff595e", "#ffca3a", "#8ac926", "#1982c4", "#6a4c93", "#ff924c"],
  },
  {
    id: "candy",
    name: "Candy Land",
    sky: "#ffb7dd",
    fog: "#ffd9ee",
    ground: "#ffa8d2",
    road: "#ff7fbd",
    curb: "#ffffff",
    line: "#fff3b0",
    palette: ["#ff6fb5", "#b388ff", "#6ee7d5", "#ffd166", "#ff9770", "#9bf6ff"],
  },
  {
    id: "park",
    name: "Baby Park",
    sky: "#8fe3ff",
    fog: "#d9f7ff",
    ground: "#6fd36a",
    road: "#9a8468",
    curb: "#d9c7a5",
    line: "#f8f1dd",
    palette: ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff9ff3", "#ffa94d"],
  },
  {
    id: "karachi",
    name: "Karachi Adventure",
    sky: "#ffcf8f",
    fog: "#ffe5bf",
    ground: "#d1a96f",
    road: "#3f4048",
    curb: "#f1d9a8",
    line: "#fff1a8",
    palette: ["#e63946", "#2a9d8f", "#f4a261", "#1d7874", "#ffd23a", "#e76f51", "#3a86ff"],
  },
];

export const themeIndexAt = (dist: number) => ((Math.floor(Math.max(0, dist) / BAND) % THEMES.length) + THEMES.length) % THEMES.length;

/** index of the current theme and 0..1 blend towards the next one */
export function themeBlend(dist: number): { a: number; b: number; t: number } {
  const d = Math.max(0, dist);
  const i = Math.floor(d / BAND);
  const frac = d - i * BAND;
  const raw = Math.min(1, Math.max(0, (frac - (BAND - BLEND)) / BLEND));
  const t = raw * raw * (3 - 2 * raw);
  return { a: i % THEMES.length, b: (i + 1) % THEMES.length, t };
}
