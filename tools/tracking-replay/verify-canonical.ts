import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { buildSite, output, shared } from "./build-site.ts";

import { searchOrigin } from "./search.ts";

const origin = "https://shipping.apidojo.app";
const base = "agents/tracking-replay";
const guide = `${base}.html`;
const index = ".well-known/agent-skills/index.json";
const skill = `${base}/SKILL.md`;
const types = new Map([
	[".js", ["text/javascript", "application/javascript"]],
	[".html", ["text/html"]],
	[".md", ["text/markdown"]],
	[".txt", ["text/plain"]],
	[".json", ["application/json"]],
]);
const blocked = /\b(?:noindex|none)\b/i;
const canonicalPattern = /<link\s+rel="canonical"\s+href="([^"]+)"/g;
const metaTags = /<meta\b[^>]*>/gi;
const robotsTag = /\bname\s*=\s*["']?(?:robots|googlebot)\b/i;
const whitespace = /\s+/g;

function checkGuide(headers: Headers, html: string) {
	const header = (name: string) => headers.get(name)?.trim().toLowerCase();
	assert.equal(header("x-frame-options"), "deny", guide);
	assert.equal(header("x-content-type-options"), "nosniff", guide);
	assert.equal(header("referrer-policy"), "no-referrer", guide);
	const rules = header("content-security-policy")
		?.split(";")
		.map((rule) => rule.trim().split(whitespace))
		.filter(([name]) => name === "frame-ancestors");
	assert.deepEqual(
		rules,
		[["frame-ancestors", "'none'"]],
		"Require one frame restriction"
	);
	// Pin the checked-in static template. Browser tests check the rendered document.
	assert.deepEqual(
		Array.from(html.matchAll(canonicalPattern), (m) => m[1]),
		[`${searchOrigin}/${guide}`]
	);
	for (const tag of html.matchAll(metaTags)) {
		if (robotsTag.test(tag[0])) {
			assert.doesNotMatch(tag[0], blocked, guide);
		}
	}
	assert.ok(
		html.includes('id="allow-tool" hidden') &&
			html.includes('id="decline-tool" hidden'),
		"Missing WebMCP controls"
	);
}

export async function verifyCanonical(
	readResponse: (url: URL) => Promise<Response>,
	folder = output
) {
	// Only fetch the public build list. Never follow URLs supplied by a response.
	const files = new Map<string, Buffer>();
	for (const file of shared) {
		const url = new URL(`/${file}`, origin);
		assert.equal(url.origin, origin);
		const response = await readResponse(url);
		const headers = response.headers;
		assert.equal(response.status, 200, file);
		assert.equal(response.redirected, false, file);
		assert.equal(headers.has("set-cookie"), false, file);
		assert.doesNotMatch(headers.get("x-robots-tag") ?? "", blocked, file);
		const type =
			headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
		assert.ok(
			types.get(extname(file))?.includes(type),
			`Unexpected content type for ${file}`
		);
		const expected = await readFile(join(folder, file));
		const bytes = Buffer.from(await response.arrayBuffer());
		assert.ok(bytes.equals(expected), `Changed bytes for ${file}`);
		if (file === guide) {
			checkGuide(headers, bytes.toString());
		}
		files.set(file, bytes);
	}
	const manifest = JSON.parse(files.get(`${base}.json`)?.toString() ?? "{}");
	assert.equal(manifest.documentation, `${searchOrigin}/${guide}`);
	assert.equal(manifest.skill, `${origin}/${skill}`);
	assert.equal(manifest.execution, "local");
	assert.ok(manifest.browserAccess?.includes("Never accept on their behalf"));
	const { skills } = JSON.parse(files.get(index)?.toString() ?? "{}");
	const artifact = files.get(skill);
	assert.ok(artifact);
	assert.equal(skills.length, 1);
	assert.equal(skills[0].url, `/${skill}`);
	assert.equal(
		skills[0].digest,
		`sha256:${createHash("sha256").update(artifact).digest("hex")}`
	);
}

if (import.meta.main) {
	assert.equal(
		process.argv.length,
		2,
		"The production origin is fixed. No arguments are accepted."
	);
	await buildSite();
	await verifyCanonical((url) =>
		fetch(url, {
			redirect: "error",
			credentials: "omit",
			signal: AbortSignal.timeout(15_000),
		})
	);
	console.log(
		`Verified ${shared.length} canonical assets, guide headers, permission controls and skill digest.`
	);
}
