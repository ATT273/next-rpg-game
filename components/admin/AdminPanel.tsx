"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, X } from "lucide-react";
import useAdminStore from "@/store/admin-store";
import useGameStore from "@/store/store";
import { jumpToScreen } from "@/lib/admin/actions";
import { Btn } from "./ui";
import ScreenTab from "./tabs/ScreenTab";
import PlayerTab from "./tabs/PlayerTab";
import ItemsTab from "./tabs/ItemsTab";
import BattleTab from "./tabs/BattleTab";
import StagesTab from "./tabs/StagesTab";

const TABS = {
  Screen: ScreenTab,
  Player: PlayerTab,
  Items: ItemsTab,
  Battle: BattleTab,
  Stages: StagesTab,
};

const AdminPanel = () => {
  const router = useRouter();
  const { sandbox, panelOpen, set, exit } = useAdminStore();
  const resetGame = useGameStore((state) => state.resetGame);
  const [tab, setTab] = useState<keyof typeof TABS>("Screen");
  const ActiveTab = TABS[tab];

  // ` toggles the panel, except while typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "`" || e.target instanceof HTMLInputElement) return;
      const { sandbox, panelOpen, set } = useAdminStore.getState();
      if (sandbox) set({ panelOpen: !panelOpen });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!sandbox) return null;

  const exitSandbox = () => {
    jumpToScreen(router, "home");
    resetGame();
    exit();
  };

  if (!panelOpen) {
    return (
      <button
        type="button"
        className="fixed bottom-4 left-4 z-60 flex items-center gap-2 rounded-full bg-violet-700 px-4 py-2 text-white shadow-lg cursor-pointer"
        onClick={() => set({ panelOpen: true })}
      >
        <FlaskConical className="size-4" /> Sandbox
      </button>
    );
  }

  return (
    <aside className="fixed inset-y-0 right-0 z-60 flex w-full max-w-sm flex-col border-l-4 border-violet-700 panel-bg text-base shadow-2xl">
      <header className="flex items-center justify-between gap-2 border-b border-stone-400 p-3">
        <h2 className="flex items-center gap-2 text-xl font-bold">
          <FlaskConical className="size-5" /> Sandbox
        </h2>
        <div className="flex gap-2">
          <Btn onClick={exitSandbox}>Exit sandbox</Btn>
          <Btn aria-label="Close panel" onClick={() => set({ panelOpen: false })}>
            <X className="size-4" />
          </Btn>
        </div>
      </header>
      <nav className="flex flex-wrap gap-1 p-2">
        {(Object.keys(TABS) as (keyof typeof TABS)[]).map((name) => (
          <Btn key={name} active={tab === name} onClick={() => setTab(name)}>
            {name}
          </Btn>
        ))}
      </nav>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-3">
        <ActiveTab />
      </div>
    </aside>
  );
};

export default AdminPanel;
