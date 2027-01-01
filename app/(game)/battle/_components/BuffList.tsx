"use client";
import Image from "next/image";
import Tooltip from "@/components/shared/Tooltip";
import { cn } from "@/lib/utils";
import { getBuffDefinition } from "@/hooks/use-buff";
import { ActiveBuff } from "@/types/player";

interface Props {
  activeBuffs: ActiveBuff[];
  className?: string;
}

/** Active buffs/debuffs of one fighter. Renders nothing when there are none. */
const BuffList = ({ activeBuffs, className }: Props) => {
  if (activeBuffs.length === 0) return null;

  return (
    <div className={cn("flex w-fit max-w-full flex-wrap gap-1.5 rounded-md border border-black/20 bg-black/5 p-2", className)}>
      {activeBuffs.map((buff) => {
        const { name, type, stat, description } = getBuffDefinition(buff.key);
        const isDebuff = type === "debuff";
        const isPerTurn = stat === "hp" || stat === "mp";

        return (
          <Tooltip
            key={`${buff.sourceSkillKey}-${buff.key}`}
            side="top"
            label={
              <span className="block space-y-0.5 text-left">
                <span className="block font-semibold">
                  {name} <span className={isDebuff ? "text-red-300" : "text-emerald-300"}>({isDebuff ? "Debuff" : "Buff"})</span>
                </span>
                <span className="block">
                  {isDebuff ? "-" : "+"}
                  {buff.value} {stat.toUpperCase()}
                  {isPerTurn && " per turn"}
                </span>
                <span className="block text-stone-300">
                  {buff.duration} turn{buff.duration === 1 ? "" : "s"} left
                </span>
                <span className="block italic text-stone-300">{description}</span>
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
              <Image src={`/images/buffs/${buff.key}.webp`} alt={name} width={28} height={28} className="size-full object-cover" />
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
