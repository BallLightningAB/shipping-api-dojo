import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { audit } from "./audit.ts";
import { inputSchema, openapi } from "./schema.ts";
import { localServer } from "./server.ts";

const input = readFileSync(new URL("example.json", import.meta.url), "utf8");
const expected = audit(JSON.parse(input));
function run(file: string, data: string) {
	return spawnSync(process.execPath, [file], {
		input: data,
		encoding: "utf8",
		timeout: 5000,
		cwd: import.meta.dirname,
	});
}
test("CLI emits only the evidence report", () => {
	const r = run("cli.ts", input);
	assert.equal(r.status, 0);
	assert.deepEqual(JSON.parse(r.stdout), expected);
});
for (const data of [
	"{",
	"x".repeat(65_537),
	JSON.stringify({ secret: "do-not-log" }),
	input.replace("b_18", "email@example.com"),
]) {
	test("CLI refuses untrusted input without echo", () => {
		const r = run("cli.ts", data);
		assert.equal(r.status, 1);
		assert.equal(r.stdout, "");
		assert.equal(r.stderr.trim(), "invalid_input");
	});
}
test("HTTP discovery, isolated requests and limits", async (t) => {
	const server = localServer().listen(0, "127.0.0.1");
	t.after(() => {
		server.closeAllConnections();
		server.close();
	});
	await once(server, "listening");
	const address = server.address();
	assert(address && typeof address !== "string");
	const origin = `http://127.0.0.1:${address.port}`;
	const call = (body: string, headers: Record<string, string> = {}) =>
		fetch(`${origin}/v1/audit`, {
			method: "POST",
			headers: { "content-type": "application/json", ...headers },
			body,
		});
	assert.deepEqual(
		await (await fetch(`${origin}/openapi.json`)).json(),
		openapi
	);
	const ok = await call(input);
	assert.equal(ok.headers.get("cache-control"), "no-store");
	assert.deepEqual(await ok.json(), expected);
	assert.equal(
		(await call(input, { origin: "https://example.net" })).status,
		403
	);
	assert.equal(
		(await call(input, { "content-type": "text/plain" })).status,
		415
	);
	assert.equal((await call(input.padEnd(65_536))).status, 200);
	assert.equal((await call(input.padEnd(65_537))).status, 413);
	assert.equal((await fetch(`${origin}/v1/audit`)).status, 404);
	const invalid = await call('{"customer":"do-not-log"}');
	assert.equal(invalid.status, 400);
	assert.deepEqual(await invalid.json(), { error: "invalid_input" });
	const batch = await Promise.all(
		Array.from({ length: 10 }, (_, i) =>
			call(input.replace("s_42", `s_${i}`)).then((r) => r.json())
		)
	);
	assert.deepEqual(
		batch,
		batch.map((_, i) => ({ ...expected, shipmentRef: `s_${i}` }))
	);
});
test("MCP initialize, list, execute, reject, ping, malformed input", () => {
	const name = "audit_tracking_replay";
	const messages = [
		{
			id: 0,
			method: "initialize",
			params: {
				protocolVersion: "2025-11-25",
				capabilities: {},
				clientInfo: { name: "smoke", version: "1" },
			},
		},
		{ method: "notifications/initialized" },
		{ id: 1, method: "tools/list" },
		{
			id: 2,
			method: "tools/call",
			params: { name, arguments: JSON.parse(input) },
		},
		{
			id: 3,
			method: "tools/call",
			params: { name, arguments: { token: "do-not-log" } },
		},
		{ id: 4, method: "ping" },
		{
			id: 5,
			method: "tools/call",
			params: { name: "buy_label", arguments: {} },
		},
		{ id: 6, method: "bad_method" },
	];
	const lines = messages.map((message) =>
		JSON.stringify({ ...message, jsonrpc: "2.0" })
	);
	const result = run(
		"mcp.ts",
		`${lines.join("\n")}\n{\n${"X".repeat(100_000)}\n${lines[5]}\n`
	);
	assert.equal(result.status, 0);
	assert(!result.stdout.includes("do-not-log"));
	assert.equal(result.stderr, "");
	const rows = result.stdout
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line));
	assert.equal(rows[0].result.protocolVersion, "2025-11-25");
	assert.equal(rows[1].result.tools.length, 1);
	assert.deepEqual(rows[1].result.tools[0].inputSchema, inputSchema);
	assert.deepEqual(rows[2].result.structuredContent, expected);
	assert.deepEqual(JSON.parse(rows[2].result.content[0].text), expected);
	assert(rows[3].result?.isError || rows[3].error);
	assert.deepEqual(rows[4].result, {});
	assert(rows[5].error || rows[5].result?.isError);
	assert.equal(rows[6].error.code, -32_601);
	assert.equal(rows[7].error.code, -32_700);
	assert(rows[8].error);
	assert.deepEqual(rows[9].result, {});
});
