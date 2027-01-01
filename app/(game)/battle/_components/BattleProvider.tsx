import { Enemy } from "@/types/enemy";
import { ActionType, Player } from "@/types/player";
import { LogSegment } from "@/types/battle-timeline";
import { createContext } from "react";

export interface IBattleContext {
  /** Actions of the event being replayed */
  actions: ActionType[];
  /** Changes with every event: used to restart the effect animations */
  actionIndex: number;
  player: Player;
  enemy: Enemy;
  currentTurn: { player: number; enemy: number };
  isPlayerTurn: boolean | undefined;
  battleLogs: LogSegment[][];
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
      }}
    >
      {children}
    </BattleContext.Provider>
  );
};

export default BattleProvider;
