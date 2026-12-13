# scripts/

Node scripts run locally and in CI.

| Script                        | What it does                                                                | Slice |
| ----------------------------- | --------------------------------------------------------------------------- | ----- |
| `check-bundle-secrets.mjs`    | Fails if an exported app bundle contains a key-shaped string (`sk-ant-`, …) | 0a    |
| `check-production-bundle.mjs` | Fails if an exported bundle contains an `e2e`-profile-only module           | 0a    |
| `import/`                     | Builds the content DBs from `data-sources/` behind the SHA-256 gate         | 1a    |
