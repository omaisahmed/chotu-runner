import { ACTIVE_MISSIONS, MISSION_BY_ID, MISSION_TEMPLATES, type MissionStat } from "@/data/missions";

export interface MissionState {
  id: string;
  progress: number;
  claimed: boolean;
}

export interface RunStats {
  distance: number;
  coins: number;
  jumps: number;
  milk: number;
  magnetUses: number;
  powerups: number;
  shieldBreaks: number;
}

export function pickNewMissions(existing: MissionState[], count: number): MissionState[] {
  const out: MissionState[] = [];
  const taken = new Set(existing.map((m) => m.id));
  const usedStats = new Set(existing.map((m) => MISSION_BY_ID[m.id]?.stat));
  const pool = MISSION_TEMPLATES.filter((t) => !taken.has(t.id));
  // prefer new kinds of mission first
  const sorted = [...pool].sort((a, b) => Number(usedStats.has(a.stat)) - Number(usedStats.has(b.stat)) + (Math.random() - 0.5) * 0.4);
  for (const t of sorted) {
    if (out.length >= count) break;
    if (out.some((o) => MISSION_BY_ID[o.id].stat === t.stat) && sorted.length > count + 2) continue;
    out.push({ id: t.id, progress: 0, claimed: false });
  }
  return out;
}

export function initialMissions(): MissionState[] {
  return pickNewMissions([], ACTIVE_MISSIONS);
}

export function applyRun(missions: MissionState[], run: RunStats): MissionState[] {
  return missions.map((ms) => {
    const t = MISSION_BY_ID[ms.id];
    if (!t || ms.claimed) return ms;
    const gain: Record<MissionStat, number> = {
      coins: run.coins,
      distance: run.distance,
      bestRun: run.distance,
      jumps: run.jumps,
      milk: run.milk,
      magnet: run.magnetUses,
      powerups: run.powerups,
      clean: run.shieldBreaks === 0 ? run.distance : 0,
    };
    const isMax = t.stat === "bestRun" || t.stat === "clean";
    const progress = isMax ? Math.max(ms.progress, gain[t.stat]) : ms.progress + gain[t.stat];
    return { ...ms, progress: Math.min(t.target, Math.floor(progress)) };
  });
}

export function sanitizeMissions(raw: unknown): MissionState[] {
  if (!Array.isArray(raw)) return initialMissions();
  const good = raw.filter(
    (m): m is MissionState =>
      !!m && typeof m === "object" && typeof (m as MissionState).id === "string" && !!MISSION_BY_ID[(m as MissionState).id] &&
      typeof (m as MissionState).progress === "number" && typeof (m as MissionState).claimed === "boolean",
  );
  if (good.length === 0) return initialMissions();
  const out = good.slice(0, ACTIVE_MISSIONS);
  if (out.length < ACTIVE_MISSIONS) out.push(...pickNewMissions(out, ACTIVE_MISSIONS - out.length));
  return out;
}
