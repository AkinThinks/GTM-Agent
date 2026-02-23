##############################################################################
# Sales Parrot Agent — ECR Repositories
##############################################################################

locals {
  ecr_repos = toset([
    "web",
    "openclaw",
    "temporal-worker",
    "agent-worker",
  ])
}

# ---------------------------------------------------------------------------
# ECR Repositories
# ---------------------------------------------------------------------------

resource "aws_ecr_repository" "main" {
  for_each = local.ecr_repos

  name                 = "${local.name_prefix}/${each.key}"
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }

  encryption_configuration {
    encryption_type = "KMS"
    kms_key         = aws_kms_key.main.arn
  }

  tags = {
    Name      = "${local.name_prefix}-${each.key}"
    Component = each.key
  }
}

# ---------------------------------------------------------------------------
# Lifecycle Policy — retain last 30 tagged images, expire untagged after 7 days
# ---------------------------------------------------------------------------

resource "aws_ecr_lifecycle_policy" "main" {
  for_each = local.ecr_repos

  repository = aws_ecr_repository.main[each.key].name

  policy = jsonencode({
    rules = [
      {
        rulePriority = 1
        description  = "Expire untagged images after 7 days"
        selection = {
          tagStatus   = "untagged"
          countType   = "sinceImagePushed"
          countUnit   = "days"
          countNumber = 7
        }
        action = {
          type = "expire"
        }
      },
      {
        rulePriority = 2
        description  = "Keep only last 30 tagged images"
        selection = {
          tagStatus     = "tagged"
          tagPrefixList = ["v", "sha-", "main-", "release-"]
          countType     = "imageCountMoreThan"
          countNumber   = 30
        }
        action = {
          type = "expire"
        }
      }
    ]
  })
}

# ---------------------------------------------------------------------------
# Repository Policy — allow EKS nodes to pull
# ---------------------------------------------------------------------------

resource "aws_ecr_repository_policy" "main" {
  for_each = local.ecr_repos

  repository = aws_ecr_repository.main[each.key].name

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "AllowEKSPull"
        Effect = "Allow"
        Principal = {
          AWS = [
            "arn:${local.partition}:iam::${local.account_id}:root",
          ]
        }
        Action = [
          "ecr:GetDownloadUrlForLayer",
          "ecr:BatchGetImage",
          "ecr:BatchCheckLayerAvailability",
        ]
      }
    ]
  })
}
