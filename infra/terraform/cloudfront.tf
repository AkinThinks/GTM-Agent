##############################################################################
# Sales Parrot Agent — CloudFront Distribution
##############################################################################

# ---------------------------------------------------------------------------
# Origin Access Control for S3
# ---------------------------------------------------------------------------

resource "aws_cloudfront_origin_access_control" "s3" {
  name                              = "${local.name_prefix}-s3-oac"
  description                       = "OAC for tenant S3 bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# ---------------------------------------------------------------------------
# CloudFront Distribution
# ---------------------------------------------------------------------------

resource "aws_cloudfront_distribution" "web" {
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "Sales Parrot Agent — ${var.environment}"
  default_root_object = "index.html"
  http_version        = "http2and3"
  price_class         = "PriceClass_100" # US + EU
  web_acl_id          = aws_wafv2_web_acl.cloudfront.arn

  aliases = var.acm_certificate_arn != "" ? ["app.${var.domain}"] : []

  # ---------------------------------------------------------------------------
  # Origins
  # ---------------------------------------------------------------------------

  # ALB origin (web app backend / SSR)
  origin {
    domain_name = "alb.${var.domain}" # Replaced at deploy time or via data source
    origin_id   = "alb-origin"

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
      origin_read_timeout    = 60
    }

    custom_header {
      name  = "X-Custom-Header"
      value = "cloudfront-secret-${local.name_prefix}"
    }
  }

  # S3 origin (static assets)
  origin {
    domain_name              = aws_s3_bucket.tenant_storage.bucket_regional_domain_name
    origin_id                = "s3-tenant-storage"
    origin_access_control_id = aws_cloudfront_origin_access_control.s3.id
  }

  # ---------------------------------------------------------------------------
  # Default Behavior — ALB
  # ---------------------------------------------------------------------------

  default_cache_behavior {
    target_origin_id       = "alb-origin"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["DELETE", "GET", "HEAD", "OPTIONS", "PATCH", "POST", "PUT"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    cache_policy_id          = aws_cloudfront_cache_policy.api.id
    origin_request_policy_id = aws_cloudfront_origin_request_policy.api.id

    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # ---------------------------------------------------------------------------
  # Static Assets Behavior — S3
  # ---------------------------------------------------------------------------

  ordered_cache_behavior {
    path_pattern           = "/static/*"
    target_origin_id       = "s3-tenant-storage"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    cache_policy_id            = aws_cloudfront_cache_policy.static.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  ordered_cache_behavior {
    path_pattern           = "/assets/*"
    target_origin_id       = "s3-tenant-storage"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD", "OPTIONS"]
    cached_methods         = ["GET", "HEAD"]
    compress               = true

    cache_policy_id            = aws_cloudfront_cache_policy.static.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.security.id
  }

  # ---------------------------------------------------------------------------
  # Custom Error Responses (SPA fallback)
  # ---------------------------------------------------------------------------

  custom_error_response {
    error_code            = 403
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 10
  }

  custom_error_response {
    error_code            = 404
    response_code         = 200
    response_page_path    = "/index.html"
    error_caching_min_ttl = 10
  }

  # ---------------------------------------------------------------------------
  # TLS
  # ---------------------------------------------------------------------------

  viewer_certificate {
    acm_certificate_arn            = var.acm_certificate_arn != "" ? var.acm_certificate_arn : null
    cloudfront_default_certificate = var.acm_certificate_arn == ""
    minimum_protocol_version       = "TLSv1.2_2021"
    ssl_support_method             = var.acm_certificate_arn != "" ? "sni-only" : null
  }

  # ---------------------------------------------------------------------------
  # Restrictions
  # ---------------------------------------------------------------------------

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  # ---------------------------------------------------------------------------
  # Logging
  # ---------------------------------------------------------------------------

  logging_config {
    bucket          = aws_s3_bucket.access_logs.bucket_regional_domain_name
    prefix          = "cloudfront/"
    include_cookies = false
  }

  tags = {
    Name = "${local.name_prefix}-cloudfront"
  }
}

# ---------------------------------------------------------------------------
# Cache Policies
# ---------------------------------------------------------------------------

resource "aws_cloudfront_cache_policy" "api" {
  name        = "${local.name_prefix}-api-cache-policy"
  comment     = "Cache policy for API / SSR requests"
  default_ttl = 0
  max_ttl     = 0
  min_ttl     = 0

  parameters_in_cache_key_and_forwarded_to_origin {
    cookies_config {
      cookie_behavior = "all"
    }
    headers_config {
      header_behavior = "whitelist"
      headers {
        items = ["Authorization", "Host", "Accept", "Accept-Language"]
      }
    }
    query_strings_config {
      query_string_behavior = "all"
    }
    enable_accept_encoding_brotli = true
    enable_accept_encoding_gzip   = true
  }
}

resource "aws_cloudfront_cache_policy" "static" {
  name        = "${local.name_prefix}-static-cache-policy"
  comment     = "Cache policy for static assets"
  default_ttl = 86400     # 1 day
  max_ttl     = 31536000  # 1 year
  min_ttl     = 3600      # 1 hour

  parameters_in_cache_key_and_forwarded_to_origin {
    cookies_config {
      cookie_behavior = "none"
    }
    headers_config {
      header_behavior = "none"
    }
    query_strings_config {
      query_string_behavior = "none"
    }
    enable_accept_encoding_brotli = true
    enable_accept_encoding_gzip   = true
  }
}

# ---------------------------------------------------------------------------
# Origin Request Policies
# ---------------------------------------------------------------------------

resource "aws_cloudfront_origin_request_policy" "api" {
  name    = "${local.name_prefix}-api-origin-request-policy"
  comment = "Forward all relevant headers to the ALB origin"

  cookies_config {
    cookie_behavior = "all"
  }

  headers_config {
    header_behavior = "allViewer"
  }

  query_strings_config {
    query_string_behavior = "all"
  }
}

# ---------------------------------------------------------------------------
# Response Headers Policy (Security)
# ---------------------------------------------------------------------------

resource "aws_cloudfront_response_headers_policy" "security" {
  name    = "${local.name_prefix}-security-headers"
  comment = "Security headers for Sales Parrot Agent"

  security_headers_config {
    content_type_options {
      override = true
    }
    frame_options {
      frame_option = "DENY"
      override     = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
    strict_transport_security {
      access_control_max_age_sec = 63072000 # 2 years
      include_subdomains         = true
      preload                    = true
      override                   = true
    }
    xss_protection {
      mode_block = true
      protection = true
      override   = true
    }
    content_security_policy {
      content_security_policy = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https://*.${var.domain} wss://*.${var.domain};"
      override                = true
    }
  }
}
