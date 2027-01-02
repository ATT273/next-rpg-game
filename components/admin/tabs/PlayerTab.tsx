import { useState } from "react";
import useGameStore from "@/store/store";
import { classes, classKeys, MAX_LEVEL } from "@/data/classes";
import { getAllSkillDefinitions } from "@/hooks/use-game";
import { patchPlayer, patchStats, setLevel, setSkillLevel, startCharacter } from "@/lib/admin/actions";
import { Player, SkillLevel, Stats } from "@/types/player";
import { Btn, FIELD_CLASS, NumberField, Section } from "../ui";

const STAT_KEYS: (keyof Stats)[] = ["hp", "maxHP", "mp", "maxMP", "atk", "def", "spd", "int"];
const PRESETS_KEY = "rpg_sandbox_presets";

type Presets = Record<string, { player: Player; skillLevelData: SkillLevel }>;

const readPresets = (): Presets => {
  try {
    return JSON.parse(localStorage.getItem(PRESETS_KEY) ?? "{}");
  } catch {
    return {};
  }
};

const PlayerTab = () => {
  const { player, score, skillLevelData } = useGameStore();
  const [plClass, setPlClass] = useState(player.plClass || classKeys[0]);
  const [startLevel, setStartLevel] = useState(1);
  const [presetName, setPresetName] = useState("");
  const [presets, setPresets] = useState<Presets>(readPresets);

  const writePresets = (next: Presets) => {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(next));
    setPresets(next);
  };

  const loadPreset = (name: string) => {
    const preset = presets[name];
    // The portrait is an imported asset, so take it from the class instead of the saved copy
    const image = classes[preset.player.plClass as keyof typeof classes].image;
    useGameStore.setState({ player: { ...preset.player, image }, skillLevelData: preset.skillLevelData });
  };

  return (
    <>
      <Section title="New character">
        <div className="flex items-center gap-2">
          <select className={FIELD_CLASS} value={plClass} onChange={(e) => setPlClass(e.target.value)}>
            {classKeys.map((key) => (
              <option key={key}>{key}</option>
            ))}
          </select>
          <NumberField label="lvl" value={startLevel} onChange={(v) => setStartLevel(Math.max(1, v))} />
        </div>
        <Btn onClick={() => startCharacter(plClass, startLevel)}>Create (replaces current)</Btn>
      </Section>

      <Section title={`Stats - ${player.name} (${player.plClass})`}>
        <div className="grid grid-cols-2 gap-2">
          {STAT_KEYS.map((key) => (
            <NumberField key={key} label={key} value={player.stats[key]} onChange={(v) => patchStats({ [key]: v })} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => patchStats({ hp: player.stats.maxHP, mp: player.stats.maxMP })}>Full HP/MP</Btn>
          <Btn onClick={() => patchStats({ hp: Math.max(1, Math.round(player.stats.maxHP * 0.1)) })}>HP 10%</Btn>
          <Btn onClick={() => patchPlayer({ gold: player.gold + 1000 })}>+1000 gold</Btn>
        </div>
      </Section>

      <Section title="Progress">
        <div className="grid grid-cols-2 gap-2">
          <NumberField label="level" value={player.level} onChange={(v) => setLevel(Math.max(1, v))} />
          <NumberField label="exp" value={player.exp} onChange={(v) => patchPlayer({ exp: v })} />
          <NumberField label="gold" value={player.gold} onChange={(v) => patchPlayer({ gold: v })} />
          <NumberField label="points" value={player.skillPoints} onChange={(v) => patchPlayer({ skillPoints: v })} />
          <NumberField label="score" value={score} onChange={(v) => useGameStore.setState({ score: v })} />
        </div>
      </Section>

      <Section title="Skills (0 = not learned)">
        {getAllSkillDefinitions().map((skill) => (
          <div key={skill.key} className="flex items-center justify-between gap-2">
            <span>{skill.name}</span>
            <div className="flex gap-1">
              {Array.from({ length: MAX_LEVEL + 1 }, (_, level) => (
                <Btn
                  key={level}
                  active={(skillLevelData[skill.key]?.level ?? 0) === level}
                  onClick={() => setSkillLevel(skill.key, level)}
                >
                  {level}
                </Btn>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section title="Presets">
        <div className="flex gap-2">
          <input
            className={`${FIELD_CLASS} min-w-0 flex-1`}
            placeholder="Preset name"
            value={presetName}
            onChange={(e) => setPresetName(e.target.value)}
          />
          <Btn
            disabled={!presetName.trim() || !player.name}
            onClick={() => writePresets({ ...presets, [presetName.trim()]: { player, skillLevelData } })}
          >
            Save
          </Btn>
        </div>
        {Object.keys(presets).map((name) => (
          <div key={name} className="flex items-center justify-between gap-2">
            <span>{name}</span>
            <div className="flex gap-1">
              <Btn onClick={() => loadPreset(name)}>Load</Btn>
              <Btn
                onClick={() => {
                  const { [name]: _removed, ...rest } = presets;
                  writePresets(rest);
                }}
              >
                Delete
              </Btn>
            </div>
          </div>
        ))}
      </Section>
    </>
  );
};

export default PlayerTab;
