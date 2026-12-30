import { Dialog, DialogPanel, DialogTitle, DialogBackdrop, Button } from "@headlessui/react";
import { buttonClass } from "@/constants/css.constants";

interface BattleResultDialogProps {
  isOpen: boolean;
  isWin: boolean;
  /** null = the server has not answered yet; counted false = score was not recorded */
  score: { gained: number; counted: boolean } | null;
  gold: number;
  exp: number;
  itemText: string;
  willLevelUp: boolean;
  onNext: () => void;
}

const Row = ({ label, value }: { label: string; value: string }) => (
  <li className="flex justify-between gap-6 border-b border-black/10 pb-1 last:border-b-0">
    <span className="font-semibold">{label}</span>
    <span className="text-right">{value}</span>
  </li>
);

const BattleResultDialog = ({
  isOpen,
  isWin,
  score,
  gold,
  exp,
  itemText,
  willLevelUp,
  onNext,
}: BattleResultDialogProps) => {
  return (
    // Not dismissable: the only way out is the Next button
    <Dialog open={isOpen} onClose={() => {}} className="relative z-50" as="div">
      <DialogBackdrop className="fixed inset-0 bg-black/40" />
      <div className="fixed inset-0 flex w-screen items-center justify-center p-4">
        <DialogPanel className="frame-card panel-bg w-full max-w-sm space-y-4 p-8 shadow-2xl">
          <DialogTitle className="text-center text-xl font-bold">{isWin ? "Victory!" : "Defeat"}</DialogTitle>
          {isWin ? (
            <>
              <ul className="flex flex-col gap-2">
                <Row label="Score" value={score?.counted ? `+${score.gained}` : "not counted"} />
                <Row label="Gold" value={`+${gold} 🪙`} />
                <Row label="EXP" value={`+${exp}`} />
                <Row label="Item" value={itemText} />
              </ul>
              {willLevelUp && (
                <p className="text-center font-semibold text-emerald-800">Level up! +1 skill point</p>
              )}
            </>
          ) : (
            <p className="text-center">Your hero has fallen.</p>
          )}
          <div className="flex w-full justify-center">
            <Button className={buttonClass("primary", "lg", "w-full max-w-xs")} onClick={onNext}>
              Next
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default BattleResultDialog;
