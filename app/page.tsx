"use client";

import Image from "next/image";
import OpenningBackGround from "@/public/images/background/background.webp";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useGameStore from "@/store/store";
import { Button } from "@headlessui/react";
import { buttonClass } from "@/constants/css.constants";
import useAdminStore, { SANDBOX_AVAILABLE } from "@/store/admin-store";
import { startCharacter } from "@/lib/admin/actions";
import useAudioStore from "@/store/audio-store";

export default function Home() {
  const [isContinueGame, setIsContinueGame] = useState(false);
  const router = useRouter();
  const { updatePlayer, setPhase, resetGame } = useGameStore();

  const startMusic = useAudioStore((state) => state.startMusic);

  const continueGame = () => {
    startMusic();
    setPhase("select-event");
    router.push("/select-event");
  };

  const navigateToCreatePlayer = () => {
    startMusic();
    localStorage.removeItem("rpg_game");
    resetGame();
    useAdminStore.getState().exit();
    setPhase("create");
    router.push("/create-character");
  };

  const openSandbox = () => {
    startMusic();
    resetGame();
    useAdminStore.getState().exit();
    startCharacter("knight");
    useAdminStore.getState().set({ sandbox: true, panelOpen: true });
  };

  useEffect(() => {
    const _saveGame = localStorage.getItem("rpg_game");
    if (_saveGame) {
      if (JSON.parse(_saveGame)) {
        const data = JSON.parse(_saveGame);
        updatePlayer(data.player);
        setIsContinueGame(true);
      }
    }
  }, []);

  return (
    <div className="relative h-full w-full">
      <Image src={OpenningBackGround} className="h-full w-full" alt="bg-img" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col gap-2 text-2xl">
        {isContinueGame && (
          <Button className={buttonClass("primary", "md", "w-44")} onClick={continueGame}>
            Continue
          </Button>
        )}
        <Button className={buttonClass("primary", "md", "w-44")} onClick={navigateToCreatePlayer}>
          New Game
        </Button>
        <Link href="/high-score">
          <Button className={buttonClass("primary", "md", "w-44")}>High scores</Button>
        </Link>
        {SANDBOX_AVAILABLE && (
          <Button className={buttonClass("crimson", "md", "w-44")} onClick={openSandbox}>
            Sandbox
          </Button>
        )}
        {/* <a href={feedbackLink} target='_blank' className='send-feedback'>Đóng góp ý kiến</a> */}
      </div>
      <div className="absolute bottom-1 left-1/2 -translate-x-1/2 text-white text-xl">version 0.2.1</div>
    </div>
  );
}
