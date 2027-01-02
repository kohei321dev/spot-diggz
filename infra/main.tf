locals {
  services = [
    "cloudresourcemanager.googleapis.com",
    "firebase.googleapis.com",
    "firebasehosting.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "identitytoolkit.googleapis.com",
    "serviceusage.googleapis.com",
    "sts.googleapis.com",
  ]
}

resource "google_project_service" "this" {
  provider = google-beta.bootstrap
  for_each = toset(local.services)

  service            = each.value
  disable_on_destroy = false
}

# ---- Firebase
# プロジェクトの作成と Google ログインの有効化は、コンソールで行う（docs/operations/README.md）

resource "google_firebase_web_app" "web" {
  provider = google-beta

  display_name    = "spot-diggz"
  deletion_policy = "ABANDON"

  depends_on = [google_project_service.this]
}

data "google_firebase_web_app_config" "web" {
  provider = google-beta

  web_app_id = google_firebase_web_app.web.app_id
}

# ---- CircleCI からのデプロイ（鍵ファイルを使わない）

resource "google_service_account" "deploy" {
  provider = google-beta

  account_id   = "circleci-deploy"
  display_name = "CircleCI deploy"

  depends_on = [google_project_service.this]
}

resource "google_project_iam_member" "deploy" {
  provider = google-beta
  for_each = toset([
    "roles/firebasehosting.admin",
    "roles/serviceusage.apiKeysViewer",
    "roles/serviceusage.serviceUsageConsumer",
  ])

  project = var.project_id
  role    = each.value
  member  = google_service_account.deploy.member
}

resource "google_iam_workload_identity_pool" "circleci" {
  provider = google-beta

  workload_identity_pool_id = "circleci"
  display_name              = "CircleCI"

  depends_on = [google_project_service.this]
}

resource "google_iam_workload_identity_pool_provider" "circleci" {
  provider = google-beta

  workload_identity_pool_id          = google_iam_workload_identity_pool.circleci.workload_identity_pool_id
  workload_identity_pool_provider_id = "circleci"
  display_name                       = "CircleCI"

  # sub は長さの上限（127バイト）を超えるため、subject には project-id を使う
  attribute_mapping = {
    "google.subject" = "assertion['oidc.circleci.com/project-id']"
  }

  # このリポジトリの main にある設定で、main を処理するジョブだけを許可する。
  # CIRCLE_OIDC_TOKEN_V3 の項目を使う。SSH で入れる再実行は許可しない
  attribute_condition = join(" && ", [
    "assertion['oidc.circleci.com/project-id'] == '${var.circleci_project_id}'",
    "assertion['oidc.circleci.com/checkout-source'] == 'github.com/${var.github_repository}'",
    "assertion['oidc.circleci.com/checkout-ref'] == 'refs/heads/main'",
    "assertion['oidc.circleci.com/config-source'] == 'github.com/${var.github_repository}'",
    "assertion['oidc.circleci.com/config-ref'] == 'refs/heads/main'",
    "assertion['oidc.circleci.com/ssh-rerun'] == false",
  ])

  oidc {
    issuer_uri        = "https://oidc.circleci.com/org/${var.circleci_org_id}"
    allowed_audiences = [var.circleci_org_id]
  }
}

resource "google_service_account_iam_member" "circleci" {
  provider = google-beta

  service_account_id = google_service_account.deploy.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principal://iam.googleapis.com/${google_iam_workload_identity_pool.circleci.name}/subject/${var.circleci_project_id}"
}
