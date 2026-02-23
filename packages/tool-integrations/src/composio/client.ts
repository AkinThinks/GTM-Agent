import { createLogger } from '@gtm/shared';

const logger = createLogger('composio-client');

export interface ComposioConfig {
  apiKey: string;
}

export interface ComposioAction {
  appName: string;
  actionName: string;
  params: Record<string, unknown>;
  entityId: string;
}

export interface ComposioActionResult {
  success: boolean;
  data: unknown;
  error?: string;
}

export class ComposioClient {
  private apiKey: string;
  private baseUrl = 'https://backend.composio.dev/api/v2';

  constructor(config: ComposioConfig) {
    this.apiKey = config.apiKey;
  }

  async executeAction(action: ComposioAction): Promise<ComposioActionResult> {
    try {
      const response = await fetch(`${this.baseUrl}/actions/${action.actionName}/execute`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
        },
        body: JSON.stringify({
          appName: action.appName,
          input: action.params,
          entityId: action.entityId,
        }),
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new Error(`Composio API error ${response.status}: ${errorBody}`);
      }

      const data = await response.json();
      return { success: true, data };
    } catch (error) {
      logger.error({ error, action: action.actionName }, 'Composio action failed');
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  async getAvailableActions(appName: string): Promise<Array<{ name: string; description: string; parameters: unknown }>> {
    try {
      const response = await fetch(`${this.baseUrl}/actions?appNames=${appName}`, {
        headers: { 'x-api-key': this.apiKey },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch actions for ${appName}`);
      }

      const data = await response.json() as { items: Array<{ name: string; description: string; parameters: unknown }> };
      return data.items;
    } catch (error) {
      logger.error({ error, appName }, 'Failed to get Composio actions');
      return [];
    }
  }

  async getConnectedAccounts(entityId: string): Promise<Array<{ appName: string; status: string }>> {
    try {
      const response = await fetch(`${this.baseUrl}/connectedAccounts?user_uuid=${entityId}`, {
        headers: { 'x-api-key': this.apiKey },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch connected accounts');
      }

      const data = await response.json() as { items: Array<{ appName: string; status: string }> };
      return data.items;
    } catch (error) {
      logger.error({ error }, 'Failed to get connected accounts');
      return [];
    }
  }
}
