"use client";

import { useState } from "react";
import { ArrowLeft, Coins } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import CoinCounter from "@/components/ui/CoinCounter";
import { MISSION_BY_ID } from "@/data/missions";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { DailyPanel } from "./DailyReward";

export default function MissionScreen() {
  const missions = useGameStore((s) => s.missions);
  const coins = useGameStore((s) => s.coins);
  const totals = useGameStore((s) => s.totals);
  const claim = useGameStore((s) => s.claimMission);
  const setScreen = useGameStore((s) => s.setScreen);
  const [flash, setFlash] = useState("");

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-gradient-to-b from-[#a5dcff]/95 to-[#e8f7ff]/95 p-3 sm:p-5 short:p-2" data-testid="missions">
      <div className="flex items-center justify-between">
        <GameButton variant="white" size="sm" icon={<ArrowLeft size={18} />} onClick={() => setScreen("menu")} data-testid="back">
          Back
        </GameButton>
        <h2 className="br-title text-3xl text-br-yellow sm:text-4xl short:text-2xl">Missions</h2>
        <CoinCounter value={coins} />
      </div>
      <div className="br-scroll mt-3 grid min-h-0 flex-1 content-start gap-3 landscape:grid-cols-2 short:mt-1 short:gap-2">
        <div className="flex flex-col gap-2">
          {missions.map((m, i) => {
            const t = MISSION_BY_ID[m.id];
            const done = m.progress >= t.target;
            return (
              <div key={m.id} className="br-panel flex items-center gap-3 p-3 text-br-ink short:p-2" data-testid="mission">
                <div className="min-w-0 flex-1">
                  <div className="text-base leading-tight short:text-sm">{t.text}</div>
                  <div className="mt-1 h-3 overflow-hidden rounded-full bg-br-ink/15">
                    <div className="h-full rounded-full bg-gradient-to-r from-br-blue to-br-mint transition-all" style={{ width: `${Math.min(100, (m.progress / t.target) * 100)}%` }} />
                  </div>
                  <div className="mt-0.5 text-xs text-br-ink/60 tabular-nums">
                    {Math.min(m.progress, t.target).toLocaleString()} / {t.target.toLocaleString()}
                  </div>
                </div>
                <GameButton
                  variant={done ? "play" : "dark"}
                  disabled={!done}
                  data-testid="mission-claim"
                  icon={<Coins size={16} />}
                  silent
                  onClick={() => {
                    const r = claim(i);
                    if (r > 0) {
                      audio.confirm();
                      setFlash(`+${r} coins!`);
                    }
                  }}
                >
                  {t.reward}
                </GameButton>
              </div>
            );
          })}
          {flash && <div className="br-pop text-center text-xl text-br-pink">{flash}</div>}
        </div>
        <div className="flex flex-col gap-2">
          <div className="br-panel p-3 short:p-2">
            <div className="mb-1 text-lg text-br-ink short:text-base">Daily gift</div>
            <DailyPanel />
          </div>
          <div className="br-panel grid grid-cols-3 gap-1 p-3 text-center text-br-ink short:p-2">
            {[
              ["Runs", totals.runs],
              ["Distance", `${Math.floor(totals.distance).toLocaleString()} m`],
              ["Coins", totals.coins],
              ["Milk", totals.milk],
              ["Toys", totals.toys],
              ["Stars", totals.stars],
            ].map(([k, v]) => (
              <div key={k as string}>
                <div className="text-[11px] uppercase text-br-ink/55">{k}</div>
                <div className="text-lg tabular-nums short:text-base">{typeof v === "number" ? v.toLocaleString() : v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
