import type { PowerType } from "@/game/core/types";

export interface PowerDef {
  id: PowerType;
  name: string;
  duration: number;
  color: string;
  desc: string;
}
export const POWERUPS: Record<PowerType, PowerDef> = {
  magnet: { id: "magnet", name: "Coin Magnet", duration: 10, color: "#ff4d6d", desc: "Pulls nearby coins to you" },
  sneakers: { id: "sneakers", name: "Super Sneakers", duration: 12, color: "#4dabff", desc: "Jump much higher" },
  jetpack: { id: "jetpack", name: "Jetpack", duration: 6, color: "#ff9f1c", desc: "Fly over everything, grab sky coins" },
  shield: { id: "shield", name: "Shield", duration: 15, color: "#5ef2c4", desc: "Absorbs one crash" },
  double: { id: "double", name: "Double Coins", duration: 12, color: "#ffd23a", desc: "Coins are worth twice as much" },
  boost: { id: "boost", name: "Speed Boost", duration: 6, color: "#b05cff", desc: "Zoom forward, unstoppable" },
};
export const POWER_ORDER: PowerType[] = ["magnet", "sneakers", "jetpack", "shield", "double", "boost"];
