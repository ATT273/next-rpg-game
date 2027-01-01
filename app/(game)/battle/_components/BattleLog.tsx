"use client";
import { useEffect, useRef } from "react";
import { LogSegment } from "@/types/battle-timeline";

const SEGMENT_COLORS = {
  skill: "text-amber-800",
  physical: "text-red-800",
  magical: "text-blue-800",
  heal: "text-emerald-800",
  buff: "text-emerald-800",
  debuff: "text-red-800",
};

/**
 * Full battle log. Fills the height of its parent row (the scroller is absolutely positioned, so the log
 * never makes the panel taller) and sticks to the newest entry.
 */
const BattleLog = ({ battleLogs }: { battleLogs: LogSegment[][] }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [battleLogs.length]);

  return (
    <section className="relative h-48 w-full shrink-0 md:h-auto md:w-72 xl:w-96" aria-label="Battle log">
      <div className="absolute inset-0 flex flex-col rounded-md border border-black/20 bg-black/5">
        <h2 className="border-b border-black/20 px-3 py-2 text-center text-lg font-bold">Battle log</h2>
        <div ref={scrollRef} className="flex-1 space-y-1 overflow-y-auto px-3 py-2 text-sm">
          {battleLogs.map((log, i) => (
            <p
              key={i}
              className={`border-b border-black/10 pb-1 last:border-b-0 ${
                i === battleLogs.length - 1 ? "font-semibold" : "text-stone-700"
              }`}
            >
              {log.map((segment, j) =>
                typeof segment === "string" ? (
                  segment
                ) : (
                  <span key={j} className={SEGMENT_COLORS[segment.kind]}>
                    {segment.text}
                  </span>
                ),
              )}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BattleLog;
