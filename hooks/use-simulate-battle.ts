import * as _ from "lodash";
import { Player, TriggerCounter } from "@/types/player";
import { Enemy } from "@/types/enemy";
import { WIN_CONDITION_STATUS } from "@/data/data";
import { BattleEvent, BattleTimeline } from "@/types/battle-timeline";
import {
  normalAttack,
  skillUsing,
  winCondition,
  classifySkillsByTrigger,
  getEligibleSkills,
  updateTriggerCounter,
  calculateFinalPriority,
  getBonusStats,
} from "@/hooks/use-game";
import { expireBuffs, isWaitingForBuff, tickBuffs } from "@/hooks/use-buff";
import { applyFatigue } from "@/hooks/use-fatigue";
import { ACTIVE_FATIGUE, FatigueConfig } from "@/constants/battle.constants";

const MAX_TURNS = 200;

export const simulateBattle = (
  initialPlayer: Player,
  initialEnemy: Enemy,
  fatigueConfig: FatigueConfig = ACTIVE_FATIGUE,
): BattleTimeline => {
  let player = _.cloneDeep(initialPlayer);
  let enemy = _.cloneDeep(initialEnemy);
  // Fatigue damage is a share of the HP each side brought into this battle
  const startHp = { player: player.stats.hp, enemy: enemy.stats.hp };
  let playerTriggerCounter: TriggerCounter = {};
  let enemyTriggerCounter: TriggerCounter = {};
  // "Was the other side hit by a plain normal attack this action-phase" - feeds on_hit.
  let playerWasHitByNormalAttack = false;
  let enemyWasHitByNormalAttack = false;
  const playerSkillBuckets = classifySkillsByTrigger(player.skills);
  const enemySkillBuckets = classifySkillsByTrigger(enemy.skills);
  const events: BattleEvent[] = [];
  // Round counters are tracked per side (matches the per-side "Round: X" UI); their sum feeds result.totalTurns.
  const turn = { player: 0, enemy: 0 };
  const totalSpd = (actor: Player | Enemy) => actor.stats.spd + getBonusStats(actor.items ?? []).spd;
  let isPlayerTurn = totalSpd(player) >= totalSpd(enemy);

  const pushEvent = (
    event: Omit<BattleEvent, "playerSnapshot" | "enemySnapshot">,
  ) => {
    events.push({
      ...event,
      playerSnapshot: _.cloneDeep(player),
      enemySnapshot: _.cloneDeep(enemy),
    });
  };

  const checkWinCondition = () => winCondition(player, enemy);

  /** hp/mp buffs of the side about to act. All of them share one event, so the replay stays short. */
  const startTurn = (side: "player" | "enemy") => {
    const tick = tickBuffs(side === "player" ? player : enemy);
    if (!tick) return;
    pushEvent({ turn: turn[side], actorType: side, roundActor: side, actionType: "buff-tick", ...tick });
  };

  for (let i = 0; i < MAX_TURNS; i++) {
    if (isPlayerTurn) {
      turn.player += 1;

      startTurn("player");
      let winStatus = checkWinCondition();
      if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
        return finalize(events, winStatus, turn.player + turn.enemy);
      }

      const afterAtk = normalAttack(player, enemy);
      player = afterAtk.attacker as Player;
      enemy = afterAtk.target as Enemy;
      enemyWasHitByNormalAttack = true;
      pushEvent({
        turn: turn.player,
        actorType: "player",
        roundActor: "player",
        actionType: "attack",
        combatLog: afterAtk.combatLog,
        actions: afterAtk.actions,
      });

      winStatus = checkWinCondition();
      if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
        return finalize(events, winStatus, turn.player + turn.enemy);
      }

      const eligibleSkills = getEligibleSkills(
        playerSkillBuckets,
        player,
        enemy,
        turn.player,
        playerTriggerCounter,
        playerWasHitByNormalAttack,
      );

      // on_hit is consumed once checked this action-phase, regardless of whether
      // an on_hit skill actually fired.
      playerWasHitByNormalAttack = false;

      const sortedEligible = [...eligibleSkills].sort(
        (a, b) => calculateFinalPriority(b.skill, b.triggerType) - calculateFinalPriority(a.skill, a.triggerType),
      );

      const firedSkillKeys = new Set<string>();

      for (const { skill } of sortedEligible) {
        // A pure (de)buff skill can't be cast again while its effect is still active
        if (isWaitingForBuff(skill, player, enemy)) continue;
        if (player.stats.mp < skill.cost) continue;

        const afterUsingSkill = skillUsing(player, enemy, skill);
        player = afterUsingSkill.attacker as Player;
        enemy = afterUsingSkill.target as Enemy;
        firedSkillKeys.add(skill.key);

        pushEvent({
          turn: turn.player,
          actorType: "player",
          roundActor: "player",
          actionType: "skill",
          skillKey: skill.key,
          combatLog: afterUsingSkill.combatLog,
          actions: afterUsingSkill.actions,
        });

        winStatus = checkWinCondition();
        if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
          return finalize(events, winStatus, turn.player + turn.enemy);
        }
      }

      playerTriggerCounter = updateTriggerCounter(
        playerSkillBuckets,
        player,
        enemy,
        turn.player,
        playerTriggerCounter,
        firedSkillKeys,
      );

      expireBuffs(player);
    } else {
      turn.enemy += 1;

      startTurn("enemy");
      let winStatus = checkWinCondition();
      if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
        return finalize(events, winStatus, turn.player + turn.enemy);
      }

      const afterAtk = normalAttack(enemy, player);
      player = afterAtk.target as Player;
      enemy = afterAtk.attacker as Enemy;
      playerWasHitByNormalAttack = true;
      pushEvent({
        turn: turn.enemy,
        actorType: "enemy",
        roundActor: "enemy",
        actionType: "attack",
        combatLog: afterAtk.combatLog,
        actions: afterAtk.actions,
      });

      winStatus = checkWinCondition();
      if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
        return finalize(events, winStatus, turn.player + turn.enemy);
      }

      const eligibleSkills = getEligibleSkills(
        enemySkillBuckets,
        enemy,
        player,
        turn.enemy,
        enemyTriggerCounter,
        enemyWasHitByNormalAttack,
      );

      enemyWasHitByNormalAttack = false;

      const sortedEligible = [...eligibleSkills].sort(
        (a, b) => calculateFinalPriority(b.skill, b.triggerType) - calculateFinalPriority(a.skill, a.triggerType),
      );

      const firedSkillKeys = new Set<string>();

      for (const { skill } of sortedEligible) {
        if (isWaitingForBuff(skill, enemy, player)) continue;
        if (enemy.stats.mp < skill.cost) continue;

        const afterUsingSkill = skillUsing(enemy, player, skill);
        enemy = afterUsingSkill.attacker as Enemy;
        player = afterUsingSkill.target as Player;
        firedSkillKeys.add(skill.key);

        pushEvent({
          turn: turn.enemy,
          actorType: "enemy",
          roundActor: "enemy",
          actionType: "skill",
          skillKey: skill.key,
          combatLog: afterUsingSkill.combatLog,
          actions: afterUsingSkill.actions,
        });

        winStatus = checkWinCondition();
        if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
          return finalize(events, winStatus, turn.player + turn.enemy);
        }
      }

      enemyTriggerCounter = updateTriggerCounter(
        enemySkillBuckets,
        enemy,
        player,
        turn.enemy,
        enemyTriggerCounter,
        firedSkillKeys,
      );

      expireBuffs(enemy);
    }

    // Sides strictly alternate, so equal counters mean a full round has just ended
    if (turn.player === turn.enemy) {
      const fatigue = applyFatigue(player, enemy, turn.player, startHp, fatigueConfig);
      if (fatigue) {
        // Same side as the last action, so the replay doesn't add a round delay before it
        const lastActor = isPlayerTurn ? "player" : "enemy";
        pushEvent({
          turn: turn.player,
          actorType: lastActor,
          roundActor: lastActor,
          actionType: "fatigue",
          combatLog: [
            `Fatigue! ${player.name} loses ${fatigue.playerDamage} HP, ${enemy.name} loses ${fatigue.enemyDamage} HP`,
          ],
          actions: [
            { type: "fatigue", value: fatigue.playerDamage, source: "com", target: "player" },
            { type: "fatigue", value: fatigue.enemyDamage, source: "player", target: "com" },
          ],
        });

        const winStatus = checkWinCondition();
        if (winStatus.status !== WIN_CONDITION_STATUS.CONTINUE) {
          return finalize(events, winStatus, turn.player + turn.enemy);
        }
      }
    }

    isPlayerTurn = !isPlayerTurn;
  }

  // Fatigue ends every battle long before this, so reaching it is a bug: never reward it
  console.error("Battle exceeded MAX_TURNS", { player: player.name, enemy: enemy.key });
  return finalize(
    events,
    { status: WIN_CONDITION_STATUS.LOSE, message: "Battle exceeded max turns" },
    turn.player + turn.enemy,
  );
};

function finalize(
  events: BattleEvent[],
  winStatus: { status: string; message: string },
  totalTurns: number,
): BattleTimeline {
  return {
    events,
    result: {
      status: winStatus.status as BattleTimeline["result"]["status"],
      message: winStatus.message,
      totalTurns,
    },
  };
}
