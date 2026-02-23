import { createLogger, ToolNotFoundError } from '@gtm/shared';
import type { ToolCategory } from '@gtm/shared';
import type { ToolProvider, ToolCapability } from './types.js';

const logger = createLogger('tool-registry');

export class ToolRegistry {
  private providers = new Map<string, ToolProvider>();

  register(provider: ToolProvider): void {
    if (this.providers.has(provider.id)) {
      logger.warn({ toolId: provider.id }, 'Overwriting existing provider');
    }
    this.providers.set(provider.id, provider);
    logger.info({ toolId: provider.id, name: provider.name }, 'Registered tool provider');
  }

  get(toolId: string): ToolProvider {
    const provider = this.providers.get(toolId);
    if (!provider) {
      throw new ToolNotFoundError(toolId);
    }
    return provider;
  }

  has(toolId: string): boolean {
    return this.providers.has(toolId);
  }

  getByCategory(category: ToolCategory): ToolProvider[] {
    return Array.from(this.providers.values()).filter((p) => p.category === category);
  }

  getAll(): ToolProvider[] {
    return Array.from(this.providers.values());
  }

  getAllCapabilities(): Array<{ toolId: string; capability: ToolCapability }> {
    const capabilities: Array<{ toolId: string; capability: ToolCapability }> = [];
    for (const provider of this.providers.values()) {
      for (const cap of provider.getCapabilities()) {
        capabilities.push({ toolId: provider.id, capability: cap });
      }
    }
    return capabilities;
  }

  getCapabilitiesForTenant(connectedToolIds: string[]): Array<{ toolId: string; capability: ToolCapability }> {
    return this.getAllCapabilities().filter(({ toolId }) => connectedToolIds.includes(toolId));
  }

  unregister(toolId: string): boolean {
    return this.providers.delete(toolId);
  }
}

export const globalRegistry = new ToolRegistry();
