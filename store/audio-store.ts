import { create } from "zustand";

const MUSIC_SRC = "/music/dungeon_theme_ost.mp3";
const MUSIC_VOLUME = 0.3;
const STORAGE_KEY = "rpg_music";

// One element for the whole app, so the music keeps playing across screens
let music: HTMLAudioElement | null = null;

const play = () => {
  if (!music) {
    music = new Audio(MUSIC_SRC);
    music.loop = true;
    music.volume = MUSIC_VOLUME;
  }
  music.play().catch(() => {});
};

const readPreference = () => localStorage.getItem(STORAGE_KEY) !== "off";

interface AudioStore {
  musicEnabled: boolean;
  /** Call from a click handler: browsers only allow audio after a user gesture */
  startMusic: () => void;
  toggleMusic: () => void;
  /** Reads the saved choice. Not done at creation, so server and client render the same */
  loadPreference: () => void;
}

const useAudioStore = create<AudioStore>()((set, get) => ({
  musicEnabled: true,
  startMusic: () => {
    const musicEnabled = readPreference();
    set({ musicEnabled });
    if (musicEnabled) play();
  },
  toggleMusic: () => {
    const musicEnabled = !get().musicEnabled;
    localStorage.setItem(STORAGE_KEY, musicEnabled ? "on" : "off");
    set({ musicEnabled });
    if (musicEnabled) play();
    else music?.pause();
  },
  loadPreference: () => set({ musicEnabled: readPreference() }),
}));

export default useAudioStore;
