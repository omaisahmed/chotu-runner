"use client";

import { Pause, Volume2, VolumeX } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import CoinCounter from "@/components/ui/CoinCounter";
import PowerUpIndicator from "@/components/ui/PowerUpIndicator";
import { useGameStore } from "@/store/gameStore";
import { useHudStore } from "@/store/hudStore";
import { useUiStore } from "@/store/uiStore";

const TIPS_TOUCH = ["Swipe left or right to change lane", "Swipe up to jump. Swipe up again in the air to double jump!", "Swipe down to slide under signs", "Grab milk bottles and toys for bonus coins"];
const TIPS_KEYS = ["← → or A D to change lane", "↑ W or Space to jump. Press again in the air to double jump!", "↓ or S to slide under signs", "Grab milk bottles and toys for bonus coins"];

export default function GameHUD() {
  const hud = useHudStore();
  const best = useGameStore((s) => s.bestScore);
  const sfx = useGameStore((s) => s.settings.sfx);
  const tips = useGameStore((s) => s.settings.tips);
  const update = useGameStore((s) => s.updateSettings);
  const setScreen = useGameStore((s) => s.setScreen);
  const touch = useUiStore((s) => s.touch);

  const tipList = touch ? TIPS_TOUCH : TIPS_KEYS;
  const tipIdx = Math.floor(hud.distance / 55);
  const showTip = tips && hud.distance < tipList.length * 55;

  return (
    <div className="pointer-events-none absolute inset-0 z-20 p-3 short:p-2" data-testid="hud">
      <div className="flex items-start justify-between gap-2">
        <div className="br-chip px-3 py-1.5 short:py-1">
          <div className="text-3xl leading-none tabular-nums text-white short:text-2xl" data-testid="hud-score">
            {hud.score.toLocaleString()}
          </div>
          <div className="mt-0.5 flex gap-3 text-xs text-white/85">
            <span data-testid="hud-distance">{hud.distance.toLocaleString()} m</span>
            <span>Best {Math.max(best, hud.score).toLocaleString()}</span>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5">
          <CoinCounter value={hud.coins} testId="hud-coins" />
          <GameButton variant="white" size="icon" aria-label={sfx ? "Mute" : "Unmute"} onClick={() => update({ sfx: !sfx, music: !sfx })}>
            {sfx ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </GameButton>
          <GameButton variant="white" size="icon" aria-label="Pause" data-testid="pause" onClick={() => setScreen("paused")}>
            <Pause size={20} />
          </GameButton>
        </div>
      </div>

      {hud.banner && (
        <div key={hud.bannerId} className="br-banner absolute left-0 right-0 top-[22%] flex justify-center short:top-[18%]">
          <div className="br-title text-3xl text-white sm:text-5xl short:text-2xl" data-testid="banner">
            {hud.banner}
          </div>
        </div>
      )}

      <div className="absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 short:bottom-1.5">
        {showTip && (
          <div className="br-chip px-4 py-1 text-center text-sm short:text-xs" data-testid="tip">
            {tipList[Math.min(tipIdx, tipList.length - 1)]}
          </div>
        )}
        <div className="flex gap-3">
          {hud.powers.map((p) => (
            <PowerUpIndicator key={p.type} type={p.type} left={p.left} total={p.total} />
          ))}
        </div>
      </div>
    </div>
  );
}
