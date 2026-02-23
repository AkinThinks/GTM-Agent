import OpenAI from 'openai';
import { createLogger, estimateCostCents } from '@gtm/shared';
import { getConfig } from '../config.js';

const logger = createLogger('llm-client');

export interface LLMResponse {
  content: string;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostCents: number;
  model: string;
  stopReason: string | null;
}

export interface LLMMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LLMCallOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
  system?: string;
  tools?: ToolDefinition[];
  toolChoice?: 'auto' | 'none' | { type: 'function'; function: { name: string } };
}

let client: OpenAI | null = null;

function getClient(): OpenAI {
  if (!client) {
    const config = getConfig();
    client = new OpenAI({
      apiKey: config.LLM_API_KEY,
      baseURL: config.LLM_BASE_URL,
    });
  }
  return client;
}

export async function callLLM(
  messages: LLMMessage[],
  options: LLMCallOptions = {},
): Promise<LLMResponse> {
  const config = getConfig();
  const model = options.model ?? config.PLANNER_MODEL;
  const maxTokens = options.maxTokens ?? 4096;

  logger.debug({ model, messageCount: messages.length }, 'Calling LLM');

  const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [];

  if (options.system) {
    openaiMessages.push({ role: 'system', content: options.system });
  }

  for (const m of messages) {
    openaiMessages.push({ role: m.role, content: m.content });
  }

  const requestParams: OpenAI.ChatCompletionCreateParams = {
    model,
    max_tokens: maxTokens,
    temperature: options.temperature ?? 0.7,
    messages: openaiMessages,
  };

  if (options.tools && options.tools.length > 0) {
    requestParams.tools = options.tools.map((t) => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    }));
    if (options.toolChoice) {
      requestParams.tool_choice = options.toolChoice;
    }
  }

  const response = await getClient().chat.completions.create(requestParams);

  const choice = response.choices[0];
  const content = choice?.message?.content ?? '';

  const promptTokens = response.usage?.prompt_tokens ?? 0;
  const completionTokens = response.usage?.completion_tokens ?? 0;
  const totalTokens = promptTokens + completionTokens;
  const costCents = estimateCostCents(promptTokens, completionTokens, model);

  logger.info(
    { model, promptTokens, completionTokens, costCents, stopReason: choice?.finish_reason },
    'LLM response received',
  );

  return {
    content,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostCents: costCents,
    model,
    stopReason: choice?.finish_reason ?? null,
  };
}

export async function callLLMWithTools(
  messages: LLMMessage[],
  tools: ToolDefinition[],
  options: LLMCallOptions = {},
): Promise<OpenAI.ChatCompletion> {
  const config = getConfig();
  const model = options.model ?? config.PLANNER_MODEL;

  const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [];

  if (options.system) {
    openaiMessages.push({ role: 'system', content: options.system });
  }

  for (const m of messages) {
    openaiMessages.push({ role: m.role, content: m.content });
  }

  const requestParams: OpenAI.ChatCompletionCreateParams = {
    model,
    max_tokens: options.maxTokens ?? 4096,
    temperature: options.temperature ?? 0.7,
    messages: openaiMessages,
    tools: tools.map((t) => ({
      type: 'function' as const,
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      },
    })),
  };

  if (options.toolChoice) {
    requestParams.tool_choice = options.toolChoice;
  }

  return getClient().chat.completions.create(requestParams);
}

/**
 * Stream LLM responses via Server-Sent Events.
 * Returns an async iterable of content deltas.
 */
export async function* callLLMStreaming(
  messages: LLMMessage[],
  options: LLMCallOptions = {},
): AsyncGenerator<{ type: 'delta' | 'done'; content: string; tokens?: { prompt: number; completion: number } }> {
  const config = getConfig();
  const model = options.model ?? config.PLANNER_MODEL;

  const openaiMessages: OpenAI.ChatCompletionMessageParam[] = [];

  if (options.system) {
    openaiMessages.push({ role: 'system', content: options.system });
  }

  for (const m of messages) {
    openaiMessages.push({ role: m.role, content: m.content });
  }

  const stream = await getClient().chat.completions.create({
    model,
    max_tokens: options.maxTokens ?? 4096,
    temperature: options.temperature ?? 0.7,
    messages: openaiMessages,
    stream: true,
    stream_options: { include_usage: true },
  });

  let fullContent = '';

  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) {
      fullContent += delta;
      yield { type: 'delta', content: delta };
    }

    if (chunk.usage) {
      yield {
        type: 'done',
        content: fullContent,
        tokens: {
          prompt: chunk.usage.prompt_tokens,
          completion: chunk.usage.completion_tokens,
        },
      };
    }
  }
}

export function resetClient(): void {
  client = null;
}
