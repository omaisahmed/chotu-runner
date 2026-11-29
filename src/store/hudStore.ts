import { create } from "zustand";
import type { PowerType } from "@/game/core/types";

export interface ActivePower {
  type: PowerType;
  left: number; // seconds
  total: number;
}

interface HudState {
  score: number;
  distance: number;
  coins: number;
  speed: number;
  powers: ActivePower[];
  banner: string;
  bannerId: number;
  theme: string;
  set: (p: Partial<HudState>) => void;
  showBanner: (t: string) => void;
}

export const useHudStore = create<HudState>((set) => ({
  score: 0,
  distance: 0,
  coins: 0,
  speed: 0,
  powers: [],
  banner: "",
  bannerId: 0,
  theme: "Baby City",
  set: (p) => set(p),
  showBanner: (banner) => set((s) => ({ banner, bannerId: s.bannerId + 1 })),
}));
