import { useContext } from "react";
import Image, { ImageProps } from "next/image";
import { BattleContext, IBattleContext } from "@/app/(game)/battle/_components/BattleProvider";
import { getSideEffect } from "@/hooks/use-action-effect";
import { FighterSide } from "@/types/player";
import { cn } from "@/lib/utils";
import ActionEffect from "./ActionEffect";

type Props = Omit<ImageProps, "className"> & {
  side: FighterSide;
  className?: string;
  imageClassName?: string;
};

/** A fighter's portrait with the effect of the current action drawn over it */
const FighterPortrait = ({ side, className, imageClassName, alt, ...image }: Props) => {
  const { actions, actionIndex } = useContext(BattleContext) as IBattleContext;
  const effect = getSideEffect(actions, side);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* A new key every action remounts the element, which is what restarts the CSS animations */}
      <Image
        key={effect?.isHit ? `hit-${actionIndex}` : "idle"}
        className={cn(imageClassName, effect?.isHit && "action-hit")}
        alt={alt}
        {...image}
      />
      {effect && <ActionEffect key={actionIndex} effect={effect.effect} text={effect.text} tone={effect.tone} />}
    </div>
  );
};

export default FighterPortrait;
