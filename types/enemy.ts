import { ActiveBuff, BonusStats, IInventoryItem, SkillDefinition, Skills, Stats } from "./player";
import { ItemRarity } from "./shop";

type Enemy = {
  type: string;
  key: string;
  name: string;
  description: string;
  image: string;
  xp: number;
  score: number;
  gold: number;
  matchLvl: number[];
  stats: Stats;
  bonusStats: BonusStats;
  activeBuffs: ActiveBuff[];
  items: IInventoryItem[];
  skills: Skills[];
  dropRarity: ItemRarity;
  isBoss: boolean;
};

/** Skill definition owned by an enemy: same shape as a class skill, plus the fixed level the enemy casts it at */
type EnemySkillDefinition = SkillDefinition & { level: number };

/** Static enemy data (data/enemies.ts). Becomes an `Enemy` once its skills are resolved before a battle. */
type EnemyDefinition = Omit<Enemy, "skills"> & { skills: EnemySkillDefinition[] };

export type { Enemy, EnemyDefinition, EnemySkillDefinition };
