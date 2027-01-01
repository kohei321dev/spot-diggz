# SpotDiggz Documentation

- Standard-Version: 1
- Status: Current
- Product: SpotDiggz

> 方向転換: 2026-12-14に、Bot/API 中心の提供方針から Web UI 商用化へ舵を切った。旧方向の正規文書は[`archive/2026-12-bot-api-era/`](archive/2026-12-bot-api-era/README.md)へ移動し、旧pathには互換スタブを残している。下表の Current は新方向の起草状態を示す。

## Reading order

1. [`product.md`](product.md): なぜ、誰のために、何を作るか（起草中）
2. [`requirements.md`](requirements.md): 何を満たす必要があるか（起草中）
3. [`specifications/`](specifications/README.md): 外部から観測できる振る舞い
4. [`architecture.md`](architecture.md): どのように構成するか（起草中）
5. [`security.md`](security.md): 守る対象と安全境界（起草中）
6. [`decisions/`](decisions/README.md): なぜその判断を選んだか
7. [`process/`](process/development.md): 変更をどう進めるか
8. [`operations/`](operations/README.md): どう運用・復旧するか
9. [`guides/`](guides/README.md): どう利用・設定するか

## Document map

| Path | Responsibility | Status | Update trigger |
| --- | --- | --- | --- |
| [`product.md`](product.md) | 利用者、課題、価値、scope、non-goal、現在の状態 | Drafting（旧版はarchive） | Product目的またはscopeの変更 |
| [`requirements.md`](requirements.md) | 機能・非機能要件、制約、release gate | Drafting（旧版はarchive） | 実現必須事項または受入条件の変更 |
| [`specifications/`](specifications/README.md) | UI、API、data、chat連携の外部仕様 | Partial（OpenAPIは現行維持） | 観測可能な振る舞いの変更 |
| [`architecture.md`](architecture.md) | component、data flow、provider、deployment境界 | Drafting（旧版はarchive） | 内部責務または技術構成の変更 |
| [`security.md`](security.md) | 認証、認可、secret、privacy、脅威、保持 | Drafting（旧版はarchive） | 安全境界またはdata取扱いの変更 |
| [`decisions/`](decisions/README.md) | 採用判断、代替案、結果、置換関係 | Current index（旧DRはarchive） | 長期間残す判断または既存判断の置換 |
| [`process/`](process/development.md) | Issue、Pull Request、文書、releaseの進め方 | Current | 開発・承認processの変更 |
| [`operations/`](operations/README.md) | deploy、monitor、incident、rollback、data保守 | Drafting（旧版はarchive） | 運用手順または運用条件の変更 |
| [`guides/`](guides/README.md) | 利用者・管理者向けの操作と設定 | Drafting（旧版はarchive） | 操作・設定手順の変更 |
| [`research/`](research/README.md) | 調査、候補、検証計画 | Non-normative | 調査または実験の追加 |
| [`archive/`](archive/README.md) | 現行ではないが文脈保持が必要な資料 | Historical | 現行文書からの退役 |

## Source and status rules

- 現在の正しい状態は、日付やversionをファイル名へ付けず、上表の正規pathで更新します。
- Issue、Pull Request、実装、Accepted Decision Record、現行文書を照合し、一つの情報源だけで仕様を断定しません。
- 実装から確認した内容は「観測した実装」、本番確認済みの内容は「確認済み運用」、証拠不足は`Incomplete`と区別します。
- 対象外を記録する場合は、理由と再検討条件を併記します。
- 変更理由はIssue、Pull Request、Decision Recordを相互にlinkして残します。
- 過去文書はGit履歴を優先し、特別な文脈保持が必要な場合だけ`archive/`へ置きます。
- secret、private URL、個人情報、正確な現在地、raw provider response、raw logは文書へ記載しません。

## Naming

- 新しいMarkdown pathは英小文字のkebab-caseを使用します。
- 本文は日本語で記載します。
- 新しいDecision Recordは`decisions/NNNN-short-title.md`、タイトルは`DR-NNNN: Title`とします。次のIDは `0025` です。
- 移行済みADRは参照互換性のため既存の`ADR-NNNN`タイトルとIDを維持します。
