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
