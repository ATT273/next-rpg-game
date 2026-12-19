export interface RunConfigType {
  id: string;
  name: string;
  stages: StageConfig[];
  minLevel: number;
}

export interface StageConfig {
  type: EncounterType;
  shopId?: number;
  isBoss?: boolean;
  /** Enemy keys allowed at this stage (server-validated). Optional: falls back to the isBoss rule. */
  enemyPool?: string[];
}

export type EncounterType = "battle" | "shop" | "forge";
