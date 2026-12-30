import { Enemy } from "@/types/enemy";
import { ActionType, BuffCounter, Player } from "@/types/player";
import { LogSegment } from "@/types/battle-timeline";
import { createContext } from "react";

export interface IBattleContext {
  actions: (ActionType | null)[];
  actionIndex: number;
  player: Player;
  enemy: Enemy;
  currentTurn: { player: number; enemy: number };
  isPlayerTurn: boolean | undefined;
  battleLogs: LogSegment[][];
  /** Active self-buffs per side, keyed by skill key */
  playerBuffs: BuffCounter;
  enemyBuffs: BuffCounter;
}
export const BattleContext = createContext<IBattleContext | {}>({} as IBattleContext);
const BattleProvider = ({
  actions,
  actionIndex,
  player,
  enemy,
  currentTurn,
  isPlayerTurn,
  battleLogs,
  playerBuffs,
  enemyBuffs,
  children,
}: { children: React.ReactNode } & IBattleContext) => {
  return (
    <BattleContext.Provider
      value={{
        actions: actions || [],
        actionIndex,
        player,
        enemy,
        currentTurn,
        isPlayerTurn,
        battleLogs,
        playerBuffs,
        enemyBuffs,
      }}
    >
      {children}
    </BattleContext.Provider>
  );
};

export default BattleProvider;
