# DR-0024: 手動選定ハッシュタグの施設補助情報としての保持

- Status: Proposed
- Date: 2026-12-13
- Type: Specification
- Related Issues: Incomplete — 本改訂案のIssue化は未実施
- Related Pull Requests: Incomplete
- Affected Docs: `specifications/facility-data.md`, `guides/catalog-maintenance.md`
- Supersedes: [ADR-0013](0013-curated-external-media.md)（Decision 7のうちハッシュタグ収集禁止のみ。投稿・フィード・画像・動画・埋込・スクレイピング・OGP取得・SNS API収集の禁止は維持）
- Superseded By: None

## Context

[ADR-0013](0013-curated-external-media.md)はSNSを公式性確認済みprofileへの外部リンクに限定し、ハッシュタグを含む投稿・フィード等の収集を一律に禁止した。一方で、公式Instagramを運用する施設では、施設が自ら使うタグが利用者の発見補助になる場合がある。全国の施設情報をローカルへ集める実験（`cmd/skateparksync`）でも、公式アカウントがある施設のタグを絞って保持したい要求が出た。

本recordは、自動収集の禁止を維持したまま、手動選定タグの保持だけを許可する部分改訂を提案する。承認まではADR-0013の禁止が有効であり、本提案だけではcatalog・code・APIを変更しない。

## Decision

1. 公式性を確認済みのInstagram profileを持つ施設に限り、運用者が手動で選定したハッシュタグを施設ごとに最大5件まで保持できる。
2. タグは施設の発見補助としての参考表示に限り、推薦score、鮮度、営業状態、料金、予約、ルール、初心者適性の判定には使わない。タグから施設事実を推論しない。
3. タグは先頭`#`なし・前後空白なしの正規形で保存し、施設内の重複を許さない。表記ゆれで同一視できる重複は選定時に1件へまとめる。
4. タグの選定はfacility catalogの通常reviewで行う。運用者はタグが施設公式の運用物であること（施設公式profileの投稿またはプロフィールでの使用）、公序良俗、Instagramの利用規約・branding要件を確認し、確認日時を記録する。公式性・権利・規約上の問題を解消できないタグは掲載しない。
5. 自動収集は引き続き行わない。スクレイピング、SNS API、OGP取得、server-side fetch、proxy、asset保存、credentialの追加はしない。
6. タグはテキスト表示のみとし、タグページへのlink・埋込は作らない。タグ選択時の外部遷移も提供しない。
7. タグをlog、metric、product eventへ送信・保存しない。[observability](../operations/observability.md)の禁止情報の扱いは変更しない。
8. catalog validationは、件数上限、形式、施設内重複なし、Instagram profile確認済み施設への付随、確認日時の存在を検証する。validation failureはcatalog startup failureとする。

## Rationale

タグの価値は施設公式の運用物に限定されるため、人手確認を条件にすればADR-0013が懸念した無断収集・再配信の責任範囲に入らない。件数上限はreview工数と表示の肥大化を抑えるためである。link・埋込を作らないのは、タグページが第三者投稿・追跡・年齢制限・表示崩れに依存し、ADR-0013が採用しなかった代替案と同じ問題を持つためである。自動収集を解禁しないのは、Instagramの利用規約、審査付きAPIの到達範囲、資格情報管理がcatalog品質運用を超えるためである。

## Alternatives Considered

### 投稿・フィードを含めて全面解禁する

最新情報への誘導は増えるが、投稿内容の権利・追跡・表示・年齢制限・provider変更の責任を持つ必要がある。catalog品質運用を超えるため採用しない。

### SNS API・スクレイピングで自動収集する

工数は減るが、利用規約違反の可能性、審査・資格情報・取得失敗時の責任が生じる。全国探索に使える公式手段もないため採用しない。

### タグページへのlinkを付ける

タグの活用幅は広がるが、第三者投稿への誘導と追跡、表示崩れに依存する。参考表示の範囲を超えるため採用しない。

### 現状維持（profile linkのみ）

最も安全だが、施設公式タグの発見補助を取り込めない。本提案が承認されない場合の既定値である。

## Consequences

### Positive

- 公式Instagram運用施設の発見補助として、確認済みタグを参照できる
- 自動収集・外部依存・資格情報を増やさずに範囲を広げられる
- テキスト表示のみのため、第三者通信・追跡・表示崩れの境界を保てる

### Negative

- タグ選定と規約確認を施設ごとに手動で続ける必要がある
- タグがある施設とない施設で情報量に差が出る
- タグの churning（改称・廃止・乗っ取り後の悪用）に追随する保守が増える
- 実装時はOpenAPI・validator・保守手順の更新が必要になる

## Security and Privacy

- 施設公式の運用物でないタグ（第三者のファンタグ、なりすまし、人物名・連絡先等の個人情報を含むもの）は選定対象外とし、見つけた場合は掲載せず候補記録に残す。
- タグは参考表示に限り、滑走可否・営業状態・安全判断の根拠にしないことを表示と文書で明示する。
- タグページへのlink・埋込を作らないため、タグ経由の第三者送信・追跡は発生しない。
- 規約・権利・安全性に問題が生じた場合はタグを含むrecord全体をcatalogから除外する扱いとし、ADR-0013の除外規則に従う。
- 確認記録にタグ選定日時と選定根拠（公式profileのどの公開物で使用を確認したか）を含め、raw responseやページ全文は転載しない。

## Migration and Rollback

- タグはcatalogへの追加fieldとして実装し、既存recordへの一括付与はしない。reviewで確認した施設から順に付与する。
- 新fieldを含むcatalogは旧binaryが拒否する場合があるため、code・OpenAPI・catalogの検証済み組を保持する。rollbackは互換な組へ戻し、新recordを物理削除して旧validatorに合わせない。
- 承認後に[施設データ](../specifications/facility-data.md)のCurated media節と[カタログ保守](../guides/catalog-maintenance.md)へ選定・検証・除外手順を追記する。本提案の承認だけでは文書・実装を変更しない。

## Validation

- catalog validatorがタグ0件以上5件以下、正規形、前後空白なし、施設内重複なし、Instagram profile確認済み施設への付随、確認日時の存在を検証すること
- 6件目、`#`付き・空白含み・重複・未確認施設への付与をcatalogから受理しないこと
- タグが推薦score・鮮度・営業状態の判定に使われないこと
- log、metric、product eventにタグ・handle・profile URLが記録されないこと
- UIがタグをテキストのみで表示し、link・埋込・外部遷移を作らないこと（表示を実装する場合）
- [未確認] ownerがInstagramの最新利用規約・branding・privacy要件を確認すること
- [未確認] 選定したタグごとに、施設公式の運用物であることと選定根拠を運用者が確認すること

## Revisit Conditions

- タグの選定・確認がcatalog運用上限を超える
- タグが施設の発見や理解を改善しない
- Instagramの規約・privacy要件・タグ仕様が変わる
- 自動収集・タグページ連携が必要になり、その責任範囲とmoderation方法を定義できる
- タグの悪用・なりすまし・権利問題が運用で吸収できなくなる

## References

- [ADR-0013](0013-curated-external-media.md)
- [施設データ](../specifications/facility-data.md)
- [カタログ保守](../guides/catalog-maintenance.md)
- [observability](../operations/observability.md)
- Instagram利用規約・ブランドガイドライン（最新版をownerが確認すること）

secret、private URL、個人情報、正確な現在地、顧客情報、raw provider response、raw logを含めません。
