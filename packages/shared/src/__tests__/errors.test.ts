import { describe, it, expect } from 'vitest';
import {
  AppError,
  ToolError,
  ToolNotFoundError,
  ToolExecutionError,
  AuthError,
  RateLimitError,
  ValidationError,
  TenantNotFoundError,
} from '../errors.js';

describe('Error Hierarchy', () => {
  it('AppError has correct properties', () => {
    const err = new AppError('test error', 'TEST', 400, true, { key: 'value' });
    expect(err.message).toBe('test error');
    expect(err.code).toBe('TEST');
    expect(err.statusCode).toBe(400);
    expect(err.isOperational).toBe(true);
    expect(err.context).toEqual({ key: 'value' });
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(AppError);
  });

  it('ToolError extends AppError', () => {
    const err = new ToolError('failed', 'hubspot', 'search');
    expect(err.toolId).toBe('hubspot');
    expect(err.action).toBe('search');
    expect(err.code).toBe('TOOL_ERROR');
    expect(err).toBeInstanceOf(AppError);
  });

  it('ToolNotFoundError has 404 status', () => {
    const err = new ToolNotFoundError('linkedin');
    expect(err.statusCode).toBe(404);
    expect(err.message).toContain('linkedin');
  });

  it('ToolExecutionError includes tool and action', () => {
    const err = new ToolExecutionError('hubspot', 'create_contact', 'API timeout');
    expect(err.toolId).toBe('hubspot');
    expect(err.action).toBe('create_contact');
    expect(err.message).toContain('API timeout');
  });

  it('AuthError defaults to 401', () => {
    const err = new AuthError();
    expect(err.statusCode).toBe(401);
  });

  it('RateLimitError includes retry info', () => {
    const err = new RateLimitError('apollo', 30_000);
    expect(err.statusCode).toBe(429);
    expect(err.retryAfterMs).toBe(30_000);
  });

  it('ValidationError contains field errors', () => {
    const err = new ValidationError([
      { path: 'email', message: 'Invalid email' },
    ]);
    expect(err.statusCode).toBe(400);
    expect(err.errors).toHaveLength(1);
  });

  it('TenantNotFoundError includes tenant ID', () => {
    const err = new TenantNotFoundError('abc-123');
    expect(err.message).toContain('abc-123');
    expect(err.statusCode).toBe(404);
  });
});
