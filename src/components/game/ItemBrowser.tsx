"use client";

import { useState } from "react";
import { ArrowLeft, Check, Coins } from "lucide-react";
import GameButton from "@/components/ui/GameButton";
import CoinCounter from "@/components/ui/CoinCounter";
import ItemCard from "@/components/ui/ItemCard";
import { ITEM_BY_ID, itemsOf, type ItemCategory } from "@/data/items";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";

const LABEL: Record<ItemCategory, string> = { outfit: "Outfits", hat: "Hats", backpack: "Backpacks", shoes: "Shoes", hair: "Hair" };

/** Shared browser used by the Character screen (outfits) and the Shop (accessories). */
export default function ItemBrowser({ title, categories }: { title: string; categories: ItemCategory[] }) {
  const coins = useGameStore((s) => s.coins);
  const unlocked = useGameStore((s) => s.unlocked);
  const selection = useGameStore((s) => s.selection);
  const preview = useGameStore((s) => s.preview);
  const setPreview = useGameStore((s) => s.setPreview);
  const buy = useGameStore((s) => s.buyItem);
  const select = useGameStore((s) => s.selectItem);
  const setScreen = useGameStore((s) => s.setScreen);
  const [cat, setCat] = useState<ItemCategory>(categories[0]);
  const [note, setNote] = useState("");

  const items = itemsOf(cat);
  const current = ITEM_BY_ID[preview[cat] ?? selection[cat]];
  const owned = unlocked.includes(current.id);
  const equipped = selection[cat] === current.id;
  const canAfford = coins >= current.price;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col p-3 sm:p-5 short:p-2">
      <div className="flex items-center justify-between">
        <GameButton variant="white" size="sm" icon={<ArrowLeft size={18} />} onClick={() => setScreen("menu")} data-testid="back">
          Back
        </GameButton>
        <h2 className="br-title text-3xl text-br-yellow sm:text-4xl short:text-2xl">{title}</h2>
        <CoinCounter value={coins} />
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col justify-end gap-2 landscape:flex-row landscape:items-stretch landscape:justify-end short:mt-1">
        <div className="br-panel pointer-events-auto flex max-h-[50%] min-h-0 w-full flex-col gap-2 p-2.5 landscape:max-h-full landscape:w-[22rem] short:w-[19rem] short:p-2">
          {categories.length > 1 && (
            <div className="flex gap-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  data-testid={`tab-${c}`}
                  onClick={() => {
                    audio.click();
                    setCat(c);
                    setNote("");
                  }}
                  className={`flex-1 rounded-xl px-1 py-1.5 text-sm short:py-1 short:text-xs ${cat === c ? "bg-br-pink text-white" : "bg-br-ink/10 text-br-ink"}`}
                >
                  {LABEL[c]}
                </button>
              ))}
            </div>
          )}
          <div className="br-scroll flex min-h-0 flex-1 flex-col gap-1.5 pr-0.5">
            {items.map((it) => (
              <ItemCard
                key={it.id}
                item={it}
                owned={unlocked.includes(it.id)}
                equipped={selection[cat] === it.id}
                previewing={current.id === it.id}
                affordable={coins >= it.price}
                onClick={() => {
                  setPreview(cat, it.id);
                  setNote("");
                }}
              />
            ))}
          </div>
          <div className="flex items-center gap-2 border-t-2 border-br-ink/10 pt-2">
            <div className="min-w-0 flex-1 text-br-ink">
              <div className="truncate text-sm leading-tight" data-testid="preview-name">{current.name}</div>
              <div className="truncate text-[11px] font-bold text-br-ink/60" data-testid="shop-note">{note || (owned ? (equipped ? "Equipped" : "Unlocked") : `Costs ${current.price} coins`)}</div>
            </div>
            {equipped ? (
              <div className="flex items-center gap-1 rounded-xl bg-br-mint/20 px-3 py-2 text-br-mint">
                <Check size={18} /> On
              </div>
            ) : owned ? (
              <GameButton
                variant="green"
                data-testid="equip"
                onClick={() => {
                  select(current.id);
                  setPreview(cat, null);
                  audio.confirm();
                  setNote("");
                }}
              >
                Equip
              </GameButton>
            ) : (
              <GameButton
                variant={canAfford ? "play" : "dark"}
                data-testid="buy"
                icon={<Coins size={18} />}
                silent
                onClick={() => {
                  if (buy(current.id)) {
                    audio.confirm();
                    setPreview(cat, null);
                    setNote("Unlocked!");
                  } else {
                    audio.denied();
                    setNote(`Need ${current.price - coins} more coins`);
                  }
                }}
              >
                {current.price}
              </GameButton>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
