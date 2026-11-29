export type ThemeId = "city" | "toy" | "candy" | "park" | "karachi";
export type ObstacleKind =
  | "cone"
  | "barrier"
  | "construction"
  | "box"
  | "toyblock"
  | "overhead"
  | "car"
  | "bus"
  | "truck"
  | "tower"
  | "ball"
  | "gap"
  | "oncoming"
  | "patrol";
/** low = jump, overhead = slide, blocker = change lane, moving = timing, gap = jump */
export type ObstacleCat = "low" | "overhead" | "blocker" | "moving" | "gap";
export type PowerType = "magnet" | "sneakers" | "jetpack" | "shield" | "double" | "boost";
export type CollectKind = "coin" | "milk" | "toy" | "star" | "gift" | "power";
export type Action = "left" | "right" | "jump" | "slide" | "pause";
export type AnimMode =
  | "idle"
  | "run"
  | "jump"
  | "doubleJump"
  | "slide"
  | "fall"
  | "hit"
  | "celebrate"
  | "gameover"
  | "powerup";
export type QualityLevel = "low" | "medium" | "high";
export type QualitySetting = "auto" | QualityLevel;
export interface Settings {
  sfx: boolean;
  music: boolean;
  sfxVolume: number;
  musicVolume: number;
  quality: QualitySetting;
  fov: number;
  tips: boolean;
}
