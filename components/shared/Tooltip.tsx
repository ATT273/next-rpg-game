"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

interface TooltipProps {
  label: React.ReactNode;
  children: React.ReactNode;
  /** Show the tooltip above or below the trigger */
  side?: "top" | "bottom";
  /** Which edge of the trigger the tooltip lines up with (use "start"/"end" near screen edges) */
  align?: "start" | "center" | "end";
  className?: string;
}

const GAP = 6;

// Hover/focus tooltip rendered in a portal with fixed positioning, so it is never covered by
// (or clipped inside) the stacking context of whatever contains the trigger, e.g. the sidebars.
const Tooltip = ({ label, children, side = "bottom", align = "center", className }: TooltipProps) => {
  const [rect, setRect] = useState<DOMRect | null>(null);

  const show = (e: React.SyntheticEvent<HTMLElement>) => setRect(e.currentTarget.getBoundingClientRect());
  const hide = () => setRect(null);

  const style: React.CSSProperties = { position: "fixed" };
  if (rect) {
    if (side === "bottom") style.top = rect.bottom + GAP;
    else style.bottom = window.innerHeight - rect.top + GAP;

    if (align === "start") style.left = rect.left;
    else if (align === "end") style.right = window.innerWidth - rect.right;
    else {
      style.left = rect.left + rect.width / 2;
      style.transform = "translateX(-50%)";
    }
  }

  return (
    <span
      className={cn("inline-flex", className)}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {rect &&
        createPortal(
          <span
            role="tooltip"
            style={style}
            className="pointer-events-none z-200 w-max max-w-56 rounded-md bg-stone-900 px-2 py-1 text-xs text-white shadow-md"
          >
            {label}
          </span>,
          document.body,
        )}
    </span>
  );
};

export default Tooltip;
