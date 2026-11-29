"use client";

import "@/game/core/silenceThreeWarnings";

import { useEffect } from "react";
import { audio } from "@/game/systems/AudioManager";
import { input } from "@/game/core/InputManager";
import { isTouchDevice } from "@/game/core/device";
import { useGameStore } from "@/store/gameStore";
import { useUiStore } from "@/store/uiStore";
import AccessoryShop from "./AccessoryShop";
import CharacterShop from "./CharacterShop";
import DailyReward from "./DailyReward";
import GameCanvas from "./GameCanvas";
import GameHUD from "./GameHUD";
import GameOver from "./GameOver";
import MainMenu from "./MainMenu";
import MissionScreen from "./MissionScreen";
import MobileControls from "./MobileControls";
import PauseMenu from "./PauseMenu";
import SettingsPanel from "./SettingsPanel";

export default function GameRoot() {
  const screen = useGameStore((s) => s.screen);
  const setScreen = useGameStore((s) => s.setScreen);

  useEffect(() => {
    useUiStore.getState().setTouch(isTouchDevice());
    const detach = input.attach();

    // Audio may only start after the first user gesture.
    const unlock = () => {
      audio.init();
      const s = useGameStore.getState().settings;
      audio.configure(s);
      audio.startMusic();
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });

    const block = (e: Event) => e.preventDefault();
    document.addEventListener("contextmenu", block);
    document.addEventListener("gesturestart", block);

    const onVis = () => {
      if (document.hidden && useGameStore.getState().screen === "playing") useGameStore.getState().setScreen("paused");
    };
    document.addEventListener("visibilitychange", onVis);

    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      detach();
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("gesturestart", block);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  // Esc / P toggles pause
  useEffect(() => {
    input.onPause = () => {
      const st = useGameStore.getState().screen;
      if (st === "playing") setScreen("paused");
      else if (st === "paused") setScreen("playing");
    };
    return () => {
      input.onPause = null;
    };
  }, [setScreen]);

  const quit = () => window.__chotuRunner?.quit();

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#7ed0ff]" data-screen={screen}>
      <GameCanvas />
      {screen === "menu" && <MainMenu />}
      {screen === "characters" && <CharacterShop />}
      {screen === "shop" && <AccessoryShop />}
      {screen === "missions" && <MissionScreen />}
      {(screen === "playing" || screen === "paused") && (
        <>
          <GameHUD />
          {screen === "playing" && <MobileControls />}
        </>
      )}
      {screen === "paused" && <PauseMenu onQuit={quit} />}
      {screen === "gameover" && <GameOver />}
      <DailyReward />
      <SettingsPanel />
    </div>
  );
}
