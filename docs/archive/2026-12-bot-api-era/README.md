# Archive: Bot/API Era (2026-12-14)

- Status: Historical
- Archived: 2026-12-14
- Reason: Web UI 商用化への方針転換に伴い、Bot/API 中心時代の正規文書を退役させた。

このディレクトリ配下の文書は現在の要求・仕様・設計ではない。文脈確認のみに使い、現在の作業の根拠として参照しない。ディレクトリ構成は移動前を維持しており、相互linkは有効である。

## Contents

- [`product.md`](product.md)、[`requirements.md`](requirements.md)、[`architecture.md`](architecture.md)、[`security.md`](security.md): 旧方向の正規文書
- [`specifications/`](specifications/README.md): 旧方向の仕様8件（OpenAPI本体は現行維持のため移動対象外）
- [`decisions/`](decisions/0001-repository-strategy.md): DR-0001〜DR-0024（ID・status・本文を保持）
- [`guides/`](guides/catalog-maintenance.md): 旧方向の操作・設定手順6件
- [`operations/`](operations/mvp-runbook.md): 旧方向の運用文書6件
- [`research/`](research/api-client-contract-plan.md): 旧方向の調査資料（本体2件＋`discovery/`3件）

## Migration ledger

`git mv` で履歴を継承して移動した。対応先のない削除はない。

| Action | Path |
| --- | --- |
| ARCHIVE | `docs/product.md`、`docs/requirements.md`、`docs/architecture.md`、`docs/security.md` |
| ARCHIVE | `docs/specifications/` の `.md` 8件（`README.md` を含む） |
| ARCHIVE | `docs/decisions/0001-*.md` 〜 `0024-*.md`（`README.md`、`TEMPLATE.md` は現行維持） |
| ARCHIVE | `docs/guides/` の手順書6件（`README.md` は新方向の索引へ書換） |
| ARCHIVE | `docs/operations/` の運用文書6件（`README.md` は新方向の索引へ書換） |
| ARCHIVE | `docs/research/` の旧方向資料5件（`README.md` は更新、PulsedMap調査は現行維持） |
| KEEP | `docs/specifications/facility-catalog.openapi.yaml`（Go実装の契約として現行維持、`npm run test:contracts` の対象） |
| KEEP | `docs/process/`、`docs/adr/`、`docs/*_baseline.md` 系互換スタブ（方向非依存または参照互換のため） |
| STUB | 移動した全 `.md` の旧path（`docs/decisions/` を除く）に互換スタブを配置 |
| RELINK | `README.md`、`docs/process/release.md`、`docs/adr/0001-0004` のDR linkを本archiveへ張替 |
