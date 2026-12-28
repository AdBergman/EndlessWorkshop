import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function readSource(srcDir: string, file: string): string {
    return readFileSync(resolve(srcDir, file), "utf8");
}

export function expectSourceToExclude(source: string, patterns: RegExp[]) {
    for (const pattern of patterns) {
        expect(source).not.toMatch(pattern);
    }
}
