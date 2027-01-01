import { StaticImageData } from "next/image";
import { IShopItem } from "./shop";
import { BuffKey } from "@/constants/buffs.constants";
import { extendWith } from "lodash";

type Player = {
  type: string;
  name: string;
  image: StaticImageData;
  plClass: string;
  level: number;
  exp: number;
  levelExp: number;
  stats: Stats;
  bonusStats: BonusStats;
  activeBuffs: ActiveBuff[];
  // buffs: Record<string, number>,
  items: IInventoryItem[];
  skills: Skills[];
  gold: number;
  skillPoints: number;
};

// ITEM
export interface IInventoryItem extends IShopItem {
  instanceId: number;
}

// STATS
/** A skill's own numbers for a buff of BUFFS. Value is always positive: the buff's type decides the sign. */
type SkillBuffDefinition = {
  key: BuffKey;
  value: number[]; // Level 1, 2, 3
  duration: number[]; // Level 1, 2, 3, counted in turns of the fighter holding the buff
};

/** SkillBuffDefinition at the skill's current level */
type SkillBuff = { key: BuffKey; value: number; duration: number };

/** A buff/debuff currently on a fighter */
type ActiveBuff = {
  key: BuffKey;
  sourceSkillKey: string;
  value: number; // Final value, computed from the caster's stats when cast
  duration: number; // Turns left
  isNew: boolean; // Cast on self during the current turn: this turn does not count
};

type Stats = {
  hp: number;
  mp: number;
  maxHP: number;
  maxMP: number;
  atk: number;
  def: number;
  spd: number;
  int: number;
};

type BonusStats = {
  maxHP: number;
  maxMP: number;
  atk: number;
  def: number;
  spd: number;
  int?: number;
  hp?: number;
  mp?: number;
};

// SKILL
// Skill trigger
type SkillTrigger = {
  type: string[]; // can_use | on_battle_start | on_turn_start | every_n_turn | on_hp_below | on_hit | on_enemy_below
  threshHold: number; // can_use, on_hit, on_battle_start: thresh hold = 0
};

// Base skill definition stored in classes.ts (static data)
type SkillDefinition = {
  key: string;
  name: string;
  type?: SkillType;
  level?: number;
  target: string;
  description: string;
  required?: string | null;
  cost: number[]; // Level 1, 2, 3
  effects: { stats: string; value: number[] }[];
  amplified?: number[];
  buffs?: SkillBuffDefinition[];
  image?: string;
  trigger: SkillTrigger;
  priority: number;
};

// Runtime skill used in game (dynamic data)
type Skills = {
  key: string;
  type: SkillType;
  level: number; // Current skill level (1-3)
  amplified?: number;
  name: string;
  target: string;
  cost: number;
  description: string;
  effects: { stats: string; value: number }[];
  buffs: SkillBuff[];
  trigger: SkillTrigger;
  priority: number;
  image?: string;
};

// Tracks reactive-trigger firing state, separate from ActiveBuff (which tracks
// buff *duration*, not "has this trigger condition fired since it last reset").
type TriggerCounter = {
  [skillKey: string]: {
    // True once the skill has fired while its condition holds; cleared (hysteresis)
    // once the condition becomes false again, allowing it to re-fire next time
    // the condition becomes true. Used by on_hp_below / on_enemy_below / on_battle_start.
    armed: boolean;
    // Turn (per-side counter, e.g. turn.player) on which this skill last fired.
    lastFiredTurn: number;
  };
};

/** Value of Player.type / Enemy.type */
type FighterSide = "player" | "com";

type ActionType = {
  type: string;
  value: number;
  source: string;
  target: FighterSide; // The side the effect is shown on
  effects?: { type: string; value: number }[]; // For multi-effect skills
};

type SkillType = "physical" | "magical" | undefined;

type SkillTreeNode = {
  key: string;
  parent: string | null;
  children: SkillTreeNode[];
  data: SkillDefinition;
};

/** fromItem: the skill was granted by an item (not learned by the character), so it leaves with that item */
export type SkillLevel = Record<string, { key: string; level: number; fromItem?: boolean }>;

export type {
  Stats,
  ActiveBuff,
  SkillBuff,
  SkillBuffDefinition,
  FighterSide,
  Player,
  BonusStats,
  Skills,
  SkillDefinition,
  TriggerCounter,
  ActionType,
  SkillType,
  SkillTreeNode,
};
