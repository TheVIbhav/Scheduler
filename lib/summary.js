const day = (d, timeZone) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(d);

export const localHour = (now, timeZone) =>
  Number(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' }).format(now));

export function todaySummary(events, now, timeZone) {
  const today = day(now, timeZone);
  const lines = events
    .filter((e) => (e.start.date ? e.start.date <= today && today < e.end.date : day(new Date(e.start.dateTime), timeZone) === today))
    .map((e) => {
      const time = e.start.date
        ? 'All day'
        : new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(new Date(e.start.dateTime));
      return `${time}: ${e.summary || '(no title)'}`;
    });
  return lines.length ? lines.join('\n') : 'Nothing scheduled today.';
}
