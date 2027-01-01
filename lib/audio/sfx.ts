import { getBuffDefinition } from "@/hooks/use-buff";
import { BuffKey } from "@/constants/buffs.constants";
import { ActionType } from "@/types/player";

const SFX_FILES = {
  slash: "slash_3",
  block: "block_2",
  magic: "magic_1",
  heal: "heal",
  burn: "burn",
  poison: "poison",
  bleed: "bleed",
  fatigue: "fatigue",
} as const;

export type SfxName = keyof typeof SFX_FILES;

const SFX_VOLUME = 0.6;
const getSrc = (name: SfxName) => `/music/sfx/${SFX_FILES[name]}.mp3`;

/** Sound of one (de)buff, applied or ticking. Stat debuffs have none. */
const getBuffSound = (key: BuffKey): SfxName | undefined => {
  const { type, stat } = getBuffDefinition(key);
  // Every buff sounds like a heal: regeneration, mana regen and stat boosts
  if (type === "buff") return "heal";
  // Damage over time has its own sound, named after the debuff
  if (stat === "hp") return key as "burn" | "poison" | "bleed";
  return undefined;
};

const getActionSounds = (action: ActionType): (SfxName | undefined)[] => {
  if (action.effects?.length) return action.effects.map((effect) => getBuffSound(effect.type as BuffKey));
  if (action.type === "hpBff") return ["heal"];
  if (action.type === "fatigue") return ["fatigue"];
  if (action.type === "int") return ["magic"];
  // Physical damage: 0 means the defense stopped all of it
  return [action.value > 0 ? "slash" : "block"];
};

/** Sounds of one battle event, each at most once (a skill with several stat buffs plays a single sound) */
export const getEventSounds = (actions: ActionType[]): SfxName[] =>
  Array.from(new Set(actions.flatMap(getActionSounds).filter((name): name is SfxName => name !== undefined)));

export const playSfx = (name: SfxName) => {
  const audio = new Audio(getSrc(name));
  audio.volume = SFX_VOLUME;
  // Rejected when the browser blocks autoplay: the game goes on silently
  audio.play().catch(() => {});
};

/** Fetch the files ahead of time, so the first hit isn't silent or late */
export const preloadSfx = () => {
  (Object.keys(SFX_FILES) as SfxName[]).forEach((name) => {
    new Audio(getSrc(name)).preload = "auto";
  });
};
