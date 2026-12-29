import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { localServer } from "./server.ts";

const example = JSON.parse(await readFile("example.json", "utf8"));
const server = localServer().listen(0, "127.0.0.1");
await once(server, "listening");
const addr = server.address();
assert(addr && typeof addr !== "string");
try {
	for (const count of [2, 100]) {
		const payload = JSON.stringify({
			...example,
			events: Array.from({ length: count }, (_, i) => ({
				...example.events[0],
				ref: `e_${i}`,
			})),
		});
		const latencies: number[] = [];
		let responseSize = 0;
		const send = async () => {
			const started = performance.now();
			const r = await fetch(`http://127.0.0.1:${addr.port}/v1/audit`, {
				method: "POST",
				headers: { "content-type": "application/json" },
				body: payload,
			});
			const data = await r.text();
			assert(r.ok && JSON.parse(data).receivedCount === count);
			responseSize = Buffer.byteLength(data);
			latencies.push(performance.now() - started);
		};
		for (let i = 0; i < 20; i++) {
			await send();
		}
		latencies.length = 0;
		const start = performance.now();
		await Promise.all(
			Array.from({ length: 8 }, async () => {
				for (let i = 0; i < 125; i++) {
					await send();
				}
			})
		);
		latencies.sort((a, b) => a - b);
		console.log(
			JSON.stringify({
				scans: count,
				n: latencies.length,
				requestsPerSec: Math.round(1_000_000 / (performance.now() - start)),
				p95ms: latencies[949].toFixed(2),
				requestBytes: Buffer.byteLength(payload),
				responseBytes: responseSize,
			})
		);
	}
} finally {
	server.close();
}
