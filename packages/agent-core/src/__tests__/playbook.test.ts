import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveVariables, evaluateCondition } from '../playbook/variables.js';
import { executePlaybook } from '../playbook/engine.js';
import { setToolRouter } from '../graph/nodes/executor.js';
import type { PlaybookDefinition } from '../playbook/types.js';
import type { ToolAction, ToolResult } from '@gtm/tool-integrations';

function createMockRouter(handler: (action: ToolAction) => Promise<ToolResult>) {
  return { route: handler, resolveRoute: () => ({}) } as any;
}

describe('Playbook Variables', () => {
  it('resolves string templates', () => {
    const result = resolveVariables('Hello {{name}}, your email is {{email}}', {
      name: 'Alice',
      email: 'alice@acme.com',
    });
    expect(result).toBe('Hello Alice, your email is alice@acme.com');
  });

  it('resolves nested paths', () => {
    const result = resolveVariables('Company: {{step_1.result.company}}', {
      step_1: { result: { company: 'Acme Corp' } },
    });
    expect(result).toBe('Company: Acme Corp');
  });

  it('resolves objects recursively', () => {
    const result = resolveVariables(
      { to: '{{email}}', subject: 'Hi {{name}}' },
      { email: 'bob@test.com', name: 'Bob' },
    );
    expect(result).toEqual({ to: 'bob@test.com', subject: 'Hi Bob' });
  });

  it('leaves unresolved variables unchanged', () => {
    const result = resolveVariables('Hello {{unknown}}', {});
    expect(result).toBe('Hello {{unknown}}');
  });

  it('resolves arrays', () => {
    const result = resolveVariables(['{{a}}', '{{b}}'], { a: '1', b: '2' });
    expect(result).toEqual(['1', '2']);
  });
});

describe('Condition Evaluation', () => {
  it('evaluates > comparison', () => {
    expect(evaluateCondition('{{count}} > 0', { count: 5 })).toBe(true);
    expect(evaluateCondition('{{count}} > 10', { count: 5 })).toBe(false);
  });

  it('evaluates == comparison', () => {
    expect(evaluateCondition('{{status}} == completed', { status: 'completed' })).toBe(true);
    expect(evaluateCondition('{{status}} == failed', { status: 'completed' })).toBe(false);
  });

  it('evaluates != comparison', () => {
    expect(evaluateCondition('{{val}} != 0', { val: 1 })).toBe(true);
  });

  it('handles boolean-like values', () => {
    expect(evaluateCondition('true', {})).toBe(true);
    expect(evaluateCondition('false', {})).toBe(false);
  });
});

describe('Playbook Engine', () => {
  beforeEach(() => {
    setToolRouter(createMockRouter(async (action) => ({
      success: true,
      data: { mocked: true, action: action.capabilityId },
      durationMs: 10,
    })));
  });

  it('executes a simple playbook', async () => {
    const playbook: PlaybookDefinition = {
      id: 'pb-1',
      name: 'Test Playbook',
      description: 'A test playbook',
      category: 'test',
      requiredIntegrations: [],
      variables: [],
      steps: [
        {
          id: 'step_1',
          type: 'search_contacts',
          name: 'Search',
          config: { query: { email: 'test@example.com' } },
          onFailure: 'stop',
        },
        {
          id: 'step_2',
          type: 'send_email',
          name: 'Send Email',
          config: { to: 'test@example.com', subject: 'Hello', body: 'Hi there' },
          onFailure: 'stop',
        },
      ],
    };

    const result = await executePlaybook('tenant-1', playbook, {});

    expect(result.status).toBe('completed');
    expect(result.stepResults).toHaveLength(2);
    expect(result.stepResults[0].status).toBe('completed');
    expect(result.stepResults[1].status).toBe('completed');
  });

  it('skips steps with false conditions', async () => {
    const playbook: PlaybookDefinition = {
      id: 'pb-2',
      name: 'Conditional Playbook',
      description: 'Tests conditions',
      category: 'test',
      requiredIntegrations: [],
      variables: [],
      steps: [
        {
          id: 'step_1',
          type: 'search_contacts',
          name: 'Search',
          config: { query: {} },
          onFailure: 'stop',
        },
        {
          id: 'step_2',
          type: 'send_email',
          name: 'Conditional Email',
          config: { to: 'x@y.com', subject: 'test', body: 'test' },
          condition: '0 > 1',
          onFailure: 'stop',
        },
      ],
    };

    const result = await executePlaybook('tenant-1', playbook, {});

    expect(result.status).toBe('completed');
    expect(result.stepResults[1].status).toBe('skipped');
  });

  it('stops on failure when onFailure is stop', async () => {
    setToolRouter(createMockRouter(async () => {
      throw new Error('Tool failed');
    }));

    const playbook: PlaybookDefinition = {
      id: 'pb-3',
      name: 'Failing Playbook',
      description: 'Tests failure',
      category: 'test',
      requiredIntegrations: [],
      variables: [],
      steps: [
        {
          id: 'step_1',
          type: 'search_contacts',
          name: 'Fail',
          config: {},
          onFailure: 'stop',
        },
        {
          id: 'step_2',
          type: 'send_email',
          name: 'Never reached',
          config: {},
          onFailure: 'stop',
        },
      ],
    };

    const result = await executePlaybook('tenant-1', playbook, {});

    expect(result.status).toBe('failed');
    expect(result.stepResults).toHaveLength(1);
  });

  it('uses variable substitution from step results', async () => {
    let capturedInput: Record<string, unknown> | undefined;
    setToolRouter(createMockRouter(async (action) => {
      if (action.capabilityId === 'send_email') {
        capturedInput = action.input;
      }
      return { success: true, data: { email: 'found@acme.com' }, durationMs: 10 };
    }));

    const playbook: PlaybookDefinition = {
      id: 'pb-4',
      name: 'Variable Playbook',
      description: 'Tests variables',
      category: 'test',
      requiredIntegrations: [],
      variables: [],
      steps: [
        {
          id: 'step_1',
          type: 'search_contacts',
          name: 'Search',
          config: { query: {} },
          onFailure: 'stop',
        },
        {
          id: 'step_2',
          type: 'send_email',
          name: 'Email',
          config: {
            to: '{{step_1.result.data.email}}',
            subject: 'Hello',
            body: 'Hi there',
          },
          onFailure: 'stop',
        },
      ],
    };

    await executePlaybook('tenant-1', playbook, {});

    expect(capturedInput?.to).toBe('found@acme.com');
  });
});
