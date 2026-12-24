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

import { useMemo } from 'react';
import { isBrowser, isString } from 'es-toolkit';
import { addYears } from 'date-fns';
import { DatePicker, FieldLabel } from '@reportportal/ui-kit';

import { createClassnames } from 'common/utils';

import {
  getMilestonePickerBounds,
  getMilestoneYearsOptions,
  parseDateOnly,
  toDateOnlyString,
} from '../milestoneDateUtils';

import styles from './milestoneDateField.scss';

import type { MilestoneDateFieldProps } from './types';

const cx = createClassnames(styles);

export const MilestoneDateField = (props: MilestoneDateFieldProps) => {
  const { input, meta, label, disabled, placeholder, shortcutSlot, minDate, maxDate } = props;
  const value = parseDateOnly(isString(input.value) ? input.value : '');
  const valueYear = value?.getFullYear();
  const minYear = minDate?.getFullYear();
  const maxYear = maxDate?.getFullYear();
  // read on every render, so a field left open over New Year gets the new year's list
  const currentYear = new Date().getFullYear();
  // The year after minDate is listed too: the Deadline shortcuts (up to a month after the
  // Start date) can land there, so it must also be reachable in the calendar.
  const yearsOptions = useMemo(
    () =>
      getMilestoneYearsOptions(currentYear, [
        value,
        minDate,
        minDate && addYears(minDate, 1),
        maxDate,
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the list depends on the years only
    [currentYear, valueYear, minYear, maxYear],
  );
  const pickerBounds = getMilestonePickerBounds(yearsOptions, minDate, maxDate);

  return (
    <div className={cx('milestone-date-field')}>
      <FieldLabel isRequired>{label}</FieldLabel>
      <div className={cx('milestone-date-field__picker-root')}>
        <DatePicker
          selectsRange={false}
          value={value}
          onChange={(date) => input.onChange(date ? toDateOnlyString(date) : '')}
          disabled={disabled}
          customClassName={cx('milestone-date-field__picker')}
          dateFormat="MM-dd-yyyy"
          placeholder={placeholder}
          minDate={pickerBounds.minDate}
          maxDate={pickerBounds.maxDate}
          yearsOptions={yearsOptions}
          // the modal body scrolls, so the calendar is rendered outside it to avoid clipping
          popperPortalRoot={(isBrowser() && document.body) || undefined}
        />
      </div>
      {shortcutSlot}
      {meta.touched && isString(meta.error) && (
        <div className={cx('milestone-date-field__error')}>{meta.error}</div>
      )}
    </div>
  );
};
