import { EffectName } from "@/app/(game)/battle/_components/ActionEffect";
import { getBuffDefinition } from "@/hooks/use-buff";
import { BuffKey } from "@/constants/buffs.constants";
import { ActionType, FighterSide } from "@/types/player";

export type ActionEffectData = {
  /** Sprite to play; none for fatigue */
  effect?: EffectName;
  /** Floating text, one line per effect */
  text: string;
  tone: "damage" | "heal" | "buff" | "debuff";
  /** HP was really lost: the portrait shakes */
  isHit: boolean;
};

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);
const lost = (value: number) => (value > 0 ? `-${value}` : "0");

/** One (de)buff of an action: `isTick` is its turn-by-turn HP/MP change, otherwise it is being applied */
const getBuffEffect = ({ type, value }: { type: string; value: number }, isTick: boolean): ActionEffectData => {
  const key = type as BuffKey;
  const { name, type: buffType, stat } = getBuffDefinition(key);
  const isPerTurn = stat === "hp" || stat === "mp";

  if (buffType === "buff") {
    return isPerTurn
      ? { effect: "heal", text: signed(value), tone: "heal", isHit: false }
      : { effect: "buff", text: name, tone: "buff", isHit: false };
  }
  if (!isPerTurn) return { effect: "debuff", text: name, tone: "debuff", isHit: false };
  // Damage over time has its own sprite, named after the debuff
  const effect = key as EffectName;
  return isTick
    ? { effect, text: signed(value), tone: "damage", isHit: value !== 0 }
    : { effect, text: name, tone: "debuff", isHit: false };
};

export const getActionEffect = (action: ActionType): ActionEffectData => {
  if (action.effects?.length) {
    const parts = action.effects.map((effect) => getBuffEffect(effect, action.type === "buffTick"));
    // The first effect decides the sprite and the color, the others only add their line
    return { ...parts[0], text: parts.map((part) => part.text).join("\n") };
  }
  if (action.type === "hpBff") return { effect: "heal", text: `+${action.value}`, tone: "heal", isHit: false };
  return {
    effect: action.type === "fatigue" ? undefined : action.type === "int" ? "magic" : "slash",
    text: lost(action.value),
    tone: "damage",
    isHit: action.value > 0,
  };
};

/** What one side's portrait shows for the actions of the current event */
export const getSideEffect = (actions: ActionType[], side: FighterSide): ActionEffectData | null => {
  const parts = actions.filter((action) => action.target === side).map(getActionEffect);
  if (parts.length === 0) return null;
  return {
    ...parts[0],
    text: parts.map((part) => part.text).join("\n"),
    isHit: parts.some((part) => part.isHit),
  };
};
