import type { tool } from "./browser.ts";

// A browser may retain the registered callback even after the user opts out.
export function startPreview(
	candidate: typeof tool,
	registerTool: ((value: typeof tool) => Promise<void> | void) | null
) {
	const allow = document.getElementById("allow-tool");
	const decline = document.getElementById("decline-tool");
	const status = document.getElementById("browser-status");
	if (!(registerTool && allow && decline && status)) {
		return;
	}
	let active = false;
	let registered = false;
	let pending = false;
	let requested = false;
	const off = () => {
		active = false;
		requested = false;
		allow.hidden = pending;
		decline.hidden = true;
		status.textContent =
			"Browser access is off. Examples and offline instructions remain available.";
	};
	const guarded = {
		...candidate,
		execute(input: Parameters<typeof candidate.execute>[0]) {
			if (!active) {
				throw new Error(
					"Browser access is off. Ask the user to enable it on the preview page."
				);
			}
			return candidate.execute(input);
		},
	};
	const enabled = () => {
		active = true;
		status.textContent =
			"Browser access is on for this page. Turn it off at any time.";
		decline.textContent = "Turn off browser access";
		decline.hidden = false;
	};
	allow.hidden = false;
	decline.hidden = false;
	status.textContent = "Browser access is off until you choose to enable it.";
	decline.addEventListener("click", off);
	window.addEventListener("pagehide", off);
	allow.addEventListener("click", async (event) => {
		if (!event.isTrusted || pending || active) {
			return;
		}
		allow.hidden = true;
		if (registered) {
			enabled();
			return;
		}
		pending = true;
		requested = true;
		decline.hidden = false;
		decline.textContent = "Cancel";
		status.textContent = "Connecting the browser tool…";
		try {
			await registerTool(guarded);
			registered = true;
			if (requested) {
				enabled();
			}
		} catch {
			off();
			status.textContent =
				"The browser tool could not start. Try again or use the offline version.";
		} finally {
			pending = false;
			allow.hidden = active;
		}
	});
}
