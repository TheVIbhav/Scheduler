import test from 'node:test';
import assert from 'node:assert/strict';
import { localStamp, parseCommitment, repeatRule } from '../lib/parse.js';
import { todaySummary, localHour } from '../lib/summary.js';

const now = new Date(2026, 11, 26, 9, 0); // Sat 26 Dec 2026

test('reads "xyz on friday 4pm"', () => {
  const r = parseCommitment('xyz on friday 4pm', now);
  assert.equal(r.title, 'xyz');
  assert.equal(localStamp(r.start), '2027-01-01T16:00:00');
  assert.equal(r.allDay, false);
});
test('no time means all day', () => assert.equal(parseCommitment('pay rent on 1 January', now).allDay, true));
test('no date is rejected', () => assert.equal(parseCommitment('call mom', now), null));
test('repeat rule includes end date', () => {
  assert.equal(repeatRule('WEEKLY', '2027-03-31', true), 'RRULE:FREQ=WEEKLY;UNTIL=20270331');
  assert.match(repeatRule('DAILY', '2027-03-31', false), /UNTIL=\d{8}T\d{6}Z$/);
});
test('morning summary lists only today', () => {
  const at = new Date('2026-12-26T02:30:00Z');
  const events = [
    { summary: 'A', start: { dateTime: '2026-12-26T16:00:00+05:30' } },
    { summary: 'B', start: { dateTime: '2026-12-27T10:00:00+05:30' } },
  ];
  assert.equal(todaySummary(events, at, 'Asia/Kolkata'), '4:00 PM: A');
  assert.equal(localHour(at, 'Asia/Kolkata'), 8);
});
