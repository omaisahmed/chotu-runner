"use client";

import { useState } from "react";
import { Home, Play, RotateCcw, Volume2 } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { useGameStore } from "@/store/gameStore";
import { SettingsBody } from "./SettingsPanel";

export default function PauseMenu({ onQuit }: { onQuit: () => void }) {
  const setScreen = useGameStore((s) => s.setScreen);
  const startRun = useGameStore((s) => s.startRun);
  const [sound, setSound] = useState(false);
  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid place-items-center bg-black/45 p-3 backdrop-blur-[2px]" data-testid="pause-menu">
      <div className="br-panel br-pop br-scroll max-h-full w-full max-w-sm p-4 short:p-3">
        <h2 className="br-title mb-3 text-center text-4xl text-br-pink short:mb-1 short:text-3xl">Paused</h2>
        {sound ? (
          <>
            <SettingsBody />
            <GameButton variant="white" className="mt-2 w-full" onClick={() => setSound(false)}>
              Back
            </GameButton>
          </>
        ) : (
          <div className="flex flex-col gap-2.5 short:gap-1.5">
            <GameButton variant="play" size="md" icon={<Play size={20} fill="currentColor" />} onClick={() => setScreen("playing")} data-testid="resume">
              Resume
            </GameButton>
            <GameButton variant="blue" icon={<RotateCcw size={20} />} onClick={() => startRun()} data-testid="restart">
              Restart
            </GameButton>
            <GameButton variant="green" icon={<Volume2 size={20} />} onClick={() => setSound(true)} data-testid="sound-settings">
              Sound settings
            </GameButton>
            <GameButton variant="dark" icon={<Home size={20} />} onClick={onQuit} data-testid="main-menu">
              Main menu
            </GameButton>
          </div>
        )}
      </div>
    </div>
  );
}
