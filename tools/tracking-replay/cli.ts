import { limit, parseInput } from "./audit.ts";

const chunks: Buffer[] = [];
try {
	let size = 0;
	for await (const chunk of process.stdin) {
		size += chunk.length;
		if (size > limit) {
			throw new Error("too_large");
		}
		chunks.push(chunk);
	}
	console.log(JSON.stringify(parseInput(Buffer.concat(chunks))));
} catch {
	console.error("invalid_input");
	process.exitCode = 1;
}
