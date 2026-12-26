import type { MouseEvent, PointerEvent } from "react";
import { buzz } from "./native";

/**
 * Fire on press, not release. A click only arrives when the finger lifts,
 * which adds a different delay to every tap. Keyboard activation still works.
 */
export function tapProps(onTap: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      onTap();
      buzz("tap");
    },
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) onTap();
    },
  };
}
