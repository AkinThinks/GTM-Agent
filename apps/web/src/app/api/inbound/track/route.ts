/**
 * Public tracking endpoint for the JS snippet.
 * POST /api/inbound/track
 *
 * Receives pageview, form_submit, and identify events from the tracking snippet.
 * No auth required. Returns 204 for speed.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq, and } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const { tenantId, visitorId, event, data } = body as {
      tenantId: string;
      visitorId: string;
      event: 'pageview' | 'form_submit' | 'identify';
      data: Record<string, unknown>;
    };

    if (!tenantId || !visitorId || !event) {
      return new NextResponse(null, { status: 400 });
    }

    const db = getDb();

    // Upsert visitor session
    const [existing] = await db
      .select()
      .from(schema.visitorSessions)
      .where(
        and(
          eq(schema.visitorSessions.tenantId, tenantId),
          eq(schema.visitorSessions.visitorId, visitorId),
        ),
      )
      .limit(1);

    const pageEntry = {
      url: data.url as string,
      title: data.title as string ?? '',
      timestamp: new Date().toISOString(),
    };

    if (existing) {
      const pages = [...(existing.pages as Array<Record<string, string>>), pageEntry];
      await db
        .update(schema.visitorSessions)
        .set({
          pages,
          lastSeen: new Date(),
          referrer: (data.referrer as string) ?? existing.referrer,
        })
        .where(eq(schema.visitorSessions.id, existing.id));

      // Handle identify event — link visitor to lead
      if (event === 'identify' && data.email) {
        const [lead] = await db
          .select({ id: schema.inboundLeads.id })
          .from(schema.inboundLeads)
          .where(
            and(
              eq(schema.inboundLeads.tenantId, tenantId),
              eq(schema.inboundLeads.email, data.email as string),
            ),
          )
          .limit(1);

        if (lead) {
          await db
            .update(schema.visitorSessions)
            .set({ identifiedLeadId: lead.id })
            .where(eq(schema.visitorSessions.id, existing.id));
        }
      }
    } else {
      await db
        .insert(schema.visitorSessions)
        .values({
          tenantId,
          visitorId,
          pages: [pageEntry],
          referrer: (data.referrer as string) ?? null,
          utm: (data.utm as Record<string, string>) ?? {},
        });
    }

    // For form_submit events, also create an inbound lead
    if (event === 'form_submit' && data.formData) {
      const formData = data.formData as Record<string, unknown>;
      await db
        .insert(schema.inboundLeads)
        .values({
          tenantId,
          source: 'snippet',
          email: (formData.email as string) ?? null,
          name: (formData.name as string) ?? null,
          company: (formData.company as string) ?? null,
          formData,
          visitorId,
        });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error('Tracking error:', error);
    return new NextResponse(null, { status: 204 }); // Don't break the snippet
  }
}

// CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}
