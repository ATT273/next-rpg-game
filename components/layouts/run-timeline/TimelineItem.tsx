"use client";

import { StageConfigTypes } from "@/data/run-config";
import { cn } from "@/lib/utils";
import { StageConfig } from "@/types/game";
import { Anvil, Skull, Store } from "lucide-react";
import React from "react";
import useTimelineStore from "@/store/timeline-store";

const ITEM_GAP = 100;
const ICON_MAP = {
  [StageConfigTypes.battle]: Skull,
  [StageConfigTypes.forge]: Anvil,
  [StageConfigTypes.shop]: Store,
};

type NodeState = "current" | "passed" | "upcoming";

// Palette usage is documented in CONCEPT.md ("Bảng màu")
const NODE_STYLES: Record<NodeState, { node: string; icon: string; bossIcon: string }> = {
  current: { node: "border-[#c9a24a] bg-[#a83a2c]", icon: "text-black", bossIcon: "text-amber-300" },
  passed: { node: "border-[#c9a24a] bg-emerald-800", icon: "text-white", bossIcon: "text-white" },
  // panel-bg = the default background color of the panels
  upcoming: { node: "border-stone-500 panel-bg", icon: "text-black", bossIcon: "text-red-800" },
};

const TimelineItem = ({ stage, index }: { stage: StageConfig; index: number }) => {
  const Icon = ICON_MAP[stage.type];
  const currentStage = useTimelineStore((state) => state.currentStage);
  const state: NodeState = currentStage === index ? "current" : currentStage > index ? "passed" : "upcoming";
  const styles = NODE_STYLES[state];

  return (
    <div
      className={cn(
        "absolute rounded-full border-3 top-1/2 -translate-y-1/2 -translate-x-1/2 flex items-center justify-center shadow-[0_3px_6px_rgba(0,0,0,0.6)]",
        stage.isBoss ? "size-14" : "size-10",
        styles.node,
      )}
      style={{
        left: `${index * ITEM_GAP}px`,
      }}
      aria-current={state === "current" ? "step" : undefined}
    >
      <Icon className={cn(stage.isBoss ? "size-8" : "size-5", stage.isBoss ? styles.bossIcon : styles.icon)} />
    </div>
  );
};

export default TimelineItem;
