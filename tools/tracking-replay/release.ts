import { deepStrictEqual } from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { audit } from "./audit.ts";
import { inputSchema, openapi, outputSchema } from "./schema.ts";

const base = import.meta.dirname;
const { version } = JSON.parse(
	await readFile(join(base, "package.json"), "utf8")
);
const repo = "https://github.com/BallLightningAB/shipping-api-dojo";
const docs = "https://shipping.apidojo.app/agents/tracking-replay";
const tag = `tracking-replay-v${version}`;
const release = `${repo}/releases/download/${tag}/`;
const filename = `shipping-replay-mcp-${version}.mjs`;
const source = `${repo}/tree/${tag}/tools/tracking-replay`;
const sample = JSON.parse(await readFile(join(base, "example.json"), "utf8"));
const report = audit(sample);
const modules: string[] = [];
for (const name of ["schema", "audit", "mcp"]) {
	const ts = await readFile(join(base, `${name}.ts`), "utf8");
	const js = stripTypeScriptTypes(ts.replaceAll("\r\n", "\n"))
		.replace(/^import\s+[^;]+?from\s+["']\.\/(schema|audit)\.ts["'];?/gm, "")
		.replace(/^export /gm, "")
		.trim();
	if (/^import (?!.*"node:events")/m.test(js)) {
		throw new Error("Review new imports before bundling");
	}
	modules.push(js);
}
const script = [
	"// SPDX-License-Identifier: AGPL-3.0-only",
	`// Shipping API Dojo | Source and license: ${source}`,
	`if (process.argv[2] === "--version") { console.log(${JSON.stringify(version)}); process.exit(0) }`,
	modules[0],
	modules[1],
	'if (process.argv[2] === "--self-test") {',
	`  const report = audit(${JSON.stringify(sample)});`,
	`  if (JSON.stringify(report) !== ${JSON.stringify(JSON.stringify(report))}) throw new Error("Self-test failed");`,
	"  console.log(JSON.stringify(report)); process.exit(0);",
	"}",
	modules[2],
	"",
].join("\n");
const manifest = {
	name: "audit_tracking_replay",
	version,
	license: "AGPL-3.0-only",
	cost: 0,
	description:
		"Read-only audit of 1–100 redacted webhook events for one shipment leg against a trusted snapshot. No live tracking, account, API key or remote service.",
	documentation: `${docs}.html`,
	source,
	execution: "local",
	runtime: "Node.js >=24.12.0",
	download: release + filename,
	sha256: createHash("sha256").update(script).digest("hex"),
	checksums: `${release}SHA256SUMS`,
	sourceArchive: `${release}shipping-replay-${version}.zip`,
	mcp: {
		transport: "stdio",
		command: "node",
		args: [`/absolute/path/to/${filename}`],
		discoveryMethod: "server/discover",
		legacyHandshake: "initialize",
		protocolVersions: ["2026-07-28", "2025-11-25", "2025-06-18"],
	},
	skill: `${docs}/SKILL.md`,
	clientConfig: `${docs}/mcp.json`,
	scenarios: `${docs}/scenarios.json`,
	selfTest: ["node", filename, "--self-test"],
	inputSchema: `${docs}/input.json`,
	outputSchema: `${docs}/output.json`,
	syntheticInput: `${docs}/example.json`,
	expectedOutput: `${docs}/report.json`,
	localHttp: {
		openapi: `${docs}/openapi.json`,
		server: "http://127.0.0.1:43192",
		requiresSeparateLocalServer: true,
		sourceArchive: `${release}shipping-replay-${version}.zip`,
		workingDirectory: "tools/tracking-replay",
		command: ["node", "server.ts"],
	},
};
const target = join(base, "dist");
await mkdir(target, { recursive: true });
await writeFile(join(target, filename), script);
const directory = join(base, "../../public/agents");
const publish = process.argv.includes("--publish-docs");
if (publish) {
	await mkdir(join(directory, "tracking-replay"), { recursive: true });
}
const skill = await readFile(
	join(base, "../../skills/tracking-replay/SKILL.md"),
	"utf8"
);
const publishedSkill = join(directory, "tracking-replay/SKILL.md");
if (publish) {
	await writeFile(publishedSkill, skill);
}
if (process.argv.includes("--check-docs")) {
	deepStrictEqual(
		(await readFile(publishedSkill, "utf8")).replaceAll("\r\n", "\n"),
		skill.replaceAll("\r\n", "\n")
	);
}
for (const [path, value] of Object.entries({
	"tracking-replay": manifest,
	"tracking-replay/mcp": {
		mcpServers: {
			"shipping-replay": {
				command: manifest.mcp.command,
				args: manifest.mcp.args,
			},
		},
	},
	"tracking-replay/scenarios": [
		sample,
		{
			...sample,
			batchRef: "b_19",
			shipmentRef: "s_43",
			events: [
				sample.events[0],
				{ ...sample.events[1], ref: "e_2", occurredAt: "2026-12-01T12:04:00Z" },
			],
		},
		{
			...sample,
			batchRef: "b_20",
			shipmentRef: "s_44",
			events: [sample.events[0], { ...sample.events[1], status: "exception" }],
		},
	].map((input) => ({ input, expected: audit(input) })),
	"tracking-replay/openapi": openapi,
	"tracking-replay/input": inputSchema,
	"tracking-replay/output": outputSchema,
	"tracking-replay/example": sample,
	"tracking-replay/report": report,
})) {
	const content = `${JSON.stringify(value, null, 2)}\n`;
	const file = join(directory, `${path}.json`);
	if (publish) {
		await writeFile(file, content);
	}
	if (process.argv.includes("--check-docs")) {
		deepStrictEqual(
			JSON.parse(await readFile(file, "utf8")),
			value,
			`Stale distribution metadata: ${path}`
		);
	}
}
console.log(filename, manifest.sha256);
