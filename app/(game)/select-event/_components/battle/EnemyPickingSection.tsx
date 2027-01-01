"use client";
import React, { useEffect, useState } from "react";
import useEnemy from "@/hooks/use-enemy";
import useGameStore from "@/store/store";
import { EnemyDefinition } from "@/types/enemy";
import EventCard from "../EventCard";
import useTimelineStore from "@/store/timeline-store";
import { toast } from "sonner";
import { pickEnemy } from "@/app/actions/session";
import { RunConfig } from "@/data/run-config";
import useAdminStore from "@/store/admin-store";

interface Props {
  onSelect: () => void;
}

const EnemyPickingSection = ({ onSelect }: Props) => {
  const [enemies, setEnemies] = useState<EnemyDefinition[]>([]);
  const { player, selectEnemy } = useGameStore();
  const { getRandomEnemies, getRandomBoss } = useEnemy();
  const stageData = useTimelineStore((state) => state.stageData);
  const currentStage = useTimelineStore((state) => state.currentStage);
  const [isPicking, setIsPicking] = useState(false);

  useEffect(() => {
    if (stageData?.isBoss) {
      const boss = getRandomBoss(player.level);
      if (boss) setEnemies([boss]);
    } else {
      const picked = getRandomEnemies(player.level, 3);
      setEnemies(picked);
    }
  }, []);

  const handleSelect = async (enemy: EnemyDefinition) => {
    if (isPicking) return;
    setIsPicking(true);
    // The server records the picked enemy (checked against the stage pointer it keeps)
    if (!useAdminStore.getState().sandbox) {
      try {
        const res = await pickEnemy(RunConfig.id, currentStage, enemy.key);
        if (!res.ok) toast.error(`Score tracking: ${res.error}`);
      } catch {
        toast.error("Score tracking: server unavailable");
      }
    }
    selectEnemy(enemy.key);
    onSelect();
  };

  return (
    <>
      {enemies.map((enemy) => (
        <EventCard
          key={enemy.key}
          title={enemy.name}
          image={enemy.image}
          frame={enemy.isBoss ? "boss" : "minion"}
          description={enemy.description}
          handleOnClick={() => handleSelect(enemy)}
        />
      ))}
    </>
  );
};

export default EnemyPickingSection;
