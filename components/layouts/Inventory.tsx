"use client";

import { IShopItem } from "@/types/shop";
import { IInventoryItem } from "@/types/player";
import Image from "next/image";
import React, { useState } from "react";
import { Ellipsis } from "lucide-react";
import { cn } from "@/lib/utils";
import { RARITY_DATA } from "@/constants/items.constants";

const MENU_ITEM_CLASS = "w-full rounded px-2 py-1 text-left text-sm cursor-pointer";

function InventoryBlock({
  itemIndex,
  item,
  onItemUsed,
  onItemDropped,
  onHover,
}: {
  itemIndex?: number;
  item: IInventoryItem;
  onItemUsed?: (itemKey: string) => void;
  onItemDropped?: (instanceId: number) => void;
  onHover: (item: IShopItem | null) => void;
}) {
  const [isShowItemMenu, setIsShowItemMenu] = useState(false);
  const handleMenuBtnClick = () => {
    setIsShowItemMenu(!isShowItemMenu);
  };

  const handleUseItem = () => {
    setIsShowItemMenu(!isShowItemMenu);
    if (onItemUsed) onItemUsed(item.key);
  };

  const handleDropItem = () => {
    setIsShowItemMenu(!isShowItemMenu);
    if (onItemDropped) onItemDropped(item.instanceId);
  };

  return (
    <div
      className={cn("relative group border-2", RARITY_DATA[item.rarity]?.borderColor)}
      onMouseEnter={() => onHover(item)}
      onMouseLeave={() => {
        onHover(null);
        setIsShowItemMenu(false);
      }}
      onClick={() => onHover(item)}
    >
      <div className="size-16 overflow-hidden">
        <Image src={item.image} alt={item.key} width={300} height={300} className="item-thumb" />
      </div>
      {item.qty > 1 && <div className="item-qty">{item.qty}</div>}
      <button
        type="button"
        aria-label="Item menu"
        aria-expanded={isShowItemMenu}
        className="absolute top-0 right-0 block lg:hidden group-hover:block rounded-bl border-b border-l border-[#a8843f] bg-[#2a2623]/90 px-0.5 text-[#e6c878] cursor-pointer"
        onClick={handleMenuBtnClick}
      >
        <Ellipsis className="size-4" />
      </button>
      {isShowItemMenu && (
        // Same dark iron + bronze look as the buttons; z-20 keeps it above the neighbouring slots
        <ul className="absolute top-5 left-0 z-20 w-28 rounded-md border-2 border-[#a8843f] bg-[#2a2623] p-1 text-[#f3e6c8] shadow-lg shadow-black/50">
          {item.isConsumable && (
            <li>
              <button type="button" className={cn(MENU_ITEM_CLASS, "hover:bg-[#f3e6c8]/15")} onClick={handleUseItem}>
                Use item
              </button>
            </li>
          )}
          <li>
            <button
              type="button"
              className={cn(MENU_ITEM_CLASS, "hover:bg-[#933529] disabled:opacity-50 disabled:cursor-not-allowed")}
              onClick={handleDropItem}
              disabled={!onItemDropped}
            >
              Drop item
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

export default InventoryBlock;
