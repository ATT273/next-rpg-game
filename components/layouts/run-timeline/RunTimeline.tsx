"use client";

import React from "react";
import { RunConfig } from "@/data/run-config";
import TimelineItem from "./TimelineItem";
import { usePathname } from "next/navigation";
import useTimelineStore from "@/store/timeline-store";
import useAdminStore from "@/store/admin-store";

const hiddenInPaths = ["create-character", "high-score", "battle", "game-over"];
const RunTimeline = () => {
  const stages = useAdminStore((state) => state.stages) ?? RunConfig.stages;
  const pathName = usePathname();
  const firstPath = pathName.split("/")[1];
  const { stageData } = useTimelineStore();

  if (hiddenInPaths.includes(firstPath)) return null;
  if (!stageData) return null;

  return (
    <div className="absolute left-1/2 top-24 z-1 -translate-x-1/2" style={{ width: (stages.length - 1) * 100 }}>
      {/* Dark iron plaque so the nodes stay readable on any run background */}
      <div className="absolute -inset-x-12 -top-9 -bottom-9 -z-10 rounded-full border-2 border-[#a8843f] bg-[#2a2623]/85 shadow-[0_4px_12px_rgba(0,0,0,0.55)]" />
      {stages.map((stage, index) => {
        return <TimelineItem key={`${stage.type}-${index}`} stage={stage} index={index} />;
      })}
      <div className="h-1 w-full bg-stone-500" />
    </div>
  );
};

export default RunTimeline;
