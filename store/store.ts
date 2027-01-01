import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { BonusStats, Stats, Player, SkillLevel } from "@/types/player";
import { IShopItem } from "@/types/shop";
import player_img from "@/public/images/player/player.png";
import { initialPlayer } from "@/data/data";

export type GamePhase = "menu" | "create" | "select-event" | "battle" | "game-over";

interface Store {
  phase: GamePhase;
  setPhase: (phase: GamePhase) => void;
  player: Player;
  score: number;
  selectedEnemy: string;
  selectedShop: number;
  skillLevelData: SkillLevel;
  createPlayer: (payload: Player) => void;
  updateStats: (payload: Stats) => void;
  updateItems: (payload: IShopItem[]) => void;
  updateBonusStats: (payload: BonusStats) => void;
  resetGame: () => void;
  setScore: (payload: number) => void;
  updatePlayer: (payload: Player) => void;
  selectEnemy: (key: string) => void;
  selectShop: (id: number) => void;
  setSkillLevelData: (payload: SkillLevel) => void;
}

const useGameStore = create<Store>()((set) => ({
  phase: "menu",
  setPhase: (phase: GamePhase) => set({ phase }),
  player: {
    type: "player",
    name: "",
    image: player_img,
    plClass: "",
    level: 1,
    exp: 0,
    levelExp: 100,
    stats: {
      hp: 100,
      mp: 100,
      maxHP: 100,
      maxMP: 100,
      int: 0,
      atk: 0,
      def: 0,
      spd: 0,
    },
    skills: [],
    bonusStats: {
      maxHP: 0,
      maxMP: 0,
      atk: 0,
      def: 0,
      spd: 0,
    },
    activeBuffs: [],
    items: [],
    gold: 100,
    skillPoints: 0,
  },
  score: 0,
  selectedEnemy: "",
  selectedShop: 0,
  skillLevelData: {},
  selectShop: (id: number) => {
    set((state: any) => ({ ...state, selectedShop: id }));
  },
  selectEnemy: (key: string) => {
    set((state: any) => ({ ...state, selectedEnemy: key }));
  },
  createPlayer: (payload: Player) => {
    set((state: any) => ({ ...state, player: payload }));
  },
  // Clears everything that belongs to a run, so a new game starts from scratch
  resetGame: () => set({ player: initialPlayer, score: 0, selectedEnemy: "", selectedShop: 0, skillLevelData: {} }),
  updateStats: (payload: Stats) => set((state: any) => ({ player: { ...state.player, stats: payload } })),
  updateBonusStats: (payload: BonusStats) =>
    set((state: any) => ({
      player: { ...state.player, bonusStats: payload },
    })),
  setScore: (payload: number) => set((state: any) => ({ ...state, score: state.score + payload })),
  updateItems: (payload: IShopItem[]) => set((state: any) => ({ player: { ...state.player, items: payload } })),
  updatePlayer: (payload: Player) => set((state: any) => ({ player: { ...state.player, ...payload } })),
  setSkillLevelData: (payload: SkillLevel) => set((state: any) => ({ skillLevelData: payload })),
}));

export default useGameStore;
