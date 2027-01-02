import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { test } from "node:test";
import { buildSite, shared } from "./build-site.ts";
import {
	guide,
	proof,
	searchFiles,
	searchOptions,
	searchOrigin,
} from "./search.ts";
import { verifyMirror } from "./verify-mirror.ts";

const fixtures = join(import.meta.dirname, "dist/search-fixtures");
const folder = join(fixtures, "search");
const read = (file: string) => readFile(join(folder, file), "utf8");
const revision = "c".repeat(40);
const types = new Map([
	[".js", "text/javascript"],
	[".txt", "text/plain"],
	[".json", "application/json"],
	[".md", "text/markdown"],
	[".html", "text/html"],
	[".xml", "application/xml"],
]);
const robotsMeta = /<meta name="robots" content="noindex/;
const loc = /<loc>(.*?)<\/loc>/g;
test("only the production replay guide is submitted and the security policy stays intact", async () => {
	assert.throws(() => searchOptions("main"));
	await assert.rejects(
		buildSite(
			{
				...searchOptions(revision),
				origin: "https://shipping-replay-staging.on.deploybase.dev",
			},
			fixtures
		)
	);
	await buildSite(searchOptions(revision), fixtures);
	const entries = await readdir(folder, {
		recursive: true,
		withFileTypes: true,
	});
	assert.equal(entries.filter((x) => x.isFile()).length, 20);
	const canonical = `${searchOrigin}/${guide}`;
	const page = await read(guide);
	assert.ok(page.includes(`href="${canonical}"`));
	assert.ok(page.includes(`"url": "${canonical}"`));
	assert.ok(page.includes('id="hosting"'));
	assert.doesNotMatch(page, robotsMeta);
	for (const file of ["index.html", "not-found.html"]) {
		assert.match(await read(file), robotsMeta);
	}
	assert.deepEqual(
		Array.from((await read("sitemap.xml")).matchAll(loc), (m) => m[1]),
		[canonical]
	);
	assert.equal(
		JSON.parse(await read("agents/tracking-replay.json")).documentation,
		canonical
	);
	assert.equal(await read(proof), `google-site-verification: ${proof}\n`);
	assert.equal(
		await read("robots.txt"),
		`User-agent: *\nAllow: /\n\nSitemap: ${searchOrigin}/sitemap.xml\n`
	);
	const rules = new Map<string, Headers>();
	let headers = new Headers();
	for (const line of (await read("_headers")).trimEnd().split("\n")) {
		if (line.startsWith("/")) {
			headers = new Headers();
			rules.set(line, headers);
		} else {
			const [key, value] = line.trim().split(": ");
			headers.set(key, value);
		}
	}
	const readResponse = async (url: URL) => {
		const path = url.pathname;
		const name =
			path === "/agents/tracking-replay"
				? guide
				: path.slice(1) || "index.html";
		const found = [
			...shared,
			...searchFiles,
			"index.html",
			"not-found.html",
		].includes(name);
		const file = found ? name : "not-found.html";
		const h = new Headers(rules.get("/*"));
		rules.get(path)?.forEach((value, k) => {
			h.set(k, value);
		});
		h.set("content-type", types.get(extname(file)) ?? "");
		return new Response(await read(file), {
			headers: h,
			status: found ? 200 : 404,
		});
	};
	await verifyMirror(searchOrigin, readResponse, folder, true);
	await assert.rejects(
		verifyMirror(
			searchOrigin,
			async (url) => {
				const r = await readResponse(url);
				if (url.pathname === `/${guide}`) {
					r.headers.set("X-Robots-Tag", "noindex");
				}
				return r;
			},
			folder,
			true
		)
	);
});
