import { useSyncExternalStore } from "react";
import type { TextSize } from "../types/organisation";

const scales: Record<TextSize, number> = {
	normal: 1,
	large: 1.15,
	extraLarge: 1.3,
};

let current: TextSize = "normal";
const listeners = new Set<() => void>();

/**
 * Changes the size of all text in the app.
 *
 * @param size - The new text size.
 */
export function setTextSize(size: TextSize): void {
	if (size === current) return;
	current = size;
	for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/**
 * Gets how much to enlarge text and re-renders the component when it changes.
 *
 * @returns The factor to multiply font sizes by, e.g. `1.15`.
 */
export function useTextScale(): number {
	return useSyncExternalStore(subscribe, () => scales[current]);
}
