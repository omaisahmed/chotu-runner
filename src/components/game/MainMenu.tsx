"use client";

import { Gift, Maximize, Play, Settings, Shirt, ShoppingBag, Target, Volume2, VolumeX } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import CoinCounter from "@/components/ui/CoinCounter";
import { fullscreenSupported, toggleFullscreen } from "@/game/core/device";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";

function NavButton({ icon, label, onClick, badge, id }: { icon: React.ReactNode; label: string; onClick: () => void; badge?: boolean; id: string }) {
  return (
    <button
      data-testid={id}
      onClick={() => {
        audio.click();
        onClick();
      }}
      className="br-btn pointer-events-auto relative flex w-[4.6rem] flex-col items-center gap-0.5 bg-gradient-to-b from-white to-[#dfe8f7] py-2 text-br-ink sm:w-24 short:w-16 short:py-1"
    >
      {icon}
      <span className="text-xs short:text-[10px]">{label}</span>
      {badge && <span className="br-pulse absolute -right-1.5 -top-1.5 h-5 w-5 rounded-full border-2 border-white bg-br-pink" />}
    </button>
  );
}

export default function MainMenu() {
  const coins = useGameStore((s) => s.coins);
  const best = useGameStore((s) => s.bestScore);
  const sfx = useGameStore((s) => s.settings.sfx);
  const missions = useGameStore((s) => s.missions);
  const daily = useGameStore((s) => s.dailyStatus);
  useGameStore((s) => s.daily);
  const update = useGameStore((s) => s.updateSettings);
  const setScreen = useGameStore((s) => s.setScreen);
  const startRun = useGameStore((s) => s.startRun);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);
  const setDailyOpen = useUiStore((s) => s.setDailyOpen);
  const claimable = missions.some((m) => {
    return m.progress > 0 && !m.claimed && isDone(m.id, m.progress);
  });

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3 sm:p-5 short:p-2">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="br-title leading-[0.9] text-5xl text-br-yellow sm:text-7xl short:text-4xl" data-testid="logo">
            Chotu <span className="text-br-pink">Runner</span>
          </h1>
          <div className="br-chip mt-2 inline-flex items-center gap-2 px-3 py-0.5 text-sm short:mt-1">
            Best <span className="text-br-yellow tabular-nums" data-testid="best-score">{best.toLocaleString()}</span>
          </div>
        </div>
        <div className="pointer-events-auto flex items-center gap-1.5">
          <CoinCounter value={coins} testId="coin-balance" />
          <GameButton variant="white" size="icon" aria-label={sfx ? "Mute" : "Unmute"} onClick={() => update({ sfx: !sfx, music: !sfx })}>
            {sfx ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </GameButton>
          <GameButton variant="white" size="icon" aria-label="Settings" data-testid="open-settings" onClick={() => setSettingsOpen(true)}>
            <Settings size={20} />
          </GameButton>
          {fullscreenSupported() && (
            <div className="hidden sm:block">
              <GameButton variant="white" size="icon" aria-label="Fullscreen" onClick={() => toggleFullscreen()}>
                <Maximize size={20} />
              </GameButton>
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 short:gap-1.5">
        <GameButton variant="play" size="lg" icon={<Play size={30} fill="currentColor" />} className="br-pulse min-w-56" silent onClick={() => { audio.confirm(); startRun(); }} data-testid="play">
          PLAY
        </GameButton>
        <div className="pointer-events-auto flex gap-2 short:gap-1.5">
          <NavButton id="nav-characters" icon={<Shirt size={22} />} label="Outfits" onClick={() => setScreen("characters")} />
          <NavButton id="nav-shop" icon={<ShoppingBag size={22} />} label="Shop" onClick={() => setScreen("shop")} />
          <NavButton id="nav-missions" icon={<Target size={22} />} label="Missions" badge={claimable} onClick={() => setScreen("missions")} />
          <NavButton id="nav-daily" icon={<Gift size={22} />} label="Daily" badge={daily().canClaim} onClick={() => setDailyOpen(true)} />
        </div>
      </div>
    </div>
  );
}

import { MISSION_BY_ID } from "@/data/missions";
function isDone(id: string, progress: number) {
  const t = MISSION_BY_ID[id];
  return !!t && progress >= t.target;
}
