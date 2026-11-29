import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { DAILY_REWARDS, MISSION_BY_ID } from "@/data/missions";
import { DEFAULT_SELECTION, DEFAULT_UNLOCKED, ITEM_BY_ID, type ItemCategory, type Selection } from "@/data/items";
import { STORAGE_KEY } from "@/data/config";
import type { Settings } from "@/game/core/types";
import { applyRun, initialMissions, pickNewMissions, sanitizeMissions, type MissionState } from "@/game/systems/MissionManager";
import { localDateKey, safeStorage, yesterdayKey } from "@/game/systems/StorageManager";

export type Screen = "menu" | "characters" | "shop" | "missions" | "playing" | "paused" | "gameover";

export interface RunSummary {
  distance: number;
  score: number;
  coinsPicked: number;
  bank: number;
  distanceBonus: number;
  total: number;
  milk: number;
  toys: number;
  stars: number;
  gifts: number;
  jumps: number;
  magnetUses: number;
  powerups: number;
  shieldBreaks: number;
  time: number;
  reason: "crash" | "fall" | "quit";
  newBest: boolean;
}

export interface DailyState {
  lastClaim: string | null;
  streak: number;
}

export const DEFAULT_SETTINGS: Settings = {
  sfx: true,
  music: true,
  sfxVolume: 0.8,
  musicVolume: 0.5,
  quality: "auto",
  fov: 62,
  tips: true,
};

interface Persisted {
  bestScore: number;
  bestDistance: number;
  coins: number;
  unlocked: string[];
  selection: Selection;
  missions: MissionState[];
  daily: DailyState;
  settings: Settings;
  totals: { runs: number; distance: number; milk: number; toys: number; stars: number; gifts: number; coins: number };
}

const DEFAULTS: Persisted = {
  bestScore: 0,
  bestDistance: 0,
  coins: 100,
  unlocked: DEFAULT_UNLOCKED,
  selection: DEFAULT_SELECTION,
  missions: [],
  daily: { lastClaim: null, streak: 0 },
  settings: DEFAULT_SETTINGS,
  totals: { runs: 0, distance: 0, milk: 0, toys: 0, stars: 0, gifts: 0, coins: 0 },
};

interface State extends Persisted {
  screen: Screen;
  runId: number;
  result: RunSummary | null;
  /** item currently being previewed (not yet selected) in shop screens */
  preview: Partial<Selection>;
  hydrated: boolean;

  setScreen: (s: Screen) => void;
  startRun: () => void;
  finishRun: (r: RunSummary) => void;
  setPreview: (c: ItemCategory, id: string | null) => void;
  buyItem: (id: string) => boolean;
  selectItem: (id: string) => void;
  claimMission: (index: number) => number;
  dailyStatus: () => { canClaim: boolean; day: number; reward: number };
  claimDaily: () => number;
  updateSettings: (s: Partial<Settings>) => void;
  resetProgress: () => void;
}

export const useGameStore = create<State>()(
  persist(
    (set, get) => ({
      ...DEFAULTS,
      missions: initialMissions(),
      screen: "menu",
      runId: 0,
      result: null,
      preview: {},
      hydrated: false,

      setScreen: (screen) => set({ screen, preview: {} }),
      startRun: () => set((s) => ({ screen: "playing", result: null, runId: s.runId + 1, preview: {} })),

      finishRun: (r) =>
        set((s) => {
          const newBest = r.score > s.bestScore;
          const missions = applyRun(s.missions, { distance: r.distance, coins: r.coinsPicked, jumps: r.jumps, milk: r.milk, magnetUses: r.magnetUses, powerups: r.powerups, shieldBreaks: r.shieldBreaks });
          return {
            screen: r.reason === "quit" ? "menu" : "gameover",
            result: { ...r, newBest },
            coins: s.coins + r.total,
            bestScore: Math.max(s.bestScore, r.score),
            bestDistance: Math.max(s.bestDistance, r.distance),
            missions,
            totals: {
              runs: s.totals.runs + 1,
              distance: s.totals.distance + r.distance,
              milk: s.totals.milk + r.milk,
              toys: s.totals.toys + r.toys,
              stars: s.totals.stars + r.stars,
              gifts: s.totals.gifts + r.gifts,
              coins: s.totals.coins + r.coinsPicked,
            },
          };
        }),

      setPreview: (c, id) =>
        set((s) => {
          const preview = { ...s.preview };
          if (id === null) delete preview[c];
          else preview[c] = id;
          return { preview };
        }),

      buyItem: (id) => {
        const s = get();
        const item = ITEM_BY_ID[id];
        if (!item || s.unlocked.includes(id) || s.coins < item.price) return false;
        set({
          coins: s.coins - item.price,
          unlocked: [...s.unlocked, id],
          selection: { ...s.selection, [item.category]: id },
        });
        return true;
      },

      selectItem: (id) => {
        const s = get();
        const item = ITEM_BY_ID[id];
        if (!item || !s.unlocked.includes(id)) return;
        set({ selection: { ...s.selection, [item.category]: id } });
      },

      claimMission: (index) => {
        const s = get();
        const ms = s.missions[index];
        const t = ms && MISSION_BY_ID[ms.id];
        if (!ms || !t || ms.claimed || ms.progress < t.target) return 0;
        const others = s.missions.filter((_, i) => i !== index);
        const [fresh] = pickNewMissions([...others, ms], 1);
        const missions = s.missions.map((m, i) => (i === index ? fresh ?? { ...m, claimed: true } : m));
        set({ coins: s.coins + t.reward, missions });
        return t.reward;
      },

      dailyStatus: () => {
        const { daily } = get();
        const today = localDateKey();
        const canClaim = daily.lastClaim !== today;
        const continues = daily.lastClaim === yesterdayKey();
        const day = canClaim ? (continues ? daily.streak % DAILY_REWARDS.length : 0) : (daily.streak - 1 + DAILY_REWARDS.length) % DAILY_REWARDS.length;
        return { canClaim, day, reward: DAILY_REWARDS[canClaim ? day : (day + 1) % DAILY_REWARDS.length] };
      },

      claimDaily: () => {
        const s = get();
        const today = localDateKey();
        if (s.daily.lastClaim === today) return 0; // already claimed today
        const continues = s.daily.lastClaim === yesterdayKey();
        const day = continues ? s.daily.streak % DAILY_REWARDS.length : 0;
        const reward = DAILY_REWARDS[day];
        set({ coins: s.coins + reward, daily: { lastClaim: today, streak: (continues ? s.daily.streak : 0) + 1 } });
        return reward;
      },

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      resetProgress: () => set({ ...DEFAULTS, missions: initialMissions(), preview: {} }),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s): Persisted => ({
        bestScore: s.bestScore,
        bestDistance: s.bestDistance,
        coins: s.coins,
        unlocked: s.unlocked,
        selection: s.selection,
        missions: s.missions,
        daily: s.daily,
        settings: s.settings,
        totals: s.totals,
      }),
      merge: (persisted, current) => {
        const p = (persisted && typeof persisted === "object" ? persisted : {}) as Partial<Persisted>;
        const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : d);
        const unlocked = Array.from(new Set([...DEFAULT_UNLOCKED, ...(Array.isArray(p.unlocked) ? p.unlocked : [])])).filter((id) => ITEM_BY_ID[id]);
        const selection = { ...DEFAULT_SELECTION } as Selection;
        for (const cat of Object.keys(DEFAULT_SELECTION) as ItemCategory[]) {
          const id = p.selection?.[cat];
          if (typeof id === "string" && unlocked.includes(id) && ITEM_BY_ID[id]?.category === cat) selection[cat] = id;
        }
        const daily: DailyState = {
          lastClaim: typeof p.daily?.lastClaim === "string" ? p.daily.lastClaim : null,
          streak: num(p.daily?.streak, 0),
        };
        const t = (p.totals ?? {}) as Partial<Persisted["totals"]>;
        return {
          ...current,
          bestScore: num(p.bestScore, 0),
          bestDistance: num(p.bestDistance, 0),
          coins: num(p.coins, DEFAULTS.coins),
          unlocked,
          selection,
          missions: sanitizeMissions(p.missions),
          daily,
          settings: { ...DEFAULT_SETTINGS, ...(p.settings ?? {}) },
          totals: {
            runs: num(t.runs, 0), distance: num(t.distance, 0), milk: num(t.milk, 0),
            toys: num(t.toys, 0), stars: num(t.stars, 0), gifts: num(t.gifts, 0), coins: num(t.coins, 0),
          },
          hydrated: true,
        };
      },
      onRehydrateStorage: () => () => {
        useGameStore.setState({ hydrated: true });
      },
    },
  ),
);
