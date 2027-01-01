import assert from "node:assert/strict";
import { test } from "node:test";
import metadata from "./server.json" with { type: "json" };
import { verifyRegistry } from "./verify-registry.ts";

const record = {
	server: metadata,
	_meta: {
		"io.modelcontextprotocol.registry/official": {
			status: "active",
			isLatest: true,
		},
	},
};
test("verifies the exact owner and treats first-page search misses separately", async () => {
	const calls: string[] = [];
	const results = await verifyRegistry((url) => {
		const request = new URL(url);
		assert.equal(request.origin, "https://registry.modelcontextprotocol.io");
		calls.push(request.pathname);
		const term = request.searchParams.get("search");
		if (!term) {
			return Promise.resolve(Response.json(record));
		}
		const servers =
			term === "tracking-webhook"
				? []
				: [{ server: { ...metadata, version: "0.1.0" } }, record];
		return Promise.resolve(
			Response.json({ servers, metadata: { nextCursor: "next" } })
		);
	});
	assert.equal(calls.length, 4);
	assert.equal(
		calls[0],
		`/v0.1/servers/io.github.BallLightningAB%2Fshipment-tracking-webhook-replay/versions/${metadata.version}`
	);
	assert.deepEqual(
		results.map((r) => r.position),
		[2, null, 2]
	);
	assert.equal(results[1].more, true);
});
test("rejects altered listings, inactive records, superseded versions and redirects", async () => {
	for (const bad of [
		Response.json({
			...record,
			server: { ...metadata, websiteUrl: "https://example.invalid" },
		}),
		Response.json({ ...record, server: { ...metadata, remotes: [{}] } }),
		Response.json({
			...record,
			_meta: {
				"io.modelcontextprotocol.registry/official": {
					status: "deleted",
					isLatest: true,
				},
			},
		}),
		Response.json({
			...record,
			_meta: {
				"io.modelcontextprotocol.registry/official": {
					status: "active",
					isLatest: false,
				},
			},
		}),
		Response.redirect("https://example.invalid"),
	]) {
		await assert.rejects(
			verifyRegistry(() => Promise.resolve(bad)),
			assert.AssertionError
		);
	}
});
