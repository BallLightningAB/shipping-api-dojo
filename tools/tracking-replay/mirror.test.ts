import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, test } from "node:test";
import { buildSite, shared } from "./build-site.ts";
import { mirrorOptions } from "./mirror.ts";
import { verifyMirror } from "./verify-mirror.ts";

const newline = /\r?\n/;
const assignedHost = /shipping-replay-staging\.on\.deploybase\.dev/i;
const brandedHost = /replay\.apidojo\.app/i;
const assigned = "https://shipping-replay-staging.on.deploybase.dev";
const branded = "https://replay.apidojo.app";
for (const origin of [assigned, branded]) {
	describe(origin, () => {
		const commit = "a".repeat(40);
		const fixtures = join(
			import.meta.dirname,
			"dist",
			"unit-fixtures",
			new URL(origin).hostname
		);
		const folder = join(fixtures, "mirror");
		const read = (path: string) => readFile(join(folder, path), "utf8");
		const guide = "agents/tracking-replay";

		test("requires a bare production site origin and immutable source revision", () => {
			for (const bad of [
				"https://shipping.apidojo.app",
				`${origin}?token`,
				`${origin}.invalid`,
				`${origin}/`,
				assigned.replace(".on.", ".previews."),
				"https://replay.shipping.apidojo.app",
				"https://replay.apidojo.app:443",
				"https://user@replay.apidojo.app",
				"https://other.apidojo.app",
				"http://replay.apidojo.app",
				"http://trial.sites.deploybase.eu",
			]) {
				assert.throws(() => mirrorOptions(bad, commit));
			}
			assert.throws(() => mirrorOptions(origin, "main"));
		});

		test("keeps mirror discovery on site, with a matching skill digest and independent choice", async () => {
			const options = mirrorOptions(origin, commit);
			await buildSite(options, fixtures);
			const list = await readdir(folder, {
				recursive: true,
				withFileTypes: true,
			});
			const names = list
				.filter((item) => item.isFile())
				.map((item) =>
					join(item.parentPath, item.name)
						.slice(folder.length + 1)
						.replaceAll("\\", "/")
				)
				.sort();
			assert.deepEqual(
				names,
				[
					...shared,
					"index.html",
					"not-found.html",
					"_headers",
					"_redirects",
				].sort()
			);
			const first = await Promise.all(names.map(read));
			const forbiddenHost = origin === assigned ? brandedHost : assignedHost;
			for (const body of first) {
				assert.doesNotMatch(body, forbiddenHost);
			}
			await buildSite(options, fixtures);
			assert.deepEqual(await Promise.all(names.map(read)), first);
			assert.equal(await read("_redirects"), "/* /not-found.html 404\n");
			assert.ok(
				(await read("_headers")).startsWith("/*\n    X-Robots-Tag: noindex")
			);
			const notice = (
				await readFile(join(import.meta.dirname, "mirror-notice.html"), "utf8")
			)
				.split(newline)
				.join("\n")
				.trim();
			for (const part of [
				"three days",
				"seven days",
				"Brazil",
				"info@balllightning.cloud",
				"legitimate interest",
				"object to processing",
			]) {
				assert.ok(notice.includes(part));
			}
			for (const file of ["index.html", `${guide}.html`]) {
				const page = await read(file);
				assert.ok(page.includes(notice));
				assert.ok(page.includes(`/tree/${commit}/tools/tracking-replay`));
				assert.ok(!page.includes("preview"));
			}
			const page = await read(`${guide}.html`);
			assert.ok(
				page.includes(
					'href="https://shipping.apidojo.app/agents/tracking-replay.html"'
				)
			);
			assert.ok(page.includes(`Open ${origin}/`));
			const skill = await read(`${guide}/SKILL.md`);
			const [entry] = JSON.parse(
				await read(".well-known/agent-skills/index.json")
			).skills;
			assert.equal(
				entry.digest,
				`sha256:${createHash("sha256").update(skill).digest("hex")}`
			);
			for (const text of [
				skill,
				await read("llms.txt"),
				await read(`${guide}.json`),
			]) {
				assert.ok(
					text.includes(`${origin}/#hosting`) &&
						text.includes("Never accept on their behalf")
				);
				assert.ok(!text.includes("shipping.apidojo.app"));
			}
		});

		const mime = new Map([
			["js", "text/javascript"],
			["html", "text/html"],
			["json", "application/json"],
			["md", "text/markdown"],
			["txt", "text/plain"],
		]);
		test("rejects soft errors, missing headers, changed bytes, cookies and login redirects", async () => {
			await buildSite(mirrorOptions(origin, commit), fixtures);
			const headers = new Headers();
			for (const line of (await read("_headers")).trim().split("\n").slice(1)) {
				const [name, value] = line.trim().split(": ");
				headers.set(name, value);
			}
			const rule = (await read("_redirects")).trim().split(" ");
			const mock = async (url: URL) => {
				const path = url.pathname.slice(1) || "index.html";
				const name = path === guide ? `${guide}.html` : path;
				const present = [...shared, "index.html", "not-found.html"].includes(
					name
				);
				const file = present ? name : rule[1].slice(1);
				const response = new Response(await read(file), {
					status: present ? 200 : Number(rule[2]),
					headers,
				});
				response.headers.set(
					"content-type",
					mime.get(file.split(".").pop() ?? "") ?? ""
				);
				return response;
			};
			await verifyMirror(origin, mock, folder);
			for (const fault of ["soft", "headers", "bytes", "cookies", "redirect"]) {
				await assert.rejects(
					verifyMirror(
						origin,
						async (url) => {
							const response = await mock(url);
							if (url.pathname !== "/settings") {
								return response;
							}
							if (fault === "soft") {
								return new Response(response.body, {
									headers: response.headers,
								});
							}
							if (fault === "headers") {
								response.headers.delete("content-security-policy");
							}
							if (fault === "cookies") {
								response.headers.set("set-cookie", "tracking=bad");
							}
							if (fault === "redirect") {
								return Response.redirect(`${origin}/login`);
							}
							if (fault === "bytes") {
								return new Response("fallback", {
									headers: response.headers,
									status: 404,
								});
							}
							return response;
						},
						folder
					)
				);
			}
		});
	});
}
