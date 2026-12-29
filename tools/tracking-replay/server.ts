import { readFile } from "node:fs/promises";
import {
	createServer,
	type IncomingMessage,
	type ServerResponse,
} from "node:http";
import { pathToFileURL } from "node:url";
import { limit, parseInput } from "./audit.ts";
import { openapi } from "./schema.ts";

const contentType = /^application\/json(?:;\s*charset=utf-8)?$/i;
function reply(res: ServerResponse, status: number, data: object) {
	res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
	res.end(JSON.stringify(data));
}
const assets = new Map([
	["/", ["index.html", "text/html"]],
	["/demo.js", ["demo.js", "text/javascript"]],
	["/style.css", ["style.css", "text/css"]],
	["/report.json", ["report.json", "application/json"]],
	["/example.json", ["example.json", "application/json"]],
]);
async function handler(req: IncomingMessage, res: ServerResponse) {
	res.setHeader("Cache-Control", "no-store");
	res.setHeader("X-Content-Type-Options", "nosniff");
	res.setHeader(
		"Content-Security-Policy",
		"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
	);
	res.setHeader("Referrer-Policy", "no-referrer");
	if (
		req.headers.host !== `127.0.0.1:${req.socket.localPort}` ||
		req.headers.origin !== undefined ||
		req.headers["sec-fetch-site"] === "cross-site"
	) {
		return reply(res, 403, { error: "local_only" });
	}
	if (req.method === "GET") {
		if (req.url === "/openapi.json") {
			return reply(res, 200, openapi);
		}
		if (req.url === "/health") {
			return reply(res, 200, { status: "ready" });
		}
		const asset = assets.get(req.url ?? "");
		if (asset) {
			const file = await readFile(
				new URL(`./dist/${asset[0]}`, import.meta.url)
			);
			res.writeHead(200, { "Content-Type": `${asset[1]}; charset=utf-8` });
			res.end(file);
			return;
		}
	}
	if (req.method !== "POST" || req.url !== "/v1/audit") {
		return reply(res, 404, { error: "not_found" });
	}
	if (
		!contentType.test(req.headers["content-type"] ?? "") ||
		req.headers["content-encoding"]
	) {
		return reply(res, 415, { error: "json_required" });
	}
	const chunks: Buffer[] = [];
	let size = 0;
	for await (const chunk of req) {
		size += chunk.length;
		if (size > limit) {
			res.setHeader("Connection", "close");
			return reply(res, 413, { error: "too_large" });
		}
		chunks.push(chunk);
	}
	try {
		reply(res, 200, parseInput(Buffer.concat(chunks)));
	} catch {
		reply(res, 400, { error: "invalid_input" });
	}
}
export function localServer() {
	return createServer(
		{
			headersTimeout: 5000,
			requestTimeout: 10_000,
			connectionsCheckingInterval: 1000,
			maxHeaderSize: 8192,
		},
		(req, res) => {
			handler(req, res).catch(() => {
				if (!res.headersSent) {
					reply(res, 500, { error: "unavailable" });
				} else {
					res.destroy();
				}
			});
		}
	);
}
if (
	process.argv[1] &&
	import.meta.url === pathToFileURL(process.argv[1]).href
) {
	const server = localServer();
	server.maxConnections = 32;
	server.listen(43_192, "127.0.0.1", () =>
		console.error("http://127.0.0.1:43192/")
	);
}
