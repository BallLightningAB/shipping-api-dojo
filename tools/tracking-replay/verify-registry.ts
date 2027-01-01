import assert from "node:assert/strict";
import metadata from "./server.json" with { type: "json" };

const api = "https://registry.modelcontextprotocol.io/v0.1/servers";
const terms = ["shipment-tracking", "tracking-webhook", "webhook-replay"];

// Use reviewed search terms only. Never send inputs, account details or free text.
export async function verifyRegistry(get: (url: string) => Promise<Response>) {
	const read = async (url: string) => {
		const response = await get(url);
		assert.equal(response.status, 200, "Unexpected registry response");
		assert.ok(!response.redirected, "Unexpected redirect");
		return response.json();
	};
	const path = encodeURIComponent(metadata.name);
	const record = await read(`${api}/${path}/versions/${metadata.version}`);
	assert.deepEqual(record.server, metadata, "Registry metadata has changed");
	const state = record._meta?.["io.modelcontextprotocol.registry/official"];
	assert.equal(state?.status, "active");
	assert.equal(state?.isLatest, true);
	const results: {
		search: string;
		position: number | null;
		returned: number;
		more: boolean;
	}[] = [];
	for (const search of terms) {
		const params = new URLSearchParams({
			search,
			version: "latest",
			limit: "100",
		});
		const page = await read(`${api}?${params}`);
		const position = page.servers.findIndex(
			({ server }: { server: typeof metadata }) =>
				server.name === metadata.name && server.version === metadata.version
		);
		results.push({
			search,
			position: position < 0 ? null : position + 1,
			returned: page.servers.length,
			more: Boolean(page.metadata.nextCursor),
		});
	}
	return results;
}

if (import.meta.main) {
	const results = await verifyRegistry((url) =>
		fetch(url, {
			redirect: "error",
			credentials: "omit",
			signal: AbortSignal.timeout(15_000),
		})
	);
	console.table(results);
	if (results.some((row) => row.position === null)) {
		console.error("One or more searches missed the listing on the first page.");
		process.exitCode = 1;
	}
}
