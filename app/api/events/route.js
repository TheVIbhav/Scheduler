import { calendar, listEvents } from '../../../lib/google';
import { isSignedIn } from '../../../lib/session';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  if (!isSignedIn(request)) return Response.json({ error: 'signin' }, { status: 401 });
  const q = new URL(request.url).searchParams;
  try {
    const data = await listEvents(q.get('from'), q.get('to'));
    return Response.json(data.items || []);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}

export async function POST(request) {
  if (!isSignedIn(request)) return Response.json({ error: 'signin' }, { status: 401 });
  const { title, start, end, allDay, timeZone, rule } = await request.json();
  const event = {
    summary: title,
    start: allDay ? { date: start } : { dateTime: start, timeZone },
    end: allDay ? { date: end } : { dateTime: end, timeZone },
    reminders: { useDefault: true },
    ...(rule && { recurrence: [rule] }),
  };
  try {
    await calendar('/calendars/primary/events', { method: 'POST', body: JSON.stringify(event) });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}

export async function DELETE(request) {
  if (!isSignedIn(request)) return Response.json({ error: 'signin' }, { status: 401 });
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return Response.json({ error: 'Missing event' }, { status: 400 });
  try {
    await calendar(`/calendars/primary/events/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 502 });
  }
}
