import { readFile } from "node:fs/promises";

// Exact primary origins for cutover and rollback. Never accept arbitrary subdomains.
const addresses = new Set([
	"https://shipping-replay-staging.on.deploybase.dev",
	"https://replay.apidojo.app",
]);
const whitespace = /\s+/g;
const revision = /^[a-f\d]{40}$/;
const course = "https://shipping.apidojo.app";
const source = "https://github.com/BallLightningAB/shipping-api-dojo/tree/";
const guide = "agents/tracking-replay.html";
const manifest = "agents/tracking-replay.json";
const skill = "agents/tracking-replay/SKILL.md";
const privacy =
	"Never put data in URLs. Use redacted inputs only. Deploybase and Bunny.net receive request metadata. EEA delivery by default, global DNS and public replicas. Read the hosting notice before use.";

export function mirrorOptions(origin: string, commit: string) {
	if (!(addresses.has(origin) && revision.test(commit))) {
		throw new Error(
			"Provide the Deploybase site origin and the full source commit"
		);
	}
	return { origin, commit };
}

async function readNotice() {
	const notice = (
		await readFile(new URL("mirror-notice.html", import.meta.url), "utf8")
	)
		.replaceAll("\r\n", "\n")
		.trim();
	for (const disclosure of [
		"info@balllightning.cloud",
		"three days",
		"seven days",
		"legitimate interest",
		"DNS runs worldwide",
		"object to processing",
	]) {
		if (!notice.includes(disclosure)) {
			throw new Error("Missing required hosting disclosure");
		}
	}
	return notice;
}

export async function prepareMirror(
	files: Map<string, string>,
	options: ReturnType<typeof mirrorOptions>
) {
	const { origin, commit } = mirrorOptions(options.origin, options.commit);
	const notice = await readNotice();
	const access = `${privacy} ${origin}/#hosting`;
	const { browserAccess: permission, ...metadata } = JSON.parse(
		(files.get(manifest) ?? "").replaceAll(course, origin)
	);
	if (!permission?.includes("Never accept on their behalf")) {
		throw new Error("Missing browser access guidance");
	}
	metadata.hosting = {
		origin,
		privacy,
		permission,
		notice: `${origin}/#hosting`,
		source: `${source}${commit}/tools/tracking-replay`,
	};
	files.set(manifest, `${JSON.stringify(metadata, null, 2)}\n`);
	for (const name of ["llms.txt", skill]) {
		const text = (files.get(name) ?? "").replaceAll(course, origin);
		const title = name === skill ? "# Tracking replay" : "# Shipping API Dojo";
		if (!(text.includes(title) && text.includes(permission))) {
			throw new Error("Missing agent notice anchor");
		}
		files.set(name, text.replace(title, `${title}\n\n${access}`));
	}
	for (const name of ["index.html", guide]) {
		const page = (files.get(name) ?? "")
			.replaceAll(`Open ${course}/${guide}.`, `Open ${origin}/${guide}.`)
			.replaceAll(`${course}/privacy`, "#hosting")
			.replaceAll(`${course}/cookies`, "#hosting")
			.replaceAll(
				`${source}main/tools/tracking-replay`,
				metadata.hosting.source
			);
		if (
			name === guide &&
			!(
				page.includes(`Open ${origin}/${guide}.`) &&
				page.replace(whitespace, " ").includes(permission)
			)
		) {
			throw new Error("Missing agent permission instruction");
		}
		if (
			!(
				page.includes(metadata.hosting.source) &&
				page.includes('href="#hosting"')
			)
		) {
			throw new Error("Missing mirror source or privacy link");
		}
		files.set(name, page);
	}
	// The guide and changelog disagree on fallback status. Request a real 404 explicitly.
	const missing = files.get("404.html") ?? "";
	files.delete("404.html");
	files.set(
		"not-found.html",
		missing.replaceAll("replay preview", "replay tool")
	);
	files.set("_redirects", "/* /not-found.html 404\n");
	return notice;
}
