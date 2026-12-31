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

export async function register() {
	const status = document.getElementById("browser-status");
	try {
		const registerTool = getContext(document) ?? getContext(navigator);
		if (registerTool && status) {
			await registerTool(tool);
			status.textContent =
				"WebMCP tool registered on this page. A compatible agent can call audit_tracking_replay.";
		}
	} catch {
		if (status) {
			status.textContent =
				"WebMCP could not start here. Use the CLI or local MCP setup below.";
		}
	}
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
