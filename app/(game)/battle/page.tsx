"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import useGameStore from "@/store/store";
import { Enemy } from "@/types/enemy";
import { ActionType, Player } from "@/types/player";
import PopUp from "@/components/shared/popup";
import FighterStatsBlockPC from "./_components/FighterStatsSectionPC";
import FighterStatsBlockMobile from "./_components/FighterStatsSectionMobile";
import { initialEnemies } from "@/data/enemies";
import { ACTION_DELAY, ROUND_DELAY, WIN_CONDITION_STATUS } from "@/data/data";
import {
  grantItemSkills,
  gainExp,
  takeItem,
  getStageData,
  getBonusStats,
} from "@/hooks/use-game";
import { simulateBattle } from "@/hooks/use-simulate-battle";
import { delay } from "@/utils";
import BattleProvider from "./_components/BattleProvider";
import BattleLog from "./_components/BattleLog";
import BattleResultDialog from "@/components/dialogs/BattleResultDialog";
import { Bug } from "lucide-react";
import Image from "next/image";
import { RunConfig } from "@/data/run-config";
import SkillProvider from "../_components/SkillProvider";
import useShop from "@/hooks/use-shop";
import { IShopItem } from "@/types/shop";
import DropItemDialog from "@/components/dialogs/DropItemDialog";
import { toast } from "sonner";
import useTimelineStore from "@/store/timeline-store";
import useAdminStore from "@/store/admin-store";
import { getEventSounds, playSfx, preloadSfx } from "@/lib/audio/sfx";
import { createInventoryItem, resolveEnemy } from "@/lib/admin/actions";
import { BattleTimeline, LogSegment } from "@/types/battle-timeline";
import { reportWin } from "@/app/actions/session";
import { ACTIVE_FATIGUE, FATIGUE_WARNING_ROUNDS } from "@/constants/battle.constants";
import { getFatigueStatus } from "@/hooks/use-fatigue";

const APP_ENV = process.env.NEXT_PUBLIC_ENVIRONMENT;
const EFFECT_SPRITES = ["slash", "magic", "heal", "burn", "poison", "bleed", "buff", "debuff"];
const BattleScreen = () => {
  const { setCurrentStage, setStageData } = useTimelineStore();
  const currentStage = useTimelineStore((state) => state.currentStage);

  const { player: playerStore, selectedEnemy, updatePlayer, setScore, setSkillLevelData, setPhase } = useGameStore();
  const { getRandomItemByRarity } = useShop();
  const skipNonce = useAdminStore((state) => state.skipNonce);
  const initialSkipNonce = useRef(skipNonce);

  const [player, setPlayer] = useState<Player>(playerStore);
  const [enemy, setEnemy] = useState<Enemy>(initialEnemies);

  // Drop Item Dialog
  const [dropItem, setDropItem] = useState<IShopItem>();
  const [isDropDialogOpen, setIsDropDialogOpen] = useState<boolean>(false);

  // Reward summary shown after a win (score, gold, exp, item), once the drop item has been taken/left
  const [isEnding, setIsEnding] = useState(false);
  const [rewardScore, setRewardScore] = useState<{ gained: number; counted: boolean } | null>(null);
  const [itemResult, setItemResult] = useState<"pending" | "none" | "taken" | "left" | "full">("pending");
  const [droppedItemName, setDroppedItemName] = useState("");

  const [state, setState] = useState({
    display: "block",
    intrOpacity: 1,
    mainOpacity: 0,
    battleLogs: [["Start!!!"]] as LogSegment[][],
    showReadyPopup: true,
    showBattleScreen: false,
    showNextBtn: false,
    matchResult: "",
  });

  const [battleTimeline, setBattleTimeline] = useState<BattleTimeline>();
  const [eventCursor, setEventCursor] = useState(-1);
  const [currentTurn, setCurrentTurn] = useState<{ player: number; enemy: number }>({ player: 0, enemy: 0 });
  const [isPlayerTurn, setIsPlayerTurn] = useState<boolean>();
  // Actions and their event index change together, so an effect never replays during the round delay
  const [shown, setShown] = useState<{ actions: ActionType[]; index: number }>({ actions: [], index: -1 });
  const router = useRouter();

  useEffect(() => {
    if (playerStore.name) {
      setPlayer(playerStore);
    }
  }, [playerStore]);

  // Fetch the sprites and sounds while the Ready popup is up, so the first hit isn't late
  useEffect(() => {
    EFFECT_SPRITES.forEach((name) => {
      new window.Image().src = `/images/effects/${name}.webp`;
    });
    preloadSfx();
  }, []);

  // Load the enemy and resolve its skill definitions before the battle.
  // The player's skills are already resolved (learned skills only) in the store.
  useEffect(() => {
    if (selectedEnemy) {
      const resolved = resolveEnemy(selectedEnemy);
      if (resolved) setEnemy(resolved);
    }
  }, [selectedEnemy]);

  // Generate the full battle outcome once, right before playback starts
  useEffect(() => {
    if (player.name && enemy.key && state.showBattleScreen && !battleTimeline) {
      const timeline = simulateBattle(player, enemy);
      setBattleTimeline(timeline);
      setEventCursor(0);
    }
  }, [player, enemy, state.showBattleScreen, battleTimeline]);

  // Replay the generated timeline, one event at a time
  useEffect(() => {
    if (!battleTimeline || eventCursor < 0) return;
    if (eventCursor >= battleTimeline.events.length) {
      const winStatus = battleTimeline.result;
      setState((prev) => ({
        ...prev,
        battleLogs: [...prev.battleLogs, [winStatus.message]],
        showNextBtn: true,
        matchResult: winStatus.status,
      }));
      return;
    }

    let cancelled = false;
    const event = battleTimeline.events[eventCursor];
    const previousEvent = eventCursor > 0 ? battleTimeline.events[eventCursor - 1] : undefined;
    const isNewRound = previousEvent !== undefined && previousEvent.roundActor !== event.roundActor;

    (async () => {
      const { battleSpeed } = useAdminStore.getState();
      if (isNewRound) {
        await delay(ROUND_DELAY / battleSpeed);
        if (cancelled) return;
      }

      setPlayer(event.playerSnapshot);
      setEnemy(event.enemySnapshot);
      setIsPlayerTurn(event.roundActor === "player");
      setCurrentTurn((prev) => ({ ...prev, [event.roundActor]: event.turn }));
      if (event.combatLog.length > 0) {
        setState((prev) => ({ ...prev, battleLogs: [...prev.battleLogs, event.combatLog] }));
      }
      setShown({ actions: event.actions, index: eventCursor });

      await delay(ACTION_DELAY / battleSpeed);
      if (cancelled) return;
      setEventCursor((prev) => prev + 1);
    })();

    return () => {
      cancelled = true;
    };
  }, [battleTimeline, eventCursor]);

  // Played here and not by the portraits, which are mounted twice (PC + mobile)
  useEffect(() => {
    getEventSounds(shown.actions).forEach(playSfx);
  }, [shown]);

  // Sandbox: jump to the last event, which then ends the battle as usual
  useEffect(() => {
    if (skipNonce === initialSkipNonce.current || !battleTimeline) return;
    setEventCursor((prev) => Math.max(prev, battleTimeline.events.length - 1));
  }, [skipNonce]);

  // Warn once, shortly before fatigue begins. Lives here because the fighter panels are mounted twice (PC + mobile)
  const isFatigueWarned = useRef(false);
  const round = Math.max(currentTurn.player, currentTurn.enemy);
  useEffect(() => {
    const { firstRound, roundsLeft } = getFatigueStatus(round, enemy.isBoss, ACTIVE_FATIGUE);
    if (round === 0 || roundsLeft <= 0 || roundsLeft > FATIGUE_WARNING_ROUNDS || isFatigueWarned.current) return;
    isFatigueWarned.current = true;
    toast.warning(`Fatigue starts at round ${firstRound}: both sides will begin losing HP`);
  }, [round, enemy.isBoss]);

  const handleReady = () => {
    setState((prev) => ({
      ...prev,
      intrOpacity: 0,
      mainOpacity: 1,
      display: "none",
      showReadyPopup: false,
      showBattleScreen: true,
    }));
  };

  const handleEndMatch = () => {
    if (isEnding) return;
    setIsEnding(true);

    if (state.matchResult !== WIN_CONDITION_STATUS.WIN) {
      setPhase("game-over");
      router.push("/game-over");
      return;
    }

    const finalEnemy = battleTimeline?.events.at(-1)?.enemySnapshot ?? enemy;
    const _player = { ...player };
    _player.activeBuffs = [];
    _player.gold = player.gold + finalEnemy.gold;
    const progress = gainExp(player, finalEnemy.xp);
    Object.assign(_player, progress);
    // A big XP reward can skip several levels: one point for each of them
    const gainedLevels = progress.level - player.level;
    if (gainedLevels > 0) {
      _player.skillPoints += gainedLevels;
      toast.success(`Level up! You gained ${gainedLevels} skill ${gainedLevels === 1 ? "point" : "points"}`);
    }

    updatePlayer(_player);
    const nextStage = currentStage + 1;

    setCurrentStage(nextStage);
    const nextStageData = getStageData(nextStage);
    setStageData(nextStageData);

    setPhase("select-event");
    router.push("/select-event");
  };

  useEffect(() => {
    if (state.showNextBtn && state.matchResult === WIN_CONDITION_STATUS.WIN) {
      const finalEnemy = battleTimeline?.events.at(-1)?.enemySnapshot ?? enemy;
      const { sandbox, forcedDrop } = useAdminStore.getState();
      const dropItem =
        forcedDrop === "random"
          ? getRandomItemByRarity(finalEnemy.dropRarity)
          : forcedDrop === "none"
            ? undefined
            : createInventoryItem(forcedDrop);
      setDropItem(dropItem);
      if (dropItem) {
        setDroppedItemName(dropItem.name);
        setIsDropDialogOpen(true);
      } else {
        setItemResult("none");
      }

      // The server computes the score (from the enemy sent via pickEnemy); the client only displays the result
      (async () => {
        // The sandbox never talks to the server: the score only lives in this browser
        if (sandbox) {
          setScore(finalEnemy.score);
          setRewardScore({ gained: finalEnemy.score, counted: true });
          return;
        }
        try {
          const win = await reportWin();
          if (win.ok) {
            setScore(win.gained);
            setRewardScore({ gained: win.gained, counted: true });
            return;
          }
          toast.error(`Score not counted: ${win.error}`);
        } catch {
          toast.error("Score not counted: server unavailable");
        }
        setRewardScore({ gained: 0, counted: false });
      })();
    }
  }, [state.showNextBtn]);

  const handleLeaveItem = () => {
    setIsDropDialogOpen(false);
    setDropItem(undefined);
    setItemResult("left");
  };

  const handleTakeItem = () => {
    if (!dropItem) return;
    // The store still holds the pre-battle stats, so carry over the HP/MP left after the fight
    const _player = { ...playerStore, stats: player.stats };

    const { newInventory, message, isAdded } = takeItem(dropItem, _player.items);
    if (isAdded) {
      _player.items = newInventory;
      _player.bonusStats = getBonusStats(newInventory);

      // Grant skills carried by the item, mirroring the shop purchase flow
      const granted = grantItemSkills(_player.skills, useGameStore.getState().skillLevelData, [dropItem]);
      setSkillLevelData(granted.skillLevelData);
      _player.skills = granted.skills;

      updatePlayer(_player);
    }
    toast.info(message);
    setIsDropDialogOpen(false);
    setDropItem(undefined);
    setItemResult(isAdded ? "taken" : "full");
  };

  const isWin = state.showNextBtn && state.matchResult === WIN_CONDITION_STATUS.WIN;
  // Next is available once the drop item is decided and the server has answered about the score
  const canProceed = state.showNextBtn && (!isWin || (itemResult !== "pending" && rewardScore !== null));
  const rewardEnemy = battleTimeline?.events.at(-1)?.enemySnapshot ?? enemy;
  const willLevelUp = player.exp + rewardEnemy.xp >= player.levelExp;
  const itemResultText = {
    pending: "",
    none: "No item dropped",
    taken: `${droppedItemName} (added to inventory)`,
    left: `${droppedItemName} (left behind)`,
    full: `${droppedItemName} (inventory full)`,
  }[itemResult];

  // DEBUG
  const showDebug = () => {
    const debugInfo = {
      player: player,
      enemy: enemy,
      battleTimeline: battleTimeline,
      eventCursor: eventCursor,
      actions: shown.actions,
      battleLogs: state.battleLogs,
    };
    console.log("DEBUG INFO:", debugInfo);
  };
  return (
    <SkillProvider>
      <BattleProvider
        actions={shown.actions}
        actionIndex={shown.index}
        player={player}
        enemy={enemy}
        currentTurn={currentTurn}
        isPlayerTurn={isPlayerTurn}
        battleLogs={state.battleLogs}
      >
        <div className="relative w-full h-full text-stone-900 pt-12">
          <Image src={RunConfig.background} alt="" fill priority sizes="100vw" className="object-cover" />
          {/* Light veil so the dark battle UI stays readable on the scenery */}
          <div className="absolute inset-0 bg-white/30" />
          {player && enemy && (
            <div className="fight-screen relative w-full h-full">
              <AnimatePresence>
                {state.showReadyPopup && enemy.key && (
                  <motion.div
                    className="container"
                    key={"container"}
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <PopUp
                      title={"Ready for the battle"}
                      content={`${player.name} vs ${enemy.name}`}
                      display={state.display}
                      renderButtons={true}
                      renderInfo={true}
                      handleReady={handleReady}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              <AnimatePresence>
                {state.showBattleScreen && (
                  <motion.div
                    className="w-full max-w-[1600px] h-full m-auto px-4 py-2 md:p-6 flex items-center"
                    key={"main-content"}
                    initial={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    {/* One raised panel: battle on the left, the full log on the right (stretches to the panel height) */}
                    <div className="frame-card panel-bg shadow-2xl shadow-black/50 flex w-full max-h-full flex-col gap-4 overflow-y-auto md:h-[min(100%,52rem)] md:flex-row">
                      <div className="min-w-0 flex-1 md:h-full">
                        <FighterStatsBlockPC />
                        <FighterStatsBlockMobile />
                      </div>
                      <BattleLog battleLogs={state.battleLogs} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
        {dropItem && (
          <DropItemDialog
            item={dropItem}
            isOpen={isDropDialogOpen}
            // Dismissing the dialog (Esc / backdrop) counts as leaving the item
            setIsOpen={(open) => {
              if (!open) handleLeaveItem();
            }}
            handleLeave={handleLeaveItem}
            handleTake={handleTakeItem}
            inventoryCount={playerStore.items.length}
          />
        )}
        <BattleResultDialog
          isOpen={canProceed && !isEnding}
          isWin={isWin}
          score={rewardScore}
          gold={rewardEnemy.gold}
          exp={rewardEnemy.xp}
          itemText={itemResultText}
          willLevelUp={willLevelUp}
          onNext={handleEndMatch}
        />
        {APP_ENV === "development" && (
          <div className="fixed bottom-0 right-0 text-center p-2 mt-6">
            <button onClick={showDebug} className="bg-violet-700 text-white p-2 rounded-md">
              <Bug />
            </button>
          </div>
        )}
      </BattleProvider>
    </SkillProvider>
  );
};

export default BattleScreen;
