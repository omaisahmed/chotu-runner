import type { Action } from "./types";

const KEYS: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "jump",
  ArrowDown: "slide",
  KeyS: "slide",
  Escape: "pause",
  KeyP: "pause",
};

/** Buffers discrete actions from keyboard and touch swipes so none are lost between frames. */
class InputManager {
  private queue: Action[] = [];
  private attached = false;
  onPause: (() => void) | null = null;
  enabled = false;

  push(a: Action) {
    if (a === "pause") {
      this.onPause?.();
      return;
    }
    if (!this.enabled) return;
    if (this.queue.length < 4) this.queue.push(a);
  }
  drain(): Action[] {
    if (this.queue.length === 0) return this.queue;
    const q = this.queue;
    this.queue = [];
    return q;
  }
  clear() {
    this.queue = [];
  }

  attach(): () => void {
    if (this.attached) return () => {};
    this.attached = true;
    const down = (e: KeyboardEvent) => {
      const a = KEYS[e.code];
      if (!a) return;
      if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
      if (e.repeat) return;
      this.push(a);
    };
    window.addEventListener("keydown", down);
    return () => {
      window.removeEventListener("keydown", down);
      this.attached = false;
    };
  }
}
export const input = new InputManager();

/** Swipe recogniser: fires once per gesture as soon as the threshold is crossed. */
export function createSwipe(onAction: (a: Action) => void, threshold = 26) {
  let id = -1;
  let sx = 0;
  let sy = 0;
  let fired = false;
  return {
    down(e: { pointerId: number; clientX: number; clientY: number }) {
      id = e.pointerId;
      sx = e.clientX;
      sy = e.clientY;
      fired = false;
    },
    move(e: { pointerId: number; clientX: number; clientY: number }) {
      if (e.pointerId !== id || fired) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      fired = true;
      if (Math.abs(dx) > Math.abs(dy)) onAction(dx < 0 ? "left" : "right");
      else onAction(dy < 0 ? "jump" : "slide");
    },
    up(e: { pointerId: number }) {
      if (e.pointerId === id) id = -1;
    },
  };
}
