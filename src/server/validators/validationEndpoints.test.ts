import { readFileSync } from "node:fs";
import { join } from "node:path";

const repoRoot = join(import.meta.dirname, "../../..");

function getConfiguredValidationEndpoints (): string[] {
    const devvitJson = readFileSync(join(repoRoot, "devvit.json"), "utf8");
    const endpoints = [...devvitJson.matchAll(/"validationEndpoint":\s*"([^"]+)"/g)].flatMap(match => match[1] ?? []);
    return [...new Set(endpoints)];
}

function getRegisteredRoutes (): Set<string> {
    const serverIndex = readFileSync(join(repoRoot, "src/server/index.ts"), "utf8");
    return new Set([...serverIndex.matchAll(/application\.post\(\s*"([^"]+)"/g)].flatMap(match => match[1] ?? []));
}

test("devvit.json declares at least one validation endpoint", () => {
    expect(getConfiguredValidationEndpoints().length).toBeGreaterThan(0);
});

test.each(getConfiguredValidationEndpoints())("validation endpoint %s is registered in src/server/index.ts", (endpoint) => {
    expect(getRegisteredRoutes()).toContain(endpoint);
});
