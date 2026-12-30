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

	assert.deepEqual(json(`${docs}/mcp.json`).mcpServers["shipping-replay"], {
		command: "node",
		args: [`/absolute/path/to/shipping-replay-mcp-${manifest.version}.mjs`],
	});
	assert.equal(rows[0].result.protocolVersion, "2025-11-25");
	const invokeBatch = (requests: object[]) =>
		call(
			[],
			`${requests
				.map((m, i) => JSON.stringify({ jsonrpc: "2.0", id: i, ...m }))
				.join("\n")}\n`
		)
			.split("\n")
			.map((line) => JSON.parse(line));
	const protocol = "io.modelcontextprotocol/protocolVersion";
	const _meta = {
		[protocol]: "2026-07-28",
		"io.modelcontextprotocol/clientCapabilities": {},
	};
	const discover = { method: "server/discover", params: { _meta } };
	const [missing, unsupported, info, list] = invokeBatch([
		{ method: "server/discover" },
		{
			method: "server/discover",
			params: { _meta: { ..._meta, [protocol]: "unsupported" } },
		},
		discover,
		{ method: "tools/list", params: { _meta } },
	]);
	assert.equal(missing.error.code, -32_602);
	assert.equal(unsupported.error.code, -32_022);
	assert.deepEqual(unsupported.error.data, {
		requested: "unsupported",
		supported: [_meta[protocol]],
	});
	assert.deepEqual(info.result.supportedVersions, [_meta[protocol]]);
	assert.deepEqual(list.result.tools, [tool]);
	for (const row of [info, list]) {
		assert.equal(
			row.result._meta["io.modelcontextprotocol/serverInfo"].version,
			manifest.version
		);
		assert.equal(row.result.ttlMs, 300_000);
		assert.equal(row.result.cacheScope, "public");
	}
	const cases = json(`${docs}/scenarios.json`);
	const sequence = [cases[0], cases[1], cases[2], cases[0]];
	const requests = sequence.map((c) => ({
		method: "tools/call",
		params: { _meta, name: manifest.name, arguments: c.input },
	}));
	const results = invokeBatch(requests);
	assert.deepEqual(
		results.map((r) => r.result.structuredContent.decision),
		["preserve", "refresh", "review", "preserve"]
	);
	for (const [i, row] of results.entries()) {
		assert.deepEqual(row.result.structuredContent, sequence[i].expected);
		assert.equal(row.result.isError, false);
		assert.equal(row.result.ttlMs, undefined);
		assert.equal(row.result.cacheScope, undefined);
	}
	assert.deepEqual(invokeBatch([requests[0]])[0], results[0]);
	const [legacy, repeated] = invokeBatch([
		{ method: "initialize", params: { protocolVersion: "2025-06-18" } },
		messages[3],
	]);
	assert.equal(legacy.result.protocolVersion, "2025-06-18");
	assert.deepEqual(repeated.result.structuredContent, expected);
});
