"use client";

import { Check, Lock } from "lucide-react";
import type { ShopItem } from "@/data/items";
import { audio } from "@/game/systems/AudioManager";

interface Props {
  item: ShopItem;
  owned: boolean;
  equipped: boolean;
  previewing: boolean;
  affordable: boolean;
  onClick: () => void;
}

export default function ItemCard({ item, owned, equipped, previewing, affordable, onClick }: Props) {
  return (
    <button
      onClick={() => {
        audio.click();
        onClick();
      }}
      data-testid={`item-${item.id}`}
      className={`pointer-events-auto relative flex w-full items-center gap-3 rounded-2xl border-[3px] px-3 py-2 text-left transition short:gap-2 short:py-1 ${
        previewing ? "border-br-pink bg-[#fff0f7]" : "border-white bg-white/80"
      } text-br-ink`}
    >
      <span className="h-10 w-10 shrink-0 rounded-xl border-2 border-br-ink/20 short:h-7 short:w-7" style={{ background: item.swatch }} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base leading-tight short:text-sm">{item.name}</span>
        <span className="block truncate text-[11px] font-bold text-br-ink/60 short:hidden">{item.desc}</span>
      </span>
      {equipped ? (
        <span className="flex items-center gap-1 text-xs text-br-mint">
          <Check size={14} /> ON
        </span>
      ) : owned ? (
        <span className="text-xs text-br-ink/50">OWNED</span>
      ) : (
        <span className={`flex items-center gap-1 text-sm ${affordable ? "text-[#d98f00]" : "text-br-ink/40"}`}>
          <Lock size={13} /> {item.price}
        </span>
      )}
    </button>
  );
}
