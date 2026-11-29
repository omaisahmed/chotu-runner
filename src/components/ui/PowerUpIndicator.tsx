import { Coins, Footprints, Magnet, Rocket, ShieldCheck, Zap } from "lucide-react";
import { POWERUPS } from "@/data/powerups";
import type { PowerType } from "@/game/core/types";

const ICON: Record<PowerType, React.ReactNode> = {
  magnet: <Magnet size={22} />,
  sneakers: <Footprints size={22} />,
  jetpack: <Rocket size={22} />,
  shield: <ShieldCheck size={22} />,
  double: <Coins size={22} />,
  boost: <Zap size={22} />,
};

export default function PowerUpIndicator({ type, left, total }: { type: PowerType; left: number; total: number }) {
  const def = POWERUPS[type];
  const pct = Math.max(0, Math.min(1, left / total));
  const R = 22;
  const C = 2 * Math.PI * R;
  return (
    <div className={`relative h-14 w-14 short:h-12 short:w-12 ${left < 2 ? "br-pulse" : ""}`} data-testid={`power-${type}`} title={def.name}>
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
        <circle cx="26" cy="26" r={R} fill="rgba(43,34,80,0.78)" stroke="rgba(255,255,255,0.3)" strokeWidth="4" />
        <circle cx="26" cy="26" r={R} fill="none" stroke={def.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} />
      </svg>
      <div className="absolute inset-0 grid place-items-center" style={{ color: def.color }}>
        {ICON[type]}
      </div>
      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 text-[11px] leading-4 text-br-ink tabular-nums">{Math.ceil(left)}s</div>
    </div>
  );
}
