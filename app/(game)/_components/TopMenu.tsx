"use client";
import { Button } from "@headlessui/react";
import { useUIContext } from "./UIProvider";
import LeftSideBar from "@/components/layouts/LeftSidebar";
import RightSideBar from "@/components/layouts/RightSidebar";
import { Menu, UserRound } from "lucide-react";
import { DEFAULT_BUTTON_CLASSES } from "@/constants/css.constants";
import Tooltip from "@/components/shared/Tooltip";
import useGameStore from "@/store/store";

const TopMenu = () => {
  const { showLeftSidebar, showRightSidebar, setShowLeftSidebar, setShowRightSidebar } = useUIContext();
  const skillPoints = useGameStore((state) => state.player.skillPoints);
  const hasSkillPoints = skillPoints > 0;

  return (
    <div>
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="topbar-frame relative flex justify-between items-center px-6 h-12 panel-bg z-10 pointer-events-auto">
          <div>
            <Tooltip
              align="start"
              label={hasSkillPoints ? `Character - ${skillPoints} unspent skill point${skillPoints > 1 ? "s" : ""}` : "Character"}
            >
              <Button
                aria-label="Character"
                className={`${DEFAULT_BUTTON_CLASSES} relative`}
                onClick={() => {
                  setShowLeftSidebar(!showLeftSidebar);
                }}
              >
                <UserRound />
                {hasSkillPoints && (
                  <span className="absolute -top-1 -right-2 flex size-4">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                    <span className="relative flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold leading-none text-white">
                      {skillPoints}
                    </span>
                  </span>
                )}
              </Button>
            </Tooltip>
          </div>
          <div className="flex gap-2">
            {/* TODO: Update wiki in the future */}
            {/* <Button className={DEFAULT_BUTTON_CLASSES}>
              <BookMarked />
            </Button> */}
            <Tooltip align="end" label="Menu">
              <Button
                aria-label="Menu"
                className={DEFAULT_BUTTON_CLASSES}
                onClick={() => setShowRightSidebar(!showRightSidebar)}
              >
                <Menu />
              </Button>
            </Tooltip>
          </div>
        </div>
        <LeftSideBar />
        <RightSideBar />
      </div>
    </div>
  );
};

export default TopMenu;
