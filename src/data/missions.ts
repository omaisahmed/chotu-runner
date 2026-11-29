export type MissionStat =
  | "coins"
  | "distance"
  | "bestRun"
  | "jumps"
  | "milk"
  | "magnet"
  | "powerups"
  | "clean";

export interface MissionTemplate {
  id: string;
  stat: MissionStat;
  target: number;
  reward: number;
  text: string;
}

export const MISSION_TEMPLATES: MissionTemplate[] = [
  { id: "coins100", stat: "coins", target: 100, reward: 60, text: "Collect 100 coins" },
  { id: "coins300", stat: "coins", target: 300, reward: 150, text: "Collect 300 coins" },
  { id: "dist1000", stat: "distance", target: 1000, reward: 60, text: "Run 1,000 meters in total" },
  { id: "dist3000", stat: "distance", target: 3000, reward: 160, text: "Run 3,000 meters in total" },
  { id: "run800", stat: "bestRun", target: 800, reward: 100, text: "Run 800 meters in one go" },
  { id: "run1500", stat: "bestRun", target: 1500, reward: 220, text: "Run 1,500 meters in one go" },
  { id: "jump20", stat: "jumps", target: 20, reward: 70, text: "Jump over 20 obstacles" },
  { id: "jump50", stat: "jumps", target: 50, reward: 150, text: "Jump over 50 obstacles" },
  { id: "milk10", stat: "milk", target: 10, reward: 90, text: "Collect 10 milk bottles" },
  { id: "milk25", stat: "milk", target: 25, reward: 200, text: "Collect 25 milk bottles" },
  { id: "magnet1", stat: "magnet", target: 1, reward: 40, text: "Use the Coin Magnet" },
  { id: "magnet3", stat: "magnet", target: 3, reward: 110, text: "Use the Coin Magnet 3 times" },
  { id: "power5", stat: "powerups", target: 5, reward: 100, text: "Use 5 power-ups" },
  { id: "clean500", stat: "clean", target: 500, reward: 120, text: "Run 500 m without a single crash or shield hit" },
  { id: "clean1000", stat: "clean", target: 1000, reward: 250, text: "Run 1,000 m without a single crash or shield hit" },
];
export const MISSION_BY_ID: Record<string, MissionTemplate> = Object.fromEntries(MISSION_TEMPLATES.map((m) => [m.id, m]));
export const ACTIVE_MISSIONS = 3;

export const DAILY_REWARDS = [50, 75, 100, 150, 200, 300, 500];
