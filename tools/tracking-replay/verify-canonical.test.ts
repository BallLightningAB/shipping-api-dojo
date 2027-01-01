import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { test } from "node:test";
import { buildSite, shared } from "./build-site.ts";
import { verifyCanonical } from "./verify-canonical.ts";

const fixtures = join(import.meta.dirname, "dist", "canonical-fixtures");
const folder = join(fixtures, "site");
const guide = "/agents/tracking-replay.html";
const index = ".well-known/agent-skills/index.json";
const types = new Map([
	[".md", "text/markdown"],
	[".txt", "text/plain"],
	[".html", "text/html"],
	[".js", "application/javascript"],
	[".json", "application/json"],
]);
async function fixture(url: URL, directory = folder) {
	assert.equal(url.origin, "https://shipping.apidojo.app");
	assert.ok(shared.includes(url.pathname.slice(1)));
	const headers = new Headers({
		"content-type": `${types.get(extname(url.pathname)) ?? ""}; charset=utf-8`,
	});
	if (url.pathname === guide) {
		headers.set("Content-Security-Policy", "frame-ancestors 'none'");
		headers.set("X-Frame-Options", "Deny");
		headers.set("Referrer-Policy", "no-referrer");
		headers.set("X-Content-Type-Options", "nosniff");
	}
	return new Response(
		await readFile(join(directory, url.pathname.slice(1)), "utf8"),
		{ headers }
	);
}

test("canonical release verifies only the expected public assets and rejects drift", async () => {
	await buildSite("statichost", fixtures);
	const paths: string[] = [];
	await verifyCanonical((url) => {
		paths.push(url.pathname.slice(1));
		return fixture(url);
	}, folder);
	assert.deepEqual(paths, shared);
	const failures: Array<(r: Response) => Response> = [
		() => Response.redirect("https://example.invalid/login"),
		(r) => new Response("login", { headers: r.headers }),
		(r) => {
			r.headers.set("set-cookie", "unexpected=1");
			return r;
		},
		(r) => {
			r.headers.set("x-robots-tag", "googlebot: noindex");
			return r;
		},
		(r) => {
			r.headers.set("content-type", "text/plain");
			return r;
		},
		(r) => {
			r.headers.delete("x-frame-options");
			return r;
		},
		(r) => {
			r.headers.set(
				"content-security-policy",
				"frame-ancestors 'self'; frame-ancestors 'none'"
			);
			return r;
		},
		(r) => {
			r.headers.set(
				"content-security-policy",
				"frame-ancestors 'none'; frame-ancestors 'self'"
			);
			return r;
		},
		(r) => {
			r.headers.delete("referrer-policy");
			return r;
		},
		(r) => {
			r.headers.delete("x-content-type-options");
			return r;
		},
	];
	for (const fail of failures) {
		await assert.rejects(
			verifyCanonical(async (url) => {
				const r = await fixture(url);
				return url.pathname === guide ? fail(r) : r;
			}, folder),
			assert.AssertionError
		);
	}
});

test("rejects stale metadata even when the deployed bytes match the local artifact", async () => {
	const root = join(fixtures, "stale");
	await buildSite("statichost", root);
	const stale = join(root, "site");
	const file = join(stale, index);
	const metadata = JSON.parse(await readFile(file, "utf8"));
	metadata.skills[0].digest = `sha256:${"0".repeat(64)}`;
	await writeFile(file, JSON.stringify(metadata));
	await assert.rejects(
		verifyCanonical((url) => fixture(url, stale), stale),
		assert.AssertionError
	);
});

for (const [label, from, to] of [
	["indexing ban", "</head>", `<meta content="noindex" name='robots'></head>`],
	["missing choice", 'id="allow-tool" hidden', 'id="allow-tool"'],
	["wrong canonical", 'rel="canonical"', 'rel="alternate"'],
] as const) {
	test(`rejects ${label} even when the local and served guide match`, async () => {
		const root = join(fixtures, label);
		await buildSite("statichost", root);
		const directory = join(root, "site");
		const file = join(directory, guide.slice(1));
		const html = await readFile(file, "utf8");
		assert.ok(html.includes(from));
		await writeFile(file, html.replace(from, to));
		await assert.rejects(
			verifyCanonical((url) => fixture(url, directory), directory),
			assert.AssertionError
		);
	});
}
