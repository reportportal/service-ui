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
});
