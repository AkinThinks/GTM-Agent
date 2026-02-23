import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export default function middleware(_request: NextRequest) {
  // Dev mode: no Clerk keys configured, allow all routes through.
  // In production, replace with Clerk middleware.
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
