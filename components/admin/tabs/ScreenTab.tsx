import { usePathname, useRouter } from "next/navigation";
import useAdminStore from "@/store/admin-store";
import useTimelineStore from "@/store/timeline-store";
import shops from "@/data/shop";
import { RunConfig } from "@/data/run-config";
import { jumpToScreen, jumpToStage } from "@/lib/admin/actions";
import { Btn, FIELD_CLASS, Section } from "../ui";

const ScreenTab = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { stages: customStages, forcedShopId, shopShowAll, set, remountScreen } = useAdminStore();
  const currentStage = useTimelineStore((state) => state.currentStage);
  const stages = customStages ?? RunConfig.stages;

  const indexOf = (match: (stage: (typeof stages)[number]) => boolean) => stages.findIndex(match);
  const shortcuts = [
    { label: "Battle", index: indexOf((s) => s.type === "battle" && !s.isBoss) },
    { label: "Boss", index: indexOf((s) => s.type === "battle" && !!s.isBoss) },
    { label: "Shop", index: indexOf((s) => s.type === "shop") },
    { label: "Forge", index: indexOf((s) => s.type === "forge") },
    { label: "End of demo", index: stages.length },
  ];

  /** Applies a shop option and rebuilds the shop if it is on screen */
  const setShopOption = (patch: Parameters<typeof set>[0]) => {
    set(patch);
    if (pathname === "/select-event") remountScreen();
  };

  return (
    <>
      <Section title="Jump to stage type">
        <div className="flex flex-wrap gap-2">
          {shortcuts.map(({ label, index }) => (
            <Btn key={label} disabled={index < 0} onClick={() => jumpToStage(router, index)}>
              {label}
            </Btn>
          ))}
        </div>
      </Section>

      <Section title="Jump to stage number">
        <div className="flex flex-wrap gap-1">
          {stages.map((stage, index) => (
            <Btn
              key={index}
              active={index === currentStage}
              title={stage.isBoss ? "boss" : stage.type}
              onClick={() => jumpToStage(router, index)}
            >
              {index + 1}. {stage.isBoss ? "boss" : stage.type}
            </Btn>
          ))}
        </div>
      </Section>

      <Section title="Other screens">
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => jumpToScreen(router, "home")}>Home</Btn>
          <Btn onClick={() => jumpToScreen(router, "create")}>Create character</Btn>
          <Btn onClick={() => jumpToScreen(router, "game-over")}>Game over</Btn>
          <Btn onClick={() => jumpToScreen(router, "high-score")}>High scores</Btn>
        </div>
      </Section>

      <Section title="Shop options">
        <select
          className={FIELD_CLASS}
          value={forcedShopId ?? ""}
          onChange={(e) => setShopOption({ forcedShopId: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Default (random)</option>
          {shops.map((shop) => (
            <option key={shop.id} value={shop.id}>
              {shop.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={shopShowAll} onChange={(e) => setShopOption({ shopShowAll: e.target.checked })} />
          Show every item of the shop
        </label>
      </Section>
    </>
  );
};

export default ScreenTab;
