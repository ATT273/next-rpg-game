import { useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import NameForm from "./NameForm";
import ClassesSelection from "./ClassesSelection";
import BounusStatsPointScreen from "./BounusStatsPointScreen";
import { useCreateCharacterContext } from "./CreateCharacterProvider";
import useGameStore from "@/store/store";
import { useRouter } from "next/navigation";
import useTimelineStore from "@/store/timeline-store";
import { getStageData } from "@/hooks/use-game";
import { Stats } from "@/types/player";
import { toast } from "sonner";
import { startSession } from "@/app/actions/session";
import useAdminStore from "@/store/admin-store";

const PageContent = () => {
  const { step, creatingPlayer, handleUpdatePlayer, handlePrevStep } = useCreateCharacterContext();
  const router = useRouter();
  const { createPlayer, setPhase } = useGameStore();
  const { setCurrentStage, setStageData } = useTimelineStore();
  const handleCreatePlayer = async (finalStats: Stats) => {
    // The server creates a session to track progress and compute the score (the client never sends a score)
    // A failing server (e.g. database down) must not block the game, only the score tracking
    if (!useAdminStore.getState().sandbox) {
      try {
        const res = await startSession(creatingPlayer.name, creatingPlayer.plClass);
        if (!res.ok) toast.error(`Score tracking unavailable: ${res.error}`);
      } catch {
        toast.error("Score tracking unavailable: server unavailable");
      }
    }

    createPlayer({ ...creatingPlayer, stats: finalStats });
    const stageData = getStageData(0);
    setCurrentStage(0);
    setStageData(stageData);

    setPhase("select-event");
    router.push("/select-event");
  };

  return (
    <div className="flex flex-col items-center justify-start w-full">
      <AnimatePresence>
        {step === 1 && <NameForm />}
        {step === 2 && <ClassesSelection handleUpdateClassData={handleUpdatePlayer} />}
        {step === 3 && (
          <div className="character-stats frame-card panel-bg mx-auto">
            <BounusStatsPointScreen
              selectedClass={creatingPlayer.plClass}
              handleUpdateStats={handleUpdatePlayer}
              handleCreatePlayer={handleCreatePlayer}
              handlePrevStep={handlePrevStep}
            />
          </div>
        )}
      </AnimatePresence>
      <div className="skill"></div>
    </div>
  );
};

export default PageContent;
