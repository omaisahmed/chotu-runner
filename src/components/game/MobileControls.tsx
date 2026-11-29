"use client";

import { useMemo } from "react";
import { createSwipe, input } from "@/game/core/InputManager";

/** Full-screen swipe surface: left/right = lane, up = jump, down = slide. One action per gesture. */
export default function MobileControls() {
  const swipe = useMemo(() => createSwipe((a) => input.push(a)), []);
  return (
    <div
      className="absolute inset-0 z-10 touch-none"
      data-testid="swipe-layer"
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        swipe.down(e);
      }}
      onPointerMove={(e) => swipe.move(e)}
      onPointerUp={(e) => swipe.up(e)}
      onPointerCancel={(e) => swipe.up(e)}
    />
  );
}
