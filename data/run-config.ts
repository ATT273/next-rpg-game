import { RunConfigType } from "@/types/game";

export const RunConfig: RunConfigType = {
  id: "beginner-run",
  name: "The beginning",
  background: "/images/background/beginner_run_bg.webp",
  minLevel: 1,
  stages: [
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "shop",
      shopId: 1,
    },
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "forge",
    },
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "battle",
      isBoss: false,
    },
    {
      type: "shop",
      shopId: 1,
    },
    {
      type: "battle",
      isBoss: true,
    },
  ],
};

/** Registry of all runs (maps). The server only accepts ids listed here. */
export const RUN_CONFIGS: Record<string, RunConfigType> = {
  [RunConfig.id]: RunConfig,
};
export const FIRST_RUN_CONFIG_ID = RunConfig.id;

export const StageConfigTypes = {
  battle: "battle",
  shop: "shop",
  forge: "forge",
} as const;
