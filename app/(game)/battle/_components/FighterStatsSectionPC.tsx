import React, { useContext } from "react";
import { BattleContext, IBattleContext } from "@/app/(game)/battle/_components/BattleProvider";
import StatBlock from "./StatBlock";
import BuffList from "./BuffList";
import FatigueBadge from "./FatigueBadge";
import FighterPortrait from "./FighterPortrait";
import { getBuffTotal } from "@/hooks/use-buff";

const STATS_PANEL =
  "flex w-fit flex-col justify-start rounded-md border border-black/20 bg-black/5 p-3 text-sm leading-tight";

function FighterStatsBlockPC() {
  const { player, enemy, currentTurn } = useContext(BattleContext) as IBattleContext;
  if (!player) return null;

  return (
    <div className="hidden h-full md:block">
      {player.stats !== undefined && (
        <div className="relative flex h-full flex-col justify-start items-stretch gap-3">
          <div className="flex">
            <div>
              <FighterPortrait side="player" imageClassName="size-72" src={player.image} width={256} height={256} alt="player_avatar" />
            </div>
            <div className="relative flex flex-1">
              <div className="flex flex-col items-center justify-between flex-1 gap-2 h-72">
                <div className="flex flex-col items-center gap-2">
                  <div className="font-bold text-3xl">Round: {currentTurn?.player}</div>
                  <FatigueBadge />
                </div>
                <div className="font-bold text-3xl">VS.</div>
              </div>
            </div>
            <div>
              <FighterPortrait side="com" imageClassName="size-72" src={enemy.image} width={256} height={256} alt="enemy_avatar" />
            </div>
          </div>
          {/* Bottom row anchored to the bottom: a buff panel appearing above a stats panel never moves the stats panel */}
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col items-start gap-2">
              <BuffList activeBuffs={player.activeBuffs} />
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
                    buffValue={getBuffTotal(player, "atk")}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="def"
                    buffValue={getBuffTotal(player, "def")}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="spd"
                    buffValue={getBuffTotal(player, "spd")}
                  />
                  <StatBlock
                    values={{
                      stats: player.stats,
                      bonusStats: player.bonusStats,
                    }}
                    statKey="int"
                    buffValue={getBuffTotal(player, "int")}
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <BuffList activeBuffs={enemy.activeBuffs} />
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
                    buffValue={getBuffTotal(enemy, "atk")}
                  />
                  <StatBlock
                    values={{
                      stats: enemy.stats,
                      bonusStats: enemy.bonusStats,
                    }}
                    statKey="def"
                    buffValue={getBuffTotal(enemy, "def")}
                  />
                  <StatBlock
                    values={{
                      stats: enemy.stats,
                      bonusStats: enemy.bonusStats,
                    }}
                    statKey="spd"
                    buffValue={getBuffTotal(enemy, "spd")}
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
