"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { QUALITY } from "@/data/config";
import { resolveQuality } from "@/game/core/device";
import type { GameManager } from "@/game/core/GameManager";
import { audio } from "@/game/systems/AudioManager";
import { useGameStore } from "@/store/gameStore";

export default function GameScene({ game }: { game: GameManager }) {
  const scene = useThree((s) => s.scene);
  const screen = useGameStore((s) => s.screen);
  const runId = useGameStore((s) => s.runId);
  const selection = useGameStore((s) => s.selection);
  const preview = useGameStore((s) => s.preview);
  const settings = useGameStore((s) => s.settings);
  const lastRun = useRef(0);

  useEffect(() => {
    scene.background = game.env.sky;
    scene.fog = new THREE.Fog(game.env.fog, 38, 150);
    scene.add(game.root);
    return () => {
      scene.remove(game.root);
    };
  }, [scene, game]);

  useEffect(() => {
    game.setAppearance({ ...selection, ...preview });
  }, [game, selection, preview]);

  useEffect(() => {
    game.settings = settings;
    audio.configure(settings);
    game.setQuality(QUALITY[resolveQuality(settings.quality)]);
  }, [game, settings]);

  useEffect(() => {
    if (screen === "playing") {
      if (runId !== lastRun.current) {
        lastRun.current = runId;
        game.startRun();
        game.snapCamera();
      }
      game.paused = false;
    } else if (screen === "paused") {
      game.paused = true;
    } else if (screen === "menu" || screen === "characters" || screen === "shop" || screen === "missions") {
      if (game.state !== "menu") game.enterMenu();
      if (screen === "characters" || screen === "shop") game.setMenuView(0.85, 1.0, 1.7);
      else game.setMenuView(1, 0, 0);
    }
  }, [game, screen, runId]);

  useFrame((state, dt) => {
    game.frame(dt, state.camera as THREE.PerspectiveCamera, state.size.width / state.size.height);
    (scene.fog as THREE.Fog).color.copy(game.env.fog);
  });

  return (
    <>
      <hemisphereLight args={["#ffffff", "#9fb4c8", 1.5]} />
      <directionalLight position={[6, 14, 6]} intensity={1.9} color="#fff6e0" />
    </>
  );
}
