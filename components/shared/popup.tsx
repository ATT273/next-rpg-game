import { buttonClass } from "@/constants/css.constants";

interface PopUpProps {
  title: string;
  content?: string;
  display?: string;
  renderButtons?: boolean;
  renderInfo?: boolean;
  handleReady: () => void;
}

const PopUp = ({ title, content, display, renderButtons, renderInfo, handleReady }: PopUpProps) => {
  return (
    <div
      className="frame-card panel-bg absolute top-1/2 left-1/2 w-[min(28rem,90%)] -translate-x-1/2 -translate-y-1/2 shadow-2xl shadow-black/50"
      style={{ display }}
    >
      <div className="flex flex-col items-center gap-4 p-4 text-center">
        <h3 className="w-full border-b border-black/20 pb-2 text-3xl font-bold">{title}</h3>
        {renderInfo && <p className="text-2xl">{content}</p>}
        {renderButtons && (
          <button className={buttonClass("crimson", "lg", "min-w-40")} onClick={handleReady}>
            READY!
          </button>
        )}
      </div>
    </div>
  );
};

export default PopUp;
