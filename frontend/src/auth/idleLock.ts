import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { lock } from "../api/accessControl";

/** How long to wait before trying again when the backend could not lock the session. */
const retryMs = 30_000;

const webEvents = ["pointerdown", "pointermove", "keydown", "wheel"] as const;

let onActivity: (() => void) | null = null;
let pauses = 0;

/** Tells the idle lock that the user is using the app. */
export function markActivity(): void {
	onActivity?.();
}

/** Keeps the idle lock off while the component is shown, e.g. when a patient has the tablet. */
export function usePauseIdleLock(): void {
	useEffect(() => {
		pauses++;
		return () => {
			pauses--;
		};
	}, []);
}

/**
 * Locks the session when the user has not touched the app for a while.
 *
 * @param minutes - The minutes without activity, or `null` to not lock.
 */
export function useIdleLock(minutes: number | null): void {
	useEffect(() => {
		if (minutes === null) return;
		const limit = minutes * 60_000;
		let last = Date.now();
		let timer: ReturnType<typeof setTimeout>;

		function check() {
			clearTimeout(timer);
			if (pauses > 0) last = Date.now();
			const left = last + limit - Date.now();
			if (left <= 0) void lock().catch(() => undefined);
			timer = setTimeout(check, left > 0 ? left : retryMs);
		}

		// Timers stop while a tablet sleeps. The first touch afterwards must not count as activity,
		// since the time had already run out.
		function touch() {
			if (pauses > 0 || Date.now() - last < limit) last = Date.now();
			else check();
		}

		check();
		onActivity = touch;
		const appState = AppState.addEventListener("change", (state) => {
			if (state === "active") check();
		});
		if (Platform.OS === "web") {
			for (const event of webEvents)
				document.addEventListener(event, touch, { capture: true });
		}
		return () => {
			clearTimeout(timer);
			onActivity = null;
			appState.remove();
			if (Platform.OS === "web") {
				for (const event of webEvents)
					document.removeEventListener(event, touch, { capture: true });
			}
		};
	}, [minutes]);
}
