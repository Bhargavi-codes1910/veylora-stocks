// Run with: bun scripts/marketCalendar.check.ts
import { getExchangeSessionState } from '../src/lib/region';
let f = 0;
const t = (name: string, ok: boolean, extra = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name + ' ' + extra); if (!ok) f++; };
const s = (iso: string, c: 'IN' | 'US') => getExchangeSessionState(new Date(iso), c);
// India: Republic Day 2027 (Tue) 11:00 IST = 05:30Z -> closed holiday
let r = s('2027-01-26T05:30:00Z', 'IN'); t('IN Republic Day closed', !r.isRegularSessionOpen && r.sessionStatusLabel.includes('Republic Day'), r.sessionStatusLabel);
r = s('2027-01-27T05:30:00Z', 'IN'); t('IN next day open', r.isRegularSessionOpen, r.sessionStatusLabel);
r = s('2027-03-22T05:30:00Z', 'IN'); t('IN Holi closed', !r.isRegularSessionOpen);
r = s('2026-12-28T05:30:00Z', 'IN'); t('IN 28 Dec 2026 open & calendar known', r.isRegularSessionOpen && !r.sessionStatusLabel.includes('not loaded'), r.sessionStatusLabel);
r = s('2027-01-01T05:30:00Z', 'IN'); t('IN 1 Jan 2027 open (not a holiday)', r.isRegularSessionOpen);
// India before open / after close
r = s('2027-01-27T03:40:00Z', 'IN'); t('IN 09:10 IST closed', !r.isRegularSessionOpen);
r = s('2027-01-27T03:45:00Z', 'IN'); t('IN 09:15 IST open', r.isRegularSessionOpen);
r = s('2027-01-27T10:00:00Z', 'IN'); t('IN 15:30 IST closed', !r.isRegularSessionOpen);
// US: DST. 15 Jul 2027 10:00 EDT = 14:00Z open; 15 Jan 2027 10:00 EST = 15:00Z open; 14:00Z in Jan = 09:00 EST closed
r = s('2027-07-15T14:00:00Z', 'US'); t('US summer 10:00 EDT open', r.isRegularSessionOpen);
r = s('2027-01-15T15:00:00Z', 'US'); t('US winter 10:00 EST open', r.isRegularSessionOpen);
r = s('2027-01-15T14:00:00Z', 'US'); t('US winter 09:00 EST closed', !r.isRegularSessionOpen);
r = s('2027-07-15T13:25:00Z', 'US'); t('US summer 09:25 EDT closed', !r.isRegularSessionOpen);
r = s('2027-07-15T13:30:00Z', 'US'); t('US summer 09:30 EDT open', r.isRegularSessionOpen);
// US holidays
r = s('2027-12-24T16:00:00Z', 'US'); t('US Christmas observed 24 Dec 2027 closed', !r.isRegularSessionOpen && r.sessionStatusLabel.includes('Christmas'), r.sessionStatusLabel);
r = s('2027-07-05T15:00:00Z', 'US'); t('US Jul 5 2027 closed', !r.isRegularSessionOpen);
r = s('2027-07-02T15:00:00Z', 'US'); t('US Jul 2 2027 open (no early close)', r.isRegularSessionOpen && !r.sessionStatusLabel.includes('early'), r.sessionStatusLabel);
r = s('2027-12-31T15:00:00Z', 'US'); t('US 31 Dec 2027 open (New Year 2028 not observed)', r.isRegularSessionOpen);
// US early closes
r = s('2027-11-26T17:30:00Z', 'US'); t('US 26 Nov 2027 12:30 EST open (early)', r.isRegularSessionOpen && r.sessionStatusLabel.includes('1:00 PM'), r.sessionStatusLabel);
r = s('2027-11-26T18:30:00Z', 'US'); t('US 26 Nov 2027 13:30 EST closed (early close)', !r.isRegularSessionOpen);
r = s('2026-12-24T18:30:00Z', 'US'); t('US 24 Dec 2026 13:30 EST closed', !r.isRegularSessionOpen);
// Weekend + outside coverage
r = s('2027-01-30T05:30:00Z', 'IN'); t('IN Saturday closed', !r.isRegularSessionOpen);
r = s('2028-03-01T15:00:00Z', 'US'); t('US 2028 flagged calendar not loaded', r.sessionStatusLabel.includes('not loaded'), r.sessionStatusLabel);
if (f > 0) {
  throw new Error(`${f} market calendar check(s) failed`);
}
