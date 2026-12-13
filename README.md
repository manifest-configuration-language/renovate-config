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
tags, GitHub release assets and Elastic ECK CRDs. A self-hosted Renovate
configuration at `renovate/_configs/config.js` can pin the CLI with
`const mclVersion = "0.7.0";`. YAML, Helmfile, Dockerfile and mise inputs
remain with their native managers. Calculated names are not parsed.

The preset does not authorize commands. Trusted self-hosted installations can
run `mcl update --all --project-dir k8s` once per branch for `mcl-chart`,
`mcl-schema` and the relevant Helmfile updates. Restrict writes to
`k8s/mcl.lock` and keep shell execution disabled.
