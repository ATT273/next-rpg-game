"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const OFFSET = 16;
const MARGIN = 8;

interface CursorFollowPanelProps {
  children: React.ReactNode;
  className?: string;
}

// Info panel that follows the mouse pointer while mounted. Render it only while hovering.
// Position is written straight to the DOM (no re-render per mouse move) and kept inside the viewport.
const CursorFollowPanel = ({ children, className }: CursorFollowPanelProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const el = ref.current;
      if (!el) return;
      const { innerWidth, innerHeight } = window;
      let x = e.clientX + OFFSET;
      let y = e.clientY + OFFSET;
      if (x + el.offsetWidth > innerWidth - MARGIN) x = e.clientX - OFFSET - el.offsetWidth;
      if (y + el.offsetHeight > innerHeight - MARGIN) y = innerHeight - MARGIN - el.offsetHeight;
      el.style.transform = `translate(${Math.max(MARGIN, x)}px, ${Math.max(MARGIN, y)}px)`;
      el.style.visibility = "visible";
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  return createPortal(
    <div
      ref={ref}
      style={{ position: "fixed", top: 0, left: 0, visibility: "hidden" }}
      className={cn(
        "pointer-events-none z-100 w-64 rounded-xl border border-stone-700 bg-parchment/95 p-3 text-stone-900 shadow-lg",
        className,
      )}
    >
      {children}
    </div>,
    document.body,
  );
};

export default CursorFollowPanel;
