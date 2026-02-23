##############################################################################
# Sales Parrot Agent — ElastiCache for Valkey (Serverless)
##############################################################################

# ---------------------------------------------------------------------------
# Security Group
# ---------------------------------------------------------------------------

resource "aws_security_group" "valkey" {
  name_prefix = "${local.name_prefix}-valkey-"
  description = "Security group for ElastiCache Valkey serverless"
  vpc_id      = aws_vpc.main.id

  ingress {
    description     = "Valkey/Redis from EKS nodes"
    from_port       = 6379
    to_port         = 6379
    protocol        = "tcp"
    security_groups = [module.eks.cluster_security_group_id, module.eks.node_security_group_id]
  }

  ingress {
    description     = "Valkey/Redis TLS from EKS nodes"
    from_port       = 6380
    to_port         = 6380
    protocol        = "tcp"
    security_groups = [module.eks.cluster_security_group_id, module.eks.node_security_group_id]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = {
    Name = "${local.name_prefix}-valkey-sg"
  }

  lifecycle {
    create_before_destroy = true
  }
}

# ---------------------------------------------------------------------------
# ElastiCache Serverless (Valkey)
# ---------------------------------------------------------------------------

resource "aws_elasticache_serverless_cache" "main" {
  engine = "valkey"
  name   = "${local.name_prefix}-valkey"

  cache_usage_limits {
    data_storage {
      maximum = var.valkey_max_memory_gb
      unit    = "GB"
    }
    ecpu_per_second {
      maximum = var.valkey_max_ecpu_per_second
    }
  }

  daily_snapshot_time      = "04:00"
  snapshot_retention_limit = 7

  kms_key_id             = aws_kms_key.main.arn
  security_group_ids     = [aws_security_group.valkey.id]
  subnet_ids             = aws_subnet.private[*].id

  major_engine_version = "7"

  tags = {
    Name = "${local.name_prefix}-valkey"
  }
}
