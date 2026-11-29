import { create } from "zustand";

interface UiState {
  settingsOpen: boolean;
  dailyOpen: boolean;
  touch: boolean;
  setSettingsOpen: (o: boolean) => void;
  setDailyOpen: (o: boolean) => void;
  setTouch: (t: boolean) => void;
}
export const useUiStore = create<UiState>((set) => ({
  settingsOpen: false,
  dailyOpen: false,
  touch: false,
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setDailyOpen: (dailyOpen) => set({ dailyOpen }),
  setTouch: (touch) => set({ touch }),
}));
