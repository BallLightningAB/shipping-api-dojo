import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { audit } from "./audit.ts";
import { inputSchema, openapi, outputSchema } from "./schema.ts";

await mkdir("dist", { recursive: true });
const example = JSON.parse(await readFile("example.json", "utf8"));
const modules: string[] = [];
for (const file of ["schema", "audit", "demo"]) {
	const source = await readFile(`${file}.ts`, "utf8");
	const js = stripTypeScriptTypes(source)
		.replace(/^import\s+[^;]+?from\s+["']\.\/(schema|audit)\.ts["'];?/gm, "")
		.replace(/^export /gm, "");
	if (/^import /m.test(js)) {
		throw new Error("Unexpected browser dependency");
	}
	modules.push(js);
}
const script = `"use strict";\n(()=>{\n${modules.join("\n;\n")}\n})();`;
await writeFile("dist/demo.js", script);
for (const file of ["index.html", "style.css", "example.json"]) {
	await copyFile(file, `dist/${file}`);
}
for (const [name, value] of Object.entries({
	openapi,
	input: inputSchema,
	output: outputSchema,
	report: audit(example),
})) {
	await writeFile(`dist/${name}.json`, `${JSON.stringify(value, null, 2)}\n`);
}
