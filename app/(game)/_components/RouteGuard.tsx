"use client";

import { Fragment, useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import useGameStore, { GamePhase } from "@/store/store";
import useAdminStore from "@/store/admin-store";

// Which phase each game route requires
const ROUTE_PHASE: Record<string, GamePhase> = {
  "/create-character": "create",
  "/select-event": "select-event",
  "/battle": "battle",
  "/game-over": "game-over",
};

// Screens where a run is in progress (not the game-over screen)
const RUN_ROUTES = ["/create-character", "/select-event", "/battle"];

// Where to send the player when they land on a route that doesn't match the current phase
const PHASE_ROUTE: Record<GamePhase, string> = {
  menu: "/",
  create: "/create-character",
  "select-event": "/select-event",
  battle: "/battle",
  "game-over": "/game-over",
};

// The store lives in memory only: typing a URL / reloading resets the phase to "menu",
// so any game route is bounced back to the menu. Back/forward buttons are redirected to the current phase's route.
// Only re-evaluated when the pathname changes, so setPhase() right before router.push() doesn't trigger a redirect.
const RouteGuard = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();
  const router = useRouter();
  const screenNonce = useAdminStore((state) => state.screenNonce);

  const allowed = useMemo(() => {
    const required = ROUTE_PHASE[pathname];
    return !required || required === useGameStore.getState().phase;
  }, [pathname]);

  useEffect(() => {
    if (!allowed) router.replace(PHASE_ROUTE[useGameStore.getState().phase]);
  }, [allowed, router]);

  // While a run is in progress: warn before F5 / closing the tab / typing a URL (the in-memory run would be lost)
  // and trap the Back button so the player stays on the current screen.
  const inRun = allowed && RUN_ROUTES.includes(pathname);
  useEffect(() => {
    if (!inRun) return;

    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    // Extra history entry: Back pops to the same URL and we push it again, so the player never leaves this screen
    const stay = () => window.history.pushState(window.history.state, "", window.location.href);
    stay();

    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("popstate", stay);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", stay);
    };
  }, [inRun, pathname]);

  return allowed ? <Fragment key={screenNonce}>{children}</Fragment> : null;
};

export default RouteGuard;
