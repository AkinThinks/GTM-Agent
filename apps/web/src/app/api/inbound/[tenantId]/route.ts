/**
 * Public webhook endpoint for inbound lead capture.
 * POST /api/inbound/[tenantId]
 *
 * Called by customer website forms to create inbound leads.
 * No auth required — CORS open for cross-origin form submissions.
 */
import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { eq } from 'drizzle-orm';

export const runtime = 'nodejs';

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ tenantId: string }> },
) {
  const { tenantId } = await params;

  try {
    const db = getDb();

    // Validate tenant exists
    const [tenant] = await db
      .select({ id: schema.tenants.id })
      .from(schema.tenants)
      .where(eq(schema.tenants.id, tenantId))
      .limit(1);

    if (!tenant) {
      return NextResponse.json({ error: 'Invalid tenant' }, { status: 404 });
    }

    const body = await request.json();

    // Create inbound lead
    const [lead] = await db
      .insert(schema.inboundLeads)
      .values({
        tenantId,
        source: (body.source as string) ?? 'webhook',
        email: body.email ?? null,
        name: body.name ?? null,
        company: body.company ?? null,
        phone: body.phone ?? null,
        formData: body.formData ?? body,
        visitorId: body.visitorId ?? null,
        pageViews: body.pageViews ?? [],
      })
      .returning({ id: schema.inboundLeads.id });

    // Also create a signal for the agent to process
    await db
      .insert(schema.signals)
      .values({
        tenantId,
        type: 'inbound_lead',
        source: 'webhook',
        data: {
          leadId: lead.id,
          email: body.email,
          name: body.name,
          company: body.company,
          source: body.source ?? 'webhook',
        },
      });

    return NextResponse.json({ success: true, leadId: lead.id }, { status: 201 });
  } catch (error) {
    console.error('Inbound webhook error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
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
