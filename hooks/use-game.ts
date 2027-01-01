import enemies from "@/data/enemies";
import items from "@/data/items";
import { SkillLevel,
  ActionType,
  FighterSide,
  IInventoryItem,
  Player,
  SkillDefinition,
  Skills,
  SkillTreeNode,
  SkillType,
  TriggerCounter,
} from "@/types/player";
import { IShopItem } from "@/types/shop";
import { Enemy } from "@/types/enemy";
import * as _ from "lodash";
import { LogSegment } from "@/types/battle-timeline";
import { SKILL_TARGET, SKILL_TRIGGER_TYPE, SKILL_TYPE_PRIORITY, WIN_CONDITION_STATUS } from "@/data/data";
import { applySkillBuffs, getBuffTotal } from "@/hooks/use-buff";
import { MAX_ITEM_LEVEL } from "@/constants/items.constants";
import { getRunStages } from "@/store/admin-store";
import { classes } from "@/data/classes";
import useSkill from "@/hooks/use-skill";

/** Both Player and Enemy carry items/activeBuffs, so combat math (normalAttack,
 * skillUsing) can read bonus/buff stats off either side symmetrically. */
const getCombatBonusStats = (actor: Player | Enemy) => getBonusStats(actor.items ?? []);

const getEvent = (id: number) => {
  const eventIdsList = [1, 2, 3];
  const filterEvents = eventIdsList.filter((event) => event !== id);
  const randomIdx = Math.floor(Math.random() * filterEvents.length);
  return filterEvents[randomIdx];
};

export const getRandomEnemy = (key: string | "", level: number) => {
  const filterEnemies = enemies.filter((enemy) => enemy.key !== key && enemy.matchLvl.includes(level));
  const randomIdx = Math.floor(Math.random() * filterEnemies.length);
  return _.cloneDeep(filterEnemies[randomIdx]);
  // return JSON.parse(JSON.stringify(filterEnemies[randomIdx]))
};

export const getEnemy = (key: string) => {
  const filterEnemies = enemies.filter((enemy) => enemy.key === key);
  return _.cloneDeep(filterEnemies.length > 0 ? filterEnemies[0] : undefined);
  // return JSON.parse(JSON.stringify(filterEnemies[randomIdx]))
};

export const normalAttack = (attacker: Player | Enemy, target: Player | Enemy) => {
  const attackerBonusStats = getCombatBonusStats(attacker);
  const targetBonusStats = getCombatBonusStats(target);
  const atkOfAttacker = Math.max(0, attacker.stats.atk + attackerBonusStats.atk + getBuffTotal(attacker, "atk"));
  const defOfTarget = Math.max(0, target.stats.def + targetBonusStats.def + getBuffTotal(target, "def"));

  const dmgDealed = Math.round(Math.max(0, atkOfAttacker - defOfTarget) * 10) / 10;
  let type = attacker.type;
  const newHp = target.stats.hp - dmgDealed < 0 ? 0 : target.stats.hp - dmgDealed;
  target.stats.hp = Math.round(newHp * 10) / 10;
  const actions: ActionType[] = [
    { type: "atk", value: dmgDealed, source: attacker.type, target: target.type as FighterSide },
  ];
  const combatLog: LogSegment[] = [`${attacker.name} deals ${dmgDealed} `, { text: "physical damage", kind: "physical" }];
  return { attacker, target, type, combatLog, actions };
};

/**
 * Calculates the amplified skill damage based on skill type and character stats
 *
 * @param baseValue - The base damage value of the skill
 * @param skillType - The type of skill ('physical' or 'magical')
 * @param attacker - The player using the skill
 * @param amplified - The amplification multiplier (default: 1.0)
 *
 * @returns The calculated skill damage after applying stat-based amplification (rounded to 1 decimal place)
 *
 * @functionality
 * - Physical skills: Amplified by attacker's ATK stat
 * - Magical skills: Amplified by attacker's INT stat
 * - Formula: baseValue + (stat * amplified)
 * - Result is rounded to 1 decimal place
 */
export const calculateSkillValue = (
  baseValue: number,
  skillType: SkillType,
  attacker: Player | Enemy,
  amplified: number = 1.0,
) => {
  const bonusStats = getCombatBonusStats(attacker);

  let result = 0;
  if (skillType === "physical") {
    const totalAtk = Math.max(0, attacker.stats.atk + bonusStats.atk + getBuffTotal(attacker, "atk"));
    result = Math.abs(baseValue) + totalAtk * amplified;
  } else if (skillType === "magical") {
    const totalInt = Math.max(0, attacker.stats.int + (bonusStats.int || 0) + getBuffTotal(attacker, "int"));
    result = Math.abs(baseValue) + totalInt * amplified;
  } else {
    // If skill type is undefined, return base value
    result = Math.abs(baseValue);
  }

  // Round to 1 decimal place
  return Math.round(result * 10) / 10;
};

/**
 * Casts a skill: instant damage/heal first (`effects`), then its buffs and debuffs (`buffs`). Mutates both fighters.
 * Without `amplified`, damage scales with the full stat (x1) and buffs keep their base value.
 */
export const skillUsing = (attacker: Player | Enemy, target: Player | Enemy, skill: Skills) => {
  const combatLog: LogSegment[] = [`${attacker.name} used `, { text: skill.name, kind: "skill" }];
  const actions: ActionType[] = [];
  const instantValue = _.sumBy(
    skill.effects.filter((fx) => fx.stats === "hp"),
    (fx) => calculateSkillValue(fx.value, skill.type, attacker, skill.amplified ?? 1.0),
  );
  const getBuffValue = (baseValue: number) =>
    calculateSkillValue(baseValue, skill.type, attacker, skill.amplified ?? 0);

  attacker.stats.mp -= skill.cost;

  if (instantValue > 0 && skill.target === SKILL_TARGET.ENEMY) {
    const defOfTarget = Math.max(
      0,
      target.stats.def + getCombatBonusStats(target).def + getBuffTotal(target, "def"),
    );
    const dmgDealed = Math.round(Math.max(0, instantValue - defOfTarget) * 10) / 10;
    target.stats.hp = Math.round(Math.max(0, target.stats.hp - dmgDealed) * 10) / 10;
    const damageKind = skill.type === "magical" ? "magical" : "physical";
    actions.push({
      type: skill.type === "magical" ? "int" : "atk",
      value: dmgDealed,
      source: attacker.type,
      target: target.type as FighterSide,
    });
    combatLog.push(` => deals ${dmgDealed} `, { text: `${damageKind} damage`, kind: damageKind });
  }

  if (instantValue > 0 && skill.target === SKILL_TARGET.SELF) {
    const healAmount = _.round(Math.max(0, Math.min(instantValue, attacker.stats.maxHP - attacker.stats.hp)), 1);
    attacker.stats.hp = _.round(attacker.stats.hp + healAmount, 1);
    actions.push({ type: "hpBff", value: healAmount, source: attacker.type, target: attacker.type as FighterSide });
    combatLog.push(" => ", { text: `restores ${healAmount} HP`, kind: "heal" });
  }

  // A dead target can't be debuffed
  if (target.stats.hp > 0 && skill.buffs.length > 0) {
    const applied = applySkillBuffs(skill, attacker, target, getBuffValue);
    combatLog.push(...applied.combatLog);
    // The instant number matters most: buff icons are only shown for skills without one
    if (actions.length === 0) actions.push(...applied.actions);
  }

  return { attacker, target, combatLog, actions };
};

/**
 * Calculates the final execution priority of a skill for a given trigger type.
 * Combines the trigger type's base priority (survival/finisher triggers rank
 * above routine ones) with the skill's own priority (tie-breaker among skills
 * sharing the same trigger type).
 *
 * Kept as its own function so future context-aware adjustments (e.g. boosting
 * a heal's priority when HP is critically low) can be added without touching callers.
 */
export const calculateFinalPriority = (skill: Skills, triggerType: string): number => {
  const basePriority = SKILL_TYPE_PRIORITY[triggerType] ?? 0;
  return basePriority + skill.priority;
};

/**
 * Buckets a skill list by trigger type. A skill with multiple trigger types
 * (trigger.type.length > 1) appears in every bucket it declares - evaluated
 * independently per type (see eligibility functions below). Built once per
 * battle since skills/trigger data don't change mid-battle.
 */
export const classifySkillsByTrigger = (skills: Skills[]): Record<string, Skills[]> => {
  const buckets: Record<string, Skills[]> = {};
  skills.forEach((skill) => {
    skill.trigger.type.forEach((triggerType) => {
      if (!buckets[triggerType]) buckets[triggerType] = [];
      buckets[triggerType].push(skill);
    });
  });
  return buckets;
};

export type EligibleSkill = { skill: Skills; triggerType: string };

const hpPercent = (stats: { hp: number; maxHP: number }): number =>
  stats.maxHP > 0 ? (stats.hp / stats.maxHP) * 100 : 0;

/** on_hp_below: eligible when the skill OWNER's own HP% is below trigger.threshHold
 *  AND the skill is not currently armed (hysteresis - must rise back above
 *  threshold before it can fire again). Early-skips if bucket is empty. */
export const getOnHpBelowEligible = (
  skills: Skills[] | undefined,
  owner: Player | Enemy,
  triggerCounter: TriggerCounter,
): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  return skills
    .filter((skill) => hpPercent(owner.stats) < skill.trigger.threshHold)
    .filter((skill) => !(triggerCounter[skill.key]?.armed ?? false))
    .map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.ON_HP_BELOW }));
};

/** on_enemy_below: eligible when the OPPONENT's HP% is below trigger.threshHold
 *  AND not currently armed. Early-skips if bucket is empty. */
export const getOnEnemyBelowEligible = (
  skills: Skills[] | undefined,
  opponent: Player | Enemy,
  triggerCounter: TriggerCounter,
): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  return skills
    .filter((skill) => hpPercent(opponent.stats) < skill.trigger.threshHold)
    .filter((skill) => !(triggerCounter[skill.key]?.armed ?? false))
    .map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.ON_ENEMY_BELOW }));
};

/** can_use: MP-gate only - existing default behavior, every skill in the bucket
 *  is always "eligible" here; the actual MP check stays at execution time in
 *  the turn loop (`if (mp < cost) continue`), identical to today. No hysteresis. */
export const getCanUseEligible = (skills: Skills[] | undefined): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  return skills.map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.CAN_USE }));
};

/** on_battle_start: eligible only on the owner's very first turn AND not already
 *  armed (armed check makes it a permanent one-shot latch, see updateTriggerCounter). */
export const getOnBattleStartEligible = (
  skills: Skills[] | undefined,
  ownerTurnNumber: number,
  triggerCounter: TriggerCounter,
): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  if (ownerTurnNumber !== 1) return [];
  return skills
    .filter((skill) => !(triggerCounter[skill.key]?.armed ?? false))
    .map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.ON_BATTLE_START }));
};

/** on_turn_start: eligible every turn, unconditionally, no hysteresis. */
export const getOnTurnStartEligible = (skills: Skills[] | undefined): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  return skills.map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.ON_TURN_START }));
};

/** every_n_turn: eligible when the owner's per-side turn count is a positive
 *  multiple of threshHold (turn 2, 4, 6... for threshHold=2). No hysteresis
 *  needed - the modulo check itself already prevents refiring on off-turns. */
export const getEveryNTurnEligible = (skills: Skills[] | undefined, ownerTurnNumber: number): EligibleSkill[] => {
  if (!skills || skills.length === 0) return [];
  return skills
    .filter((skill) => skill.trigger.threshHold > 0 && ownerTurnNumber % skill.trigger.threshHold === 0)
    .map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.EVERY_N_TURN }));
};

/** on_hit: eligible only when `wasHitByNormalAttack` is true this action phase
 *  (set when struck by a plain normalAttack, consumed after this check - see
 *  turn loop). No hysteresis beyond the one-shot flag itself. */
export const getOnHitEligible = (skills: Skills[] | undefined, wasHitByNormalAttack: boolean): EligibleSkill[] => {
  if (!skills || skills.length === 0 || !wasHitByNormalAttack) return [];
  return skills.map((skill) => ({ skill, triggerType: SKILL_TRIGGER_TYPE.ON_HIT }));
};

/**
 * Assembles this turn's full eligible-skill candidate pool by calling each
 * per-trigger-type function against its own bucket, then dedupes by skill key
 * (a skill matching >1 trigger type keeps only its highest-priority match).
 * Does NOT mutate triggerCounter (pure read) and does NOT execute/sort -
 * the turn loop sorts the returned list by calculateFinalPriority and executes.
 */
export const getEligibleSkills = (
  buckets: Record<string, Skills[]>,
  owner: Player | Enemy,
  opponent: Player | Enemy,
  ownerTurnNumber: number,
  triggerCounter: TriggerCounter,
  wasHitByNormalAttack: boolean,
): EligibleSkill[] => {
  const candidates: EligibleSkill[] = [
    ...getOnHpBelowEligible(buckets[SKILL_TRIGGER_TYPE.ON_HP_BELOW], owner, triggerCounter),
    ...getOnEnemyBelowEligible(buckets[SKILL_TRIGGER_TYPE.ON_ENEMY_BELOW], opponent, triggerCounter),
    ...getOnHitEligible(buckets[SKILL_TRIGGER_TYPE.ON_HIT], wasHitByNormalAttack),
    ...getOnTurnStartEligible(buckets[SKILL_TRIGGER_TYPE.ON_TURN_START]),
    ...getEveryNTurnEligible(buckets[SKILL_TRIGGER_TYPE.EVERY_N_TURN], ownerTurnNumber),
    ...getOnBattleStartEligible(buckets[SKILL_TRIGGER_TYPE.ON_BATTLE_START], ownerTurnNumber, triggerCounter),
    ...getCanUseEligible(buckets[SKILL_TRIGGER_TYPE.CAN_USE]),
  ];

  // Dedupe: a skill may appear once per matching trigger type (only possible
  // once a skill declares >1 trigger.type - none do today). Keep the
  // candidate with the highest calculateFinalPriority so a future multi-type
  // skill is never cast twice in the same turn.
  const bestByKey = new Map<string, EligibleSkill>();
  candidates.forEach((candidate) => {
    const existing = bestByKey.get(candidate.skill.key);
    if (
      !existing ||
      calculateFinalPriority(candidate.skill, candidate.triggerType) >
        calculateFinalPriority(existing.skill, existing.triggerType)
    ) {
      bestByKey.set(candidate.skill.key, candidate);
    }
  });

  return Array.from(bestByKey.values());
};

/**
 * Reconciles triggerCounter for hysteresis-gated trigger types (on_hp_below,
 * on_enemy_below, on_battle_start) after this turn's actions are resolved:
 * - Skills that just fired this turn (in `firedSkillKeys`) become armed.
 * - Skills whose condition is no longer true become un-armed (so they can
 *   fire again next time the condition becomes true).
 * on_hit/every_n_turn/on_turn_start/can_use skills are not tracked here (no
 * hysteresis semantics - on_hit uses the separate one-shot hit marker instead).
 */
export const updateTriggerCounter = (
  buckets: Record<string, Skills[]>,
  owner: Player | Enemy,
  opponent: Player | Enemy,
  ownerTurnNumber: number,
  triggerCounter: TriggerCounter,
  firedSkillKeys: Set<string>,
): TriggerCounter => {
  const next: TriggerCounter = { ...triggerCounter };
  const hysteresisTypes = [
    SKILL_TRIGGER_TYPE.ON_HP_BELOW,
    SKILL_TRIGGER_TYPE.ON_ENEMY_BELOW,
    SKILL_TRIGGER_TYPE.ON_BATTLE_START,
  ];

  hysteresisTypes.forEach((triggerType) => {
    (buckets[triggerType] ?? []).forEach((skill) => {
      const conditionTrue =
        triggerType === SKILL_TRIGGER_TYPE.ON_HP_BELOW
          ? hpPercent(owner.stats) < skill.trigger.threshHold
          : triggerType === SKILL_TRIGGER_TYPE.ON_ENEMY_BELOW
            ? hpPercent(opponent.stats) < skill.trigger.threshHold
            : ownerTurnNumber === 1;

      if (firedSkillKeys.has(skill.key)) {
        next[skill.key] = { armed: true, lastFiredTurn: ownerTurnNumber };
      } else if (!conditionTrue && next[skill.key]?.armed) {
        next[skill.key] = { ...next[skill.key], armed: false };
      }
    });
  });

  return next;
};

export const winCondition = (player: Player, com: Enemy) => {
  if (player.stats.hp === 0) {
    return {
      status: WIN_CONDITION_STATUS.LOSE,
      message: "You are defeated",
    };
  }
  if (com.stats.hp === 0) {
    return {
      status: WIN_CONDITION_STATUS.WIN,
      message: "You win",
    };
  }

  return {
    status: WIN_CONDITION_STATUS.CONTINUE,
    message: "continue",
  };
};

export const getBonusStats = (itemList: IShopItem[]) => {
  const bonusStats = {
    atk: 0,
    def: 0,
    spd: 0,
    maxHP: 0,
    maxMP: 0,
    int: 0,
  };
  if (itemList.length > 0)
    itemList.forEach((item) => {
      if (item.stats) {
        bonusStats.atk += item.stats.atk ?? 0;
        bonusStats.def += item.stats.def ?? 0;
        bonusStats.spd += item.stats.spd ?? 0;
        bonusStats.maxHP += item.stats.maxHP ?? 0;
        bonusStats.maxMP += item.stats.maxMP ?? 0;
        bonusStats.int += item.stats.int ?? 0;
      }
    });

  return bonusStats;
};

/**
 * Removes one copy of an item, along with the skills it granted that no remaining item still provides.
 * Skill points spent upgrading such a skill are given back.
 */
export const dropItem = (player: Player, skillLevelData: SkillLevel, instanceId: number) => {
  const dropped = player.items.find((item) => item.instanceId === instanceId);
  const items = player.items.filter((item) => item.instanceId !== instanceId);
  const lostKeys = (dropped?.skills ?? []).filter(
    (key) => skillLevelData[key]?.fromItem && !items.some((item) => (item.skills as string[]).includes(key)),
  );

  const newSkillLevelData = { ...skillLevelData };
  let refundedPoints = 0;
  lostKeys.forEach((key) => {
    refundedPoints += Math.max(0, newSkillLevelData[key].level - 1);
    newSkillLevelData[key] = { key, level: 0 };
  });

  return {
    player: {
      ...player,
      items,
      bonusStats: getBonusStats(items),
      skills: player.skills.filter((skill) => !lostKeys.includes(skill.key)),
      skillPoints: player.skillPoints + refundedPoints,
    },
    skillLevelData: newSkillLevelData,
  };
};

export const takeItem = (
  item: IShopItem,
  itemList: IInventoryItem[],
): { newInventory: IInventoryItem[]; message: string; isMaxQty: boolean; isAdded: boolean } => {
  let newInventory = _.cloneDeep(itemList);
  let message = "";
  let isMaxQty = false;
  let isAdded = false;
  if (newInventory.length < 6) {
    // const itemIndex = _.findIndex(newInventory, (pItem) => pItem.key === item.key);
    message = "item added";
    newInventory.push({
      ...item,
      instanceId: new Date().getTime(),
    });
    isAdded = true;

    // if (itemIndex > -1) {
    //   if (newInventory[itemIndex].qty === newInventory[itemIndex].maxQty) {
    //     isMaxQty = true;
    //     message = `You can only have ${newInventory[itemIndex].maxQty} of this item`;
    //   } else {
    //     newInventory[itemIndex].qty ? (newInventory[itemIndex].qty += 1) : 1;
    //     message = `${item.name} is added to your inventory`;
    //     return { newInventory, message, isMaxQty };
    //   }
    // } else {
    //   if (!isMaxQty) {
    //     item.qty ? (item.qty += 1) : 1;
    //     newInventory.push(item);
    //     message = `${item.name} is added to your inventory`;
    //   }
    // }
  } else {
    message = "Inventory is full. Please remove an item first";
    isMaxQty = true;
  }

  return { newInventory, message, isMaxQty, isAdded };
};

export const consumeItem = (player: Player, key: string) => {
  const stats = { ...player.stats };
  const selectedItem = items.find((item) => item.key === key);
  if (selectedItem && selectedItem.stats) {
    Object.keys(selectedItem.stats).forEach((key) => {
      if (selectedItem.stats) {
        if (
          stats[key as keyof typeof stats] + selectedItem.stats[key as keyof typeof selectedItem.stats]! >
          stats[`max${key.toUpperCase()}` as keyof typeof stats]!
        ) {
          stats[key as keyof typeof stats] = stats[`max${key.toUpperCase()}` as keyof typeof stats];
        } else stats[key as keyof typeof stats] += selectedItem.stats[key as keyof typeof selectedItem.stats]!;
      }
    });
  }

  return stats;
};

export const calculateCurrentLvlExp = (level: number) => {
  const exp = 50 * Math.pow(2, level - 1);
  return exp;
};

/**
 * Adds XP and levels up one threshold at a time: `exp` is the progress inside the current level and
 * each level-up spends that level's `levelExp` (100, 200, 400...), carrying the rest over.
 */
export const gainExp = (current: { level: number; exp: number; levelExp: number }, gained: number) => {
  let { level, exp, levelExp } = current;
  exp += gained;
  while (exp >= levelExp) {
    exp -= levelExp;
    level += 1;
    levelExp = calculateCurrentLvlExp(level + 1);
  }
  return { level, exp, levelExp };
};

/**
 * Creates a skill tree structure from a class's skills array
 *
 * @param skills - Array of skills from a class
 * @returns Array of skill tree nodes with parent-child relationships
 *
 * @structure
 * Each node contains:
 * - key: Unique identifier for the skill
 * - parent: Key of the parent skill (null for root skills)
 * - children: Array of child nodes (with the same structure recursively)
 * - data: Complete skill data object
 *
 * @example
 * Input: [
 *   { key: "backstab", required: null, ... },
 *   { key: "double_backstab", required: "backstab", ... }
 * ]
 * Output: [
 *   {
 *     key: "backstab",
 *     parent: null,
 *     children: [
 *       { key: "double_backstab", parent: "backstab", children: [], data: {...} }
 *     ],
 *     data: {...}
 *   }
 * ]
 */
export const buildSkillTree = (skills: SkillDefinition[]) => {
  // Create a map for quick lookup
  const nodeMap: { [key: string]: SkillTreeNode } = {};

  // Initialize all nodes
  skills.forEach((skill) => {
    nodeMap[skill.key] = {
      key: skill.key,
      parent: (skill as any).required || null,
      children: [],
      data: skill,
    };
  });

  // Build parent-child relationships
  const rootNodes: SkillTreeNode[] = [];

  Object.values(nodeMap).forEach((node) => {
    if (node.parent) {
      // Add this node to its parent's children array
      const parentNode = nodeMap[node.parent];
      if (parentNode) {
        parentNode.children.push(node);
      }
    } else {
      // This is a root node (no parent)
      rootNodes.push(node);
    }
  });

  return rootNodes;
};

export const validateForgeItems = ({
  itemsInForgeSlot,
  selectedItem,
}: {
  itemsInForgeSlot: IInventoryItem[];
  selectedItem: IInventoryItem;
}): { goodToForge: boolean; message: string } => {
  if (itemsInForgeSlot.length >= 2) {
    return { goodToForge: false, message: "Forge slots are full. Remove an item first" };
  }

  if (selectedItem.itemLevel >= MAX_ITEM_LEVEL) {
    return { goodToForge: false, message: "This item is already at max level and cannot be forged further" };
  }

  if (itemsInForgeSlot.length === 0) {
    return { goodToForge: true, message: "good to forge" };
  }

  const firstItem = itemsInForgeSlot[0];

  if (firstItem.instanceId === selectedItem.instanceId) {
    return { goodToForge: false, message: "You selected this copy. Please select another copy" };
  }

  if (firstItem.key !== selectedItem.key) {
    return { goodToForge: false, message: "Please select 2 copies of the same item" };
  }

  if (firstItem.itemLevel !== selectedItem.itemLevel) {
    return { goodToForge: false, message: "Both items must have the same item level" };
  }

  return { goodToForge: true, message: "good to forge" };
};

/** Stats of an item forged up to `itemLevel`, computed from its base definition */
export const getForgedStats = (item: IShopItem, itemLevel: number): IShopItem["stats"] => {
  const baseItem = items.find((i) => i.key === item.key);
  return Object.fromEntries(
    Object.keys(item.stats).map((stat) => {
      const base = baseItem?.stats[stat as keyof typeof baseItem.stats] ?? 1;
      return [stat, Math.round(base * (1 + 0.25 * itemLevel)) + itemLevel];
    }),
  );
};

export const getAllSkillDefinitions = (): SkillDefinition[] =>
  Object.values(classes).flatMap((cls) => cls.skills as SkillDefinition[]);

/** Learns, at level 1, the skills carried by newly obtained items that the character doesn't have yet */
export const grantItemSkills = (skills: Skills[], skillLevelData: SkillLevel, newItems: IShopItem[]) => {
  const owned = new Set(skills.map((skill) => skill.key));
  const newKeys = _.uniq(newItems.flatMap((item) => item.skills as string[])).filter((key) => !owned.has(key));

  const updated = { ...skillLevelData };
  newKeys.forEach((key) => {
    updated[key] = { key, level: 1, fromItem: true };
  });

  const newDefs = getAllSkillDefinitions().filter((skill) => newKeys.includes(skill.key));
  const { convertSkillsToRuntime } = useSkill();
  return { skills: [...skills, ...convertSkillsToRuntime(newDefs, updated)], skillLevelData: updated };
};

export const forgeItems = (
  itemsToForge: IInventoryItem[],
  inventory: IInventoryItem[],
): { newInventory: IInventoryItem[]; forgedItem: IInventoryItem; message: string } => {
  const [itemA] = itemsToForge;
  const newItemLevel = itemA.itemLevel + 1;

  const forgedItem: IInventoryItem = {
    ...itemA,
    instanceId: new Date().getTime(),
    itemLevel: newItemLevel,
    stats: getForgedStats(itemA, newItemLevel),
  };

  const newInventory = inventory
    .filter((i) => i.instanceId !== itemA.instanceId && i.instanceId !== itemsToForge[1].instanceId)
    .concat(forgedItem);

  return {
    newInventory,
    forgedItem,
    message: `${itemA.name} forged to level ${newItemLevel}!`,
  };
};

// Run stages
export const getStageData = (index: number) => {
  return getRunStages()[index];
};

export const getGameEvent = getEvent;
