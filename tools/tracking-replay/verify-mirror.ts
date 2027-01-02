import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { buildSite, shared } from "./build-site.ts";
import { mirrorOptions } from "./mirror.ts";

import {
	guide,
	proof,
	searchFiles,
	searchOptions,
	searchOrigin,
} from "./search.ts";

const missing = [
	"/missing-replay-page",
	"/settings",
	"/api/auth/get-session",
	"/api/webhooks/creem",
	"/api/webhooks/resend",
	"/sitemap.xml",
	`/${proof}`,
	"/_headers",
	"/_redirects",
	"/.env",
];
const aliases = new Map([
	["/", "index.html"],
	["/agents/tracking-replay", "agents/tracking-replay.html"],
]);
const types = new Map([
	["xml", "application/xml"],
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
	folder = join(import.meta.dirname, "dist/mirror"),
	search = false
) {
	if (search) {
		assert.equal(origin, searchOrigin);
	}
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
		if (
			!search ||
			(shared.includes(file) && file !== guide) ||
			file === proof
		) {
			assert.match(headers.get("x-robots-tag") ?? "", noIndex, path);
		} else if (file === guide) {
			assert.equal(headers.has("x-robots-tag"), false, path);
		}
		assert.equal(headers.get("referrer-policy"), "no-referrer", path);
		assert.equal(headers.get("x-content-type-options"), "nosniff", path);
		assert.equal(headers.get("x-frame-options"), "DENY", path);
		assert.equal(headers.get("content-security-policy")?.trim(), csp, path);
		const type = headers.get("content-type")?.split(";")[0];
		const expected = types.get(file.split(".").pop() ?? "");
		assert.ok(
			expected &&
				(type === expected ||
					(type === "text/xml" && expected === "application/xml") ||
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
	if (search) {
		for (const file of searchFiles) {
			await check(`/${file}`, file, 200);
		}
	}
	for (const path of missing) {
		if (search && searchFiles.includes(path.slice(1))) {
			continue;
		}
		await check(path, "not-found.html", 404);
	}
}

if (import.meta.main) {
	const [origin, commit, ...extra] = process.argv.slice(2);
	assert.equal(extra.length, 0);
	const search = origin === "--search";
	const options = search
		? searchOptions(commit)
		: mirrorOptions(origin, commit);
	await buildSite(options);
	await verifyMirror(
		options.origin,
		(url) =>
			fetch(url, {
				redirect: "error",
				credentials: "omit",
				signal: AbortSignal.timeout(15_000),
			}),
		search ? join(import.meta.dirname, "dist/search") : undefined,
		search
	);
	console.log(
		"Verified mirror contents, aliases, security headers and missing routes."
	);
}
