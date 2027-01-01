import { RARITY_DATA } from "@/constants/items.constants";
import { cn } from "@/lib/utils";
import { IShopItem } from "@/types/shop";
import Image from "next/image";
import React from "react";

interface ItemImageBlockProps {
  item: IShopItem;
  className?: string;
}

const ItemImageBlock = ({ item, className }: ItemImageBlockProps) => {
  return (
    <div
      className={cn(
        "relative shrink-0 size-20 md:size-37.5 overflow-hidden box-content border-3",
        RARITY_DATA[item.rarity]?.borderColor,
        RARITY_DATA[item.rarity]?.glow,
        className,
      )}
    >
      {/* Fills the frame completely, whatever its size */}
      {item.image && <Image src={item.image} alt={item.name} fill sizes="150px" className="object-cover" />}
    </div>
  );
};

export default ItemImageBlock;
