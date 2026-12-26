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

export function listEvents(timeMin, timeMax) {
  const q = new URLSearchParams({ timeMin, timeMax, singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
  return calendar(`/calendars/primary/events?${q}`);
}
