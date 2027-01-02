# DR-0026: FirebaseとCircleCIで公開し、アカウント登録を最初の版に含める

- Status: Accepted
- Date: 2027-01-02
- Type: Architecture
- Related Issues: [#324](https://github.com/kohei321dev/spot-diggz/issues/324)、[#328](https://github.com/kohei321dev/spot-diggz/issues/328)
- Related Pull Requests: なし
- Affected Docs: README.md、web/README.md、docs/operations/、docs/process/release.md
- Supersedes: DR-0025 の Decision 2 のうち、SSO ログインを公開後の拡張とする部分
- Superseded By: None

## Context

最小の機能で早く公開したい。公開後には、月額100円の会員向けにイベントとスポットの登録機能を加える予定がある。

## Decision

1. 最初の版は、施設情報の閲覧とアカウントの登録、ログイン、ログアウト、退会だけにする。閲覧にログインは求めない。
2. サイトは静的ファイルに書き出し、Firebase Hosting で公開する。
3. ログインは Firebase Authentication の Google ログインを使う。
4. Google Cloud 側の設定は Terraform、検査と公開は CircleCI で管理する。CircleCI からは OIDC の一時トークンで入り、秘密鍵を作らない。
5. 施設データは、これまでどおり Git 管理の JSON をビルド時に取り込む。
6. 月額課金、イベント登録、スポット登録は #328 で扱う。

## Rationale

サイトとログインを1つのサービスで管理でき、無料枠から始められる。会員向けの機能を加えるときも、同じプロジェクトにデータベースとサーバー側の処理を足せる。

## Alternatives Considered

- GitHub Pages: 利用条件がオンライン事業や商用 SaaS の用途を認めておらず、セキュリティヘッダーも設定できないため採用しない。
- GitHub Actions で公開する: 利用者の希望により CircleCI にする。
- サービスアカウントの鍵を CircleCI に登録する: 漏れると長く使われるため採用しない。

## Consequences

- 施設情報を直すたびに公開し直す必要がある。
- Google アカウントを持たない人は登録できない。
- Firebase のプロジェクト作成と Google ログインの有効化は、コンソールで行う。Google ログインを Terraform で扱うと、OAuth の秘密の値が状態ファイルに残るため。
- Terraform の状態は手元に置く。Cloud Storage に置くには課金の有効化が必要なため、有料プランにするときに移す。

## Security and Privacy

名前、メールアドレスなどのアカウント情報は Firebase Authentication に保存する。ブラウザに渡す Firebase の設定値は公開される識別子で、秘密ではない。公開の権限は、このリポジトリの `main` を処理する CircleCI のジョブだけに与える。

## Migration and Rollback

サイトは Firebase Hosting のリリース履歴から直前の版に戻せる。手順は[運用](../operations/README.md)に書く。

## Validation

認証エミュレーターで、登録から退会までをスマホ、タブレット、PC の画面サイズで確認する。Terraform は `validate`、公開の設定は CircleCI で確認する。

## Revisit Conditions

#328 に着手するとき。配信量が無料枠に近づいたとき。
