variable "project_id" {
  description = "作成済みの Google Cloud プロジェクト ID"
  type        = string
}

variable "circleci_org_id" {
  description = "CircleCI の Organization ID（Organization Settings > Overview）"
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$", var.circleci_org_id))
    error_message = "UUID を指定してください。"
  }
}

variable "circleci_project_id" {
  description = "CircleCI の Project ID（Project Settings > Overview）"
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$", var.circleci_project_id))
    error_message = "UUID を指定してください。"
  }
}

variable "github_repository" {
  description = "デプロイを許可する GitHub リポジトリ"
  type        = string
  default     = "kohei321dev/spot-diggz"
}
