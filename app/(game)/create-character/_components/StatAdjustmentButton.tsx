import { buttonClass } from "@/constants/css.constants";
import React from "react";

interface Props {
  handleAddPoint: () => void;
  handleSubtractPoint: () => void;
  disabledAdd?: boolean;
  disabledSub?: boolean;
  showAdd?: boolean;
  showSub?: boolean;
}
const StatAdjustmentButton = ({
  handleAddPoint,
  handleSubtractPoint,
  disabledAdd = false,
  disabledSub = false,
  showAdd = true,
  showSub = true,
}: Props) => {
  return (
    <div className="flex gap-3">
      {showAdd ? (
        <button
          aria-label="Add point"
          className={buttonClass("crimson", "icon")}
          onClick={handleAddPoint}
          disabled={disabledAdd}
        >
          +
        </button>
      ) : (
        <div className="size-9"></div>
      )}
      {showSub ? (
        <button
          aria-label="Remove point"
          className={buttonClass("iron", "icon")}
          onClick={handleSubtractPoint}
          disabled={disabledSub}
        >
          −
        </button>
      ) : (
        <div className="size-9"></div>
      )}
    </div>
  );
};

export default StatAdjustmentButton;
