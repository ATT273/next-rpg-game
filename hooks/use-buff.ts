import { BUFFS, BuffDefinition, BuffKey, BuffStatKey } from "@/constants/buffs.constants";
import { Enemy } from "@/types/enemy";
import { LogSegment } from "@/types/battle-timeline";
import { ActionType, ActiveBuff, FighterSide, Player, Skills } from "@/types/player";

type Fighter = Player | Enemy;

const round1 = (value: number) => Math.round(value * 10) / 10;

export const getBuffDefinition = (key: BuffKey): BuffDefinition => BUFFS[key];

/** Sum of the active buffs (+) and debuffs (-) of one stat. Not meant for hp/mp, which tick instead. */
export const getBuffTotal = (fighter: Fighter, stat: BuffStatKey): number =>
  round1(
    (fighter.activeBuffs ?? []).reduce((sum, active) => {
      const definition = getBuffDefinition(active.key);
      if (definition.stat !== stat) return sum;
      return sum + (definition.type === "buff" ? active.value : -active.value);
    }, 0),
  );

const findActive = (fighter: Fighter, skillKey: string, buffKey: BuffKey) =>
  fighter.activeBuffs.find((active) => active.sourceSkillKey === skillKey && active.key === buffKey);

const getHolder = (key: BuffKey, caster: Fighter, opponent: Fighter) =>
  getBuffDefinition(key).type === "buff" ? caster : opponent;

const isTicking = (definition: BuffDefinition) => definition.stat === "hp" || definition.stat === "mp";

/** One turn of an hp/mp effect: never below 0, never healed above the max. Returns the real change. */
const applyTick = (fighter: Fighter, active: Pick<ActiveBuff, "key" | "value">): number => {
  const definition = getBuffDefinition(active.key);
  const stat = definition.stat as "hp" | "mp";
  const max = stat === "hp" ? fighter.stats.maxHP : fighter.stats.maxMP;
  const before = fighter.stats[stat];
  const change = definition.type === "buff" ? active.value : -active.value;
  fighter.stats[stat] = round1(Math.min(Math.max(before, max), Math.max(0, before + change)));
  return round1(fighter.stats[stat] - before);
};

const formatTick = (key: BuffKey, change: number) =>
  `${change >= 0 ? "+" : ""}${change} ${getBuffDefinition(key).stat.toUpperCase()}`;

/** A skill that does nothing but (de)buff is not cast again while one of its effects is still active. */
export const isWaitingForBuff = (skill: Skills, caster: Fighter, opponent: Fighter): boolean =>
  skill.effects.length === 0 &&
  skill.buffs.some((buff) => findActive(getHolder(buff.key, caster, opponent), skill.key, buff.key) !== undefined);

/**
 * Puts the skill's buffs on the caster and its debuffs on the opponent. Mutates both.
 * Same skill + same buff: value and duration are overwritten, never stacked.
 */
export const applySkillBuffs = (
  skill: Skills,
  caster: Fighter,
  opponent: Fighter,
  getValue: (baseValue: number) => number,
): { combatLog: LogSegment[]; actions: ActionType[] } => {
  // All values are read before anything is applied, so a skill never boosts its own buffs
  const applied = skill.buffs.map((buff) => ({
    key: buff.key,
    sourceSkillKey: skill.key,
    value: getValue(buff.value),
    duration: buff.duration,
    isNew: getHolder(buff.key, caster, opponent) === caster,
  }));
  const combatLog: LogSegment[] = [];
  // One action per side receiving something, so the UI knows where to show it
  const effectsBySide = new Map<FighterSide, { type: string; value: number }[]>();
  applied.forEach((next, index) => {
    const definition = getBuffDefinition(next.key);
    const holder = getHolder(next.key, caster, opponent);
    // hp/mp buffs work right away: the cast is the first of their turns
    const firstTick = definition.type === "buff" && isTicking(definition) ? applyTick(holder, next) : null;
    const turnsLeft = firstTick === null ? next.duration : next.duration - 1;

    holder.activeBuffs = holder.activeBuffs.filter(
      (active) => !(active.key === next.key && active.sourceSkillKey === next.sourceSkillKey),
    );
    if (turnsLeft > 0) holder.activeBuffs.push({ ...next, duration: turnsLeft });

    const side = holder.type as FighterSide;
    // A ticking buff shows what it really restored on cast
    effectsBySide.set(side, [...(effectsBySide.get(side) ?? []), { type: next.key, value: firstTick ?? next.value }]);

    combatLog.push(
      index === 0 ? " => " : ", ",
      { text: `${definition.name} ${next.value}`, kind: definition.type },
      ` (${next.duration} turns)${firstTick === null ? "" : ` ${formatTick(next.key, firstTick)}`}`,
    );
  });
  const actions: ActionType[] = Array.from(effectsBySide, ([target, effects]) => ({
    type: "multiBuff",
    value: 0,
    source: caster.type,
    target,
    effects,
  }));
  return { combatLog, actions };
};

/** Start of the holder's turn: hp/mp effects, buffs before debuffs. Returns null when nothing ticks. */
export const tickBuffs = (fighter: Fighter): { combatLog: LogSegment[]; actions: ActionType[] } | null => {
  const ticking = fighter.activeBuffs
    .map((active) => ({ active, definition: getBuffDefinition(active.key) }))
    .filter(({ definition }) => isTicking(definition))
    .sort((a, b) => Number(a.definition.type === "debuff") - Number(b.definition.type === "debuff"));
  if (ticking.length === 0) return null;

  const combatLog: LogSegment[] = [`${fighter.name}: `];
  const effects: { type: string; value: number }[] = [];
  ticking.forEach(({ active, definition }, index) => {
    const change = applyTick(fighter, active);
    if (index > 0) combatLog.push(", ");
    combatLog.push({ text: definition.name, kind: definition.type }, ` ${formatTick(active.key, change)}`);
    effects.push({ type: active.key, value: change });
  });
  return {
    combatLog,
    actions: [{ type: "buffTick", value: 0, source: fighter.type, target: fighter.type as FighterSide, effects }],
  };
};

/** End of the holder's turn. A buff cast during this very turn does not lose a turn yet. */
export const expireBuffs = (fighter: Fighter): void => {
  fighter.activeBuffs = fighter.activeBuffs
    .map((active) => (active.isNew ? { ...active, isNew: false } : { ...active, duration: active.duration - 1 }))
    .filter((active) => active.duration > 0);
};
