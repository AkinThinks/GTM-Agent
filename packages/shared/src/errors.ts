export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly context?: Record<string, unknown>;

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    isOperational: boolean = true,
    context?: Record<string, unknown>,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.context = context;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ToolError extends AppError {
  public readonly toolId: string;
  public readonly action: string;

  constructor(
    message: string,
    toolId: string,
    action: string,
    context?: Record<string, unknown>,
  ) {
    super(message, 'TOOL_ERROR', 500, true, context);
    this.toolId = toolId;
    this.action = action;
  }
}

export class ToolNotFoundError extends AppError {
  constructor(toolId: string) {
    super(`Tool not found: ${toolId}`, 'TOOL_NOT_FOUND', 404);
  }
}

export class ToolExecutionError extends ToolError {
  constructor(
    toolId: string,
    action: string,
    cause: string,
    context?: Record<string, unknown>,
  ) {
    super(`Tool execution failed: ${toolId}.${action} — ${cause}`, toolId, action, context);
  }
}

export class AuthError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 'AUTH_ERROR', 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 'FORBIDDEN', 403);
  }
}

export class RateLimitError extends AppError {
  public readonly retryAfterMs: number;

  constructor(toolId: string, retryAfterMs: number = 60_000) {
    super(`Rate limit exceeded for ${toolId}`, 'RATE_LIMIT', 429);
    this.retryAfterMs = retryAfterMs;
  }
}

export class ValidationError extends AppError {
  public readonly errors: Array<{ path: string; message: string }>;

  constructor(errors: Array<{ path: string; message: string }>) {
    super('Validation failed', 'VALIDATION_ERROR', 400);
    this.errors = errors;
  }
}

export class TenantNotFoundError extends AppError {
  constructor(tenantId: string) {
    super(`Tenant not found: ${tenantId}`, 'TENANT_NOT_FOUND', 404);
  }
}

export class IntegrationError extends AppError {
  public readonly providerId: string;

  constructor(providerId: string, message: string) {
    super(message, 'INTEGRATION_ERROR', 502);
    this.providerId = providerId;
  }
}

export class AgentError extends AppError {
  public readonly runId: string;

  constructor(runId: string, message: string, context?: Record<string, unknown>) {
    super(message, 'AGENT_ERROR', 500, true, context);
    this.runId = runId;
  }
}

export class ApprovalTimeoutError extends AppError {
  constructor(runId: string, stepId: string) {
    super(
      `Approval timeout for run ${runId}, step ${stepId}`,
      'APPROVAL_TIMEOUT',
      408,
    );
  }
}
