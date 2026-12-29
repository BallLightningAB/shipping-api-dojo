import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path: string) =>
	readFileSync(new URL(path, import.meta.url), "utf8");
const json = (path: string) => JSON.parse(read(path));
const docs = "../../public/agents/tracking-replay";
test("standalone MCP distribution matches the published schemas and synthetic result", () => {
	const build = spawnSync(process.execPath, ["release.ts", "--check-docs"], {
		cwd: import.meta.dirname,
		encoding: "utf8",
	});
	assert.equal(build.status, 0, build.stderr);
	const manifest = json(`${docs}.json`);
	const file = `dist/shipping-replay-mcp-${manifest.version}.mjs`;
	assert.equal(
		createHash("sha256").update(read(file)).digest("hex"),
		manifest.sha256
	);
	const call = (args: string[], input = "") => {
		const run = spawnSync(process.execPath, [file, ...args], {
			cwd: import.meta.dirname,
			encoding: "utf8",
			input,
			timeout: 5000,
		});
		assert.equal(run.status, 0, run.stderr);
		assert.equal(run.stderr, "");
		return run.stdout.trim();
	};
	assert.equal(call(["--version"]), manifest.version);
	const expected = json(`${docs}/report.json`);
	assert.deepEqual(JSON.parse(call(["--self-test"])), expected);
	const messages = [
		{
			id: 1,
			method: "initialize",
			params: {
				protocolVersion: "2025-11-25",
				capabilities: {},
				clientInfo: { name: "release-test", version: "1" },
			},
		},
		{ method: "notifications/initialized" },
		{ id: 2, method: "tools/list" },
		{
			id: 3,
			method: "tools/call",
			params: { name: manifest.name, arguments: json(`${docs}/example.json`) },
		},
		{
			id: 4,
			method: "tools/call",
			params: { name: manifest.name, arguments: { token: "private-test" } },
		},
	];
	const response = call(
		[],
		`${messages.map((m) => JSON.stringify({ ...m, jsonrpc: "2.0" })).join("\n")}\n`
	);
	assert(!response.includes("private-test"));
	const rows = response.split("\n").map((line) => JSON.parse(line));
	assert.equal(rows[0].result.serverInfo.version, manifest.version);
	const [tool] = rows[1].result.tools;
	assert.equal(tool.name, manifest.name);
	assert.deepEqual(tool.inputSchema, json(`${docs}/input.json`));
	assert.deepEqual(tool.outputSchema, json(`${docs}/output.json`));
	assert.deepEqual(rows[2].result.structuredContent, expected);
	assert.equal(rows[3].result.isError, true);
	assert.equal(
		json(`${docs}/openapi.json`).servers[0].url,
		"http://127.0.0.1:43192"
	);
	assert(read(`${docs}.html`).includes(manifest.download));
});
