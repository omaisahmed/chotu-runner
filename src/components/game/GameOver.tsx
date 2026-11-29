"use client";

import { Coins, Home, RotateCcw, Trophy } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import { useGameStore } from "@/store/gameStore";

function Row({ label, value, strong }: { label: string; value: string | number; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between border-b border-br-ink/10 py-1 short:py-0.5 ${strong ? "text-[#c98400]" : ""}`}>
      <span className="text-sm short:text-xs">{label}</span>
      <span className={`tabular-nums ${strong ? "text-2xl short:text-xl" : "text-base short:text-sm"}`}>{value}</span>
    </div>
  );
}

export default function GameOver() {
  const r = useGameStore((s) => s.result);
  const best = useGameStore((s) => s.bestScore);
  const coins = useGameStore((s) => s.coins);
  const setScreen = useGameStore((s) => s.setScreen);
  const startRun = useGameStore((s) => s.startRun);
  if (!r) return null;
  const mm = Math.floor(r.time / 60);
  const ss = String(Math.floor(r.time % 60)).padStart(2, "0");
  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex items-end justify-center p-3 landscape:items-center landscape:justify-start landscape:pl-6 short:p-2" data-testid="gameover">
      <div className="br-panel br-pop br-scroll pointer-events-auto max-h-full w-full max-w-md p-4 short:max-w-[24rem] short:p-2.5 landscape:w-[min(26rem,52vw)]">
        <div className="text-center">
          <div className="br-title text-4xl text-br-pink short:text-2xl">{r.reason === "fall" ? "Whoops!" : "Game over"}</div>
          {r.newBest && (
            <div className="br-bounce mt-1 inline-flex items-center gap-1.5 rounded-full bg-br-yellow px-3 py-0.5 text-sm text-br-ink" data-testid="new-record">
              <Trophy size={16} /> NEW RECORD!
            </div>
          )}
          <div className="mt-1 text-5xl tabular-nums leading-none text-br-ink short:text-3xl" data-testid="final-score">
            {r.score.toLocaleString()}
          </div>
          <div className="text-xs uppercase tracking-widest text-br-ink/55">score · best {best.toLocaleString()}</div>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-br-ink short:hidden">
          {[
            ["Distance", `${r.distance.toLocaleString()} m`],
            ["Coins", r.coinsPicked],
            ["Time", `${mm}:${ss}`],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-xl bg-br-ink/8 py-1">
              <div className="text-[10px] uppercase text-br-ink/55">{k}</div>
              <div className="text-lg short:text-base" data-testid={`stat-${k}`}>{v}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 text-br-ink short:mt-1">
          <div className="hidden short:block"><Row label={`Distance · ${mm}:${ss}`} value={`${r.distance.toLocaleString()} m`} /></div>
          <Row label={`Coins collected (${r.coinsPicked})`} value={`+${r.bank}`} />
          {(r.milk > 0 || r.toys > 0 || r.stars > 0 || r.gifts > 0) && (
            <Row label={`Milk ${r.milk} · Toys ${r.toys} · Stars ${r.stars} · Gifts ${r.gifts}`} value="" />
          )}
          <Row label="Distance bonus" value={`+${r.distanceBonus}`} />
          <Row label="Total earned" value={`+${r.total}`} strong />
        </div>
        <div className="mt-1 flex items-center justify-center gap-1.5 text-[#c98400] short:hidden">
          <Coins size={18} /> <span className="text-xl tabular-nums">{coins.toLocaleString()}</span>
        </div>
        <div className="mt-2 flex gap-2 short:mt-1.5">
          <GameButton variant="play" className="flex-1" icon={<RotateCcw size={20} />} onClick={() => startRun()} data-testid="restart">
            Restart
          </GameButton>
          <GameButton variant="blue" className="flex-1" icon={<Home size={20} />} onClick={() => setScreen("menu")} data-testid="home">
            Home
          </GameButton>
        </div>
      </div>
    </div>
  );
}
