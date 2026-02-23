import { z } from 'zod';

export const tenantIdSchema = z.string().uuid();
export const emailSchema = z.string().email();

export const paginationSchema = z.object({
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const contactInputSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  company: z.string().optional(),
  title: z.string().optional(),
  phone: z.string().optional(),
  linkedinUrl: z.string().url().optional(),
  tags: z.array(z.string()).default([]),
  customFields: z.record(z.unknown()).default({}),
});

export const emailSendSchema = z.object({
  to: z.string().email(),
  subject: z.string().min(1),
  body: z.string().min(1),
  bodyHtml: z.string().optional(),
  replyTo: z.string().email().optional(),
  cc: z.array(z.string().email()).default([]),
  bcc: z.array(z.string().email()).default([]),
});

export const agentRunInputSchema = z.object({
  input: z.string().min(1),
  tenantId: z.string().uuid(),
  userId: z.string().uuid().optional(),
  context: z.record(z.unknown()).default({}),
});

export const enrichmentRequestSchema = z.object({
  email: z.string().email().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  company: z.string().optional(),
  domain: z.string().optional(),
  linkedinUrl: z.string().url().optional(),
});

export const searchContactsSchema = z.object({
  query: z.string().optional(),
  titles: z.array(z.string()).optional(),
  companies: z.array(z.string()).optional(),
  locations: z.array(z.string()).optional(),
  industries: z.array(z.string()).optional(),
  companySize: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(25),
});

export type ContactInput = z.infer<typeof contactInputSchema>;
export type EmailSendInput = z.infer<typeof emailSendSchema>;
export type AgentRunInput = z.infer<typeof agentRunInputSchema>;
export type EnrichmentRequest = z.infer<typeof enrichmentRequestSchema>;
export type SearchContactsInput = z.infer<typeof searchContactsSchema>;
