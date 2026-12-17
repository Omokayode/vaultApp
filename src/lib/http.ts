import { NextResponse } from 'next/server';

/** Escape user text so it is matched literally inside a MongoDB $regex. */
export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Log the real error on the server; send the client only a short, generic message. */
export function fail(where: string, error: unknown, status = 500, message = 'Something went wrong') {
  console.error(`[${where}]`, error);
  return NextResponse.json({ error: message }, { status });
}

/** Only http(s) links may be rendered or opened (blocks javascript: and data: URLs). */
export function isSafeUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
