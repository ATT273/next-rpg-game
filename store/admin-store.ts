import { create } from "zustand";
import { RunConfig } from "@/data/run-config";
import { StageConfig } from "@/types/game";
import { Stats } from "@/types/player";

/** The sandbox only exists in the develop environment */
export const SANDBOX_AVAILABLE = process.env.NEXT_PUBLIC_ENVIRONMENT === "development";

/** Everything the sandbox can override. Leaving the sandbox restores all of it. */
const DEFAULTS = {
  sandbox: false,
  panelOpen: false,
  /** null = the stages of RunConfig */
  stages: null as StageConfig[] | null,
  forcedShopId: null as number | null,
  shopShowAll: false,
  /** Stat overrides per enemy key */
  enemyOverrides: {} as Record<string, Partial<Stats>>,
  /** "random", "none" or an item key */
  forcedDrop: "random",
  battleSpeed: 1,
};

type AdminState = typeof DEFAULTS & {
  /** Changing it remounts the current game screen */
  screenNonce: number;
  /** Changing it makes the battle replay jump to its end */
  skipNonce: number;
  set: (patch: Partial<typeof DEFAULTS>) => void;
  exit: () => void;
  remountScreen: () => void;
  skipBattle: () => void;
};

const useAdminStore = create<AdminState>()((set) => ({
  ...DEFAULTS,
  screenNonce: 0,
  skipNonce: 0,
  set: (patch) => set(patch),
  exit: () => set(DEFAULTS),
  remountScreen: () => set((state) => ({ screenNonce: state.screenNonce + 1 })),
  skipBattle: () => set((state) => ({ skipNonce: state.skipNonce + 1 })),
}));

export const getRunStages = () => useAdminStore.getState().stages ?? RunConfig.stages;

export default useAdminStore;
