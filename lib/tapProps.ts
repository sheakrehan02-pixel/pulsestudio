import type { MouseEvent, PointerEvent } from "react";

/**
 * Fire on press, not release. A click only arrives when the finger lifts,
 * which adds a different delay to every tap. Keyboard activation still works.
 */
export function tapProps(onTap: () => void) {
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.button === 0) onTap();
    },
    onClick: (e: MouseEvent) => {
      if (e.detail === 0) onTap();
    },
  };
}
