"use client";

import { useState } from "react";
import { Gift, X } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { DAILY_REWARDS } from "@/data/missions";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";

export function DailyPanel() {
  const status = useGameStore((s) => s.dailyStatus);
  const claim = useGameStore((s) => s.claimDaily);
  // re-render when claim state changes
  useGameStore((s) => s.daily);
  const [msg, setMsg] = useState("");
  const st = status();
  const done = st.canClaim ? st.day : st.day + 1;
  return (
    <div className="text-br-ink" data-testid="daily-panel">
      <div className="grid grid-cols-7 gap-1">
        {DAILY_REWARDS.map((r, i) => {
          const claimed = i < done;
          const today = st.canClaim && i === st.day;
          return (
            <div
              key={i}
              className={`flex flex-col items-center rounded-xl border-2 py-1 text-center ${
                today ? "br-pulse border-br-pink bg-[#fff0f7]" : claimed ? "border-br-mint bg-br-mint/20" : "border-br-ink/15 bg-white/60"
              }`}
            >
              <span className="text-[10px] text-br-ink/60">Day {i + 1}</span>
              <Gift size={16} className={claimed ? "text-br-mint" : today ? "text-br-pink" : "text-br-ink/40"} />
              <span className="text-xs tabular-nums">{r}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex-1 text-sm text-br-ink/70" data-testid="daily-msg">
          {msg || (st.canClaim ? `Today's gift: ${DAILY_REWARDS[st.day]} coins!` : "Come back tomorrow for your next gift")}
        </div>
        <GameButton
          variant={st.canClaim ? "play" : "dark"}
          disabled={!st.canClaim}
          data-testid="daily-claim"
          silent
          onClick={() => {
            const r = claim();
            if (r > 0) {
              audio.confirm();
              setMsg(`+${r} coins collected!`);
            }
          }}
        >
          {st.canClaim ? "Claim" : "Claimed"}
        </GameButton>
      </div>
    </div>
  );
}

export default function DailyReward() {
  const open = useUiStore((s) => s.dailyOpen);
  const setOpen = useUiStore((s) => s.setDailyOpen);
  if (!open) return null;
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid place-items-center bg-black/40 p-3" data-testid="daily-modal">
      <div className="br-panel br-pop w-full max-w-md p-4 short:p-3">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="br-title text-3xl text-br-pink short:text-2xl">Daily Gift</h2>
          <GameButton variant="pink" size="icon" aria-label="Close" onClick={() => setOpen(false)} data-testid="daily-close">
            <X size={20} />
          </GameButton>
        </div>
        <DailyPanel />
      </div>
    </div>
  );
}
