import { z } from 'zod';
import { router, protectedProcedure } from '../trpc';
import { getDb } from '@gtm/db';
import * as schema from '@gtm/db/schema';
import { desc, eq, ilike, or, count } from 'drizzle-orm';

export const contactsRouter = router({
  list: protectedProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      search: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const db = getDb();

      let query = db.select().from(schema.contacts).$dynamic();

      if (input.search) {
        const pattern = `%${input.search}%`;
        query = query.where(
          or(
            ilike(schema.contacts.email, pattern),
            ilike(schema.contacts.firstName, pattern),
            ilike(schema.contacts.lastName, pattern),
            ilike(schema.contacts.company, pattern),
          ),
        );
      }

      const contacts = await query
        .orderBy(desc(schema.contacts.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      const [total] = await db.select({ count: count() }).from(schema.contacts);

      return {
        contacts,
        total: total?.count ?? 0,
      };
    }),

  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ input }) => {
      const db = getDb();
      const [contact] = await db
        .select()
        .from(schema.contacts)
        .where(eq(schema.contacts.id, input.id))
        .limit(1);

      return contact ?? null;
    }),
});
