import { parseInput } from "./audit.ts";

function get(id: string) {
	const element = document.getElementById(id);
	if (!element) {
		throw new Error("Missing element");
	}
	return element;
}
const payload = get("payload");
if (!(payload instanceof HTMLTextAreaElement)) {
	throw new Error("Missing editor");
}
const editor = payload;
const titles = {
	preserve: "Keep the snapshot",
	refresh: "Refresh the snapshot",
	review: "Review this batch",
};
const advice = {
	preserve: "Nothing here justifies replacing the trusted update.",
	refresh:
		"A different status occurred later. Ask the carrier for a new snapshot before acting.",
	review:
		"Resolve the conflicting or incomplete evidence before contacting a customer.",
};
const labels: Record<string, string> = {
	late_scan: "Older scan received after the snapshot",
	duplicate_event: "Same event delivered more than once",
	unknown_status: "Unknown tracking status",
	clock_conflict: "Receipt predates the scan",
	conflicting_id: "One event ID has conflicting facts",
	simultaneous_conflict: "Different statuses at the same time",
	newer_status: "A later scan disagrees with the snapshot",
};
function clearReport(title: string, message: string) {
	get("decision").textContent = title;
	get("advice").textContent = message;
	for (const id of ["report", "counts", "reasons"]) {
		get(id).replaceChildren();
	}
}
function run() {
	try {
		if (editor.value.length > 65_536) {
			throw new Error("too_large");
		}
		const result = parseInput(new TextEncoder().encode(editor.value));
		clearReport(titles[result.decision], advice[result.decision]);
		for (const reason of result.reasons) {
			const li = document.createElement("li");
			li.textContent = labels[reason];
			get("reasons").append(li);
		}
		get("counts").textContent =
			result.receivedCount +
			" received · " +
			result.distinctEventCount +
			(result.distinctEventCount === 1 ? " distinct ID" : " distinct IDs");
		get("report").textContent = JSON.stringify(result, null, 2);
	} catch {
		clearReport(
			"Check your input",
			"Use the sample schema, UTC offsets and opaque IDs. Remove extra fields and reduce the input to 64 KiB or less."
		);
	}
}
const choices = document.querySelectorAll<HTMLButtonElement>("[data-case]");
function choose(which: string) {
	for (const button of choices) {
		button.setAttribute("aria-pressed", String(button.dataset.case === which));
	}
	const first = {
		ref: "e_1",
		status: "in_transit",
		occurredAt: "2026-12-01T09:00:00Z",
		receivedAt: "2026-12-01T12:05:00Z",
	};
	const second = { ...first, receivedAt: "2026-12-01T12:06:00Z" };
	if (which === "conflict") {
		second.status = "exception";
	}
	if (which === "new") {
		second.ref = "e_2";
		second.occurredAt = "2026-12-01T12:04:00Z";
	}
	editor.value = JSON.stringify(
		{
			schemaVersion: "1",
			batchRef: "b_18",
			shipmentRef: "s_42",
			leg: "outbound",
			snapshot: { status: "delivered", asOf: "2026-12-01T12:00:00Z" },
			events: [first, second],
		},
		null,
		2
	);
	run();
}
for (const button of choices) {
	button.onclick = () => choose(button.dataset.case ?? "late");
}
get("run").onclick = run;
editor.oninput = () => {
	for (const button of choices) {
		button.setAttribute("aria-pressed", "false");
	}
	clearReport("Input changed", "Audit the edited batch for a new result.");
};
choose("late");
