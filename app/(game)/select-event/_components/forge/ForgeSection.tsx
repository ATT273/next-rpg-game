"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/constants/css.constants";
import { IInventoryItem } from "@/types/player";
import { getStageData } from "@/hooks/use-game";
import useTimelineStore from "@/store/timeline-store";
import ForgeResult from "@/components/dialogs/forge-item-dialog/ForgeResult";
import ItemsSelection from "@/components/dialogs/forge-item-dialog/ItemsSelection";

const ForgeSection = () => {
  const router = useRouter();
  const { setCurrentStage, setStageData } = useTimelineStore();
  const currentStage = useTimelineStore((state) => state.currentStage);

  const [itemsToForge, setItemsToForge] = useState<IInventoryItem[]>([]);
  const [forgeResult, setForgeResult] = useState<{ forgedItem: IInventoryItem; sourceItem: IInventoryItem }>();
  const [showForgeResult, setShowForgeResult] = useState<boolean>(false);

  const onSelectItemToForge = (item: IInventoryItem) => {
    setItemsToForge((prev) => [...prev, item]);
  };

  const onRemoveForgeItem = (id: number) => {
    const newItems = itemsToForge.filter((item) => item.instanceId !== id);
    setItemsToForge(newItems);
  };

  const onItemForged = (forgedItem: IInventoryItem, sourceItem: IInventoryItem) => {
    setForgeResult({ forgedItem, sourceItem });
    setShowForgeResult(true);
  };

  const backToItemsSelection = () => {
    setShowForgeResult(false);
    setItemsToForge([]);
  };

  const handleDone = () => {
    const newStage = currentStage + 1;
    const stageData = getStageData(newStage);
    setCurrentStage(newStage);
    setStageData(stageData);
    router.push("/select-event");
  };

  return (
    <div className="max-w-lg w-full flex flex-col gap-4 justify-center items-center p-12 rounded-md">
      <p className="text-stone-600 text-lg text-center">
        Combine 2 copies of the same item with the same item level into 1 copy that is one level higher (max level 5). Cost: 10G
      </p>
      {!showForgeResult && (
        <ItemsSelection
          itemsToForge={itemsToForge}
          onItemForged={onItemForged}
          onRemoveForgeItem={onRemoveForgeItem}
          onSelectItemToForge={onSelectItemToForge}
        />
      )}
      {forgeResult && showForgeResult && (
        <ForgeResult forgedItem={forgeResult.forgedItem} currentItem={forgeResult.sourceItem} />
      )}
      <div className="w-full flex gap-4 justify-center">
        {!showForgeResult ? (
          <button
            className={buttonClass("primary", "md")}
            onClick={handleDone}
          >
            Done
          </button>
        ) : (
          <button
            className={buttonClass("secondary", "md")}
            onClick={backToItemsSelection}
          >
            Back
          </button>
        )}
      </div>
    </div>
  );
};

export default ForgeSection;
