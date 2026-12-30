import { motion } from "framer-motion";
import { useCreateCharacterContext } from "./CreateCharacterProvider";
import { buttonClass } from "@/constants/css.constants";

const NameForm = () => {
  const { creatingPlayer, errors, handleUpdatePlayer, handleNextStep } = useCreateCharacterContext();
  return (
    <motion.form
      initial={{ opacity: 0, scale: 0.2 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      onSubmit={(e) => {
        // Enter in the input or the Next button both submit the form
        e.preventDefault();
        handleNextStep();
      }}
    >
      <input
        id="name"
        type="text"
        className="frame-input text-xl"
        placeholder="Enter your name"
        name="name"
        onChange={(e) => handleUpdatePlayer({ name: e.target.value })}
        value={creatingPlayer.name}
      />
      <p className="text-red-500 text-center">{errors.error}</p>
      <div className="flex gap-2 justify-center">
        <button type="submit" className={buttonClass("crimson", "md")}>
          Next
        </button>
      </div>
    </motion.form>
  );
};

export default NameForm;
