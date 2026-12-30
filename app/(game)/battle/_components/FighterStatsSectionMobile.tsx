import { useContext } from "react";
import Image from "next/image";
import { BattleContext, IBattleContext } from "@/app/(game)/battle/_components/BattleProvider";
import ActionBlock from "@/app/(game)/battle/_components/ActionBlock";
import StatBlock from "./StatBlock";
import BuffList from "./BuffList";

const getStat = (statName: string, buffStats: { name: string; value: number; duration: number }[]) => {
  const buff = buffStats.find((buff) => buff.name === statName);
  return {
    value: buff ? buff.value : 0,
    duration: buff ? buff.duration : 0,
  };
};

const STATS_PANEL = "flex flex-1 flex-col justify-start rounded-md border border-black/20 bg-black/5 p-3 text-lg";

function FighterStatsBlockMobile() {
  const { player, enemy, actions, currentTurn, actionIndex, playerBuffs, enemyBuffs } = useContext(BattleContext) as IBattleContext;
  if (!player) return null;

  return (
    <div className="block md:hidden">
      {player.stats !== undefined && (
        <div className="relative flex flex-col justify-between items-stretch gap-3">
          <div className="text-center font-bold text-3xl">Round: {currentTurn?.player}</div>
          <div className="flex gap-3">
            <div className={STATS_PANEL}>
              <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="hp" showBar={true} />
              <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="mp" showBar={true} />
              <div className="stats">
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="atk"
                  buffValue={getStat("atk", player.buffStats).value}
                />
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="def"
                  buffValue={getStat("def", player.buffStats).value}
                />
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="spd"
                  buffValue={getStat("spd", player.buffStats).value}
                />
                <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="int" />
              </div>
              <BuffList buffs={playerBuffs} skills={player.skills} className="mt-2" />
            </div>
            <Image className="grayscale size-28 self-start" src={player.image} width={160} height={160} alt="player_avatar" />
          </div>
          <div className="relative h-14">
            <div className="absolute left-4 top-1/2 -translate-y-1/2 w-20 h-12.5">
              {actions?.[actionIndex]?.source === "player" && (
                <ActionBlock key={actionIndex} actions={actions[actionIndex]} />
              )}
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 w-20 h-12.5">
              {actions?.[actionIndex]?.source === "com" && (
                <ActionBlock key={actionIndex} actions={actions[actionIndex]} />
              )}
            </div>
          </div>
          <div className="flex gap-3">
            <Image className="grayscale size-28 self-start" src={enemy.image} width={160} height={160} alt="enemy_avatar" />
            <div className={STATS_PANEL}>
              <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="hp" showBar={true} />
              <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="mp" showBar={true} />
              <div className="stats">
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="atk" />
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="def" />
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="spd" />
              </div>
              <BuffList buffs={enemyBuffs} skills={enemy.skills} className="mt-2" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FighterStatsBlockMobile;
