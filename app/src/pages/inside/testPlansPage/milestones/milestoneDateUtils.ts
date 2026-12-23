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

import { format, isValid, parse, parseISO } from 'date-fns';
import { enUS } from 'date-fns/locale';

export const parseDateOnly = (value: string): Date | null => {
  if (!value) return null;
  const parsedDate = parse(value, 'yyyy-MM-dd', new Date());
  return isValid(parsedDate) ? parsedDate : null;
};

export const toDateOnlyString = (date: Date): string => format(date, 'yyyy-MM-dd');

export const dateOnlyStringToUtcIso = (value: string): string | null => {
  const parsedDate = parseDateOnly(value);
  if (!parsedDate) return null;
  return new Date(
    Date.UTC(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate()),
  ).toISOString();
};

// Milestone dates are calendar dates sent as UTC midnight (dateOnlyStringToUtcIso), so they are read
// back by their UTC calendar components: the browser time zone must not move them by a day.
export const isoToDateOnlyFormValue = (iso: string | null | undefined): string => {
  if (!iso) return '';
  const parsedDate = parseISO(iso);
  return isValid(parsedDate) ? parsedDate.toISOString().slice(0, 10) : '';
};

const isoToCalendarDate = (iso: string | null | undefined): Date | null =>
  parseDateOnly(isoToDateOnlyFormValue(iso));

export const formatIsoDateShort = (iso: string | null | undefined): string => {
  const date = isoToCalendarDate(iso);
  return date ? format(date, 'P', { locale: enUS }) : '';
};

export const formatIsoDateShortDashed = (iso: string | null | undefined): string => {
  const date = isoToCalendarDate(iso);
  return date ? format(date, 'MM-dd-yyyy', { locale: enUS }) : '';
};

export const isIsoOnCalendarDay = (iso: string | null | undefined, day: Date): boolean => {
  const dateOnly = isoToDateOnlyFormValue(iso);
  return !!dateOnly && dateOnly === toDateOnlyString(day);
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Number of the UTC calendar day of an instant, counted from 1970-01-01.
const toUtcDayNumber = (date: Date): number => Math.floor(date.getTime() / MS_PER_DAY);

// Days from the UTC day of `now` to the stored calendar date, negative once that date has passed.
// Both sides are UTC days, the same as the automatic Milestone status on the server.
export const daysUntilIsoDate = (iso: string | null | undefined, now: Date): number | null => {
  const date = iso ? parseISO(iso) : null;
  return date && isValid(date) ? toUtcDayNumber(date) - toUtcDayNumber(now) : null;
};

export const isDeadlineBeforeStart = (startDate: string, endDate: string | undefined): boolean => {
  const trimmedEndDate = endDate?.trim();

  return !!trimmedEndDate && trimmedEndDate < startDate;
};

const YEARS_BACK_INCLUDING_CURRENT = 20;
const YEARS_FORWARD = 10;

// Years of the Start date / Deadline pickers, newest first like the ui-kit default list:
// 10 years ahead and 20 years back including the current one (2026 gives 2036...2007).
// The ui-kit picker shows an empty Year when the shown month's year is not in the list, so the
// list grows, without gaps, to the year of every date passed in (the value and the date bounds).
export const getMilestoneYearsOptions = (
  currentYear: number,
  dates: Array<Date | null | undefined> = [],
): number[] => {
  const years = dates.filter((date): date is Date => !!date).map((date) => date.getFullYear());
  const newest = Math.max(currentYear + YEARS_FORWARD, ...years);
  const oldest = Math.min(currentYear - YEARS_BACK_INCLUDING_CURRENT + 1, ...years);

  return Array.from({ length: newest - oldest + 1 }, (_, index) => newest - index);
};

// Date bounds of the picker kept inside the listed years, so the month arrows stop
// at the first and the last listed year instead of opening a month with an empty Year.
export const getMilestonePickerBounds = (
  yearsOptions: number[],
  minDate?: Date,
  maxDate?: Date,
): { minDate: Date; maxDate: Date } => {
  const firstListedDay = new Date(yearsOptions[yearsOptions.length - 1], 0, 1);
  const lastListedDay = new Date(yearsOptions[0], 11, 31);

  return {
    minDate: minDate && minDate > firstListedDay ? minDate : firstListedDay,
    maxDate: maxDate && maxDate < lastListedDay ? maxDate : lastListedDay,
  };
};
