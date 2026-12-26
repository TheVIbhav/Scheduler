import * as webpushModule from 'web-push';

const webpush = webpushModule.default ?? webpushModule;
import { calendar, listEvents } from '../../../lib/google';
import { isSignedIn } from '../../../lib/session';
import { localHour, todaySummary } from '../../../lib/summary';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  // /api/cron?test=1 sends right away, but only for a signed-in browser
  const test = new URL(request.url).searchParams.has('test') && isSignedIn(request);
  const secret = process.env.CRON_SECRET;
  if (!test && (!secret || request.headers.get('authorization') !== `Bearer ${secret}`)) return new Response('Unauthorized', { status: 401 });

  // Time zone comes from your Google Calendar settings
  const { value: timeZone } = await calendar('/users/me/settings/timezone');
  const now = new Date();
  const hour = localHour(now, timeZone);
  // Two daily runs exist (India and Boston mornings); only the one that lands in the morning sends
  if (!test && (hour < 6 || hour > 9)) return Response.json({ skipped: true, hour });

  const data = await listEvents(new Date(now - 864e5).toISOString(), new Date(+now + 2 * 864e5).toISOString());
  const payload = JSON.stringify({ title: 'Your day', body: todaySummary(data.items || [], now, timeZone) });

  webpush.setVapidDetails(`mailto:${process.env.ALLOWED_EMAIL}`, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const subs = [process.env.PUSH_PHONE, process.env.PUSH_LAPTOP].filter(Boolean);
  const results = await Promise.allSettled(subs.map((s) => webpush.sendNotification(JSON.parse(s), payload)));
  const sent = results.filter((r) => r.status === 'fulfilled').length;
  return Response.json({ sent, failed: results.length - sent }, { status: results.length && !sent ? 502 : 200 });
}
