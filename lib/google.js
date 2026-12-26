const API = 'https://www.googleapis.com/calendar/v3';

async function accessToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    cache: 'no-store',
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Check GOOGLE_REFRESH_TOKEN.`);
  return (await res.json()).access_token;
}

export async function calendar(path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    cache: 'no-store',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
  });
  if (!res.ok) throw new Error(`Google Calendar error ${res.status}`);
  return res.status === 204 ? null : res.json();
}

// Main calendar plus any listed in EXTRA_CALENDARS (comma-separated, view-only)
export async function listEvents(timeMin, timeMax) {
  const q = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
  const list = (id) => calendar(`/calendars/${encodeURIComponent(id)}/events?${q}`);
  const extras = (process.env.EXTRA_CALENDARS || '').split(',').map((s) => s.trim()).filter(Boolean);
  const [main, ...others] = await Promise.all([
    list('primary'),
    // If a shared calendar fails, still show the main one
    ...extras.map((id) => list(id).catch((e) => (console.error(id, e.message), { items: [] }))),
  ]);
  const key = (e) => `${e.iCalUID || e.id} ${e.start?.dateTime || e.start?.date}`;
  const seen = new Set((main.items || []).map(key));
  const added = others.flatMap((o) => o.items || [])
    .filter((e) => e.start && !seen.has(key(e)) && seen.add(key(e)))
    .map((e) => ({ ...e, extra: true }));
  const at = (e) => (e.start.date ? new Date(`${e.start.date}T00:00:00`) : new Date(e.start.dateTime)).getTime();
  return { items: [...(main.items || []), ...added].sort((a, b) => at(a) - at(b)) };
}
