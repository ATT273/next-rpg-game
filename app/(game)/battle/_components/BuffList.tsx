"use client";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import Tooltip from "@/components/shared/Tooltip";
import { cn } from "@/lib/utils";
import { BuffCounter, Skills } from "@/types/player";

interface Props {
  buffs: BuffCounter;
  className?: string;
  /** The fighter's skills loaded for this battle: source of each buff's name, description and image */
  skills: Skills[];
}

const formatEffect = (e: { stats: string; value: number }) => {
  const value = Math.round(e.value * 10) / 10;
  return `${value > 0 ? "+" : ""}${value} ${e.stats.toUpperCase()}`;
};

/** Active buffs/debuffs of one fighter. Renders nothing when there are none. */
const BuffList = ({ buffs, skills, className }: Props) => {
  const entries = Object.entries(buffs);
  if (entries.length === 0) return null;

  return (
    <div className={cn("flex w-fit max-w-full flex-wrap gap-1.5 rounded-md border border-black/20 bg-black/5 p-2", className)}>
      {entries.map(([key, buff]) => {
        const skill = skills.find((s) => s.key === key);
        const name = skill?.name ?? key;
        const description = skill?.description;
        // A debuff is an effect that only lowers stats; nothing in the engine produces one yet, but the UI is ready
        const isDebuff = buff.appliedEffects.length > 0 && buff.appliedEffects.every((e) => e.value < 0);

        return (
          <Tooltip
            key={key}
            side="top"
            label={
              <span className="block space-y-0.5 text-left">
                <span className="block font-semibold">
                  {name} <span className={isDebuff ? "text-red-300" : "text-emerald-300"}>({isDebuff ? "Debuff" : "Buff"})</span>
                </span>
                {buff.appliedEffects.map((e, i) => (
                  <span key={i} className="block">
                    {formatEffect(e)}
                  </span>
                ))}
                <span className="block text-stone-300">
                  {buff.duration} turn{buff.duration === 1 ? "" : "s"} left
                </span>
                {description && <span className="block italic text-stone-300">{description}</span>}
              </span>
            }
          >
            <span
              tabIndex={0}
              className={cn(
                "relative flex size-7 items-center justify-center overflow-hidden rounded border-2 bg-parchment/70",
                isDebuff ? "border-red-800" : "border-emerald-800",
              )}
            >
              {skill?.image ? (
                <Image src={skill.image} alt={name} width={28} height={28} className="size-full object-cover" />
              ) : (
                <Sparkles className="size-4" />
              )}
              <span className="absolute bottom-0 right-0 rounded-tl bg-black/70 px-0.5 text-[10px] leading-3 text-white">
                {buff.duration}
              </span>
            </span>
          </Tooltip>
        );
      })}
    </div>
  );
};

export default BuffList;
