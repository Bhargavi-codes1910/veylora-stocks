import type { CountryCode } from '../types/veylora';

/**
 * Exchange holiday and early-close calendar.
 * Sources (checked 27 Dec 2026):
 *  - NSE circular NSE/CMTR/78111 dated 22 Dec 2026: trading holidays for 2027 (BSE lists the same days).
 *  - NYSE Group holiday and early closings calendar for 2026 and 2027 (NASDAQ follows the same schedule).
 * Dates are keyed YYYY-MM-DD in the exchange's own time zone. Review and extend this file every year,
 * and whenever an exchange publishes a circular. Special sessions (for example Diwali Muhurat trading)
 * are not modelled.
 */
export interface MarketCalendar {
  /** Inclusive date range (YYYY-MM-DD) for which this calendar is complete. */
  coveredFrom: string;
  coveredTo: string;
  holidays: Record<string, string>;
  /** Early closes: date -> closing time in minutes after midnight (exchange local time). */
  earlyCloses: Record<string, number>;
}

export const MARKET_CALENDARS: Record<CountryCode, MarketCalendar> = {
  IN: {
    // No NSE trading holidays fall between Christmas 2026 and Republic Day 2027.
    coveredFrom: '2026-12-26',
    coveredTo: '2027-12-31',
    holidays: {
      '2027-01-26': 'Republic Day',
      '2027-03-10': 'Id-Ul-Fitr (Ramadan Eid)',
      '2027-03-22': 'Holi',
      '2027-03-26': 'Good Friday',
      '2027-04-14': 'Dr. Baba Saheb Ambedkar Jayanti',
      '2027-04-15': 'Shri Ram Navami',
      '2027-04-19': 'Shri Mahavir Jayanti',
      '2027-05-17': 'Bakri Id',
      '2027-06-16': 'Muharram',
      '2027-10-29': 'Diwali Laxmi Pujan',
    },
    earlyCloses: {},
  },
  US: {
    coveredFrom: '2026-01-01',
    coveredTo: '2027-12-31',
    holidays: {
      '2026-01-01': "New Year's Day",
      '2026-01-19': 'Martin Luther King Jr. Day',
      '2026-02-16': "Washington's Birthday",
      '2026-04-03': 'Good Friday',
      '2026-05-25': 'Memorial Day',
      '2026-06-19': 'Juneteenth',
      '2026-07-03': 'Independence Day (observed)',
      '2026-09-07': 'Labor Day',
      '2026-11-26': 'Thanksgiving Day',
      '2026-12-25': 'Christmas Day',
      '2027-01-01': "New Year's Day",
      '2027-01-18': 'Martin Luther King Jr. Day',
      '2027-02-15': "Washington's Birthday",
      '2027-03-26': 'Good Friday',
      '2027-05-31': 'Memorial Day',
      '2027-06-18': 'Juneteenth (observed)',
      '2027-07-05': 'Independence Day (observed)',
      '2027-09-06': 'Labor Day',
      '2027-11-25': 'Thanksgiving Day',
      '2027-12-24': 'Christmas Day (observed)',
    },
    earlyCloses: {
      '2026-11-27': 13 * 60,
      '2026-12-24': 13 * 60,
      '2027-11-26': 13 * 60,
    },
  },
};

export interface MarketDayInfo {
  /** Holiday name when the exchange is closed for the whole day. */
  holiday: string | null;
  /** Early closing time in minutes after midnight, if any. */
  earlyCloseMinutes: number | null;
  /** False when the calendar has not been loaded for this year. */
  calendarKnown: boolean;
}

export function getMarketDayInfo(localDate: string, country: CountryCode): MarketDayInfo {
  const calendar = MARKET_CALENDARS[country];
  return {
    holiday: calendar.holidays[localDate] ?? null,
    earlyCloseMinutes: calendar.earlyCloses[localDate] ?? null,
    calendarKnown: localDate >= calendar.coveredFrom && localDate <= calendar.coveredTo,
  };
}
