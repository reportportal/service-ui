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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { WrappedFieldProps } from 'redux-form';

import { MilestoneDateField } from './milestoneDateField';

const mockDatePicker = jest.fn<null, [Record<string, unknown>]>(() => null);

jest.mock('@reportportal/ui-kit', () => ({
  DatePicker: (props: Record<string, unknown>) => mockDatePicker(props),
  FieldLabel: () => null,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const fieldProps = {
  input: { name: 'startDate', value: '2026-03-10', onChange: jest.fn() },
  meta: {},
} as unknown as WrappedFieldProps;

describe('MilestoneDateField', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 5, 15));
    mockDatePicker.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.useRealTimers();
  });

  test('offers years from 20 back to 10 ahead of the current year and keeps the date bounds', () => {
    const minDate = new Date(2026, 2, 1);
    const maxDate = new Date(2026, 2, 31);

    act(() =>
      root.render(
        <MilestoneDateField
          {...fieldProps}
          label="Start date"
          minDate={minDate}
          maxDate={maxDate}
        />,
      ),
    );

    const props = mockDatePicker.mock.calls.at(-1)?.[0];
    const yearsOptions = props?.yearsOptions as number[];

    expect(yearsOptions).toHaveLength(30);
    expect(yearsOptions[0]).toBe(2036);
    expect(yearsOptions.at(-1)).toBe(2007);
    expect(props).toEqual(expect.objectContaining({ minDate, maxDate }));
  });

  const renderField = (value: string, bounds: { minDate?: Date; maxDate?: Date } = {}) => {
    act(() =>
      root.render(
        <MilestoneDateField
          {...fieldProps}
          input={{ ...fieldProps.input, value }}
          label="Deadline"
          {...bounds}
        />,
      ),
    );

    return mockDatePicker.mock.calls.at(-1)?.[0] as {
      yearsOptions: number[];
      minDate: Date;
      maxDate: Date;
    };
  };

  test('lists the year of a deadline set 11 years ahead by a shortcut', () => {
    const props = renderField('2037-01-18', { minDate: new Date(2036, 11, 18) });

    expect(props.yearsOptions[0]).toBe(2037);
    expect(props.yearsOptions).toContain(2037);
    expect(props.minDate).toEqual(new Date(2036, 11, 18));
    expect(props.maxDate).toEqual(new Date(2037, 11, 31));
  });

  test('lets the deadline calendar reach the year after a late start date', () => {
    const props = renderField('', { minDate: new Date(2036, 11, 18) });

    expect(props.yearsOptions[0]).toBe(2037);
    expect(props.maxDate).toEqual(new Date(2037, 11, 31));
  });

  test('lists the year of a stored date older than 20 years', () => {
    const props = renderField('2001-02-03');

    expect(props.yearsOptions.at(-1)).toBe(2001);
    expect(props.minDate).toEqual(new Date(2001, 0, 1));
    expect(props.maxDate).toEqual(new Date(2036, 11, 31));
  });

  test('keeps the calendar inside the listed years when there are no bounds', () => {
    const props = renderField('2026-03-10');

    expect(props.minDate).toEqual(new Date(2007, 0, 1));
    expect(props.maxDate).toEqual(new Date(2036, 11, 31));
  });

  test('updates the list when the value moves to another year', () => {
    expect(renderField('2036-12-18').yearsOptions[0]).toBe(2036);
    expect(renderField('2038-01-18').yearsOptions[0]).toBe(2038);
  });

  test('updates the list when the field stays open over New Year', () => {
    jest.setSystemTime(new Date(2026, 11, 31, 23, 59));
    expect(renderField('2026-03-10').yearsOptions[0]).toBe(2036);

    jest.setSystemTime(new Date(2027, 0, 1, 0, 1));
    const props = renderField('2026-03-10');

    expect(props.yearsOptions[0]).toBe(2037);
    expect(props.maxDate).toEqual(new Date(2037, 11, 31));
  });
});
