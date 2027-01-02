import assert from "node:assert/strict";
import { mirrorOptions } from "./mirror.ts";

export const searchOrigin = "https://replay.apidojo.app";
export const guide = "agents/tracking-replay.html";
export const proof = "google52782a82a085de50.html";
export const searchFiles = ["robots.txt", "sitemap.xml", proof];
const previous = `https://shipping.apidojo.app/${guide}`;
const target = `${searchOrigin}/${guide}`;
const noIndex = "    X-Robots-Tag: noindex";
const blocked =
	/<meta[^>]*name=["'](?:googlebot|robots)["'][^>]*(?:none|noindex)/i;

// Keep the registry's original setup URL and existing local clients usable.
// Declare one search destination without forwarding query strings across hosts.
export function prepareCourseLinks(files: Map<string, string>) {
	for (const path of [guide, "llms.txt", "agents/tracking-replay.json"]) {
		const text = files.get(path);
		assert.ok(text);
		assert.ok(text.includes(previous));
		files.set(path, text.replaceAll(previous, target));
	}
}

export function searchOptions(commit: string) {
	return { ...mirrorOptions(searchOrigin, commit), search: true as const };
}

export function prepareSearch(
	files: Map<string, string>,
	origin: string,
	shared: string[]
) {
	assert.equal(origin, searchOrigin);
	const html = files.get(guide) ?? "";
	assert.equal(
		html.split(previous).length,
		3,
		"Review canonical and structured data"
	);
	assert.doesNotMatch(html, blocked);
	const page = html.replaceAll(previous, target);
	assert.ok(page.includes(`rel="canonical"\n\t\t\thref="${target}"`));
	assert.ok(page.includes(`"url": "${target}"`));
	files.set(guide, page);
	files.set(proof, `google-site-verification: ${proof}\n`);
	files.set(
		"robots.txt",
		`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`
	);
	files.set(
		"sitemap.xml",
		'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>' +
			target +
			"</loc></url>\n</urlset>\n"
	);
	// The wildcard retains every security header. Keep machine files readable by
	// agents without turning those files into competing search results.
	const policy = files.get("_headers") ?? "";
	assert.ok(policy.startsWith(`/*\n${noIndex}\n`));
	const hidden = [...shared.filter((file) => file !== guide), proof];
	const rules = hidden.map((file) => `/${file}\n${noIndex}\n`).join("");
	files.set("_headers", policy.replace(`${noIndex}\n`, "") + rules);
}
