import { useContext } from "react";
import { BattleContext, IBattleContext } from "@/app/(game)/battle/_components/BattleProvider";
import StatBlock from "./StatBlock";
import BuffList from "./BuffList";
import FatigueBadge from "./FatigueBadge";
import FighterPortrait from "./FighterPortrait";
import { getBuffTotal } from "@/hooks/use-buff";

const STATS_PANEL = "flex flex-1 flex-col justify-start rounded-md border border-black/20 bg-black/5 p-3 text-lg";

function FighterStatsBlockMobile() {
  const { player, enemy, currentTurn } = useContext(BattleContext) as IBattleContext;
  if (!player) return null;

  return (
    <div className="block md:hidden">
      {player.stats !== undefined && (
        <div className="relative flex flex-col justify-between items-stretch gap-3">
          <div className="flex flex-col items-center gap-1">
            <div className="font-bold text-3xl">Round: {currentTurn?.player}</div>
            <FatigueBadge />
          </div>
          <div className="flex gap-3">
            <div className={STATS_PANEL}>
              <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="hp" showBar={true} />
              <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="mp" showBar={true} />
              <div className="stats">
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="atk"
                  buffValue={getBuffTotal(player, "atk")}
                />
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="def"
                  buffValue={getBuffTotal(player, "def")}
                />
                <StatBlock
                  values={{ stats: player.stats, bonusStats: player.bonusStats }}
                  statKey="spd"
                  buffValue={getBuffTotal(player, "spd")}
                />
                <StatBlock values={{ stats: player.stats, bonusStats: player.bonusStats }} statKey="int"
                  buffValue={getBuffTotal(player, "int")}
                />
              </div>
              <BuffList activeBuffs={player.activeBuffs} className="mt-2" />
            </div>
            <FighterPortrait
              side="player"
              className="size-28 shrink-0 self-start"
              imageClassName="grayscale size-28"
              src={player.image}
              width={160}
              height={160}
              alt="player_avatar"
            />
          </div>
          <div className="flex gap-3">
            <FighterPortrait
              side="com"
              className="size-28 shrink-0 self-start"
              imageClassName="grayscale size-28"
              src={enemy.image}
              width={160}
              height={160}
              alt="enemy_avatar"
            />
            <div className={STATS_PANEL}>
              <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="hp" showBar={true} />
              <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="mp" showBar={true} />
              <div className="stats">
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="atk" buffValue={getBuffTotal(enemy, "atk")} />
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="def" buffValue={getBuffTotal(enemy, "def")} />
                <StatBlock values={{ stats: enemy.stats, bonusStats: enemy.bonusStats }} statKey="spd" buffValue={getBuffTotal(enemy, "spd")} />
              </div>
              <BuffList activeBuffs={enemy.activeBuffs} className="mt-2" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FighterStatsBlockMobile;
