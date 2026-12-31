import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { Script } from "node:vm";

const localImports =
	/^import\s+[^;]+?from\s+["']\.\/(schema|audit)\.ts["'];?/gm;
const exportsPattern = /^export /gm;
const caseImport =
	/^import scenarios from "\.\/site\/agents\/tracking-replay\/scenarios\.json" with\s*\{[^}]+\};/m;
const unexpectedImport = /^import\s/m;
// The local demo and the published tool share a closed set of modules.
export async function browserScript(
	entry: "demo" | "browser",
	preview = false
) {
	const modules: string[] = [];
	const files = ["schema", "audit", entry];
	if (preview) {
		files.push("preview");
	}
	for (const file of files) {
		const source = await readFile(
			new URL(`./${file}.ts`, import.meta.url),
			"utf8"
		);
		let js = stripTypeScriptTypes(source.replaceAll("\r\n", "\n"))
			.replace(localImports, "")
			.replace(exportsPattern, "");
		if (file === "browser") {
			const inputs = JSON.parse(
				await readFile(
					new URL(
						"./site/agents/tracking-replay/scenarios.json",
						import.meta.url
					),
					"utf8"
				)
			);
			if (!preview) {
				js = `${js.trimEnd()}\nregister();`;
			}
			js = js.replace(
				caseImport,
				() => `const scenarios = ${JSON.stringify(inputs)};`
			);
		}
		if (file === "preview") {
			js +=
				"\nstartPreview(tool, getContext(document) ?? getContext(navigator));";
		}
		if (unexpectedImport.test(js)) {
			throw new Error("Unexpected browser dependency");
		}
		modules.push(js.trimEnd());
	}
	const script = `"use strict";\n(()=>{\n${modules.join("\n;\n")}\n})();\n`;
	// Reject duplicate bindings and parse errors before publishing any bytes.
	new Script(script);
	return script;
}
