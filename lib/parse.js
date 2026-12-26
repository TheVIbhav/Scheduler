import * as chrono from 'chrono-node';

const pad = (n) => String(n).padStart(2, '0');
export const localStamp = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;

// "xyz on friday 4pm" -> { title: "xyz", start: Date, allDay: false }
export function parseCommitment(text, now = new Date()) {
  // "10 a.m" -> "10 am" (otherwise the 10 is read as the year 2010)
  text = text.replace(/(\d)\s*([ap])\.?\s?m\b\.?/gi, '$1 $2m');
  const hit = chrono.parse(text, now, { forwardDate: true })[0];
  if (!hit) return null;
  const rest = text.slice(0, hit.index) + ' ' + text.slice(hit.index + hit.text.length);
  const title = rest.replace(/\s+/g, ' ').trim().replace(/\s+(on|at|by|from)$/i, '').replace(/^(on|at)\s+/i, '').replace(/^[\s,;:-]+|[\s,;:-]+$/g, '');
  if (!title) return null;
  return { title, start: hit.start.date(), allDay: !hit.start.isCertain('hour') };
}

// Repeat rule that includes the whole of the end date
export function repeatRule(freq, until, allDay) {
  const [y, m, d] = until.split('-').map(Number);
  const end = allDay
    ? `${y}${pad(m)}${pad(d)}`
    : new Date(y, m - 1, d, 23, 59, 59).toISOString().replace(/[-:]|\.\d{3}/g, '');
  return `RRULE:FREQ=${freq};UNTIL=${end}`;
}
