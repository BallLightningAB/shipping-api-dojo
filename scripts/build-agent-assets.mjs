import { copyFile, mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
	buildSite,
	output,
	shared,
} from "../tools/tracking-replay/build-site.ts";

await buildSite();
const skill = "tracking-replay/SKILL.md";
const rootSkill = await readFile(join("skills", skill), "utf8");
const published = await readFile(join(output, "agents", skill), "utf8");
if (rootSkill.replaceAll("\r\n", "\n") !== published) {
	throw new Error(
		"Update the repository skill and its published copy together"
	);
}

// Keep the training homepage, search ownership and crawler policy under app control.
for (const name of shared) {
	const target = join("public", name);
	await mkdir(dirname(target), { recursive: true });
	await copyFile(join(output, name), target);
}
