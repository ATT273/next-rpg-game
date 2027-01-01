"use client";

import { useState, useEffect, useMemo } from "react";
import { classes, classKeys, MAX_LEVEL, skillLevel } from "@/data/classes";
import Image from "next/image";
import { motion } from "framer-motion";
import { SkillLevel, SkillTreeNode as SkillTreeNodeType, Skills, Stats, SkillDefinition } from "@/types/player";
import { buildSkillTree } from "@/hooks/use-game";
import useSkill from "@/hooks/use-skill";
import { getBuffDefinition } from "@/hooks/use-buff";
import { useCreateCharacterContext, MAX_SKILL_POINTS } from "./CreateCharacterProvider";
import BasicStats from "./BasicStats";
import useGameStore from "@/store/store";
import SkillTreeDialog from "@/components/dialogs/SkillTreeDialog";
import { Button } from "@headlessui/react";
import { buttonClass } from "@/constants/css.constants";
import "keen-slider/keen-slider.min.css";
import { useKeenSlider } from "keen-slider/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { StaticImageData } from "@/types/file";

const ClassesSelection = ({
  handleUpdateClassData,
}: {
  handleUpdateClassData: ({
    plClass,
    stats,
    skills,
    image,
  }: {
    plClass?: string;
    stats?: Stats;
    skills?: Skills[];
    image?: StaticImageData;
  }) => void;
}) => {
  const { errors, creatingPlayer, skillPoints, setSkillPoints, handleNextStep } = useCreateCharacterContext();
  const { setSkillLevelData, skillLevelData } = useGameStore();
  const [currentSkillTree, setCurrentSkillTree] = useState<SkillTreeNodeType[]>([]);
  const [tempSkillLevelData, setTempSkillLevelData] = useState<SkillLevel>(skillLevelData);
  const [isOpen, setIsOpen] = useState(false);
  const { convertSkillsToRuntime } = useSkill();
  // Slider
  const [loaded, setLoaded] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [sliderRef, instanceRef] = useKeenSlider(
    {
      initial: 0,
      slideChanged(slider) {
        setCurrentSlide(slider.track.details.rel);
        setSkillPoints(MAX_SKILL_POINTS);
      },
      created() {
        setLoaded(true);
      },
    },
    [
      // add plugins here
    ],
  );

  // While creating a character the skill numbers use the selected class' base stats (no items yet)
  const classCaster = useMemo(
    () => ({
      ...creatingPlayer,
      stats: { ...classes[classKeys[currentSlide] as keyof typeof classes].stats },
      items: [],
      activeBuffs: [],
    }),
    [creatingPlayer, currentSlide],
  );

  const skillsTree: Map<string, SkillTreeNodeType[]> = useMemo(() => {
    const tree = new Map();
    classKeys.forEach((key) => {
      const classSkill = buildSkillTree(classes[key as keyof typeof classes].skills as SkillDefinition[]);

      tree.set(key, classSkill);
    });
    return tree;
  }, [classes]);

  useEffect(() => {
    setTempSkillLevelData(skillLevel);
    // Coming back from the next step remounts this screen with no skill picked, so give the point back
    setSkillPoints(MAX_SKILL_POINTS);
  }, []);

  useEffect(() => {
    handleUpdateClassData({
      plClass: classes[classKeys[currentSlide] as keyof typeof classes].key,
      stats: {
        ...classes[classKeys[currentSlide] as keyof typeof classes].stats,
      },
      skills: [],
    });
  }, [currentSlide]);

  useEffect(() => {
    setSkillLevelData(skillLevel);
  }, [skillLevel]);

  useEffect(() => {
    setCurrentSkillTree(skillsTree.get(classKeys[currentSlide]) || []);
  }, [skillsTree, currentSlide]);

  const handleIncreaseLevel = (key: string) => {
    if (skillPoints === 0 || tempSkillLevelData[key].level >= MAX_LEVEL) return;

    setSkillPoints(skillPoints - 1);
    setTempSkillLevelData({
      ...tempSkillLevelData,
      [key]: { ...tempSkillLevelData[key], level: tempSkillLevelData[key].level + 1 },
    });
  };

  const handleDecreaseLevel = (key: string) => {
    if (tempSkillLevelData[key].level <= 0) return;

    setSkillPoints(skillPoints + 1);
    setTempSkillLevelData({
      ...tempSkillLevelData,
      [key]: { ...tempSkillLevelData[key], level: tempSkillLevelData[key].level - 1 },
    });
  };

  const handleCloseSkillDialog = () => {
    setTempSkillLevelData(skillLevel);
    setSkillPoints(MAX_SKILL_POINTS);
    setIsOpen(false);
  };

  const handleConfirmSkillSelection = () => {
    const _skillLevelData = tempSkillLevelData;
    const selectedClass = classes[classKeys[currentSlide] as keyof typeof classes];
    setSkillLevelData(_skillLevelData);
    // Convert skill definitions to runtime skills with selected levels
    const runtimeSkills = convertSkillsToRuntime(selectedClass.skills as SkillDefinition[], _skillLevelData);

    handleUpdateClassData({
      plClass: selectedClass.key,
      stats: selectedClass.stats,
      skills: runtimeSkills,
      image: selectedClass.image,
    });
    setIsOpen(false);
  };

  return (
    <motion.div
      className="w-full"
      initial={{ opacity: 0, scale: 0.2 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="w-full">
        <div className="relative max-w-88 m-auto mb-5">
          <div className="frame-overlay relative overflow-hidden p-[5px]">
            <div ref={sliderRef} className="keen-slider bg-red-400">
              <motion.div className="relative flex flex-nowrap ">
                {classKeys.map((key, index) => (
                  <Image
                    key={key}
                    src={classes[key as keyof typeof classes].image}
                    alt={classes[key as keyof typeof classes].key}
                    height={350}
                    className="keen-slider__slide"
                  />
                ))}
              </motion.div>
            </div>
          </div>
          {loaded && instanceRef.current && (
            <>
              <Button
                aria-label="Previous class"
                className={buttonClass(
                  "iron",
                  "icon",
                  "absolute top-1/2 -translate-y-1/2 left-1 md:left-auto md:right-full md:mr-3",
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  instanceRef.current?.prev();
                }}
                disabled={currentSlide === 0}
              >
                <ChevronLeft className="size-6" />
              </Button>
              <Button
                aria-label="Next class"
                className={buttonClass(
                  "iron",
                  "icon",
                  "absolute top-1/2 -translate-y-1/2 right-1 md:right-auto md:left-full md:ml-3",
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  instanceRef.current?.next();
                }}
                disabled={currentSlide === instanceRef.current.track.details.slides.length - 1}
              >
                <ChevronRight className="size-6" />
              </Button>
            </>
          )}
        </div>
        <div className="flex flex-col gap-2 justify-center items-center text-stone-900 mb-4">
          <div className="frame-card panel-bg">
            <BasicStats activeClass={currentSlide} />
          </div>
          {creatingPlayer.skills.length > 0 ? (
            <div className="frame-card panel-bg p-4 w-2/3 md:w-1/3 text-left">
              {creatingPlayer.skills.map((skill) => (
                <div key={skill.key}>
                  <p className="text-lg font-bold">{skill.name}</p>
                  <p>
                    <span className="text-stone-600">Type:</span> {skill.type}
                  </p>
                  <p>
                    <span className="text-stone-600">Cost:</span> {skill.cost}
                  </p>
                  <div className="flex gap-4">
                    <p>
                      <span className="text-stone-600">Target:</span> {skill.target}
                    </p>
                    <p>
                      <span className="text-stone-600">Effects:</span>{" "}
                      {[
                        ...skill.effects.map((effect) => effect.stats + ": " + effect.value),
                        ...skill.buffs.map(
                          (buff) => `${getBuffDefinition(buff.key).name} ${buff.value} (${buff.duration} turns)`,
                        ),
                      ].join(", ")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="frame-card panel-bg p-4 w-2/3 md:w-1/3 text-center text-stone-600">No skills selected</div>
          )}
          <Button className={buttonClass("iron", "md")} onClick={() => setIsOpen(true)}>
            {creatingPlayer.skills.length > 0 ? "Change skill" : "Select skill"}
          </Button>
        </div>
        <SkillTreeDialog
          isOpen={isOpen}
          skillPoints={skillPoints}
          currentSkillTree={currentSkillTree}
          skillLevelData={tempSkillLevelData}
          caster={classCaster}
          handleCloseSkillDialog={handleCloseSkillDialog}
          handleConfirmSkillSelection={handleConfirmSkillSelection}
          handleDecreaseLevel={handleDecreaseLevel}
          handleIncreaseLevel={handleIncreaseLevel}
        />
      </div>
      <p className="text-red-500 text-center">{errors.error}</p>
      <div className="flex gap-2 justify-center">
        <Button type="submit" className={buttonClass("crimson", "lg")} onClick={handleNextStep}>
          Next
        </Button>
      </div>
    </motion.div>
  );
};

export default ClassesSelection;
