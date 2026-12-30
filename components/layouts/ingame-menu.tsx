"use client";
import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useUIContext } from "@/app/(game)/_components/UIProvider";
import useGameStore from "@/store/store";

const IngameMenu = () => {
  const { showLeftSidebar, showRightSidebar, setShowLeftSidebar, setShowRightSidebar } = useUIContext();
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const setPhase = useGameStore((state) => state.setPhase);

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
