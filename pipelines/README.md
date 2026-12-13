# pipelines/

Offline Python pipelines, run on a developer machine, never in the app or the Worker (D-058).

| Pipeline   | What it does                                                                | Slice |
| ---------- | --------------------------------------------------------------------------- | ----- |
| `explain/` | Generates, validates and exports the explanation corpus (ARCHITECTURE §3.4) | 5a    |
| `themes/`  | Per-ayah embeddings for free-text theme search (ARCHITECTURE §3.5)          | 21    |

Tests use pytest (`pytest` from this folder). CI runs them once the first pipeline lands.
