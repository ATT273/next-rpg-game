import { useSkillContext } from "@/app/(game)/_components/SkillProvider";
import { buttonClass } from "@/constants/css.constants";
import { RARITY_DATA } from "@/constants/items.constants";
import { cn } from "@/lib/utils";
import { IShopItem } from "@/types/shop";
import { Dialog, DialogPanel, DialogTitle, DialogBackdrop, Button } from "@headlessui/react";
import ItemImageBlock from "../shared/ItemImageBlock";

interface DropItemDialogProps {
  item: IShopItem;
  isOpen: boolean;
  setIsOpen: (value: boolean) => void;
  handleLeave: () => void;
  handleTake: () => void;
  /** Current inventory size, to warn when there is no room for the item */
  inventoryCount?: number;
  inventoryMax?: number;
}
const DropItemDialog = ({
  item,
  isOpen,
  setIsOpen,
  handleLeave,
  handleTake,
  inventoryCount,
  inventoryMax = 6,
}: DropItemDialogProps) => {
  const { allSkillsMap } = useSkillContext();
  const rarity = RARITY_DATA[item.rarity];
  const isInventoryFull = inventoryCount !== undefined && inventoryCount >= inventoryMax;

  const renderStats = (item: IShopItem) => {
    let stats = [];
    for (const stat in item.stats) {
      if (item.stats.hasOwnProperty(stat)) {
        stats.push(
          <p className="pl-2" key={stat}>
            -{`${stat}: ${item.stats[stat as keyof typeof item.stats]}`}
          </p>,
        );
      }
    }
    return stats;
  };
  return (
    <Dialog open={isOpen} onClose={() => setIsOpen(false)} className="relative z-50" as="div">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
        <DialogPanel className="frame-card panel-bg w-full max-w-sm space-y-4 p-8 shadow-2xl">
          <DialogTitle className="text-center text-xl font-bold">Drop item</DialogTitle>
          <div className="w-full flex flex-col gap-4 justify-center items-center">
            <p className="text-lg font-semibold">{item.name}</p>
            <p className={cn("text-sm font-semibold uppercase tracking-wide", rarity?.textColor)}>
              {rarity?.label ?? item.rarity}
            </p>
            <ItemImageBlock item={item} />
            <div>
              <p>
                <span className="font-semibold">Price: </span>
                {item.price} 🪙
              </p>
              <p>
                <span className="font-semibold">Item level: </span>
                {item.itemLevel}
                {item.lvlRequired > 1 && <span> (requires player Lvl {item.lvlRequired})</span>}
              </p>
              {Object.keys(item.stats).length > 0 && (
                <div>
                  <p>Stats: </p>
                  {renderStats(item)}
                </div>
              )}
              {item.skills.length > 0 && (
                <div>
                  <p className="font-semibold">Skills granted: </p>
                  <ul>
                    {item.skills.map((skill) => (
                      <li key={skill}> - {allSkillsMap[skill]?.name || skill}</li>
                    ))}
                  </ul>
                </div>
              )}
              {item.description && <p className="mt-2 italic max-w-xs">{item.description}</p>}
            </div>
            {inventoryCount !== undefined && (
              <p className={cn("text-sm", isInventoryFull ? "text-red-700 font-semibold" : "text-stone-600")}>
                Inventory {inventoryCount}/{inventoryMax}
                {isInventoryFull && " - full, drop an item to take this one"}
              </p>
            )}
          </div>
          <div className="w-full flex gap-4 justify-center">
            <Button className={buttonClass("secondary", "md")} onClick={handleLeave}>
              Leave
            </Button>
            <Button className={buttonClass("primary", "md")} onClick={handleTake}>
              Take
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default DropItemDialog;
