import { createLogger, ToolExecutionError, ToolNotFoundError } from '@gtm/shared';
import type { ToolMode } from '@gtm/shared';
import type { ToolAction, ToolResult, ToolProvider, ToolRouteDecision } from './types.js';
import type { ToolRegistry } from './registry.js';

const logger = createLogger('tool-router');

const MODE_PRIORITY: ToolMode[] = ['api', 'built-in', 'browser'];

export class ToolRouter {
  constructor(private registry: ToolRegistry) {}

  resolveRoute(action: ToolAction): ToolRouteDecision {
    const provider = this.registry.get(action.toolId);

    const capability = provider.getCapabilities().find((c) => c.id === action.capabilityId);
    if (!capability) {
      throw new ToolNotFoundError(`${action.toolId}.${action.capabilityId}`);
    }

    let selectedMode: ToolMode;

    if (action.preferredMode && provider.supportedModes.includes(action.preferredMode)) {
      selectedMode = action.preferredMode;
    } else {
      const availableMode = MODE_PRIORITY.find((m) => provider.supportedModes.includes(m));
      if (!availableMode) {
        throw new ToolExecutionError(
          action.toolId,
          action.capabilityId,
          'No supported execution mode available',
        );
      }
      selectedMode = availableMode;
    }

    return {
      toolId: action.toolId,
      capabilityId: action.capabilityId,
      mode: selectedMode,
      provider,
    };
  }

  async route(action: ToolAction): Promise<ToolResult> {
    const startTime = Date.now();
    const decision = this.resolveRoute(action);

    logger.info(
      { toolId: action.toolId, capability: action.capabilityId, mode: decision.mode },
      'Routing tool action',
    );

    try {
      const result = await decision.provider.execute(action);
      logger.info(
        {
          toolId: action.toolId,
          capability: action.capabilityId,
          mode: decision.mode,
          durationMs: result.durationMs,
          success: result.success,
        },
        'Tool action completed',
      );
      return result;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      logger.error(
        { toolId: action.toolId, capability: action.capabilityId, error },
        'Tool action failed',
      );

      if (action.preferredMode && decision.provider.supportedModes.length > 1) {
        const fallbackMode = MODE_PRIORITY.find(
          (m) => m !== action.preferredMode && decision.provider.supportedModes.includes(m),
        );
        if (fallbackMode) {
          logger.info(
            { toolId: action.toolId, fallbackMode },
            'Attempting fallback mode',
          );
          return decision.provider.execute({ ...action, preferredMode: fallbackMode });
        }
      }

      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
        mode: decision.mode,
        durationMs,
      };
    }
  }
}
