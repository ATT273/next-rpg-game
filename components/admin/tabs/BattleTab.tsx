import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import enemies from "@/data/enemies";
import items from "@/data/items";
import useAdminStore from "@/store/admin-store";
import useGameStore from "@/store/store";
import { simulateBattle } from "@/hooks/use-simulate-battle";
import { WIN_CONDITION_STATUS } from "@/data/data";
import { fightEnemy, resolveEnemy } from "@/lib/admin/actions";
import { Stats } from "@/types/player";
import { Btn, FIELD_CLASS, NumberField, Section } from "../ui";

const STAT_KEYS: (keyof Stats)[] = ["hp", "maxHP", "mp", "maxMP", "atk", "def", "spd", "int"];
const SPEEDS = [1, 2, 4];

const BattleTab = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { enemyOverrides, forcedDrop, battleSpeed, set, remountScreen, skipBattle } = useAdminStore();
  const player = useGameStore((state) => state.player);
  const selectedEnemy = useGameStore((state) => state.selectedEnemy);
  const [enemyKey, setEnemyKey] = useState(selectedEnemy || enemies[0].key);
  const isInBattle = pathname === "/battle";
  const enemy = resolveEnemy(enemyKey)!;

  const setOverride = (stat: keyof Stats, value: number) =>
    set({ enemyOverrides: { ...enemyOverrides, [enemyKey]: { ...enemyOverrides[enemyKey], [stat]: value } } });

  const resetOverride = () => {
    const { [enemyKey]: _removed, ...rest } = enemyOverrides;
    set({ enemyOverrides: rest });
  };

  // The battle is deterministic: one simulation is exactly what the replay would show
  const results = player.name
    ? enemies.map(({ key }) => {
        const opponent = resolveEnemy(key)!;
        const timeline = simulateBattle({ ...player, activeBuffs: [] }, opponent);
        const last = timeline.events.at(-1);
        return {
          key,
          name: opponent.name,
          win: timeline.result.status === WIN_CONDITION_STATUS.WIN,
          turns: timeline.result.totalTurns,
          playerHp: last?.playerSnapshot.stats.hp ?? player.stats.hp,
          enemyHp: last?.enemySnapshot.stats.hp ?? opponent.stats.hp,
        };
      })
    : [];

  return (
    <>
      <Section title="Current battle">
        <div className="flex flex-wrap items-center gap-2">
          {SPEEDS.map((speed) => (
            <Btn key={speed} active={battleSpeed === speed} onClick={() => set({ battleSpeed: speed })}>
              x{speed}
            </Btn>
          ))}
          <Btn disabled={!isInBattle} onClick={skipBattle}>
            Skip to result
          </Btn>
          <Btn disabled={!isInBattle} onClick={remountScreen}>
            Restart battle
          </Btn>
        </div>
        <p className="text-sm">Stat changes made during a battle apply after restarting it.</p>
        <label className="flex items-center justify-between gap-2">
          <span>Item drop</span>
          <select className={FIELD_CLASS} value={forcedDrop} onChange={(e) => set({ forcedDrop: e.target.value })}>
            <option value="random">Random</option>
            <option value="none">Nothing</option>
            {items.map((item) => (
              <option key={item.key} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
      </Section>

      <Section title="Enemy">
        <div className="flex gap-2">
          <select className={`${FIELD_CLASS} min-w-0 flex-1`} value={enemyKey} onChange={(e) => setEnemyKey(e.target.value)}>
            {enemies.map((e) => (
              <option key={e.key} value={e.key}>
                {e.name}
                {e.isBoss ? " (boss)" : ""} - lvl {e.matchLvl.join(",")}
              </option>
            ))}
          </select>
          <Btn onClick={() => fightEnemy(router, enemyKey)}>Fight</Btn>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {STAT_KEYS.map((stat) => (
            <NumberField key={stat} label={stat} value={enemy.stats[stat]} onChange={(v) => setOverride(stat, v)} />
          ))}
        </div>
        <Btn disabled={!enemyOverrides[enemyKey]} onClick={resetOverride}>
          Reset enemy stats
        </Btn>
      </Section>

      <Section title="Balance (current character vs all enemies)">
        <table className="w-full text-left">
          <thead>
            <tr>
              <th>Enemy</th>
              <th>Result</th>
              <th>Turns</th>
              <th>HP left</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row) => (
              <tr key={row.key}>
                <td>{row.name}</td>
                <td className={row.win ? "text-emerald-800" : "text-red-700"}>{row.win ? "Win" : "Lose"}</td>
                <td>{row.turns}</td>
                <td>{row.win ? row.playerHp : `enemy ${row.enemyHp}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>
    </>
  );
};

export default BattleTab;
