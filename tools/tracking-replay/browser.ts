import { parseInput } from "./audit.ts";
import { inputSchema } from "./schema.ts";
import scenarios from "./site/agents/tracking-replay/scenarios.json" with {
	type: "json",
};

function checkBatch(input: unknown) {
	try {
		return parseInput(new TextEncoder().encode(JSON.stringify(input)));
	} catch {
		return { error: "invalid_input" };
	}
}

export const tool = {
	name: "audit_tracking_replay",
	description:
		"Check duplicate, late or conflicting shipment tracking webhooks for one leg against a trusted snapshot. Supply only redacted events. Never include tracking numbers, personal data or credentials. Runs in this page. No carrier lookup or changes.",
	inputSchema,
	annotations: { readOnlyHint: true },
	execute: checkBatch,
};

// Browsers expose the current API on document and earlier versions on navigator.
function getContext(host: Document | Navigator) {
	if ("modelContext" in host) {
		const context = host.modelContext;
		if (
			context &&
			typeof context === "object" &&
			"registerTool" in context &&
			typeof context.registerTool === "function"
		) {
			return context.registerTool.bind(context);
		}
	}
	return null;
}

// A browser may retain the registered callback even after the user opts out.
function requestPermission(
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
					"Browser access is off. Ask the user to enable it on this page."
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

const result = document.getElementById("example-result");
for (const [i, id] of ["run-example", "run-late", "run-conflict"].entries()) {
	const button = document.getElementById(id);
	if (button && result) {
		button.hidden = false;
		button.addEventListener("click", () => {
			result.textContent = JSON.stringify(
				checkBatch(scenarios[i].input),
				null,
				2
			);
			result.hidden = false;
		});
	}
}

// A browser integration can be unavailable or blocked by policy.
try {
	if (window.top === window) {
		requestPermission(tool, getContext(document) ?? getContext(navigator));
	}
} catch {
	// Keep the static instructions and local examples usable.
}
