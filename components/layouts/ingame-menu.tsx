"use client";
import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useUIContext } from "@/app/(game)/_components/UIProvider";
import useGameStore from "@/store/store";
import useAudioStore from "@/store/audio-store";
import { Volume2, VolumeX } from "lucide-react";

const IngameMenu = () => {
  const { showLeftSidebar, showRightSidebar, setShowLeftSidebar, setShowRightSidebar } = useUIContext();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const setPhase = useGameStore((state) => state.setPhase);
  const { musicEnabled, toggleMusic, loadPreference } = useAudioStore();

  useEffect(() => {
    loadPreference();
  }, []);

  return (
    <div className="flex flex-col h-full gap-2">
      <div
        className="p-3 w-full text-center cursor-pointer hover:bg-stone-900/10"
        onClick={() => {
          setShowRightSidebar(!showRightSidebar);
          setOpen(false);
        }}
      >
        Resume
      </div>
      <button
        type="button"
        aria-pressed={musicEnabled}
        className="p-3 w-full flex items-center justify-center gap-2 cursor-pointer hover:bg-stone-900/10"
        onClick={toggleMusic}
      >
        {musicEnabled ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        Music: {musicEnabled ? "On" : "Off"}
      </button>
      <div
        className="p-3 w-full text-center cursor-pointer hover:bg-stone-900/10"
        onClick={() => {
          setOpen(false);
          setPhase("menu");
          router.push("/");
        }}
      >
        Exit
      </div>
    </div>
  );
};

export default IngameMenu;
