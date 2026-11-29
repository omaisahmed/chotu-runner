"use client";

import dynamic from "next/dynamic";

function Splash() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#7ed0ff] to-[#d9f3ff]">
      <div className="br-title br-bounce text-6xl text-br-yellow sm:text-8xl">Chotu Runner</div>
      <div className="br-text mt-3 text-sm tracking-[0.35em]">LOADING…</div>
    </div>
  );
}

// The whole game (Three.js, WebGL, localStorage, WebAudio) is client-only.
const GameRoot = dynamic(() => import("./GameRoot"), { ssr: false, loading: () => <Splash /> });

export default function GameLoader() {
  return <GameRoot />;
}
