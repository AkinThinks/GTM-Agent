##############################################################################
# Sales Parrot Agent — Outputs
##############################################################################

# ---------------------------------------------------------------------------
# VPC
# ---------------------------------------------------------------------------

output "vpc_id" {
  description = "ID of the VPC"
  value       = aws_vpc.main.id
}

output "vpc_cidr" {
  description = "CIDR block of the VPC"
  value       = aws_vpc.main.cidr_block
}

output "public_subnet_ids" {
  description = "IDs of the public subnets"
  value       = aws_subnet.public[*].id
}

output "private_subnet_ids" {
  description = "IDs of the private subnets"
  value       = aws_subnet.private[*].id
}

output "database_subnet_ids" {
  description = "IDs of the database subnets"
  value       = aws_subnet.database[*].id
}

# ---------------------------------------------------------------------------
# EKS
# ---------------------------------------------------------------------------

output "eks_cluster_name" {
  description = "Name of the EKS cluster"
  value       = module.eks.cluster_name
}

output "eks_cluster_endpoint" {
  description = "Endpoint URL for the EKS cluster API server"
  value       = module.eks.cluster_endpoint
}

output "eks_cluster_ca_certificate" {
  description = "Base64-encoded CA certificate for the EKS cluster"
  value       = module.eks.cluster_certificate_authority_data
  sensitive   = true
}

output "eks_oidc_provider_arn" {
  description = "ARN of the OIDC provider for IRSA"
  value       = module.eks.oidc_provider_arn
}

output "eks_cluster_security_group_id" {
  description = "Security group ID of the EKS cluster"
  value       = module.eks.cluster_security_group_id
}

# ---------------------------------------------------------------------------
# Aurora
# ---------------------------------------------------------------------------

output "aurora_cluster_endpoint" {
  description = "Writer endpoint of the Aurora cluster"
  value       = aws_rds_cluster.main.endpoint
}

output "aurora_cluster_reader_endpoint" {
  description = "Reader endpoint of the Aurora cluster"
  value       = aws_rds_cluster.main.reader_endpoint
}

output "aurora_cluster_port" {
  description = "Port of the Aurora cluster"
  value       = aws_rds_cluster.main.port
}

output "rds_proxy_endpoint" {
  description = "Endpoint of the RDS Proxy"
  value       = aws_db_proxy.main.endpoint
}

output "aurora_master_secret_arn" {
  description = "ARN of the Secrets Manager secret containing Aurora master credentials"
  value       = aws_secretsmanager_secret.aurora_master.arn
}

# ---------------------------------------------------------------------------
# ElastiCache (Valkey)
# ---------------------------------------------------------------------------

output "valkey_endpoint" {
  description = "Endpoint for the Valkey serverless cache"
  value       = aws_elasticache_serverless_cache.main.endpoint
}

output "valkey_reader_endpoint" {
  description = "Reader endpoint for the Valkey serverless cache"
  value       = aws_elasticache_serverless_cache.main.reader_endpoint
}

# ---------------------------------------------------------------------------
# S3
# ---------------------------------------------------------------------------

output "tenant_storage_bucket_name" {
  description = "Name of the tenant storage S3 bucket"
  value       = aws_s3_bucket.tenant_storage.bucket
}

output "tenant_storage_bucket_arn" {
  description = "ARN of the tenant storage S3 bucket"
  value       = aws_s3_bucket.tenant_storage.arn
}

output "access_logs_bucket_name" {
  description = "Name of the access logs S3 bucket"
  value       = aws_s3_bucket.access_logs.bucket
}

# ---------------------------------------------------------------------------
# Secrets Manager
# ---------------------------------------------------------------------------

output "llm_api_keys_secret_arn" {
  description = "ARN of the LLM API keys secret"
  value       = aws_secretsmanager_secret.llm_api_keys.arn
}

output "tenant_creds_secret_arn" {
  description = "ARN of the tenant credentials secret"
  value       = aws_secretsmanager_secret.tenant_creds.arn
}

output "app_secrets_arn" {
  description = "ARN of the application secrets"
  value       = aws_secretsmanager_secret.app_secrets.arn
}

output "temporal_secret_arn" {
  description = "ARN of the Temporal configuration secret"
  value       = aws_secretsmanager_secret.temporal.arn
}

output "secrets_read_policy_arn" {
  description = "ARN of the IAM policy allowing workloads to read secrets"
  value       = aws_iam_policy.secrets_read.arn
}

# ---------------------------------------------------------------------------
# ECR
# ---------------------------------------------------------------------------

output "ecr_repository_urls" {
  description = "Map of ECR repository names to their URLs"
  value       = { for k, v in aws_ecr_repository.main : k => v.repository_url }
}

# ---------------------------------------------------------------------------
# CloudFront
# ---------------------------------------------------------------------------

output "cloudfront_distribution_id" {
  description = "ID of the CloudFront distribution"
  value       = aws_cloudfront_distribution.web.id
}

output "cloudfront_domain_name" {
  description = "Domain name of the CloudFront distribution"
  value       = aws_cloudfront_distribution.web.domain_name
}

output "cloudfront_hosted_zone_id" {
  description = "Hosted zone ID of the CloudFront distribution (for Route53 alias)"
  value       = aws_cloudfront_distribution.web.hosted_zone_id
}

# ---------------------------------------------------------------------------
# WAF
# ---------------------------------------------------------------------------

output "waf_web_acl_arn" {
  description = "ARN of the WAF WebACL"
  value       = aws_wafv2_web_acl.cloudfront.arn
}

output "waf_web_acl_id" {
  description = "ID of the WAF WebACL"
  value       = aws_wafv2_web_acl.cloudfront.id
}

# ---------------------------------------------------------------------------
# Monitoring
# ---------------------------------------------------------------------------

output "prometheus_workspace_endpoint" {
  description = "Endpoint URL for the Managed Prometheus workspace"
  value       = aws_prometheus_workspace.main.prometheus_endpoint
}

output "prometheus_workspace_id" {
  description = "ID of the Managed Prometheus workspace"
  value       = aws_prometheus_workspace.main.id
}

output "prometheus_remote_write_role_arn" {
  description = "ARN of the IAM role for Prometheus remote write from EKS"
  value       = aws_iam_role.prometheus_remote_write.arn
}

output "grafana_workspace_endpoint" {
  description = "Endpoint URL for the Managed Grafana workspace"
  value       = var.enable_grafana ? aws_grafana_workspace.main[0].endpoint : null
}

output "grafana_workspace_id" {
  description = "ID of the Managed Grafana workspace"
  value       = var.enable_grafana ? aws_grafana_workspace.main[0].id : null
}

output "sns_alarms_topic_arn" {
  description = "ARN of the SNS topic for CloudWatch alarms"
  value       = aws_sns_topic.alarms.arn
}

# ---------------------------------------------------------------------------
# KMS
# ---------------------------------------------------------------------------

output "kms_key_arn" {
  description = "ARN of the shared KMS key"
  value       = aws_kms_key.main.arn
}

output "kms_key_id" {
  description = "ID of the shared KMS key"
  value       = aws_kms_key.main.key_id
}
