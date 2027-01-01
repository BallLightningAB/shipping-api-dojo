import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildSite, shared } from "./build-site.ts";
import { mirrorOptions } from "./mirror.ts";

const missing = [
	"/missing-replay-page",
	"/settings",
	"/api/auth/get-session",
	"/api/webhooks/creem",
	"/api/webhooks/resend",
	"/sitemap.xml",
	"/google52782a82a085de50.html",
	"/_headers",
	"/_redirects",
	"/.env",
];
const aliases = new Map([
	["/", "index.html"],
	["/agents/tracking-replay", "agents/tracking-replay.html"],
]);
const types = new Map([
	["md", "text/markdown"],
	["js", "text/javascript"],
	["txt", "text/plain"],
	["html", "text/html"],
	["json", "application/json"],
]);
const noIndex = /\bnoindex\b/i;

export async function verifyMirror(
	origin: string,
	readResponse: (url: URL) => Promise<Response>,
	folder = join(import.meta.dirname, "dist/mirror")
) {
	const policy = await readFile(join(folder, "_headers"), "utf8");
	const policyValue = policy
		.split("\n")
		.find((line) => line.includes("Content-Security-Policy:"))
		?.split(": ")[1];
	assert.ok(policyValue);
	const csp = policyValue.trim();
	for (const expected of [
		"default-src 'none'",
		"script-src 'self'",
		"connect-src 'none'",
		"base-uri 'none'",
		"frame-ancestors 'none'",
		"form-action 'none'",
	]) {
		assert.ok(
			csp
				.split(";")
				.map((item) => item.trim())
				.includes(expected)
		);
	}
	async function check(path: string, file: string, status: number) {
		const response = await readResponse(new URL(path, origin));
		const headers = response.headers;
		assert.equal(response.status, status, path);
		assert.equal(headers.has("set-cookie"), false, path);
		assert.match(headers.get("x-robots-tag") ?? "", noIndex, path);
		assert.equal(headers.get("referrer-policy"), "no-referrer", path);
		assert.equal(headers.get("x-content-type-options"), "nosniff", path);
		assert.equal(headers.get("x-frame-options"), "DENY", path);
		assert.equal(headers.get("content-security-policy")?.trim(), csp, path);
		const type = headers.get("content-type")?.split(";")[0];
		const expected = types.get(file.split(".").pop() ?? "");
		assert.ok(
			expected &&
				(type === expected ||
					(expected === "text/javascript" &&
						type === "application/javascript")),
			path
		);
		const bytes = await readFile(join(folder, file));
		assert.ok(bytes.equals(Buffer.from(await response.arrayBuffer())), path);
	}
	for (const file of [...shared, "index.html", "not-found.html"]) {
		await check(`/${file}`, file, 200);
	}
	for (const [path, file] of aliases) {
		await check(path, file, 200);
	}
	for (const path of missing) {
		await check(path, "not-found.html", 404);
	}
}

if (import.meta.main) {
	const [origin, commit, ...extra] = process.argv.slice(2);
	assert.equal(extra.length, 0);
	const options = mirrorOptions(origin, commit);
	await buildSite(options);
	await verifyMirror(origin, (url) =>
		fetch(url, {
			redirect: "error",
			credentials: "omit",
			signal: AbortSignal.timeout(15_000),
		})
	);
	console.log(
		"Verified mirror contents, aliases, security headers and missing routes."
	);
}
