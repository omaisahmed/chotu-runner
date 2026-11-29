import { POWERUPS } from "@/data/powerups";
import type { PowerType } from "@/game/core/types";

export interface PowerStatus {
  type: PowerType;
  left: number;
  total: number;
}

/** Tracks which power-ups are active and for how long. Effects themselves are read by the GameManager. */
export class PowerUpManager {
  private left: Partial<Record<PowerType, number>> = {};
  private total: Partial<Record<PowerType, number>> = {};

  activate(type: PowerType) {
    const d = POWERUPS[type].duration;
    this.left[type] = d;
    this.total[type] = d;
  }
  has(type: PowerType) {
    return (this.left[type] ?? 0) > 0;
  }
  end(type: PowerType) {
    delete this.left[type];
  }
  /** returns power-ups that expired during this tick */
  update(dt: number): PowerType[] {
    const ended: PowerType[] = [];
    for (const k of Object.keys(this.left) as PowerType[]) {
      const v = (this.left[k] ?? 0) - dt;
      if (v <= 0) {
        delete this.left[k];
        ended.push(k);
      } else this.left[k] = v;
    }
    return ended;
  }
  status(): PowerStatus[] {
    return (Object.keys(this.left) as PowerType[]).map((type) => ({ type, left: this.left[type] ?? 0, total: this.total[type] ?? 1 }));
  }
  clear() {
    this.left = {};
    this.total = {};
  }
}
