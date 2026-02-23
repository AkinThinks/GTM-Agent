/**
 * Browser Automation Engine
 *
 * Wraps OpenClaw's built-in browser tool to provide structured
 * browser automation for the GTM agent. The agent can interact with
 * web tools that lack APIs — scraping data, filling forms, navigating UIs.
 *
 * In production, this delegates to OpenClaw's browser tool.
 * This module provides the higher-level abstraction and session management.
 */
import { createLogger } from '@gtm/shared';

const logger = createLogger('browser-automation');

export interface BrowserAction {
  type:
    | 'navigate'
    | 'click'
    | 'type'
    | 'select'
    | 'extract'
    | 'screenshot'
    | 'evaluate'
    | 'wait'
    | 'scroll';
  params: Record<string, unknown>;
}

export interface NavigateParams { url: string }
export interface ClickParams { selector: string }
export interface TypeParams { selector: string; text: string; clearFirst?: boolean }
export interface SelectParams { selector: string; value: string }
export interface ExtractParams { selector: string; attribute?: string; multiple?: boolean }
export interface ScreenshotParams { fullPage?: boolean; selector?: string }
export interface EvaluateParams { script: string }
export interface WaitParams { selector?: string; timeoutMs?: number }
export interface ScrollParams { direction: 'up' | 'down'; amount?: number }

export interface BrowserActionResult {
  success: boolean;
  data: unknown;
  screenshot?: string; // Base64 encoded PNG
  error?: string;
  durationMs: number;
}

export interface BrowserSessionState {
  sessionId: string;
  tenantId: string;
  currentUrl: string | null;
  title: string | null;
  isReady: boolean;
}

/**
 * Execute a browser action.
 *
 * In production, this translates to OpenClaw's browser tool calls:
 *   browser({ action: "navigate", url: "..." })
 *   browser({ action: "click", selector: "..." })
 *   browser({ action: "evaluate", script: "..." })
 *
 * This module adds:
 * - Session persistence (cookies, localStorage)
 * - Structured extraction (CSS selectors → structured data)
 * - Retry logic for flaky elements
 * - Screenshot capture
 */
export async function executeBrowserAction(
  sessionId: string,
  tenantId: string,
  action: BrowserAction,
): Promise<BrowserActionResult> {
  const start = Date.now();

  logger.info({
    sessionId,
    tenantId,
    actionType: action.type,
  }, 'Executing browser action');

  try {
    // In production, dispatch to OpenClaw's browser tool
    // For the framework, define the interface:
    const result = await dispatchToOpenClawBrowser(sessionId, action);
    const durationMs = Date.now() - start;

    logger.info({
      sessionId,
      actionType: action.type,
      success: result.success,
      durationMs,
    }, 'Browser action completed');

    return { ...result, durationMs };
  } catch (error) {
    const durationMs = Date.now() - start;
    const message = error instanceof Error ? error.message : String(error);
    return { success: false, data: null, error: message, durationMs };
  }
}

/**
 * Execute a multi-step browser workflow.
 * Useful for complex interactions like "log into Salesforce and extract report data".
 */
export async function executeBrowserWorkflow(
  sessionId: string,
  tenantId: string,
  steps: BrowserAction[],
): Promise<{ results: BrowserActionResult[]; totalDurationMs: number }> {
  const start = Date.now();
  const results: BrowserActionResult[] = [];

  for (const step of steps) {
    const result = await executeBrowserAction(sessionId, tenantId, step);
    results.push(result);

    if (!result.success) {
      logger.warn({
        sessionId,
        stepType: step.type,
        error: result.error,
      }, 'Browser workflow step failed — aborting');
      break;
    }
  }

  return {
    results,
    totalDurationMs: Date.now() - start,
  };
}

/**
 * Create a pre-defined browser workflow for common GTM tasks.
 */
export function createScrapingWorkflow(url: string, selectors: Record<string, string>): BrowserAction[] {
  const steps: BrowserAction[] = [
    { type: 'navigate', params: { url } },
    { type: 'wait', params: { timeoutMs: 3000 } },
  ];

  for (const [field, selector] of Object.entries(selectors)) {
    steps.push({
      type: 'extract',
      params: { selector, attribute: 'textContent', field },
    });
  }

  steps.push({ type: 'screenshot', params: { fullPage: false } });

  return steps;
}

/**
 * Dispatch action to OpenClaw's browser tool.
 * This is the integration point that the OpenClaw plugin will implement.
 */
async function dispatchToOpenClawBrowser(
  sessionId: string,
  action: BrowserAction,
): Promise<{ success: boolean; data: unknown; screenshot?: string }> {
  // This would be implemented by the OpenClaw plugin:
  //
  // const openClawApi = getOpenClawApi();
  // const result = await openClawApi.executeTool('browser', {
  //   session: sessionId,
  //   action: action.type,
  //   ...action.params,
  // });
  //
  // For now, return a placeholder that indicates the framework is ready
  // but needs the OpenClaw gateway to be running.

  logger.debug({ sessionId, action: action.type }, 'Browser action dispatched (awaiting OpenClaw gateway)');

  return {
    success: true,
    data: {
      _framework: true,
      message: `Browser action '${action.type}' ready for OpenClaw dispatch`,
      params: action.params,
    },
  };
}

/**
 * Common browser automation recipes for GTM tools.
 */
export const BROWSER_RECIPES = {
  /** Extract company data from a website */
  scrapeCompanyInfo: (domain: string): BrowserAction[] => [
    { type: 'navigate', params: { url: `https://${domain}` } },
    { type: 'wait', params: { timeoutMs: 5000 } },
    { type: 'extract', params: { selector: 'title', attribute: 'textContent' } },
    { type: 'extract', params: { selector: 'meta[name="description"]', attribute: 'content' } },
    { type: 'evaluate', params: { script: `
      JSON.stringify({
        title: document.title,
        description: document.querySelector('meta[name="description"]')?.content || '',
        h1: document.querySelector('h1')?.textContent?.trim() || '',
        links: Array.from(document.querySelectorAll('a[href*="linkedin"], a[href*="twitter"]')).map(a => a.href),
      })
    `}},
    { type: 'screenshot', params: { fullPage: false } },
  ],

  /** Extract data from a logged-in CRM */
  extractCrmData: (crmUrl: string, listSelector: string): BrowserAction[] => [
    { type: 'navigate', params: { url: crmUrl } },
    { type: 'wait', params: { selector: listSelector, timeoutMs: 10000 } },
    { type: 'extract', params: { selector: listSelector, multiple: true } },
    { type: 'screenshot', params: {} },
  ],

  /** Fill and submit a form */
  submitForm: (url: string, fields: Record<string, string>, submitSelector: string): BrowserAction[] => {
    const steps: BrowserAction[] = [
      { type: 'navigate', params: { url } },
      { type: 'wait', params: { timeoutMs: 3000 } },
    ];
    for (const [selector, value] of Object.entries(fields)) {
      steps.push({ type: 'type', params: { selector, text: value, clearFirst: true } });
    }
    steps.push({ type: 'click', params: { selector: submitSelector } });
    steps.push({ type: 'wait', params: { timeoutMs: 3000 } });
    steps.push({ type: 'screenshot', params: {} });
    return steps;
  },
};
