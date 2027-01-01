"use client";
import React, { useEffect, useMemo, useState } from "react";
import useShop from "@/hooks/use-shop";
import useGameStore from "@/store/store";
import { IShopItem } from "@/types/shop";
import { Swords } from "lucide-react";
import { toast } from "sonner";
import { getRandomThree } from "@/utils";
import { buttonClass } from "@/constants/css.constants";
import ItemBlock from "./ItemBlock";
import Image from "next/image";

import useSkill from "@/hooks/use-skill";
import { SkillDefinition } from "@/types/player";
import { classes } from "@/data/classes";
import { useRouter } from "next/navigation";
import { getStageData, getBonusStats } from "@/hooks/use-game";
import useTimelineStore from "@/store/timeline-store";
import SkillProvider from "@/app/(game)/_components/SkillProvider";
import { useUIContext } from "@/app/(game)/_components/UIProvider";

const ShopSection = () => {
  const router = useRouter();
  const { updatePlayer, setSkillLevelData, selectedShop, player, selectShop } = useGameStore();
  const [shopItems, setShopItems] = useState<IShopItem[]>([]);
  const [shopName, setShopName] = useState<string>("");
  const [shopQuote, setShopQuote] = useState<string>("");
  const [shopDescription, setShopDescription] = useState<string>("");
  const [shopImage, setShopImage] = useState<string>("");
  const [cart, setCart] = useState<IShopItem[]>([]);
  const [playerGold, setPlayerGold] = useState<number>(player.gold || 0);
  const { resolveShopItems, getShop, getRandomShopId } = useShop();
  const { convertSkillsToRuntime } = useSkill();
  const { setCurrentStage, setStageData } = useTimelineStore();
  const currentStage = useTimelineStore((state) => state.currentStage);
  const { setShowLeftSidebar } = useUIContext();

  // Show the character sidebar (gold + inventory) while shopping; close it again when leaving the shop
  useEffect(() => {
    setShowLeftSidebar(true);
    return () => setShowLeftSidebar(false);
  }, []);

  const allSkills = useMemo(() => {
    const skillsArray: SkillDefinition[] = Object.values(classes).flatMap((cls) => cls.skills as SkillDefinition[]);
    return skillsArray;
  }, []);

  useEffect(() => {
    const shopId = getRandomShopId();
    selectShop(shopId);
  }, []);

  useEffect(() => {
    const allItems = resolveShopItems(selectedShop);
    if (allItems.length > 0) {
      const _shop = getShop(selectedShop);
      if (_shop) {
        setShopName(_shop.name);
        setShopQuote(_shop.quotes);
        setShopDescription(_shop.description ?? "");
        setShopImage(_shop.image);
      }
      const randomIndexes = getRandomThree(0, allItems.length - 1);
      setShopItems(randomIndexes ? randomIndexes.map((i) => allItems[i]) : allItems);
    }
  }, [selectedShop]);

  useEffect(() => {
    if (player.name) setPlayerGold(player.gold);
  }, [player]);

  const addToCart = (item: IShopItem) => {
    // Items already in the cart also take inventory slots
    if (player.items.length + cart.length >= 6) {
      toast.error("Please remove 1 item in your inventory first");
      return false;
    }
    setCart((prev) => [...prev, item]);
    setPlayerGold((prev) => prev - item.price);
    return true;
  };

  const removeItem = (item: IShopItem) => {
    setCart((prev) => prev.filter((cItem) => cItem.key !== item.key));
    setPlayerGold((prev) => prev + item.price);
  };

  const handleCloseShop = () => {
    if (cart.length > 0) {
      const freshPlayer = useGameStore.getState().player;

      const cartValue = cart.reduce((acc, cur) => {
        acc += cur.price;
        return acc;
      }, 0);

      if (cartValue > freshPlayer.gold) {
        toast.error("You don't have enough gold");
        return;
      }

      const freshSkillLevelData = useGameStore.getState().skillLevelData;

      const purchasedAt = new Date().getTime();
      const createInventoryItems = cart.map((item, index) => ({
        ...item,
        instanceId: purchasedAt + index,
      }));
      const newItems = [...freshPlayer.items, ...createInventoryItems];
      const bonusStats = getBonusStats(newItems);

      const existingSkillKeys = new Set(freshPlayer.skills.map((s) => s.key));
      const newSkillKeys = cart.flatMap((item) => item.skills).filter((key) => !existingSkillKeys.has(key));

      const updatedSkillLevelData = { ...freshSkillLevelData };
      newSkillKeys.forEach((key) => {
        updatedSkillLevelData[key] = { key, level: 1, fromItem: true };
      });

      const newSkillDefs = allSkills.filter((skill) => newSkillKeys.includes(skill.key));
      const runtimeSkills = convertSkillsToRuntime(newSkillDefs, updatedSkillLevelData);
      setSkillLevelData(updatedSkillLevelData);
      updatePlayer({
        ...freshPlayer,
        items: newItems,
        bonusStats,
        skills: [...freshPlayer.skills, ...runtimeSkills],
        gold: freshPlayer.gold - cartValue,
      });
    }
    setShowLeftSidebar(false);
    const newStage = currentStage + 1;
    const stageData = getStageData(newStage);
    setCurrentStage(newStage);
    setStageData(stageData);
    router.push("/select-event");
  };

  return (
    <SkillProvider>
      <div className="flex flex-col gap-4 justify-center items-center">
        <div className="flex flex-col items-center gap-2 text-center max-w-xl">
          {shopImage && (
            <Image src={shopImage} alt={shopName} width={96} height={96} className="size-24 rounded-full object-cover border" />
          )}
          <div className="text-2xl font-bold">{shopName}</div>
          {shopQuote && <p className="italic">&ldquo;{shopQuote}&rdquo;</p>}
          {shopDescription && <p className="text-sm text-stone-600">{shopDescription}</p>}
        </div>
        <div className="flex flex-col md:flex-row gap-4 justify-center items-center">
          {shopItems.map((item, index) =>
            item ? (
              <ItemBlock
                key={index}
                item={item}
                onItemSelect={addToCart}
                onItemRemove={removeItem}
                playerGold={playerGold}
              />
            ) : null,
          )}
        </div>
        <button
          className={buttonClass("success", "md", "w-full")}
          onClick={handleCloseShop}
        >
          <Swords className="size-5" /> Continue
        </button>
      </div>
    </SkillProvider>
  );
};

export default ShopSection;
