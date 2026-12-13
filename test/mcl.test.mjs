import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { fileURLToPath } from "node:url";
import preset from "../mcl.json" with { type: "json" };

function matches(path, input) {
  return preset.customManagers.flatMap(({ managerFilePatterns, matchStrings, datasourceTemplate, depNameTemplate }) => {
    if (!managerFilePatterns.some((pattern) => new RegExp(pattern.slice(1, -1)).test(path))) return [];
    return matchStrings.flatMap((pattern) =>
      Array.from(input.matchAll(new RegExp(pattern, "g")), ({ groups }) => ({
        datasource: datasourceTemplate, depName: depNameTemplate, ...groups,
      })),
    );
  });
}

test("mcl fmt output exposes each literal dependency exactly once", () => {
  const fixture = fileURLToPath(new URL("./fixtures/dependencies.mcl", import.meta.url));
  const formatted = execFileSync("mcl", ["fmt", fixture], { encoding: "utf8" });
  const deps = matches("apps/example/main.mcl", formatted);
  assert.deepEqual(deps.map(({ datasource, depName, currentValue }) =>
    `${datasource}:${depName}@${currentValue}`).sort(), [
    "docker:ghcr.io/example/charts/worker@0.15.0",
    "docker:ghcr.io/example/server@2.4.0",
    "github-releases:example/agent@3.2.1",
    "helm:api@1.4.1",
  ]);
});

test("Helm triples stay within one formatted map; adjacent charts are independent", () => {
  const source = `let first =
  repository: "https://charts.example.org"
  chart: "app"
  version: "1.2.3"
let second =
  repository: "https://charts.example.org/other"
  chart: "db"
  version: "1.0.0-rc.1"
# repository: "https://ignored.example.org"
  chart: "bad"
  version: "3.2.1"
let nested =
  component:
    repository: "https://not-a-chart.example.org"
  chart: "different-map"
  version: "4.5.6"
let nonAdjacent =
  repository: "https://charts.example.org"
  # chart: "disabled"
  version: "1.2.3"`;
  const deps = matches("apps/hello/main.mcl", source.replaceAll("\n", "\r\n"));
  assert.deepEqual(deps, [
    { datasource: "helm", depName: "app", registryUrl: "https://charts.example.org", currentValue: "1.2.3" },
    { datasource: "helm", depName: "db", registryUrl: "https://charts.example.org/other", currentValue: "1.0.0-rc.1" },
  ]);
  assert.deepEqual(matches("helmfile.yaml", source), []);
});

test("OCI chart and version bindings stay adjacent, including the formatter's blank line", () => {
  for (const gap of ["\n", "\r\n\r\n"]) {
    const input = 'let chart = "oci://ghcr.io/example/charts/worker"' + gap + 'let chartVersion = "0.15.0"\n';
    assert.deepEqual(matches("apps/worker/main.mcl", input), [
      { datasource: "docker", depName: "ghcr.io/example/charts/worker", currentValue: "0.15.0" },
    ]);
  }
  const ignored = `# let chart = "oci://ghcr.io/example/comment"
let chartVersion = "0.1.1"
let chart = "oci://ghcr.io/example/other"
let values =
  version: "2.2.2"
let chartVersion = "1.0.0"
let chart = "oci://ghcr.io/example/computed"
let chartVersion = "1.0.0" + suffix`;
  assert.deepEqual(matches("apps/worker/main.mcl", ignored), []);
});

test("Docker captures tag and digest once, not comments, YAML or computed names", () => {
  const digest = "sha256:" + "ab".repeat(32);
  const source = `    image: "registry.example:5000/app/server:v1@${digest}"
  - image: "busybox:1.37"
  # image: "example:2.0"
  image: registry + "/app:v1"`;
  assert.deepEqual(matches("containers.mcl", source), [
    { datasource: "docker", depName: "registry.example:5000/app/server", currentValue: "v1", currentDigest: digest },
    { datasource: "docker", depName: "busybox", currentValue: "1.37", currentDigest: undefined },
  ]);
  assert.deepEqual(matches("values.yml", source), []);
  const [oci] = matches("controller.mcl",
    '# renovate: datasource=docker depName=ghcr.io/example/controller\nlet version = "0.3.0"');
  assert.equal(oci.depName, "ghcr.io/example/controller");
  assert.equal(oci.currentValue, "0.3.0");
});

test("direct schema sources track raw tags, prefixed tags and releases", () => {
  const source = `source = "https://raw.githubusercontent.com/org/repo/v1.2.3/manifest.yaml"
source = "https://raw.githubusercontent.com/org/charts/controller-1.3.0/crd.yaml"
source = "https://github.com/org/project/releases/download/v0.9.1/schema-0.9.1.yaml"
# source = "https://github.com/org/project/releases/download/v0.1.0/schema.yaml"
source = "https://raw.githubusercontent.com/org/repo/main/schema.yaml"`;
  assert.deepEqual(matches("k8s/mcl.toml", source), [
    { datasource: "github-tags", depName: "org/repo", currentValue: "1.2.3" },
    { datasource: "github-tags", depName: "controller", packageName: "org/charts", currentValue: "1.3.0" },
    { datasource: "github-releases", depName: "org/project", currentValue: "0.9.1" },
  ]);
  assert.deepEqual(matches("other.toml", source), []);
});
