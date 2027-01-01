import { useContext } from "react";
import { Hourglass } from "lucide-react";
import { BattleContext, IBattleContext } from "@/app/(game)/battle/_components/BattleProvider";
import { ACTIVE_FATIGUE, FATIGUE_WARNING_ROUNDS } from "@/constants/battle.constants";
import { getFatigueStatus } from "@/hooks/use-fatigue";
import { cn } from "@/lib/utils";

const FatigueBadge = () => {
  const { enemy, currentTurn } = useContext(BattleContext) as IBattleContext;
  const round = Math.max(currentTurn.player, currentTurn.enemy);
  const { firstRound, roundsLeft, percent } = getFatigueStatus(round, enemy.isBoss, ACTIVE_FATIGUE);

  const isActive = roundsLeft <= 0;
  const isWarning = !isActive && roundsLeft <= FATIGUE_WARNING_ROUNDS;
  let label = `Fatigue from round ${firstRound}`;
  if (isWarning) label = `Fatigue in ${roundsLeft} ${roundsLeft === 1 ? "round" : "rounds"}`;
  if (isActive) label = `Fatigue: -${percent}% HP this round`;

  return (
    <div
      className={cn(
        "flex w-fit items-center gap-1 rounded-full border px-3 py-1 text-sm font-semibold",
        "border-black/20 bg-black/5 text-stone-700",
        isWarning && "border-amber-800 text-amber-800",
        isActive && "border-red-800 bg-red-800/10 text-red-800",
      )}
      title={`From round ${firstRound}, both sides lose HP at the end of every round. The loss grows by ${ACTIVE_FATIGUE.stepPercent}% of starting HP each round and ignores DEF.`}
    >
      <Hourglass className="size-4" />
      {label}
    </div>
  );
};

export default FatigueBadge;
