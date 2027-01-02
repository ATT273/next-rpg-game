import { usePathname } from "next/navigation";
import useAdminStore from "@/store/admin-store";
import useTimelineStore from "@/store/timeline-store";
import shops from "@/data/shop";
import { RunConfig, StageConfigTypes } from "@/data/run-config";
import { EncounterType, StageConfig } from "@/types/game";
import { Btn, FIELD_CLASS, Section } from "../ui";

const StagesTab = () => {
  const pathname = usePathname();
  const { stages: customStages, set, remountScreen } = useAdminStore();
  const stages = customStages ?? RunConfig.stages;

  /** null restores RunConfig */
  const apply = (next: StageConfig[] | null) => {
    set({ stages: next });
    const { currentStage, setStageData } = useTimelineStore.getState();
    setStageData((next ?? RunConfig.stages)[currentStage]);
    if (pathname === "/select-event") remountScreen();
  };

  const update = (index: number, stage: StageConfig) => apply(stages.map((s, i) => (i === index ? stage : s)));

  const move = (index: number, step: -1 | 1) => {
    const next = [...stages];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    apply(next);
  };

  const withType = (type: EncounterType): StageConfig => {
    if (type === "shop") return { type, shopId: shops[0].id };
    if (type === "battle") return { type, isBoss: false };
    return { type };
  };

  return (
    <Section title={`Run stages${customStages ? " (edited)" : ""}`}>
      {stages.map((stage, index) => (
        <div key={index} className="flex flex-wrap items-center gap-1">
          <span className="w-6">{index + 1}.</span>
          <select
            className={FIELD_CLASS}
            value={stage.type}
            onChange={(e) => update(index, withType(e.target.value as EncounterType))}
          >
            {Object.values(StageConfigTypes).map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
          {stage.type === "battle" && (
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={!!stage.isBoss} onChange={(e) => update(index, { ...stage, isBoss: e.target.checked })} />
              boss
            </label>
          )}
          {stage.type === "shop" && (
            <select
              className={FIELD_CLASS}
              value={stage.shopId}
              onChange={(e) => update(index, { ...stage, shopId: Number(e.target.value) })}
            >
              {shops.map((shop) => (
                <option key={shop.id} value={shop.id}>
                  {shop.name.split(" ")[0]}
                </option>
              ))}
            </select>
          )}
          <div className="ml-auto flex gap-1">
            <Btn aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
              ↑
            </Btn>
            <Btn aria-label="Move down" disabled={index === stages.length - 1} onClick={() => move(index, 1)}>
              ↓
            </Btn>
            <Btn aria-label="Delete" disabled={stages.length === 1} onClick={() => apply(stages.filter((_, i) => i !== index))}>
              ✕
            </Btn>
          </div>
        </div>
      ))}
      <div className="flex gap-2">
        <Btn onClick={() => apply([...stages, withType("battle")])}>Add stage</Btn>
        <Btn disabled={!customStages} onClick={() => apply(null)}>
          Reset
        </Btn>
      </div>
    </Section>
  );
};

export default StagesTab;
