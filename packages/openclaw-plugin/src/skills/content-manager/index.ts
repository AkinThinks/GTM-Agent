import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('content-manager');

/**
 * Register content management tools with OpenClaw.
 * Provides gtm_save_content, gtm_save_research, and gtm_save_file for
 * the agent to persist content, research reports, and file references.
 */
export function registerContentManagerTools(api: OpenClawPluginApi, tenantId: string): void {
  // ── gtm_save_content ────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_save_content',
    description:
      'Save a content piece such as a blog post, email draft, social media post, landing page copy, or any other marketing/sales content.',
    parameters: {
      type: 'object',
      properties: {
        content_type: {
          type: 'string',
          description: 'Type of content (e.g., "blog_post", "email_draft", "social_post", "landing_page", "case_study")',
        },
        title: {
          type: 'string',
          description: 'Title of the content piece',
        },
        body: {
          type: 'string',
          description: 'The full content body (supports markdown)',
        },
        platform: {
          type: 'string',
          description: 'Target platform (e.g., "linkedin", "twitter", "blog", "email")',
        },
        status: {
          type: 'string',
          enum: ['draft', 'review', 'approved', 'published', 'archived'],
          description: 'Content status (default: "draft")',
        },
        created_with_tool: {
          type: 'string',
          description: 'Name of the tool used to create this content',
        },
        related_task_id: {
          type: 'string',
          description: 'UUID of the related task, if any',
        },
      },
      required: ['content_type', 'title', 'body'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const contentType = params['content_type'] as string;
      const title = params['title'] as string;
      const body = params['body'] as string;
      const platform = (params['platform'] as string) ?? null;
      const status = (params['status'] as string) ?? 'draft';
      const createdWithTool = (params['created_with_tool'] as string) ?? null;
      const relatedTaskId = (params['related_task_id'] as string) ?? null;

      try {
        const db = getDb();

        const [content] = await db
          .insert(dbSchema.contentPieces)
          .values({
            tenantId,
            contentType,
            title,
            body,
            platform,
            status,
            createdWithTool,
            relatedTaskId,
          })
          .returning();

        logger.info({ tenantId, contentId: content.id, contentType, title }, 'Content saved');

        const response = JSON.stringify({ contentId: content.id });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, contentType, title, error }, 'Failed to save content');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to save content: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  // ── gtm_save_research ───────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_save_research',
    description:
      'Save a research report such as a competitor analysis, market research, prospect research, or industry report.',
    parameters: {
      type: 'object',
      properties: {
        report_type: {
          type: 'string',
          description: 'Type of report (e.g., "competitor_analysis", "market_research", "prospect_research", "industry_report")',
        },
        title: {
          type: 'string',
          description: 'Title of the research report',
        },
        summary: {
          type: 'string',
          description: 'Executive summary of the research findings',
        },
        full_report: {
          type: 'object',
          description: 'Full structured report data (JSON object with sections, findings, etc.)',
        },
        sources: {
          type: 'array',
          items: { type: 'object' },
          description: 'Array of source references (e.g., [{url, title, accessed_at}])',
        },
        related_task_id: {
          type: 'string',
          description: 'UUID of the related task, if any',
        },
        related_contact_id: {
          type: 'string',
          description: 'UUID of the related contact, if any',
        },
      },
      required: ['report_type', 'title', 'summary'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const reportType = params['report_type'] as string;
      const title = params['title'] as string;
      const summary = params['summary'] as string;
      const fullReport = (params['full_report'] as Record<string, unknown>) ?? null;
      const sources = (params['sources'] as unknown[]) ?? null;
      const relatedTaskId = (params['related_task_id'] as string) ?? null;
      const relatedContactId = (params['related_contact_id'] as string) ?? null;

      try {
        const db = getDb();

        const [report] = await db
          .insert(dbSchema.researchReports)
          .values({
            tenantId,
            reportType,
            title,
            summary,
            fullReport,
            sources,
            relatedTaskId,
            relatedContactId,
          })
          .returning();

        logger.info({ tenantId, reportId: report.id, reportType, title }, 'Research report saved');

        const response = JSON.stringify({ reportId: report.id });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, reportType, title, error }, 'Failed to save research report');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to save research: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  // ── gtm_save_file ──────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_save_file',
    description:
      'Save a file reference (e.g., a generated PDF, CSV export, screenshot, or any other artifact) to the file registry.',
    parameters: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'File name (e.g., "competitor-analysis.pdf", "leads-export.csv")',
        },
        file_type: {
          type: 'string',
          description: 'File type/extension (e.g., "pdf", "csv", "png", "xlsx")',
        },
        storage_path: {
          type: 'string',
          description: 'Storage path or URL where the file is stored',
        },
        file_size_bytes: {
          type: 'number',
          description: 'File size in bytes (default: 0)',
        },
        created_by: {
          type: 'string',
          description: 'Who created the file (default: "agent")',
        },
        related_task_id: {
          type: 'string',
          description: 'UUID of the related task, if any',
        },
      },
      required: ['name', 'file_type', 'storage_path'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const name = params['name'] as string;
      const fileType = params['file_type'] as string;
      const storagePath = params['storage_path'] as string;
      const fileSizeBytes = (params['file_size_bytes'] as number) ?? 0;
      const createdBy = (params['created_by'] as string) ?? 'agent';
      const relatedTaskId = (params['related_task_id'] as string) ?? null;

      try {
        const db = getDb();

        const [file] = await db
          .insert(dbSchema.files)
          .values({
            tenantId,
            name,
            fileType,
            storagePath,
            fileSizeBytes,
            createdBy,
            relatedTaskId,
          })
          .returning();

        logger.info({ tenantId, fileId: file.id, name, fileType }, 'File reference saved');

        const response = JSON.stringify({ fileId: file.id });
        return {
          content: [{ type: 'text' as const, text: response }],
        };
      } catch (error) {
        logger.error({ tenantId, name, fileType, error }, 'Failed to save file reference');
        return {
          content: [{
            type: 'text' as const,
            text: `Failed to save file: ${error instanceof Error ? error.message : 'Unknown error'}`,
          }],
        };
      }
    },
  });

  logger.info('Registered gtm_save_content, gtm_save_research, and gtm_save_file tools');
}
