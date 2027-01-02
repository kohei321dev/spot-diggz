# CircleCI の Context「spot-diggz-production」に登録する値。秘密の値は含まない
output "circleci_context" {
  value = {
    GCP_WORKLOAD_IDENTITY_PROVIDER   = google_iam_workload_identity_pool_provider.circleci.name
    GCP_DEPLOY_SERVICE_ACCOUNT       = google_service_account.deploy.email
    NEXT_PUBLIC_FIREBASE_API_KEY     = data.google_firebase_web_app_config.web.api_key
    NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = data.google_firebase_web_app_config.web.auth_domain
    NEXT_PUBLIC_FIREBASE_PROJECT_ID  = var.project_id
    NEXT_PUBLIC_FIREBASE_APP_ID      = google_firebase_web_app.web.app_id
  }
}
