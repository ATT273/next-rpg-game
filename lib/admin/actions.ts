import * as _ from "lodash";
import { classes, skillLevel } from "@/data/classes";
import { initialPlayer } from "@/data/data";
import enemies from "@/data/enemies";
import items from "@/data/items";
import {
  calculateCurrentLvlExp,
  dropItem,
  getBonusStats,
  getForgedStats,
  grantItemSkills,
  getAllSkillDefinitions,
} from "@/hooks/use-game";
import useSkill from "@/hooks/use-skill";
import useAdminStore, { getRunStages } from "@/store/admin-store";
import useGameStore, { GamePhase } from "@/store/store";
import useTimelineStore from "@/store/timeline-store";
import { Enemy } from "@/types/enemy";
import { IInventoryItem, Player, SkillLevel, Stats } from "@/types/player";

// Neither function holds React state, so they are safe to use outside a component
const { convertSkillsToRuntime, getSkillAtLevel } = useSkill();

type Router = { push: (href: string) => void };

export const MAX_INVENTORY = 6;

// ---------- Player ----------

export const buildPlayer = (plClass: string, level: number = 1, name: string = "Tester"): Player => {
  const classData = classes[plClass as keyof typeof classes];
  return {
    ..._.cloneDeep(initialPlayer),
    image: classData.image,
    name,
    plClass,
    level,
    levelExp: calculateCurrentLvlExp(level + 1),
    stats: { ...classData.stats },
    gold: 500,
    skillPoints: level,
  };
};

/** Replaces the current character with a fresh one */
export const startCharacter = (plClass: string, level: number = 1) => {
  useGameStore.setState({ player: buildPlayer(plClass, level), skillLevelData: _.cloneDeep(skillLevel) });
};

export const patchPlayer = (patch: Partial<Player>) => useGameStore.getState().updatePlayer(patch as Player);

export const patchStats = (patch: Partial<Stats>) => {
  patchPlayer({ stats: { ...useGameStore.getState().player.stats, ...patch } });
};

export const setLevel = (level: number) => patchPlayer({ level, levelExp: calculateCurrentLvlExp(level + 1) });

export const setSkillLevel = (key: string, level: number) => {
  const { skillLevelData, setSkillLevelData } = useGameStore.getState();
  const data: SkillLevel = { ...skillLevelData, [key]: { ...skillLevelData[key], key, level } };
  setSkillLevelData(data);
  patchPlayer({ skills: convertSkillsToRuntime(getAllSkillDefinitions(), data) });
};

// ---------- Inventory ----------

let lastInstanceId = 0;
const nextInstanceId = () => (lastInstanceId = Math.max(Date.now(), lastInstanceId + 1));

export const createInventoryItem = (key: string, itemLevel?: number): IInventoryItem | undefined => {
  const definition = items.find((item) => item.key === key);
  if (!definition) return undefined;
  const item: IInventoryItem = { ..._.cloneDeep(definition), instanceId: nextInstanceId() };
  if (itemLevel && itemLevel > item.itemLevel) {
    item.stats = getForgedStats(item, itemLevel);
    item.itemLevel = itemLevel;
  }
  return item;
};

/** Returns false when the inventory has no room left */
export const addItem = (key: string, itemLevel?: number) => {
  const { player, skillLevelData, setSkillLevelData } = useGameStore.getState();
  const item = createInventoryItem(key, itemLevel);
  if (!item || player.items.length >= MAX_INVENTORY) return false;

  const newItems = [...player.items, item];
  const granted = grantItemSkills(player.skills, skillLevelData, [item]);
  setSkillLevelData(granted.skillLevelData);
  patchPlayer({ items: newItems, bonusStats: getBonusStats(newItems), skills: granted.skills });
  return true;
};

export const removeItem = (instanceId: number) => {
  const { player, skillLevelData, setSkillLevelData, updatePlayer } = useGameStore.getState();
  const result = dropItem(player, skillLevelData, instanceId);
  setSkillLevelData(result.skillLevelData);
  updatePlayer(result.player);
};

export const setItemStat = (instanceId: number, stat: string, value: number) => {
  const newItems = useGameStore
    .getState()
    .player.items.map((item) =>
      item.instanceId === instanceId ? { ...item, stats: { ...item.stats, [stat]: value } } : item,
    );
  patchPlayer({ items: newItems, bonusStats: getBonusStats(newItems) });
};

// ---------- Enemy ----------

/** The enemy as it enters a battle: skills resolved, sandbox stat overrides applied */
export const resolveEnemy = (key: string): Enemy | undefined => {
  const definition = _.cloneDeep(enemies.find((enemy) => enemy.key === key));
  if (!definition) return undefined;
  return {
    ...definition,
    stats: { ...definition.stats, ...useAdminStore.getState().enemyOverrides[key] },
    skills: definition.skills.map((skill) => getSkillAtLevel(skill, skill.level)),
  };
};

// ---------- Navigation ----------

const goTo = (router: Router, path: string, phase?: GamePhase) => {
  if (phase) useGameStore.getState().setPhase(phase);
  // Pushing the current route doesn't remount it, and screens only roll enemies/shops on mount
  if (window.location.pathname === path) useAdminStore.getState().remountScreen();
  else router.push(path);
};

const ensurePlayer = () => {
  if (!useGameStore.getState().player.name) startCharacter("knight");
};

export const jumpToScreen = (router: Router, screen: "home" | "create" | "game-over" | "high-score") => {
  if (screen === "home") return goTo(router, "/", "menu");
  if (screen === "create") return goTo(router, "/create-character", "create");
  if (screen === "high-score") return goTo(router, "/high-score");
  ensurePlayer();
  goTo(router, "/game-over", "game-over");
};

/** index === number of stages is the "End of demo" screen */
export const jumpToStage = (router: Router, index: number) => {
  ensurePlayer();
  const timeline = useTimelineStore.getState();
  timeline.setCurrentStage(index);
  timeline.setStageData(getRunStages()[index]);
  goTo(router, "/select-event", "select-event");
};

export const fightEnemy = (router: Router, enemyKey: string) => {
  ensurePlayer();
  const timeline = useTimelineStore.getState();
  const stages = getRunStages();
  // A battle needs a current stage, so that "Next" after a win moves on from somewhere sensible
  if (stages[timeline.currentStage]?.type !== "battle") {
    const index = Math.max(0, stages.findIndex((stage) => stage.type === "battle"));
    timeline.setCurrentStage(index);
    timeline.setStageData(stages[index]);
  } else {
    timeline.setStageData(stages[timeline.currentStage]);
  }
  useGameStore.getState().selectEnemy(enemyKey);
  goTo(router, "/battle", "battle");
};
