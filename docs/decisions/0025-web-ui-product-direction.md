# DR-0025: Web UIを提供の中心にする

- Status: Accepted
- Date: 2027-01-01
- Type: Product
- Related Issues: [#324](https://github.com/kohei321dev/spot-diggz/issues/324)、#312、#313、#315、#316、#318
- Related Pull Requests: なし
- Affected Docs: README.md、docs/
- Supersedes: DR-0001〜DR-0024。このうち施設データの方針は[施設データの仕様](../specifications/facility-data.md)へ引き継ぐ
- Superseded By: [DR-0026](0026-firebase-terraform-circleci.md)（SSO ログインの時期だけ）

## Context

それまでは Slack/Discord Bot から独立 API を呼び、独自の Web UI は提供しない方針だった。2026-12-14 に、Web UI を商用サービスとして提供する方針へ変えた。

## Decision

1. 地図、検索、施設詳細を見られる Web サイトを最初に公開する。
2. SSO ログイン、月額課金、日付を指定したイベント登録は、公開後の拡張とする。
3. 施設データは Git 管理の JSON を正本とし、Web サイトのビルド時に取り込む。
4. Bot、独立 API、推薦、旧 Web UI、データベースのコードを削除する。

## Rationale

最初の公開版は施設データを表示するだけで、サーバー側の処理やデータベースを必要としない。使わないコードと文書を残すと、更新の手間が増え、現在の構成も分かりにくくなる。

## Alternatives Considered

- Go API を残して Web サイトから呼ぶ: 最初の公開版には不要で、公開先と費用が増えるため採用しない。
- 旧文書を `archive/` に残す: Git の履歴で確認できるため採用しない。

## Consequences

- 構成が Web サイトと施設データの検査ツールだけになる。
- ログイン、課金、イベント登録を作るときは、サーバー側の処理とデータの保存先を改めて決める必要がある。

## Security and Privacy

現在地は送信も保存もしない。出発地に入力した地名は、場所を調べるために国土地理院の住所検索へ送る。お気に入りは利用者のブラウザにだけ保存する。

## Migration and Rollback

削除したコードと文書は、コミット `25d3c30` までの Git の履歴から戻せる。外部のデータベースと公開先のプロジェクトは変更していない。

## Validation

Go のテスト、Web 版の単体テスト、ビルド、画面テスト、文書のリンク検査で確認する。

## Revisit Conditions

ログイン、課金、イベント登録に着手するとき。または、外部のアプリから施設データを使う必要が出たとき。
