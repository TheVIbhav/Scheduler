'use client';
import { useCallback, useEffect, useState } from 'react';
import { localStamp, parseCommitment, repeatRule } from '../lib/parse';

const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const dayKey = (d) => localStamp(d).slice(0, 10);
const fmtDay = (d) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtTime = (d) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export default function Home() {
  const [text, setText] = useState('');
  const [freq, setFreq] = useState('');
  const [until, setUntil] = useState('');
  const [week, setWeek] = useState(null);
  const [events, setEvents] = useState([]);
  const [signedOut, setSignedOut] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [subscription, setSubscription] = useState('');

  const [confirming, setConfirming] = useState(null);

  useEffect(() => setWeek(mondayOf(new Date())), []);

  const load = useCallback(async () => {
    if (!week) return;
    const res = await fetch(`/api/events?from=${week.toISOString()}&to=${addDays(week, 7).toISOString()}`);
    if (res.status === 401) return setSignedOut(true);
    const data = await res.json();
    if (!res.ok) return setMessage(data.error);
    setEvents(data);
  }, [week]);
  useEffect(() => { load(); }, [load]);

  const parsed = text ? parseCommitment(text) : null;

  async function save(e) {
    e.preventDefault();
    if (!parsed) return setMessage('Add what and when, e.g. "xyz on Friday 4pm".');
    const { title, start, allDay } = parsed;
    if (freq && (!until || until < dayKey(start))) return setMessage('Pick an end date on or after the first date.');
    setSaving(true);
    const end = allDay ? addDays(start, 1) : new Date(+start + 3600e3);
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        allDay,
        start: allDay ? dayKey(start) : localStamp(start),
        end: allDay ? dayKey(end) : localStamp(end),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        rule: freq ? repeatRule(freq, until, allDay) : null,
      }),
    });
    setSaving(false);
    if (!res.ok) return setMessage('Could not save. Please try again.');
    setText(''); setFreq(''); setUntil('');
    setMessage(`Saved "${title}".`);
    setWeek(mondayOf(start));
    if (+mondayOf(start) === +week) load();
  }

  async function remove(id, title) {
    setConfirming(null);
    const res = await fetch(`/api/events?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) return setMessage('Could not delete. Please try again.');
    setMessage(`Deleted "${title}".`);
    load();
  }

  async function enableReminders() {
    try {
      if ((await Notification.requestPermission()) !== 'granted') return setMessage('Notifications are blocked for this app.');
      await navigator.serviceWorker.register('/sw.js');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY });
      setSubscription(JSON.stringify(sub));
    } catch {
      setMessage('Could not turn on reminders. On iPhone, add the app to your Home Screen first.');
    }
  }

  if (signedOut) return <main><h1>Vibhav ka Calendar</h1><a className="button" href="/api/auth/login">Sign in with Google</a></main>;
  if (!week) return null;

  return (
    <main>
      <h1>Vibhav ka Calendar</h1>
      <form onSubmit={save}>
        <input value={text} onChange={(e) => { setText(e.target.value); setMessage(''); }} placeholder="xyz on Friday 4pm" aria-label="Commitment" />
        {parsed && <p className="preview">{parsed.title}: {fmtDay(parsed.start)}{parsed.allDay ? ', all day' : `, ${fmtTime(parsed.start)}`}</p>}
        <div className="row">
          <select value={freq} onChange={(e) => setFreq(e.target.value)} aria-label="Repeat">
            <option value="">Does not repeat</option>
            <option value="DAILY">Daily</option>
            <option value="WEEKLY">Weekly</option>
            <option value="MONTHLY">Monthly</option>
          </select>
          {freq && <label>until <input type="date" value={until} onChange={(e) => setUntil(e.target.value)} /></label>}
          <button disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
      <p role="status">{message}</p>

      <nav className="row">
        <button onClick={() => setWeek(addDays(week, -7))} aria-label="Previous week">‹</button>
        <strong>{fmtDay(week)} to {fmtDay(addDays(week, 6))}</strong>
        <button onClick={() => setWeek(addDays(week, 7))} aria-label="Next week">›</button>
      </nav>

      {Array.from({ length: 7 }, (_, i) => addDays(week, i)).map((d) => {
        const key = dayKey(d);
        const items = events.filter((e) => (e.start.date ? e.start.date <= key && key < e.end.date : dayKey(new Date(e.start.dateTime)) === key));
        return (
          <section key={key} className={key === dayKey(new Date()) ? 'today' : ''}>
            <h2>{fmtDay(d)}</h2>
            {items.length === 0 && <p className="empty">Nothing</p>}
            <ul>
              {items.map((e) => (
                <li key={e.id}>
                  <span>{e.start.date ? 'All day' : fmtTime(new Date(e.start.dateTime))}</span>
                  <a href={e.htmlLink} target="_blank" rel="noreferrer">{e.summary || '(no title)'}</a>
                    {e.extra ? <small className="actions">BU</small> : confirming === `${key} ${e.id}` ? (
                    <div className="actions">
                      <button className="small danger" onClick={() => remove(e.id, e.summary || '(no title)')}>
                        {e.recurringEventId ? 'Only this one' : 'Yes, delete'}
                      </button>
                      {e.recurringEventId && (
                        <button className="small danger" onClick={() => remove(e.recurringEventId, e.summary || '(no title)')}>All repeats</button>
                      )}
                      <button className="small" onClick={() => setConfirming(null)}>Cancel</button>
                    </div>
                  ) : (
                    <div className="actions">
                      <button className="small" onClick={() => setConfirming(`${key} ${e.id}`)}>Delete</button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <button className="link" onClick={enableReminders}>Turn on morning reminders on this device</button>
      {subscription && (
        <label>
          Add this in Vercel as PUSH_PHONE or PUSH_LAPTOP, then redeploy:
          <textarea readOnly rows={5} value={subscription} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </main>
  );
}
