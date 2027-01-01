"use client";
import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence } from "framer-motion";
import useGameStore from "@/store/store";
import { useRouter } from "next/navigation";
import { Bug } from "lucide-react";
import useTimelineStore from "@/store/timeline-store";
import EnemyPickingSection from "./_components/battle/EnemyPickingSection";
import ShopSection from "./_components/shop/ShopSection";
import ForgeSection from "./_components/forge/ForgeSection";
import { RunConfig } from "@/data/run-config";
import Link from "next/link";
import { buttonClass } from "@/constants/css.constants";
import { toast } from "sonner";
import { submitScore } from "@/app/actions/session";
import useAdminStore from "@/store/admin-store";
import { getStageData } from "@/hooks/use-game";

const APP_ENV = process.env.NEXT_PUBLIC_ENVIRONMENT;

const SelectEvents = () => {
  const router = useRouter();

  const { currentStage, stageData, setStageData } = useTimelineStore();
  const { player, setPhase } = useGameStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const sandbox = useAdminStore((state) => state.sandbox);

  const mainTitle = useMemo(() => {
    if (stageData?.type == "battle") return "Choose your opponent";
    if (stageData?.type === "shop") return "Buy what you need";
    if (stageData?.type === "forge") return "Upgrade your item";
    return "";
  }, [stageData]);

  useEffect(() => {
    const stage = getStageData(currentStage);
    if (stage) setStageData(stage);
  }, [currentStage]);

  const onSelectBattle = () => {
    setPhase("battle");
    router.push("/battle");
  };

  const onSelectShop = () => {
    router.push("/shop");
  };

  const handleSubmitScore = async () => {
    if (isSubmitting || isSubmitted) return;
    setIsSubmitting(true);
    // The score is held by the server; the client never sends a score
    const res = await submitScore();
    setIsSubmitting(false);
    if (res.ok) {
      setIsSubmitted(true);
      toast.success(`Score submitted: ${res.score}`);
    } else {
      toast.error(res.error);
    }
  };

  const debugInfo = () => {
    console.log("👤 Player Info:", player);
    console.log("📍 Stage Data:", stageData);
  };

  const renderContent = () => {
    if (stageData?.type === "battle") {
      return <EnemyPickingSection onSelect={onSelectBattle} />;
    }
    if (stageData?.type === "shop") {
      return <ShopSection />;
    }
    if (stageData?.type === "forge") {
      return <ForgeSection />;
    }
    // fallback: stageData not set yet (end of Run)
    // TODO: Create a select-new-run screen after defeat the boss.
    // NOTE: This is for demo stage only
    return (
      <div className="flex flex-col gap-3 justify-center">
        <h2 className="text-3xl font-semibold text-center">End of demo</h2>
        <p className="text-xl">
          You can{" "}
          <Link href={"/"} className="underline font-semibold">
            start a new run{" "}
          </Link>{" "}
          here{" "}
        </p>
        <button
          className={buttonClass("success", "md", "self-center")}
          onClick={handleSubmitScore}
          disabled={sandbox || isSubmitting || isSubmitted}
        >
          {sandbox ? "Sandbox: not submitted" : isSubmitted ? "Score submitted" : isSubmitting ? "Submitting..." : "Submit high score"}
        </button>
      </div>
    );
  };

  return (
    <div className="relative w-full h-full">
      {/* Enemy picking uses the scenery of the current run */}
      {stageData?.type === "battle" && (
        <>
          <Image src={RunConfig.background} alt="" fill priority sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-white/30" />
        </>
      )}
      {/* Scrolls under the background. pt-36 keeps the content clear of the timeline; "safe" centering
          stops tall content (the shop) from overflowing upwards behind it */}
      <div className="relative flex flex-col gap-6 justify-center-safe items-center w-full h-full overflow-y-auto pt-36 pb-6">
        {/* Gold with a dark outline so it stays readable on both light and dark backgrounds */}
        <h2 className="relative px-4 text-center text-4xl md:text-5xl tracking-wide text-[#e6c878] [text-shadow:-2px_-2px_0_#2a2623,2px_-2px_0_#2a2623,-2px_2px_0_#2a2623,2px_2px_0_#2a2623,0_5px_10px_rgba(0,0,0,0.7)]">
          {mainTitle}
        </h2>
        <div className="relative flex flex-col w-full px-4 md:px-0 md:w-auto md:flex-row gap-6 justify-center items-center">
          <AnimatePresence>{renderContent()}</AnimatePresence>
        </div>
      </div>
      {APP_ENV === "development" && (
        <div className="fixed bottom-4 right-4 z-20">
          <button
            title="debug"
            className="size-8 rounded-full bg-violet-700 text-white flex items-center justify-center"
            onClick={debugInfo}
          >
            <Bug className="size-4" />
          </button>
        </div>
      )}
    </div>
  );
};

export default SelectEvents;
