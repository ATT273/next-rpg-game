import { useState } from "react";
import { motion } from "framer-motion";
import { IShopItem } from "@/types/shop";
import { Check, X } from "lucide-react";
import { buttonClass } from "@/constants/css.constants";
import ItemInfoPanel from "./ItemInfoPanel";
import CursorFollowPanel from "@/components/shared/CursorFollowPanel";
import ItemImageBlock from "@/components/shared/ItemImageBlock";

interface Props {
  item: IShopItem;
  playerGold: number;
  /** Returns false when the item could not be added to the cart */
  onItemSelect: (item: IShopItem) => boolean;
  onItemRemove: (item: IShopItem) => void;
}
const ItemBlock = ({ item, onItemSelect, onItemRemove, playerGold }: Props) => {
  const [itemSelected, setItemSelected] = useState<boolean>(false);
  const [hovered, setHovered] = useState<boolean>(false);

  return (
    <motion.div
      key={item.key}
      id={item.key}
      transition={{ duration: 0.1 }}
      whileHover={{ scale: 1.1, boxShadow: "0 6px 14px rgba(0,0,0,0.35)" }}
      className="relative w-full md:w-50 border p-4 bg-parchment flex flex-col gap-2 items-center justify-start rounded-xl z-10 hover:z-20"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div key={item.key} className="flex flex-row md:flex-col gap-2">
        <ItemImageBlock item={item} />
        <div className="h-20">
          <p>{item.name.toUpperCase()}</p>
          <p>{`price: ${item.price}`}</p>
        </div>
        <div className="flex gap-2 justify-center items-center">
          {itemSelected ? (
            <button
              aria-label="Remove from cart"
              className={buttonClass("danger", "icon")}
              onClick={() => {
                setItemSelected(false);
                onItemRemove(item);
              }}
            >
              <X className="size-5" />
            </button>
          ) : (
            <button
              aria-label="Add to cart"
              className={buttonClass("primary", "icon")}
              onClick={() => {
                if (onItemSelect(item)) setItemSelected(true);
              }}
              disabled={item.price > playerGold}
            >
              <Check className="size-5" />
            </button>
          )}
        </div>
      </div>
      {hovered && (
        <CursorFollowPanel>
          <ItemInfoPanel item={item} />
        </CursorFollowPanel>
      )}
    </motion.div>
  );
};

export default ItemBlock;
