import { FatigueConfig } from "@/constants/battle.constants";
import { Enemy } from "@/types/enemy";
import { Player } from "@/types/player";

const roundHp = (hp: number) => Math.max(0, Math.round(hp * 10) / 10);

/** Total HP lost after `stack` fatigue rounds. Works in tenths, the precision HP is stored in. */
const getTotalFatigue = (startHp: number, stack: number, stepPercent: number): number =>
  Math.floor((Math.round(startHp * 10) * stepPercent * stack * (stack + 1)) / 200) / 10;

/** Damage of one fatigue round (stack 1, 2, 3...). A difference of totals, so rounding never adds up. */
export const getFatigueDamage = (startHp: number, stack: number, stepPercent: number): number =>
  roundHp(getTotalFatigue(startHp, stack, stepPercent) - getTotalFatigue(startHp, stack - 1, stepPercent));

/**
 * Applies fatigue at the end of a full round. Mutates both fighters' HP, ignores DEF.
 * Returns null while fatigue has not started.
 */
export const applyFatigue = (
  player: Player,
  enemy: Enemy,
  round: number,
  startHp: { player: number; enemy: number },
  config: FatigueConfig,
): { playerDamage: number; enemyDamage: number } | null => {
  const stack = round - (enemy.isBoss ? config.bossStart : config.start);
  if (stack <= 0) return null;

  // Who kept the larger share of their battle-start HP, not counting HP lost to fatigue so far
  const keptHp = (hp: number, start: number) =>
    Math.round((hp + getTotalFatigue(start, stack - 1, config.stepPercent)) * 10);
  const playerAhead =
    keptHp(player.stats.hp, startHp.player) * Math.round(startHp.enemy * 10) >
    keptHp(enemy.stats.hp, startHp.enemy) * Math.round(startHp.player * 10);

  const playerDamage = getFatigueDamage(startHp.player, stack, config.stepPercent);
  const enemyDamage = getFatigueDamage(startHp.enemy, stack, config.stepPercent);

  player.stats.hp = roundHp(player.stats.hp - playerDamage);
  enemy.stats.hp = roundHp(enemy.stats.hp - enemyDamage);

  // Both would die: the one ahead survives with 1 HP. A tie is a loss for the player.
  if (player.stats.hp === 0 && enemy.stats.hp === 0) {
    if (playerAhead) player.stats.hp = 1;
    else enemy.stats.hp = 1;
  }

  return { playerDamage, enemyDamage };
};

/** What the UI shows for the round being played. */
export const getFatigueStatus = (round: number, isBoss: boolean | undefined, config: FatigueConfig) => {
  const start = isBoss ? config.bossStart : config.start;
  const firstRound = start + 1;
  return {
    firstRound,
    /** Rounds to go before the first fatigue round; 0 or less once it has begun */
    roundsLeft: firstRound - round,
    /** Share of the battle-start HP lost at the end of this round */
    percent: Math.max(0, round - start) * config.stepPercent,
  };
};
