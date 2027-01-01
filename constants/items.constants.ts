export const MAX_ITEM_LEVEL = 5;
export const RARITY = {
  COMMON: "common",
  UNCOMMON: "uncommon",
  RARE: "rare",
  LEGENDARY: "legendary",
  EPIC: "epic",
};

// Low to high — index doubles as rarity rank for drop-weight calculations.
export const RARITY_ORDER = [RARITY.COMMON, RARITY.UNCOMMON, RARITY.RARE, RARITY.EPIC, RARITY.LEGENDARY];

// Each rank below the enemy's dropRarity is this many times more likely to drop.
export const RARITY_DROP_FALLOFF = 3;

// glow: soft outer glow in the rarity color (stronger for higher rarity); common has none
export const RARITY_DATA = {
  [RARITY.COMMON]: {
    label: "Common",
    borderColor: "border-gray-300",
    textColor: "text-gray-500",
    glow: "",
  },
  [RARITY.UNCOMMON]: {
    label: "Uncommon",
    borderColor: "border-green-500",
    textColor: "text-green-600",
    glow: "shadow-[0_0_8px_1px_rgba(34,197,94,0.55)]",
  },
  [RARITY.RARE]: {
    label: "Rare",
    borderColor: "border-blue-500",
    textColor: "text-blue-600",
    glow: "shadow-[0_0_10px_2px_rgba(59,130,246,0.6)]",
  },
  [RARITY.EPIC]: {
    label: "Epic",
    borderColor: "border-violet-500",
    textColor: "text-violet-600",
    glow: "shadow-[0_0_12px_3px_rgba(139,92,246,0.65)]",
  },
  [RARITY.LEGENDARY]: {
    label: "Legendary",
    borderColor: "border-orange-500",
    textColor: "text-orange-600",
    glow: "shadow-[0_0_14px_4px_rgba(249,115,22,0.7)]",
  },
};
