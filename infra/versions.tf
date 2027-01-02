terraform {
  required_version = ">= 1.15"

  required_providers {
    google-beta = {
      source  = "hashicorp/google-beta"
      version = "~> 8.12"
    }
  }

  # 状態は手元の terraform.tfstate に置く（Git には入れない）。
  # GCS に置くには課金の有効化が必要なので、Blaze プランにするときに移す。
}

provider "google-beta" {
  project               = var.project_id
  billing_project       = var.project_id
  user_project_override = true
}

# API を有効にするときだけ使う。有効にする前のプロジェクトは、割り当て先に指定できない
provider "google-beta" {
  alias                 = "bootstrap"
  project               = var.project_id
  user_project_override = false
}
