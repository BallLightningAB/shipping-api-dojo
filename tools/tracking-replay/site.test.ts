import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	cpSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { test } from "node:test";
import { shared } from "./build-site.ts";

const unexpectedOutput = /Unexpected static output/;
const attributes = /(?:src|href)="([^"]+)"/g;
const origin = "https://staging.invalid";
const base = "agents/tracking-replay";
const discovery = ".well-known/agent-skills/index.json";
const expected = [
	discovery,
	"llms.txt",
	`${base}.html`,
	`${base}.json`,
	...[
		"SKILL.md",
		"browser.js",
		"example.json",
		"input.json",
		"mcp.json",
		"openapi.json",
		"output.json",
		"report.json",
		"scenarios.json",
	].map((name) => `${base}/${name}`),
].sort();

test("builds a reproducible staging site without the course, secrets or package installation", (t) => {
	const cwd = mkdtempSync(join(tmpdir(), "replay-test-"));
	t.after(() => rmSync(cwd, { recursive: true, force: true }));
	for (const name of [
		"site",
		"package.json",
		"build-site.ts",
		"bundle.ts",
		"schema.ts",
		"audit.ts",
		"browser.ts",
	]) {
		cpSync(join(import.meta.dirname, name), join(cwd, name), {
			recursive: true,
		});
	}
	const build = () =>
		spawnSync(process.execPath, ["build-site.ts"], {
			cwd,
			encoding: "utf8",
			env: {},
			timeout: 15_000,
		});
	const dir = join(cwd, "dist/site");
	const read = (name: string) => readFileSync(join(dir, name), "utf8");
	const manifest = () => {
		const run = build();
		assert.equal(run.status, 0, run.stderr);
		const names = readdirSync(dir, { recursive: true, encoding: "utf8" })
			.map((path) => path.split(sep).join("/"))
			.filter(
				(name) =>
					!["agents", base, ".well-known", ".well-known/agent-skills"].includes(
						name
					)
			)
			.sort();
		assert.deepEqual(names, [...expected, "index.html", "_headers"].sort());
		return names.map((name) =>
			createHash("sha256").update(read(name)).digest("hex")
		);
	};
	assert.deepEqual([...shared].sort(), expected);
	assert.deepEqual(manifest(), manifest());
	assert.ok(read("_headers").includes("X-Robots-Tag: noindex"));
	assert.ok(read("index.html").includes('content="noindex"'));
	const [skill] = JSON.parse(read(discovery)).skills;
	assert.equal(skill.url, `/${base}/SKILL.md`);
	assert.equal(
		skill.digest,
		`sha256:${createHash("sha256")
			.update(read(skill.url.slice(1)))
			.digest("hex")}`
	);
	for (const page of ["index.html", `${base}.html`]) {
		for (const [, link] of read(page).matchAll(attributes)) {
			const url = new URL(link, new URL(page, origin));
			if (url.origin !== origin) {
				assert.equal(url.protocol, "https:");
				continue;
			}
			const target = read(url.pathname.slice(1) || "index.html");
			if (url.hash) {
				assert.ok(target.includes(`id="${url.hash.slice(1)}"`), link);
			}
		}
	}
	writeFileSync(join(dir, "unexpected.txt"), "do not deploy");
	assert.match(build().stderr, unexpectedOutput);
	assert.equal(read("unexpected.txt"), "do not deploy");
});
