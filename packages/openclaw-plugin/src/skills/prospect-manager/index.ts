import { getDb } from '@gtm/db';
import * as dbSchema from '@gtm/db/schema';
import { eq, and } from 'drizzle-orm';
import { createLogger } from '@gtm/shared';
import type { OpenClawPluginApi } from '../../bridge.js';

const logger = createLogger('prospect-manager');

/**
 * Register prospect-manager tools with OpenClaw.
 * Provides gtm_save_prospect and gtm_log_message for contact management
 * and outreach tracking.
 */
export function registerProspectManagerTools(api: OpenClawPluginApi, tenantId: string): void {
  // ── gtm_save_prospect ─────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_save_prospect',
    description:
      'Save or update a prospect in the contacts database. If a contact with the same email already exists for this tenant, the record is updated with the provided fields. Otherwise, a new contact is created.',
    parameters: {
      type: 'object',
      properties: {
        email: {
          type: 'string',
          description: 'Email address of the prospect (used as the unique key for upsert)',
        },
        firstName: {
          type: 'string',
          description: 'First name of the prospect',
        },
        lastName: {
          type: 'string',
          description: 'Last name of the prospect',
        },
        company: {
          type: 'string',
          description: 'Company the prospect works at',
        },
        title: {
          type: 'string',
          description: 'Job title of the prospect',
        },
        linkedinUrl: {
          type: 'string',
          description: 'LinkedIn profile URL',
        },
        source: {
          type: 'string',
          description: 'How the prospect was sourced (e.g., "linkedin", "cold_outreach", "inbound")',
        },
        icpScore: {
          type: 'number',
          description: 'Ideal Customer Profile fit score (0-100)',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to categorize the prospect',
        },
      },
      required: ['email'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const email = params['email'] as string;
      const firstName = params['firstName'] as string | undefined;
      const lastName = params['lastName'] as string | undefined;
      const company = params['company'] as string | undefined;
      const title = params['title'] as string | undefined;
      const linkedinUrl = params['linkedinUrl'] as string | undefined;
      const source = params['source'] as string | undefined;
      const icpScore = params['icpScore'] as number | undefined;
      const tags = params['tags'] as string[] | undefined;

      try {
        const db = getDb();

        // Check if a contact with this email already exists for the tenant
        const [existing] = await db
          .select()
          .from(dbSchema.contacts)
          .where(
            and(
              eq(dbSchema.contacts.tenantId, tenantId),
              eq(dbSchema.contacts.email, email),
            ),
          )
          .limit(1);

        // Build the set of fields to insert or update
        const fields: Record<string, unknown> = {};
        if (firstName !== undefined) fields['firstName'] = firstName;
        if (lastName !== undefined) fields['lastName'] = lastName;
        if (company !== undefined) fields['company'] = company;
        if (title !== undefined) fields['title'] = title;
        if (linkedinUrl !== undefined) fields['linkedinUrl'] = linkedinUrl;
        if (icpScore !== undefined) fields['leadScore'] = icpScore;
        if (tags !== undefined) fields['tags'] = tags;
        // Store source in customFields since the contacts schema doesn't have a dedicated source column
        if (source !== undefined) {
          fields['customFields'] = existing
            ? { ...(existing.customFields as Record<string, unknown> ?? {}), source }
            : { source };
        }

        let contactId: string;
        let isNew: boolean;

        if (existing) {
          // Update existing contact
          fields['updatedAt'] = new Date();
          await db
            .update(dbSchema.contacts)
            .set(fields)
            .where(eq(dbSchema.contacts.id, existing.id));

          contactId = existing.id;
          isNew = false;

          logger.info({ tenantId, contactId, email }, 'Updated existing prospect');
        } else {
          // Insert new contact
          const [contact] = await db
            .insert(dbSchema.contacts)
            .values({
              tenantId,
              email,
              firstName: firstName ?? null,
              lastName: lastName ?? null,
              company: company ?? null,
              title: title ?? null,
              linkedinUrl: linkedinUrl ?? null,
              leadScore: icpScore ?? 0,
              tags: tags ?? [],
              customFields: source ? { source } : {},
            })
            .returning({ id: dbSchema.contacts.id });

          contactId = contact!.id;
          isNew = true;

          logger.info({ tenantId, contactId, email }, 'Created new prospect');
        }

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ contactId, isNew }),
            },
          ],
        };
      } catch (error) {
        logger.error({ tenantId, email, error }, 'Failed to save prospect');
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: `Failed to save prospect: ${error instanceof Error ? error.message : 'Unknown error'}`,
              }),
            },
          ],
        };
      }
    },
  });

  // ── gtm_log_message ───────────────────────────────────────────────────
  api.registerTool({
    name: 'gtm_log_message',
    description:
      'Log an outreach or inbound message in the messages table. Tracks emails, LinkedIn messages, calls, and other channel interactions for a prospect or campaign.',
    parameters: {
      type: 'object',
      properties: {
        channel: {
          type: 'string',
          description: 'Communication channel (e.g., "email", "linkedin", "phone", "slack")',
        },
        direction: {
          type: 'string',
          description: 'Message direction: "outbound" or "inbound"',
          enum: ['outbound', 'inbound'],
        },
        content: {
          type: 'string',
          description: 'The message body or call summary',
        },
        contactId: {
          type: 'string',
          description: 'UUID of the contact this message is associated with (optional)',
        },
        campaignId: {
          type: 'string',
          description: 'UUID of the campaign this message belongs to (optional)',
        },
        subject: {
          type: 'string',
          description: 'Email subject line or message title (optional)',
        },
        status: {
          type: 'string',
          description: 'Message status (default: "sent")',
          enum: ['draft', 'sent', 'delivered', 'bounced', 'failed'],
        },
      },
      required: ['channel', 'direction', 'content'],
    },
    execute: async (_id: string, params: Record<string, unknown>) => {
      const channel = params['channel'] as string;
      const direction = params['direction'] as string;
      const content = params['content'] as string;
      const contactId = (params['contactId'] as string) ?? null;
      const campaignId = (params['campaignId'] as string) ?? null;
      const subject = (params['subject'] as string) ?? null;
      const status = (params['status'] as string) ?? 'sent';

      try {
        const db = getDb();

        const [message] = await db
          .insert(dbSchema.messages)
          .values({
            tenantId,
            contactId,
            campaignId,
            channel,
            direction,
            content,
            subject,
            status,
            sentAt: status === 'sent' ? new Date() : null,
          })
          .returning({ id: dbSchema.messages.id });

        logger.info(
          { tenantId, messageId: message!.id, channel, direction, status },
          'Logged message',
        );

        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ messageId: message!.id }),
            },
          ],
        };
      } catch (error) {
        logger.error({ tenantId, channel, direction, error }, 'Failed to log message');
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({
                error: `Failed to log message: ${error instanceof Error ? error.message : 'Unknown error'}`,
              }),
            },
          ],
        };
      }
    },
  });

  logger.info('Registered prospect-manager tools (gtm_save_prospect, gtm_log_message)');
}
