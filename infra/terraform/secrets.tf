##############################################################################
# Sales Parrot Agent — Secrets Manager
##############################################################################

# ---------------------------------------------------------------------------
# LLM API Keys
# ---------------------------------------------------------------------------

resource "aws_secretsmanager_secret" "llm_api_keys" {
  name       = "${local.name_prefix}/llm/api-keys"
  kms_key_id = aws_kms_key.main.id

  description = "API keys for LLM providers (OpenAI, Anthropic, etc.)"

  tags = {
    Name      = "${local.name_prefix}-llm-api-keys"
    Component = "llm"
  }
}

# Placeholder — actual values injected out of band or via CI/CD
resource "aws_secretsmanager_secret_version" "llm_api_keys" {
  secret_id = aws_secretsmanager_secret.llm_api_keys.id
  secret_string = jsonencode({
    OPENAI_API_KEY    = "REPLACE_ME"
    ANTHROPIC_API_KEY = "REPLACE_ME"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ---------------------------------------------------------------------------
# Tenant Credentials
# ---------------------------------------------------------------------------

resource "aws_secretsmanager_secret" "tenant_creds" {
  name       = "${local.name_prefix}/tenant/credentials"
  kms_key_id = aws_kms_key.main.id

  description = "Shared tenant credentials and integration tokens"

  tags = {
    Name      = "${local.name_prefix}-tenant-creds"
    Component = "tenant"
  }
}

resource "aws_secretsmanager_secret_version" "tenant_creds" {
  secret_id = aws_secretsmanager_secret.tenant_creds.id
  secret_string = jsonencode({
    SLACK_BOT_TOKEN    = "REPLACE_ME"
    SLACK_SIGNING_SECRET = "REPLACE_ME"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ---------------------------------------------------------------------------
# Application Secrets (JWT signing, encryption keys, etc.)
# ---------------------------------------------------------------------------

resource "random_password" "jwt_secret" {
  length  = 64
  special = false
}

resource "random_password" "encryption_key" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "app_secrets" {
  name       = "${local.name_prefix}/app/secrets"
  kms_key_id = aws_kms_key.main.id

  description = "Application-level secrets (JWT, encryption keys)"

  tags = {
    Name      = "${local.name_prefix}-app-secrets"
    Component = "application"
  }
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id
  secret_string = jsonencode({
    JWT_SECRET     = random_password.jwt_secret.result
    ENCRYPTION_KEY = random_password.encryption_key.result
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ---------------------------------------------------------------------------
# Temporal Server Secrets
# ---------------------------------------------------------------------------

resource "aws_secretsmanager_secret" "temporal" {
  name       = "${local.name_prefix}/temporal/config"
  kms_key_id = aws_kms_key.main.id

  description = "Temporal server connection and auth configuration"

  tags = {
    Name      = "${local.name_prefix}-temporal-config"
    Component = "temporal"
  }
}

resource "aws_secretsmanager_secret_version" "temporal" {
  secret_id = aws_secretsmanager_secret.temporal.id
  secret_string = jsonencode({
    TEMPORAL_ADDRESS   = "REPLACE_ME"
    TEMPORAL_NAMESPACE = "sales-parrot"
    TEMPORAL_API_KEY   = "REPLACE_ME"
  })

  lifecycle {
    ignore_changes = [secret_string]
  }
}

# ---------------------------------------------------------------------------
# IAM Policy for EKS Workloads to Read Secrets
# ---------------------------------------------------------------------------

resource "aws_iam_policy" "secrets_read" {
  name        = "${local.name_prefix}-secrets-read"
  description = "Allow EKS workloads to read Secrets Manager secrets"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect = "Allow"
        Action = [
          "secretsmanager:GetSecretValue",
          "secretsmanager:DescribeSecret",
        ]
        Resource = [
          "arn:${local.partition}:secretsmanager:${local.region}:${local.account_id}:secret:${local.name_prefix}/*",
        ]
      },
      {
        Effect   = "Allow"
        Action   = ["kms:Decrypt"]
        Resource = [aws_kms_key.main.arn]
      }
    ]
  })

  tags = {
    Name = "${local.name_prefix}-secrets-read-policy"
  }
}

# ---------------------------------------------------------------------------
# Secrets Rotation Configuration
# ---------------------------------------------------------------------------

resource "aws_secretsmanager_secret_rotation" "aurora_master" {
  secret_id           = aws_secretsmanager_secret.aurora_master.id
  rotation_lambda_arn = "" # Provide the ARN of a deployed rotation Lambda

  rotation_rules {
    automatically_after_days = 30
  }

  lifecycle {
    # Rotation Lambda must be deployed separately; ignore until ready
    ignore_changes = [rotation_lambda_arn]
  }
}
