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
export async function browserScript(entry: "demo" | "browser") {
	const modules: string[] = [];
	for (const file of ["schema", "audit", entry]) {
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
			js = js.replace(
				caseImport,
				() => `const scenarios = ${JSON.stringify(inputs)};`
			);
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
