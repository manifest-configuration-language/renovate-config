# renovate-config

A [shareable config preset for Renovate](https://docs.renovatebot.com/config-presets/) used in [Walnuts.dev](https://walnuts.dev/).

```json
{
  "extends": ["github>manifest-configuration-language/renovate-config"]
}
```

## 開発

```sh
mise install
mise run lint:renovate
mise run lint:gha
node --test test/*.test.mjs
```

## MCL dependencies only

To update dependencies without adopting the organization's general review or
automerge settings, extend the standalone preset once:

```json
{ "extends": ["github>manifest-configuration-language/renovate-config:mcl"] }
```

Use adjacent, equally indented literal fields in a formatted MCL map
(two to eight spaces, in steps of two):

```mcl
let chart =
  repository: "https://charts.external-secrets.io"
  chart: "external-secrets"
  version: "2.12.0"
```

For a fixed OCI chart use adjacent top-level bindings, with or without a
blank line. Pass `chart` to `helm.render` and `chartVersion` to the `version`
field of its options. No annotation or duplicate registry is needed:

```mcl
let chart = "oci://ghcr.io/example/charts/agent"

let chartVersion = "1.2.3"
```

The preset also tracks literal Docker tags and optional SHA-256 digests in
`image`, `modelImage`, `reference` and `let …Image` bindings. For other
version bindings that do not follow the patterns above, put the
annotation immediately above the version binding:

```mcl
# renovate: datasource=docker depName=ghcr.io/example/charts/agent
let agentVersion = "1.2.3"
```

Direct `source` URLs in `mcl.toml` support raw GitHub tags, prefixed chart
tags, GitHub release assets and Elastic ECK CRDs. YAML, Helm, Dockerfile
and mise inputs remain with their native managers. Calculated names are
not parsed. Formatting does not reorder map keys: keep the chart fields
in the order shown above.

The preset does not authorize commands. Trusted self-hosted installations can
run `mcl update --all --project-dir k8s` once per branch for chart, schema
and CLI updates. Use the updated checkout's CLI pin, not a second version
in the running bot. For a project using mise with a committed lockfile,
set `MISE_SAFE=1` and allow only this command with shell execution disabled
and `k8s/mcl.lock` as the sole output:

```sh
mise --locked exec github:manifest-configuration-language/mcl -- mcl update --all --project-dir k8s
```
