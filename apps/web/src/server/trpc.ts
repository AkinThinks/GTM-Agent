import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import { ZodError } from 'zod';

// Dev bypass: when Clerk keys are absent, use seed data IDs
const DEV_USER_ID = '00000000-0000-0000-0000-000000000010';
const DEV_TENANT_ID = '00000000-0000-0000-0000-000000000001';
const hasClerk = !!process.env['NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY'];

export interface TRPCContext {
  userId: string | null;
  orgId: string | null;
}

export async function createContext(): Promise<TRPCContext> {
  if (!hasClerk) {
    return { userId: DEV_USER_ID, orgId: DEV_TENANT_ID };
  }

  const { auth } = await import('@clerk/nextjs/server');
  const session = await auth();
  return {
    userId: session.userId ?? null,
    orgId: session.orgId ?? null,
  };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({
    ctx: {
      userId: ctx.userId,
      orgId: ctx.orgId,
    },
  });
});
