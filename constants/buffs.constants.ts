/** Stats a buff can touch. "hp" and "mp" change every turn; the others are added while the buff is active. */
export type BuffStatKey = "hp" | "mp" | "atk" | "def" | "int" | "spd";

export type BuffDefinition = {
  name: string;
  /** buff: always lands on the caster, raises the stat. debuff: always lands on the opponent, lowers the stat. */
  type: "buff" | "debuff";
  stat: BuffStatKey;
  description: string;
};

/**
 * Source of truth for every buff/debuff in the game: WHAT each effect is.
 * HOW STRONG it is (value, duration) belongs to the skill, see SkillBuffDefinition in types/player.ts.
 */
export const BUFFS = {
  // Buffs: every turn
  regeneration: { name: "Regeneration", type: "buff", stat: "hp", description: "Restores HP at the start of each turn." },
  mana_regen: { name: "Mana Regen", type: "buff", stat: "mp", description: "Restores MP at the start of each turn." },
  // Buffs: stats
  attack_up: { name: "Attack Up", type: "buff", stat: "atk", description: "Increases ATK." },
  defense_up: { name: "Defense Up", type: "buff", stat: "def", description: "Increases DEF." },
  intellect_up: { name: "Intellect Up", type: "buff", stat: "int", description: "Increases INT." },
  // SPD is only read once, before the first turn: haste is displayed but does not change the turn order yet
  haste: { name: "Haste", type: "buff", stat: "spd", description: "Increases SPD." },
  // Debuffs: damage over time
  poison: { name: "Poison", type: "debuff", stat: "hp", description: "Loses HP at the start of each turn. Ignores DEF." },
  burn: { name: "Burn", type: "debuff", stat: "hp", description: "Burns for HP at the start of each turn. Ignores DEF." },
  bleed: { name: "Bleed", type: "debuff", stat: "hp", description: "Bleeds HP at the start of each turn. Ignores DEF." },
  // Debuffs: stats
  attack_down: { name: "Attack Down", type: "debuff", stat: "atk", description: "Reduces ATK." },
  armor_break: { name: "Armor Break", type: "debuff", stat: "def", description: "Reduces DEF." },
  intellect_down: { name: "Intellect Down", type: "debuff", stat: "int", description: "Reduces INT." },
} as const satisfies Record<string, BuffDefinition>;

export type BuffKey = keyof typeof BUFFS;
