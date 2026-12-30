/**
 * Progress System — TanStack Store + Hydration + Debounced Writes + Cross-Tab Sync
 */

import { Store } from "@tanstack/store";
import {
	DEFAULT_PROGRESS,
	type ProgressData,
	parseProgress,
} from "./progress.schema";
import { loadProgress, STORAGE_KEY, saveProgress } from "./progress.storage";

export const progressStore = new Store<ProgressData>({ ...DEFAULT_PROGRESS });

let saveTimeout: ReturnType<typeof setTimeout> | null = null;
let hasHydrated = false;
let applyingStoredState: "read" | "reset" | null = null;
export function isApplyingStoredProgress() {
	return applyingStoredState === "read";
}

// Store subscribers run synchronously. Reads and cross-tab updates must never echo.
export function applyStoredProgress(
	data: ProgressData,
	source: "read" | "reset" = "read"
) {
	if (saveTimeout) {
		clearTimeout(saveTimeout);
		saveTimeout = null;
	}
	applyingStoredState = source;
	try {
		progressStore.setState(() => ({ ...data }));
	} finally {
		applyingStoredState = null;
	}
}

const noop = () => undefined;

function debouncedSave(data: ProgressData) {
	if (saveTimeout) {
		clearTimeout(saveTimeout);
	}
	saveTimeout = setTimeout(() => {
		saveProgress(data);
	}, 300);
}

progressStore.subscribe(() => {
	if (!applyingStoredState) {
		debouncedSave(progressStore.state);
	}
});

export function hydrateProgress() {
	if (hasHydrated) {
		return;
	}

	const data = parseProgress(loadProgress());
	applyStoredProgress(data);
	hasHydrated = true;
}

export function setupCrossTabSync() {
	if (typeof window === "undefined") {
		return noop;
	}

	const onStorage = (e: StorageEvent) => {
		if (e.storageArea !== window.localStorage) {
			return;
		}

		if (e.key === null || (e.key === STORAGE_KEY && e.newValue === null)) {
			applyStoredProgress(DEFAULT_PROGRESS);
			return;
		}
		if (e.key === STORAGE_KEY && e.newValue) {
			try {
				const parsed = parseProgress(JSON.parse(e.newValue));
				applyStoredProgress(parsed);
			} catch {
				// ignore malformed data from other tabs
			}
		}
	};

	window.addEventListener("storage", onStorage);

	return () => {
		window.removeEventListener("storage", onStorage);
	};
}

export function getProgressSnapshot(): ProgressData {
	return progressStore.state;
}

export function replaceProgress(next: ProgressData) {
	progressStore.setState(() => ({ ...next }));
}
