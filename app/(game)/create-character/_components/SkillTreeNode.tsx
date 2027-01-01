import { MAX_LEVEL } from "@/data/classes";
import { Player, SkillLevel, SkillTreeNode as SkillTreeNodeType, SkillDefinition, Skills } from "@/types/player";
import { calculateSkillValue } from "@/hooks/use-game";
import { getBuffDefinition } from "@/hooks/use-buff";
import { SKILL_TARGET } from "@/data/data";
import useSkill from "@/hooks/use-skill";
import Image from "next/image";
import { subtractDecimal } from "@/utils";

const SkillTreeNode = ({
  skill,
  skillLevelData,
  caster,
  onItemSelect,
  onItemUndoSelect,
}: {
  skill: SkillTreeNodeType;
  skillLevelData: SkillLevel;
  /** Whose stats the numbers are calculated with: the real player in game, the class' base stats while creating a character */
  caster: Player;
  onItemSelect: (key: string) => void;
  onItemUndoSelect: (key: string) => void;
}) => {
  const { getSkillProgression } = useSkill();
  const isUnlocked = !skill.parent ? true : skillLevelData[skill.parent].level > 0;
  const currentLvl = skillLevelData[skill.key].level;

  // Get skill progression data for tooltip
  const progression = getSkillProgression(skill.data as unknown as SkillDefinition, currentLvl);

  // Real numbers for the caster (same formula the battle uses: base + ATK/INT * amplified), not the raw amplified ratio
  const getValues = (s: Skills) =>
    s.effects.map((e) => {
      const value = calculateSkillValue(e.value, s.type, caster, s.amplified ?? 1.0);
      const base = Math.abs(e.value);
      return {
        stats: e.stats,
        value,
        base,
        // Part that comes from the caster's ATK/INT: stat * amplified
        bonus: subtractDecimal(value, base, 1),
        scaling: `${s.type === "magical" ? "INT" : "ATK"} x ${s.amplified ?? 1}`,
      };
    });
  const currentValues = progression.current ? getValues(progression.current) : null;
  const nextValues = progression.next ? getValues(progression.next) : null;
  const isAttack = skill.data.target === SKILL_TARGET.ENEMY;

  // Buffs keep their base value unless the skill is amplified (damage/heal defaults to x1 instead)
  const getBuffValues = (s: Skills) =>
    s.buffs.map((buff) => ({
      key: buff.key,
      name: getBuffDefinition(buff.key).name,
      value: calculateSkillValue(buff.value, s.type, caster, s.amplified ?? 0),
      duration: buff.duration,
    }));
  const currentBuffs = progression.current ? getBuffValues(progression.current) : [];
  const nextBuffs = progression.next ? getBuffValues(progression.next) : [];

  return (
    <div className="relative flex flex-col gap-4">
      <div className="bg-parchment p-2 relative ">
        <div
          className={`
                relative size-16 border peer cursor-pointer
                ${isUnlocked ? "bg-parchment" : "bg-stone-400"}
              `}
          onClick={() => {
            if (isUnlocked) onItemSelect(skill.key);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            onItemUndoSelect(skill.key);
          }}
        >
          {!isUnlocked && <div className="inset-0 absolute top-0 left-0 bg-stone-300/50" />}
          <Image src={`/images/classes/${skill.key}.webp`} width={100} height={100} alt={skill.key} />
          {/* {skill.data.name} -{currentLvl} */}
          <div className="absolute bottom-0 left-0 flex gap-2 justify-center items-center h-2 w-full bg-stone-50/60">
            {Array.from({ length: MAX_LEVEL }).map((_, index) => (
              <div key={index} className={`w-2 h-1 ${currentLvl >= index + 1 ? "bg-amber-800" : "bg-stone-600"}`} />
            ))}
          </div>
        </div>
        <div className="absolute top-full left-0 mt-2 peer-hover:opacity-100 opacity-0 border border-stone-300 shadow-lg bg-parchment p-3 w-70 pointer-events-none rounded-md z-30">
          <p className="font-semibold mb-2">
            {skill.data.name} {currentLvl > 0 && `(Level ${currentLvl})`}
          </p>
          <p className="text-sm text-stone-600 mb-2">{skill.data.description}</p>

          {/* Current Level Stats */}
          {progression.current && (
            <div className="text-sm space-y-1 mb-2">
              <p className="font-semibold text-stone-700">Current Level:</p>
              <p>
                <span className="font-medium">Type:</span> {progression.current.type || "N/A"}
              </p>
              <p>
                <span className="font-medium">Cost:</span> {progression.current.cost} MP
              </p>
              <p>
                <span className="font-medium">Target:</span> {progression.current.target}
              </p>
              {!!currentValues?.length && (
                <p>
                  <span className="font-medium">{isAttack ? "Damage:" : "Heal:"}</span> {currentValues[0].value}
                  {isAttack ? " dmg" : " HP"}
                  <span className="block text-xs text-stone-600">
                    {currentValues[0].base} base + {currentValues[0].bonus} ({currentValues[0].scaling})
                  </span>
                </p>
              )}
              {currentBuffs.map((buff) => (
                <p key={buff.key}>
                  <span className="font-medium">{buff.name}:</span> {buff.value} ({buff.duration} turns)
                </p>
              ))}
            </div>
          )}

          {/* Next Level Preview */}
          {progression.hasNextLevel && progression.next && (
            <div className="text-sm space-y-1 border-t pt-2 border-stone-200">
              <p className="font-semibold text-emerald-800">Next Level ({currentLvl + 1}):</p>
              <p className="text-emerald-800">
                <span className="font-medium">Cost:</span> {progression.next.cost} MP
                {progression.current && (
                  <span className="text-sm ml-1">(+{progression.next.cost - progression.current.cost})</span>
                )}
              </p>
              {!!nextValues?.length && (
                <p className="text-emerald-800">
                  <span className="font-medium">{isAttack ? "Damage:" : "Heal:"}</span> {nextValues[0].value}
                  {isAttack ? " dmg" : " HP"}
                  <span className="text-sm ml-1">
                    (+{subtractDecimal(nextValues[0].value, currentValues?.[0]?.value ?? 0)})
                  </span>
                  <span className="block text-xs">
                    {nextValues[0].base} base + {nextValues[0].bonus} ({nextValues[0].scaling})
                  </span>
                </p>
              )}
              {nextBuffs.map((buff, idx) => {
                const diff = subtractDecimal(buff.value, currentBuffs[idx]?.value ?? 0);
                return (
                  <p key={buff.key} className="text-emerald-800">
                    <span className="font-medium">{buff.name}:</span> {buff.value}
                    {diff !== 0 && ` (+${diff})`} ({buff.duration} turns)
                  </p>
                );
              })}
            </div>
          )}

          {/* Max Level Indicator */}
          {!progression.hasNextLevel && currentLvl > 0 && (
            <div className="text-sm border-t pt-2 border-stone-200">
              <p className="font-semibold text-amber-800">MAX LEVEL</p>
            </div>
          )}
          <div className="text-xs italic">
            <p>Left click to assign point</p>
            <p>Right click to undo</p>
          </div>
        </div>
      </div>
      {skill.children && skill.children.length > 0 && (
        <>
          <div className="flex gap-4">
            {skill.children.map((child) => (
              <SkillTreeNode
                key={child.key}
                skill={child}
                skillLevelData={skillLevelData}
                caster={caster}
                onItemSelect={onItemSelect}
                onItemUndoSelect={onItemUndoSelect}
              />
            ))}
          </div>
          <div className="absolute top-0 left-1/2 h-full w-px bg-stone-900 -z-10" />
        </>
      )}
    </div>
  );
};

export default SkillTreeNode;
