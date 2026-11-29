import type { QualityLevel } from "@/game/core/types";

export const LANE_W = 2.6;
export const laneX = (lane: number) => lane * LANE_W;
export const ROAD_HALF = LANE_W * 1.5 + 0.55;

export const GRAVITY = 38;
export const JUMP_V = 13.2;
export const SNEAKER_JUMP_V = 17.2;
export const DOUBLE_JUMP_V = 11.5;
export const STAND_H = 1.05;
export const SLIDE_H = 0.5;
export const SLIDE_TIME = 0.75;
export const JUMP_BUFFER = 0.14;

export const START_SPEED = 12;
export const MAX_SPEED = 30;
export const SPAWN_AHEAD = 150;
export const DESPAWN_BEHIND = 30;
export const SEG_LEN = 20;
export const GRACE_DISTANCE = 90;

export const COIN_SPACING = 2.2;
export const MAX_COINS = 160;
export const MAX_SPECIALS = 14;

export const BAND = 1000; // metres per environment
export const BLEND = 160; // metres over which environments cross-fade

export function difficulty(dist: number) {
  return Math.min(1, dist / 3500);
}
export function speedAt(dist: number) {
  return START_SPEED + (MAX_SPEED - START_SPEED) * (1 - Math.exp(-dist / 2400));
}

export interface QualityPreset {
  dpr: number;
  antialias: boolean;
  props: number; // prop spacing multiplier (bigger = fewer props)
  particles: number;
}
export const QUALITY: Record<QualityLevel, QualityPreset> = {
  low: { dpr: 1, antialias: false, props: 1.7, particles: 80 },
  medium: { dpr: 1.5, antialias: true, props: 1.25, particles: 160 },
  high: { dpr: 2, antialias: true, props: 1, particles: 260 },
};

export const STORAGE_KEY = "chotu-runner-save-v1";
