"use client";
import { useEffect, useMemo, useState } from "react";
import InventoryBlock from "./Inventory";
import * as _ from "lodash";
import useGameStore from "@/store/store";
import StatBlock from "../../app/(game)/battle/_components/StatBlock";
import { IShopItem } from "@/types/shop";
import { motion } from "framer-motion";
import { Button } from "@headlessui/react";
import SkillTreeDialog from "../dialogs/SkillTreeDialog";
import CursorFollowPanel from "../shared/CursorFollowPanel";
import { buildSkillTree, dropItem } from "@/hooks/use-game";
import useSkill from "@/hooks/use-skill";
import { SkillDefinition, SkillLevel, SkillTreeNode } from "@/types/player";
import { classes, MAX_LEVEL } from "@/data/classes";
import { usePathname } from "next/navigation";
import ItemInfoPanel from "@/app/(game)/select-event/_components/shop/ItemInfoPanel";

const CharacterStats = () => {
  const pathName = usePathname();
  const { updatePlayer, setSkillLevelData, skillLevelData, player: playerStore } = useGameStore();
  const [player, setPlayer] = useState(playerStore);
  const [hoverInfo, setHoverInfo] = useState<IShopItem | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [skillPoints, setSkillPoints] = useState(playerStore.skillPoints);
  const [tempSkillLevelData, setTempSkillLevelData] = useState<SkillLevel>();

  const { convertSkillsToRuntime } = useSkill();

  const isInBattle = pathName.includes("/battle");
  const hasSkillPoints = skillPoints > 0;
  // All skill definitions across every class, so skills learned from items
  // (which may belong to a different class' tree) are never dropped.
  const allSkillDefs: SkillDefinition[] = useMemo(() => {
    return Object.values(classes).flatMap((cls) => cls.skills as SkillDefinition[]);
  }, []);

  // Derived from the store's class: this component can stay mounted while a new character replaces the old one
  const currentSkillTree: SkillTreeNode[] = useMemo(() => {
    const playerClass = classes[playerStore.plClass as keyof typeof classes];
    return playerClass ? buildSkillTree(playerClass.skills as SkillDefinition[]) : [];
  }, [playerStore.plClass]);

  useEffect(() => {
    setPlayer(playerStore);
    setTempSkillLevelData(skillLevelData);
  }, [playerStore]);

  useEffect(() => {
    setSkillPoints(playerStore.skillPoints);
  }, [playerStore.skillPoints]);

  const handleDropItem = (instanceId: number) => {
    const result = dropItem(player, skillLevelData, instanceId);
    setSkillLevelData(result.skillLevelData);
    updatePlayer(result.player);
    setHoverInfo(null);
  };

  const handleIncreaseLevel = (skillKey: string) => {
    if (skillPoints === 0 || !tempSkillLevelData) return;
    if (tempSkillLevelData[skillKey].level >= MAX_LEVEL) return;

    setSkillPoints(skillPoints - 1);
    setTempSkillLevelData({
      ...tempSkillLevelData,
      [skillKey]: { ...tempSkillLevelData[skillKey], level: tempSkillLevelData[skillKey].level + 1 },
    });
  };
  const handleDecreaseLevel = (skillKey: string) => {
    if (!tempSkillLevelData) return;
    // Only points spent since the last confirm can be taken back
    const confirmedLevel = (key: string) => skillLevelData[key]?.level ?? 0;
    const currentLvl = tempSkillLevelData[skillKey].level;
    if (currentLvl <= confirmedLevel(skillKey)) return;
    // A prerequisite can't go back to 0 while a skill learned on top of it still holds points
    const hasPendingChild = allSkillDefs.some(
      (def) => def.required === skillKey && (tempSkillLevelData[def.key]?.level ?? 0) > confirmedLevel(def.key),
    );
    if (currentLvl === 1 && hasPendingChild) return;

    setSkillPoints(skillPoints + 1);
    setTempSkillLevelData({
      ...tempSkillLevelData,
      [skillKey]: { ...tempSkillLevelData[skillKey], level: currentLvl - 1 },
    });
  };
  const handleCloseSkillDialog = () => {
    setTempSkillLevelData(skillLevelData);
    setSkillPoints(player.skillPoints);
    setIsOpen(false);
  };
  const handleConfirmSkillSelection = () => {
    if (!tempSkillLevelData) return;

    // Convert every skill with level > 0 across ALL classes (not just the player's own
    // class tree), so skills learned from items belonging to another class' tree
    // (e.g. ice_shard from ice_book) are kept instead of being wiped out.
    const runtimeSkills = convertSkillsToRuntime(allSkillDefs, tempSkillLevelData);

    setSkillLevelData(tempSkillLevelData);
    updatePlayer({
      ...player,
      skills: runtimeSkills,
      skillPoints,
    });
    setIsOpen(false);
  };
  return (
    <>
      <div className="stats">
        <div className="player-stats">
          <div className="flex items-center justify-between item player-name">
            <p>
              <b className="text-2xl">{player.name}</b>
              {" - "}
              <span>Lvl {player.level}</span>
            </p>
            {playerStore.skillPoints > 0 && (
              <Button
                className="rounded-sm bg-emerald-800 text-white p-1 size-8 text-white cursor-pointer hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => setIsOpen(true)}
                disabled={isInBattle || !hasSkillPoints}
              >
                + {skillPoints}
              </Button>
            )}
          </div>
          <div className="pl-4">
            <p>
              <span className="font-bold">EXP:&nbsp;</span> ({player.exp}/{player.levelExp})
            </p>
            <p>
              <span className="font-bold">Gold:</span>&nbsp;{player.gold} 🪙
            </p>
          </div>
          <div className="pl-4">
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="hp" />
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="mp" />
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="atk" />
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="def" />
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="spd" />
            <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="int" />
          </div>
        </div>
      </div>
      <p className="text-bold text-lg">Inventory</p>
      <div className="flex justify-center flex-wrap w-56 gap-1">
        {Array.from({ length: 6 }, (_, i) => i).map((x) => {
          return player.items[x] ? (
            <InventoryBlock
              key={x}
              itemIndex={x}
              item={player.items[x]}
              // onItemUsed={handleUseItem}
              // The battle replay owns the player until Next, so a drop made now would be undone
              onItemDropped={isInBattle ? undefined : handleDropItem}
              onHover={setHoverInfo}
            />
          ) : (
            <div key={x} className="size-17 border-2 border-stone-800" onMouseEnter={() => setHoverInfo(null)} />
          );
        })}
        {hoverInfo && (
          <CursorFollowPanel>
            <ItemInfoPanel item={hoverInfo} />
          </CursorFollowPanel>
        )}
      </div>
      <SkillTreeDialog
        isOpen={isOpen}
        skillPoints={skillPoints}
        currentSkillTree={currentSkillTree}
        skillLevelData={tempSkillLevelData!}
        caster={playerStore}
        handleCloseSkillDialog={handleCloseSkillDialog}
        handleConfirmSkillSelection={handleConfirmSkillSelection}
        handleDecreaseLevel={handleDecreaseLevel}
        handleIncreaseLevel={handleIncreaseLevel}
      />
    </>
  );
};

export default CharacterStats;

const ItemInfo = ({ item }: { item: IShopItem }) => {
  return (
    <div className="bg-parchment text-stone-900 p-2 rounded-lg shadow-md">
      <p>
        <b>{item.name.toUpperCase()}</b>
      </p>
      <p>price: {item.price}</p>
      {Object.keys(item.stats).map((key) => {
        return <p key={key}>{`${key}: ${item.stats[key as keyof typeof item.stats]}`}</p>;
      })}
    </div>
  );
};
