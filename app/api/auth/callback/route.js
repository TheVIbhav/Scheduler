import { NextResponse } from 'next/server';
import { makeSession } from '../../../../lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const url = new URL(request.url);
  const state = url.searchParams.get('state');
  if (!state || state !== request.cookies.get('state')?.value) return new Response('Please try signing in again.', { status: 400 });

  const token = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      code: url.searchParams.get('code') || '',
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: new URL('/api/auth/callback', request.url).toString(),
      grant_type: 'authorization_code',
    }),
  }).then((r) => r.json());
  if (!token.id_token) return new Response('Google sign-in failed.', { status: 400 });

  // The ID token comes straight from Google over HTTPS, so its payload can be read directly
  const { email, email_verified } = JSON.parse(Buffer.from(token.id_token.split('.')[1], 'base64url'));
  if (!email_verified || email !== process.env.ALLOWED_EMAIL) return new Response('This app is private.', { status: 403 });

  // First-time setup only: show the token once so it can be saved in Vercel
  const res = !process.env.GOOGLE_REFRESH_TOKEN
    ? new NextResponse(
        `Add this in Vercel as GOOGLE_REFRESH_TOKEN, then redeploy. Keep it private.\n\n${token.refresh_token}`,
        { headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' } },
      )
    : NextResponse.redirect(new URL('/', request.url));
  res.cookies.set('session', makeSession(email), { httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', maxAge: 180 * 86400 });
  return res;
}
