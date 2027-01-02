"use client";
import { buttonClass } from "@/constants/css.constants";
import { cn } from "@/lib/utils";
import useGameStore from "@/store/store";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { submitScore } from "@/app/actions/session";
import useAdminStore from "@/store/admin-store";

const GameOver = () => {
  const router = useRouter();
  const score = useGameStore((state) => state.score);
  const resetGame = useGameStore((state) => state.resetGame);
  const setPhase = useGameStore((state) => state.setPhase);
  const sandbox = useAdminStore((state) => state.sandbox);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);

  // The score is held and computed by the server; the client never sends a score
  const handleSubmit = async () => {
    if (isSubmitting || submittedScore !== null) return;
    setIsSubmitting(true);
    const res = await submitScore();
    setIsSubmitting(false);
    if (res.ok) {
      setSubmittedScore(res.score);
      toast.success("Score submitted");
    } else {
      toast.error(res.error);
    }
  };

  const handleRestart = () => {
    localStorage.removeItem("rpg_game");
    resetGame();
    useAdminStore.getState().exit();
    setPhase("menu");
    router.push("/");
  };

  return (
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-2">
      <h1 className="text-3xl font-bold mb-2">Game Over</h1>
      <p className="text-xl">Score: {score}</p>
      <div className="flex gap-2">
        <button
          className={buttonClass("success", "md", "min-w-32")}
          onClick={handleSubmit}
          disabled={sandbox || isSubmitting || submittedScore !== null}
        >
          {sandbox ? "Sandbox: not submitted" : submittedScore !== null ? "Score submitted" : isSubmitting ? "Submitting..." : "Submit score"}
        </button>
        <button className={buttonClass("primary", "md", "min-w-32")} onClick={handleRestart}>
          Restart
        </button>
      </div>
    </div>
  );
};

export default GameOver;
