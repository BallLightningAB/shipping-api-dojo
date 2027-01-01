import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { browserScript } from "./bundle.ts";

import { mirrorOptions, prepareMirror } from "./mirror.ts";

const descriptionPattern = /^description: (.+)$/m;
const base = import.meta.dirname;
export const output = join(base, "dist/site");
const skill = "agents/tracking-replay/SKILL.md";
const index = ".well-known/agent-skills/index.json";
const browser = "agents/tracking-replay/browser.js";
const documents = [
	"llms.txt",
	"agents/tracking-replay.html",
	"agents/tracking-replay.json",
	skill,
	...[
		"example",
		"input",
		"mcp",
		"openapi",
		"output",
		"report",
		"scenarios",
	].map((name) => `agents/tracking-replay/${name}.json`),
];
// Only these files belong to both the course hostname and the independent tool.
export const shared = [...documents, browser, index];
const staging = ["index.html", "_headers"];
function deploybaseHeaders(source: string) {
	const [pattern, ...rules] = source.trimEnd().split("\n");
	if (
		pattern !== "*" ||
		!rules.includes("    X-Robots-Tag: noindex") ||
		rules.some((rule) => !rule.startsWith("    "))
	) {
		throw new Error(
			"Review staging header rules before converting to deploybase"
		);
	}
	// deploybase skips bare wildcards. Match every requested path, including aliases.
	return ["/*", ...rules, ""].join("\n");
}

const guide = "agents/tracking-replay.html";
const choice = `<p>WebMCP lets a browser agent run this auditor. Enable it only if you understand the hosting limits and agree to use redacted data. You can turn access off here. Reloading resets it. Neither action erases existing request logs. You can still <a href="#examples">try examples</a> or <a href="#cli">run offline</a>.</p>
<button type="button" id="allow-tool" hidden>I understand and agree · Enable WebMCP</button>
<button type="button" id="decline-tool" hidden>No thanks</button>`;

async function addHostingNotice(
	files: Map<string, string>,
	mirror?: ReturnType<typeof mirrorOptions>
) {
	const guideLabel = mirror ? "Deploybase" : "Deploybase preview";
	const notice = mirror
		? await prepareMirror(files, mirror)
		: await addPreviewDetails(files);
	const home = files.get("index.html") ?? "";
	const page = files.get(guide) ?? "";
	const status = '<p id="browser-status">';
	if (
		!(
			home.includes('<nav aria-label="Get started">') &&
			page.includes(status) &&
			page.includes("</h1>") &&
			notice.includes("Deploybase")
		)
	) {
		throw new Error("Missing hosting privacy notice or insertion point");
	}
	files.set(
		"index.html",
		home.replace(
			'<nav aria-label="Get started">',
			`${notice}\n<nav aria-label="Get started">`
		)
	);
	files.set(
		guide,
		page
			.replace(
				"</h1>",
				`</h1><p>${guideLabel} · <a href="#browser">Hosting limits and browser access</a></p>`
			)
			.replace(
				status,
				`${notice}\n${choice}\n<p id="browser-status" role="status">`
			)
	);
}

async function addPreviewDetails(files: Map<string, string>) {
	const notice = (await readFile(join(base, "preview-notice.html"), "utf8"))
		.replaceAll("\r\n", "\n")
		.trim();
	const manifest = "agents/tracking-replay.json";
	const metadata = JSON.parse(files.get(manifest) ?? "{}");
	metadata.preview = {
		host: "Deploybase",
		access:
			"Private team preview. Sign-in sets access cookies. Ask the user before enabling WebMCP. Never accept on their behalf. Use the local CLI if declined.",
		privacy:
			"Page requests expose IP, user agent, URL and referrer. CDN logs last three days in Germany, server logs seven days. EEA delivery by default. Global DNS and public file copies. Never send input in a URL.",
	};
	files.set(manifest, `${JSON.stringify(metadata, null, 2)}\n`);
	return notice;
}

export async function buildSite(
	profile:
		| "statichost"
		| "deploybase"
		| ReturnType<typeof mirrorOptions> = "statichost",
	outputRoot = join(base, "dist")
) {
	const hosted = profile !== "statichost";
	const folder = typeof profile === "object" ? "mirror" : profile;
	const destination = join(outputRoot, hosted ? folder : "site");
	const files = new Map<string, string>();
	const pages = [...documents, ...staging];
	if (hosted) {
		// Provider-generated errors omit our CSP and frame policy on previews.
		pages.push("404.html");
	}
	for (const name of pages) {
		files.set(
			name,
			(await readFile(join(base, "site", name), "utf8")).replaceAll(
				"\r\n",
				"\n"
			)
		);
	}
	if (hosted) {
		await addHostingNotice(
			files,
			typeof profile === "object" ? profile : undefined
		);
		files.set("_headers", deploybaseHeaders(files.get("_headers") ?? ""));
	}
	const artifact = files.get(skill);
	const description = artifact && descriptionPattern.exec(artifact)?.[1];
	if (!(artifact && description) || description.length > 1024) {
		throw new Error("Missing or invalid skill description");
	}
	const discovery = {
		$schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
		skills: [
			{
				name: "tracking-replay",
				type: "skill-md",
				description,
				url: `/${skill}`,
				digest: `sha256:${createHash("sha256").update(artifact).digest("hex")}`,
			},
		],
	};
	files.set(index, `${JSON.stringify(discovery, null, 2)}\n`);
	const script = await browserScript("browser", hosted);
	files.set(
		browser,
		typeof profile === "object"
			? script.replaceAll("on the preview page", "on this page")
			: script
	);
	await mkdir(destination, { recursive: true });
	// Reject stale files instead of publishing them or deleting an operator's data.
	for (const item of await readdir(destination, {
		recursive: true,
		withFileTypes: true,
	})) {
		const name = relative(destination, join(item.parentPath, item.name))
			.split(sep)
			.join("/");
		if (!(item.isDirectory() || (item.isFile() && files.has(name)))) {
			throw new Error(`Unexpected static output: ${name}`);
		}
	}
	for (const [name, content] of files) {
		const path = join(destination, name);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, content);
	}
}
if (import.meta.main) {
	const args = process.argv.slice(2);
	if (args.length === 3 && args[0] === "--mirror") {
		await buildSite(mirrorOptions(args[1], args[2]));
	} else if (
		!args.length ||
		(args.length === 1 && args[0] === "--deploybase")
	) {
		await buildSite(args.length ? "deploybase" : "statichost");
	} else {
		throw new Error(
			"Usage: node build-site.ts [--deploybase | --mirror ORIGIN COMMIT]"
		);
	}
}
