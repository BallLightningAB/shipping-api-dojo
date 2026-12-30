import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { audit } from "./audit.ts";
import { browserScript } from "./bundle.ts";
import { inputSchema, openapi, outputSchema } from "./schema.ts";

await mkdir("dist", { recursive: true });
const example = JSON.parse(await readFile("example.json", "utf8"));
await writeFile("dist/demo.js", await browserScript("demo"));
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
