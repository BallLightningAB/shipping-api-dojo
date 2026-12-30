import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { build } from "vite";

// Bundle only the local evaluator. Never load the app shell, analytics or a remote SDK.
const outDir = "public/agents/tracking-replay";
await build({
	configFile: false,
	publicDir: false,
	build: {
		outDir,
		emptyOutDir: false,
		lib: {
			entry: "src/lib/agents/tracking-replay.ts",
			formats: ["iife"],
			name: "TrackingReplay",
			fileName: () => "browser.js",
		},
	},
});

// Agent Skills Discovery v0.2.0. Hash the bytes after checkout, not a parsed document.
const artifact = await readFile(`${outDir}/SKILL.md`);
const description = /^description: (.+)$/m.exec(artifact.toString())?.[1];
if (!description || description.length > 1024) {
	throw new Error("Missing or invalid skill description");
}
const directory = "public/.well-known/agent-skills";
const index = {
	$schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json",
	skills: [
		{
			name: "tracking-replay",
			type: "skill-md",
			description,
			url: "/agents/tracking-replay/SKILL.md",
			digest: `sha256:${createHash("sha256").update(artifact).digest("hex")}`,
		},
	],
};
await mkdir(directory, { recursive: true });
await writeFile(
	`${directory}/index.json`,
	`${JSON.stringify(index, null, 2)}\n`
);
