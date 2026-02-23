##############################################################################
# Sales Parrot Agent — Input Variables
##############################################################################

# ---------------------------------------------------------------------------
# General
# ---------------------------------------------------------------------------

variable "project" {
  description = "Project name used as a prefix for all resources."
  type        = string
  default     = "sales-parrot"
}

variable "environment" {
  description = "Deployment environment (e.g. dev, staging, production)."
  type        = string
  default     = "production"

  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "environment must be one of: dev, staging, production."
  }
}

variable "aws_region" {
  description = "AWS region to deploy into."
  type        = string
  default     = "us-east-1"
}

variable "domain" {
  description = "Root domain name for the application (e.g. salesparrot.io)."
  type        = string
}

variable "acm_certificate_arn" {
  description = "ARN of the ACM certificate for CloudFront / ALB (must be in us-east-1 for CloudFront)."
  type        = string
  default     = ""
}

# ---------------------------------------------------------------------------
# Networking
# ---------------------------------------------------------------------------

variable "vpc_cidr" {
  description = "CIDR block for the VPC."
  type        = string
  default     = "10.0.0.0/16"
}

variable "single_nat_gateway" {
  description = "Use a single NAT gateway instead of one per AZ (cost saving for non-prod)."
  type        = bool
  default     = false
}

# ---------------------------------------------------------------------------
# EKS
# ---------------------------------------------------------------------------

variable "eks_cluster_version" {
  description = "Kubernetes version for the EKS cluster."
  type        = string
  default     = "1.31"
}

variable "eks_node_instance_types" {
  description = "Allowed EC2 instance types for Karpenter-managed nodes."
  type        = list(string)
  default     = ["m7i.large", "m7i.xlarge", "m6i.large", "m6i.xlarge", "c7i.large", "c7i.xlarge"]
}

variable "eks_node_spot_instance_types" {
  description = "Allowed Spot EC2 instance types for Karpenter-managed nodes."
  type        = list(string)
  default = [
    "m7i.large", "m7i.xlarge",
    "m6i.large", "m6i.xlarge",
    "c7i.large", "c7i.xlarge",
    "m5.large", "m5.xlarge",
    "c6i.large", "c6i.xlarge",
  ]
}

variable "eks_min_nodes" {
  description = "Minimum number of nodes in the default Karpenter NodePool."
  type        = number
  default     = 2
}

variable "eks_max_nodes" {
  description = "Maximum number of nodes in the default Karpenter NodePool."
  type        = number
  default     = 20
}

# ---------------------------------------------------------------------------
# Aurora (PostgreSQL)
# ---------------------------------------------------------------------------

variable "aurora_min_acu" {
  description = "Minimum Aurora Serverless v2 capacity (ACUs). 0.5 ACU = 1 GB RAM."
  type        = number
  default     = 0.5
}

variable "aurora_max_acu" {
  description = "Maximum Aurora Serverless v2 capacity (ACUs)."
  type        = number
  default     = 16
}

variable "aurora_engine_version" {
  description = "PostgreSQL engine version for Aurora Serverless v2."
  type        = string
  default     = "16.4"
}

variable "aurora_deletion_protection" {
  description = "Enable deletion protection on the Aurora cluster."
  type        = bool
  default     = true
}

variable "aurora_backup_retention_days" {
  description = "Number of days to retain automatic backups."
  type        = number
  default     = 14
}

variable "db_master_username" {
  description = "Master username for the Aurora cluster."
  type        = string
  default     = "sales_parrot_admin"
  sensitive   = true
}

# ---------------------------------------------------------------------------
# ElastiCache (Valkey)
# ---------------------------------------------------------------------------

variable "valkey_max_memory_gb" {
  description = "Maximum data storage for Valkey Serverless (GiB)."
  type        = number
  default     = 5
}

variable "valkey_max_ecpu_per_second" {
  description = "Maximum ECPU per second for Valkey Serverless."
  type        = number
  default     = 15000
}

# ---------------------------------------------------------------------------
# S3
# ---------------------------------------------------------------------------

variable "s3_expiration_days" {
  description = "Days after which objects in the tenant bucket transition to IA."
  type        = number
  default     = 90
}

variable "s3_glacier_transition_days" {
  description = "Days after which objects transition to Glacier."
  type        = number
  default     = 365
}

variable "s3_noncurrent_expiration_days" {
  description = "Days after which noncurrent object versions are deleted."
  type        = number
  default     = 30
}

# ---------------------------------------------------------------------------
# Monitoring
# ---------------------------------------------------------------------------

variable "log_retention_days" {
  description = "CloudWatch log retention in days."
  type        = number
  default     = 90
}

variable "enable_grafana" {
  description = "Whether to create an Amazon Managed Grafana workspace."
  type        = bool
  default     = true
}

# ---------------------------------------------------------------------------
# WAF
# ---------------------------------------------------------------------------

variable "waf_rate_limit" {
  description = "Maximum requests per 5-minute window per IP for WAF rate limiting."
  type        = number
  default     = 2000
}
