/**
 * @jest-environment <rootDir>/test/newYorkTimezoneEnvironment.js
 */

/*
 * Copyright 2026 EPAM Systems
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import {
  dateOnlyStringToUtcIso,
  daysUntilIsoDate,
  formatIsoDateShortDashed,
  getMilestonePickerBounds,
  getMilestoneYearsOptions,
  isIsoOnCalendarDay,
  isoToDateOnlyFormValue,
} from './milestoneDateUtils';
import { MilestoneStatus } from 'controllers/milestone';

import { getMilestoneDeadline } from './milestonesTable/milestoneUtils';

describe('milestoneDateUtils (west of UTC)', () => {
  test('runs in a timezone west of UTC', () => {
    expect(new Date(2026, 2, 10).getTimezoneOffset()).toBe(240);
  });

  test('reads the stored date by its UTC calendar day', () => {
    expect(isoToDateOnlyFormValue('2026-03-10T00:00:00.000Z')).toBe('2026-03-10');
    expect(formatIsoDateShortDashed('2026-03-10T00:00:00Z')).toBe('03-10-2026');
  });

  test('edit round trip keeps the same day', () => {
    const iso = dateOnlyStringToUtcIso('2026-03-10');

    expect(iso).toBe('2026-03-10T00:00:00.000Z');
    expect(dateOnlyStringToUtcIso(isoToDateOnlyFormValue(iso))).toBe(iso);
  });

  test('compares with the local today by calendar day', () => {
    const localToday = new Date(2026, 2, 10, 22, 0);

    expect(isIsoOnCalendarDay('2026-03-10T00:00:00.000Z', localToday)).toBe(true);
    expect(isIsoOnCalendarDay('2026-03-11T00:00:00.000Z', localToday)).toBe(false);
  });

  // 22:00 in New York on March 10 is already March 11 in UTC.
  test.each([
    ['2026-03-24T00:00:00.000Z', '2026-03-10T23:59:59.999Z', 14],
    ['2026-03-24T00:00:00.000Z', '2026-03-11T02:00:00.000Z', 13],
    ['2026-03-24T00:00:00.000Z', '2026-03-24T03:59:00.000Z', 0],
    ['2026-03-24T00:00:00.000Z', '2026-03-24T23:59:59.999Z', 0],
    ['2026-03-24T00:00:00.000Z', '2026-03-25T00:00:00.000Z', -1],
    ['2026-03-24T00:00:00.000Z', '2026-04-03T12:00:00.000Z', -10],
  ])('counts the days until %s at %s in UTC days: %i', (endDate, now, expectedDays) => {
    expect(daysUntilIsoDate(endDate, new Date(now))).toBe(expectedDays);
  });

  test('null or invalid dates are rendered as empty, not thrown', () => {
    expect(isoToDateOnlyFormValue(null)).toBe('');
    expect(formatIsoDateShortDashed(null)).toBe('');
    expect(formatIsoDateShortDashed('not a date')).toBe('');
    expect(isIsoOnCalendarDay(null, new Date())).toBe(false);
    expect(daysUntilIsoDate(null, new Date())).toBeNull();
    expect(daysUntilIsoDate('not a date', new Date())).toBeNull();
  });
});

describe('getMilestoneDeadline (west of UTC)', () => {
  const { SCHEDULED, TESTING, COMPLETED } = MilestoneStatus;

  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test.each([
    ['without a deadline', TESTING, null, '2026-03-10T12:00:00.000Z', null, 'default'],
    ['4 days before the deadline', TESTING, '2026-03-14', '2026-03-10T12:00:00.000Z', 4, 'default'],
    ['3 days before the deadline', TESTING, '2026-03-13', '2026-03-10T12:00:00.000Z', 3, 'warning'],
    ['2 days before the deadline', SCHEDULED, '2026-03-12', '2026-03-10T12:00:00.000Z', 2, 'warning'],
    ['1 day before the deadline', TESTING, '2026-03-11', '2026-03-10T12:00:00.000Z', 1, 'warning'],
    ['on the deadline day', TESTING, '2026-03-10', '2026-03-10T23:59:59.999Z', 0, 'warning'],
    ['1 day after the deadline', TESTING, '2026-03-09', '2026-03-10T12:00:00.000Z', 1, 'overdue'],
    ['9 days after the deadline', SCHEDULED, '2026-03-01', '2026-03-10T12:00:00.000Z', 9, 'overdue'],
    ['after the deadline in UTC, still on it in New York', TESTING, '2026-03-10', '2026-03-11T02:00:00.000Z', 1, 'overdue'],
    ['Completed before the deadline', COMPLETED, '2026-03-11', '2026-03-10T12:00:00.000Z', 1, 'default'],
    ['Completed after the deadline', COMPLETED, '2026-03-01', '2026-03-10T12:00:00.000Z', 0, 'default'],
  ])('%s: %s ending %s at %s shows %s days, %s', (_, status, endDay, now, days, state) => {
    jest.setSystemTime(new Date(now));
    const endDate = endDay && `${endDay}T00:00:00.000Z`;

    expect(getMilestoneDeadline({ status, endDate })).toEqual({ days, state });
  });
});

describe('getMilestoneYearsOptions', () => {
  test('lists 10 future years and 20 past years including the current one, newest first', () => {
    const years = getMilestoneYearsOptions(2026);

    expect(years).toHaveLength(30);
    expect(years[0]).toBe(2036);
    expect(years.at(-1)).toBe(2007);
    expect(years).toContain(2026);
    expect(years).toEqual([...years].sort((a, b) => b - a));
    expect(new Set(years).size).toBe(years.length);
  });

  test('keeps the default list for dates inside it', () => {
    expect(
      getMilestoneYearsOptions(2026, [new Date(2036, 11, 18), new Date(2007, 0, 1), null]),
    ).toEqual(getMilestoneYearsOptions(2026));
  });

  test('grows the list without gaps to a date after the last listed year', () => {
    const years = getMilestoneYearsOptions(2026, [new Date(2037, 0, 18)]);

    expect(years).toHaveLength(31);
    expect(years[0]).toBe(2037);
    expect(years.at(-1)).toBe(2007);

    expect(getMilestoneYearsOptions(2026, [new Date(2050, 5, 1)]).slice(0, 3)).toEqual([
      2050, 2049, 2048,
    ]);
  });

  test('grows the list without gaps to a date before the first listed year', () => {
    const years = getMilestoneYearsOptions(2026, [new Date(2001, 1, 3), undefined]);

    expect(years[0]).toBe(2036);
    expect(years.at(-1)).toBe(2001);
    expect(years).toEqual(Array.from({ length: 36 }, (_, index) => 2036 - index));
  });
});

describe('getMilestonePickerBounds', () => {
  const years = getMilestoneYearsOptions(2026);

  test('limits the calendar to the listed years when there are no bounds', () => {
    expect(getMilestonePickerBounds(years)).toEqual({
      minDate: new Date(2007, 0, 1),
      maxDate: new Date(2036, 11, 31),
    });
  });

  test('keeps the bounds that are inside the listed years', () => {
    const minDate = new Date(2026, 2, 1);
    const maxDate = new Date(2026, 2, 31);

    expect(getMilestonePickerBounds(years, minDate, maxDate)).toEqual({ minDate, maxDate });
  });
});
