import React, { useContext } from "react";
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

const STATS_PANEL =
  "flex w-fit flex-col justify-start rounded-md border border-black/20 bg-black/5 p-3 text-sm leading-tight";

function FighterStatsBlockPC() {
  const { player, enemy, actions, currentTurn, actionIndex, playerBuffs, enemyBuffs } = useContext(
    BattleContext,
  ) as IBattleContext;
  if (!player) return null;

  return (
    <div className="hidden h-full md:block">
      {player.stats !== undefined && (
        <div className="relative flex h-full flex-col justify-start items-stretch gap-3">
          <div className="flex">
            <div>
              <Image className="size-72" src={player.image} width={256} height={256} alt="player_avatar" />
            </div>
            <div className="relative flex flex-1">
              <div className="absolute left-2 top-1/2 -translate-y-1/2 w-20 h-12.5">
                {actions?.[actionIndex]?.source === "player" && (
                  <ActionBlock key={actionIndex} actions={actions[actionIndex]} />
                )}
              </div>
              <div className="flex flex-col items-center justify-between flex-1 gap-2 h-72">
                <div className="font-bold text-3xl">Round: {currentTurn?.player}</div>
                <div className="font-bold text-3xl">VS.</div>
              </div>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 w-20 h-12.5">
                {actions?.[actionIndex]?.source === "com" && (
                  <ActionBlock key={actionIndex} actions={actions[actionIndex]} />
                )}
              </div>
            </div>
            <div>
              <Image className="size-72" src={enemy.image} width={256} height={256} alt="enemy_avatar" />
            </div>
          </div>
          {/* Bottom row anchored to the bottom: a buff panel appearing above a stats panel never moves the stats panel */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-2">
              <BuffList buffs={playerBuffs} skills={player.skills} />
              <div className={STATS_PANEL}>
                <StatBlock
                  values={{
                    stats: player.stats,
                    bonusStats: player.bonusStats,
                  }}
                  statKey="hp"
                  showBar={true}
                />
                <StatBlock
                  values={{
                    stats: player.stats,
                    bonusStats: player.bonusStats,
                  }}
                  statKey="mp"
                  showBar={true}
                />
                <div className="stats">
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="atk"
                    buffValue={getStat("atk", player.buffStats).value}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="def"
                    buffValue={getStat("def", player.buffStats).value}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="spd"
                    buffValue={getStat("spd", player.buffStats).value}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="int"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <BuffList buffs={enemyBuffs} skills={enemy.skills} />
              <div className={STATS_PANEL}>
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="hp" showBar={true} />
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="mp" showBar={true} />
                <div className="stats">
                  <StatBlock
                    values={{
                      stats: enemy.stats,
                      bonusStats: enemy.bonusStats,
                    }}
                    statKey="atk"
                  />
                  <StatBlock
                    values={{
                      stats: enemy.stats,
                      bonusStats: enemy.bonusStats,
                    }}
                    statKey="def"
                  />
                  <StatBlock
                    values={{
                      stats: enemy.stats,
                      bonusStats: enemy.bonusStats,
                    }}
                    statKey="spd"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FighterStatsBlockPC;
