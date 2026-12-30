import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { browserScript } from "./bundle.ts";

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
export async function buildSite() {
	const files = new Map<string, string>();
	for (const name of [...documents, ...staging]) {
		files.set(
			name,
			(await readFile(join(base, "site", name), "utf8")).replaceAll(
				"\r\n",
				"\n"
			)
		);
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
	files.set(browser, await browserScript("browser"));
	await mkdir(output, { recursive: true });
	// Reject stale files instead of publishing them or deleting an operator's data.
	for (const item of await readdir(output, {
		recursive: true,
		withFileTypes: true,
	})) {
		const name = relative(output, join(item.parentPath, item.name))
			.split(sep)
			.join("/");
		if (!(item.isDirectory() || (item.isFile() && files.has(name)))) {
			throw new Error(`Unexpected static output: ${name}`);
		}
	}
	for (const [name, content] of files) {
		const path = join(output, name);
		await mkdir(dirname(path), { recursive: true });
		await writeFile(path, content);
	}
}
if (import.meta.main) {
	await buildSite();
}
