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
const previewAside = /<aside aria-label="Preview privacy"[\s\S]*?<\/aside>/g;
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
		"mirror.ts",
		"search.ts",
		"mirror-notice.html",
		"preview-notice.html",
	]) {
		cpSync(join(import.meta.dirname, name), join(cwd, name), {
			recursive: true,
		});
	}
	const build = (...args: string[]) =>
		spawnSync(process.execPath, ["build-site.ts", ...args], {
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
	for (const name of [
		`${base}.html`,
		`${base}.json`,
		`${base}/SKILL.md`,
		"llms.txt",
	]) {
		assert.ok(read(name).includes("Never accept on their behalf"), name);
	}
	const trial = build("--deploybase");
	assert.equal(trial.status, 0, trial.stderr);
	const alternate = join(cwd, "dist/deploybase");
	assert.equal(
		readFileSync(join(alternate, "_headers"), "utf8"),
		`/${read("_headers")}`
	);
	assert.ok(read("_headers").startsWith("*\n"));
	const missing = readFileSync(join(alternate, "404.html"), "utf8");
	assert.equal(
		missing,
		readFileSync(join(cwd, "site/404.html"), "utf8").replaceAll("\r\n", "\n")
	);
	assert.ok(missing.includes('content="noindex, nofollow"'));
	assert.ok(!missing.includes("<script"));
	const notice = readFileSync(join(cwd, "preview-notice.html"), "utf8")
		.replaceAll("\r\n", "\n")
		.trim();
	assert.ok(notice.includes("three days") && notice.includes("seven days"));
	assert.ok(notice.includes("ten-minute cookie"));
	const links = Array.from(notice.matchAll(attributes), (match) => match[1]);
	assert.deepEqual(links, [
		"https://github.com/BallLightningAB/shipping-api-dojo/tree/codex/issue-50-deploybase-acceptance/tools/tracking-replay",
		"mailto:info@balllightning.cloud",
		"https://deploybase.eu/subprocessors",
	]);
	for (const name of [...expected, "index.html"]) {
		const preview = readFileSync(join(alternate, name), "utf8");
		if (name === "index.html" || name === `${base}.html`) {
			assert.deepEqual(preview.match(previewAside), [notice]);
			assert.ok(!read(name).includes("Deploybase"));
		} else if (name === `${base}.json`) {
			const { preview: details, ...rest } = JSON.parse(preview);
			assert.ok(details.access.includes("Never accept on their behalf"));
			assert.equal(
				rest.documentation,
				"https://shipping.apidojo.app/agents/tracking-replay.html"
			);
			assert.deepEqual(
				{
					...rest,
					documentation:
						"https://replay.apidojo.app/agents/tracking-replay.html",
				},
				JSON.parse(read(name))
			);
		} else if (name === "llms.txt") {
			assert.equal(
				preview.replaceAll(
					"https://shipping.apidojo.app/agents/tracking-replay.html",
					"https://replay.apidojo.app/agents/tracking-replay.html"
				),
				read(name)
			);
		} else if (name === `${base}/browser.js`) {
			assert.equal(preview, read(name));
			assert.ok(preview.includes("requestPermission(tool,"));
		} else {
			assert.equal(preview, read(name), name);
		}
	}
	const previewGuide = readFileSync(join(alternate, `${base}.html`), "utf8");
	assert.ok(
		previewGuide.includes('id="allow-tool" hidden') &&
			previewGuide.includes('id="decline-tool" hidden')
	);
	const mirrorArgs = [
		"--mirror",
		"https://shipping-replay-staging.on.deploybase.dev",
		"a".repeat(40),
	];
	const guideFile = join(cwd, "site", `${base}.html`);
	const originalGuide = readFileSync(guideFile, "utf8");
	writeFileSync(
		guideFile,
		originalGuide.replace(
			"Open https://shipping.apidojo.app/agents/tracking-replay.html",
			"Visit the guide"
		)
	);
	assert.ok(
		build(...mirrorArgs).stderr.includes("Missing agent permission instruction")
	);
	writeFileSync(guideFile, originalGuide);
	const privacyFile = join(cwd, "mirror-notice.html");
	const originalPrivacy = readFileSync(privacyFile, "utf8");
	writeFileSync(
		privacyFile,
		originalPrivacy.replaceAll("info@balllightning.cloud", "")
	);
	assert.ok(
		build(...mirrorArgs).stderr.includes("Missing required hosting disclosure")
	);
	writeFileSync(privacyFile, originalPrivacy);
	assert.equal(build(...mirrorArgs).status, 0);
	writeFileSync(join(cwd, "dist/mirror/404.html"), "stale");
	assert.match(build(...mirrorArgs).stderr, unexpectedOutput);
	assert.notEqual(build("--unknown").status, 0);
	writeFileSync(join(alternate, ".env"), "test only");
	assert.match(build("--deploybase").stderr, unexpectedOutput);
	const policy = join(cwd, "site/_headers");
	const original = readFileSync(policy, "utf8");
	writeFileSync(policy, original.replace("noindex", "index"));
	assert.ok(
		build("--deploybase").stderr.includes("Review staging header rules")
	);
	writeFileSync(policy, original);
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
