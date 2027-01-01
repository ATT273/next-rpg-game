import { cn } from "@/lib/utils";

export type EffectName = "slash" | "magic" | "heal" | "burn" | "poison" | "bleed" | "buff" | "debuff";

interface Props {
  /** Sprite to play; omitted for effects that only show a number (fatigue) */
  effect?: EffectName;
  /** Floating text: "-12", "+6", "Attack Up"... Lines are separated by "\n" */
  text?: string;
  tone: "damage" | "heal" | "buff" | "debuff";
}

const TONE_COLORS: Record<Props["tone"], string> = {
  damage: "text-red-500",
  heal: "text-emerald-400",
  buff: "text-amber-300",
  debuff: "text-red-300",
};

/**
 * One-shot effect drawn over a fighter's portrait. The parent must be `relative`.
 * Give it a new `key` for every action: remounting is what restarts the CSS animation.
 */
const ActionEffect = ({ effect, text, tone }: Props) => (
  <div className="pointer-events-none absolute inset-0" aria-hidden="true">
    {effect && (
      <div className="action-fx absolute inset-0" style={{ backgroundImage: `url(/images/effects/${effect}.webp)` }} />
    )}
    {text && (
      <span
        className={cn(
          "action-float absolute inset-x-0 top-1/3 whitespace-pre-line text-center font-black leading-none",
          // Buff names are words: smaller than numbers so they stay inside the portrait
          tone === "buff" || tone === "debuff" ? "text-base md:text-3xl" : "text-2xl md:text-5xl",
          TONE_COLORS[tone],
        )}
      >
        {text}
      </span>
    )}
  </div>
);

export default ActionEffect;
