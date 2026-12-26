import crypto from 'node:crypto';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export function GET(request) {
  const state = crypto.randomUUID();
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: new URL('/api/auth/callback', request.url).toString(),
    response_type: 'code',
    scope: 'openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.settings.readonly',
    access_type: 'offline',
    prompt: 'consent',
    state,
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set('state', state, { httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 600 });
  return res;
}
