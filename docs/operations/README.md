# 運用

- Status: 公開の準備中。まだ公開していない

Web サイトは Firebase Hosting、ログインは Firebase Authentication を使う。Google Cloud 側の設定は `infra/`（Terraform）、検査と公開は `.circleci/config.yml`（CircleCI）で管理する。選んだ理由は [DR-0026](../decisions/0026-firebase-terraform-circleci.md) を参照。

## 最初の準備

人が行う。AI は本番環境を直接変更しない。

1. [Firebase コンソール](https://console.firebase.google.com/)でプロジェクトを作る。プランは無料の Spark、Google アナリティクスは無効にする。
2. 「Authentication」を開始し、ログイン方法で Google を有効にする。
3. [CircleCI](https://app.circleci.com/) でこのリポジトリをプロジェクトに追加する。`.circleci/config.yml` を使う。
4. CircleCI の Organization ID と Project ID を控える。それぞれの設定画面の「Overview」にある。
5. `infra/terraform.tfvars` を作る。このファイルは Git に入らない。

   ```hcl
   project_id          = "Firebase のプロジェクト ID"
   circleci_org_id     = "CircleCI の Organization ID"
   circleci_project_id = "CircleCI の Project ID"
   ```

6. Terraform を実行する。Google Cloud CLI と Terraform 1.15 以上が必要。

   ```sh
   gcloud auth application-default login
   cd infra
   terraform init
   terraform plan    # 作るものだけで、変更と削除がないことを確かめる
   terraform apply
   terraform output circleci_context
   ```

7. CircleCI の「Organization Settings > Contexts」で `spot-diggz-production` を作り、上の出力の6項目を環境変数に登録する。このリポジトリだけが使えるように制限する。

`infra/terraform.tfstate` は手元にだけ残る。なくすと Terraform で管理できなくなるため、安全な場所に控えを置く。

## 公開

`main` にマージすると、検査が通ったあとに CircleCI が自動で公開する。施設情報の JSON を直したときも同じ。

公開前の確認と公開後の確認は [リリースの進め方](../process/release.md) を参照。

## 戻す

1. Firebase コンソールの「Hosting」で、リリース履歴から直前の版を選び「ロールバック」する。
2. 原因の変更を `git revert` し、`main` にマージする。これをしないと、次の公開で同じ問題が戻る。

ログインと登録済みのアカウントは、サイトを戻しても変わらない。

## 費用と監視

- Spark プランは支払い方法を登録しないため、請求は発生しない。無料枠を超えると、サイトが止まることがある。
- 配信量は Firebase コンソールの「Hosting > 使用状況」で確認する。

## ログインを手元で試す

Firebase の認証エミュレーターを使う。本物のアカウントは使わない。

```sh
cd web
export NEXT_PUBLIC_FIREBASE_API_KEY=demo
export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-spot-diggz.firebaseapp.com
export NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-spot-diggz
export NEXT_PUBLIC_FIREBASE_APP_ID=demo
export NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR=http://127.0.0.1:9099
npm run build
npx firebase-tools@16.0.1 emulators:exec --only auth --project demo-spot-diggz "npx playwright test account"
```
