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
import { IntlProvider } from 'react-intl';

import { BulkSelectionPanel } from './bulkSelectionPanel';

describe('BulkSelectionPanel', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (props: Parameters<typeof BulkSelectionPanel>[0]) => {
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <BulkSelectionPanel {...props} />
        </IntlProvider>,
      );
    });
  };

  const buttons = () => Array.from(container.querySelectorAll('button'));

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('shows "Select all {N}" left of "Clear Selection" and calls both handlers', () => {
    const onSelectAll = jest.fn();
    const onClearSelection = jest.fn();

    render({ selectedCount: 20, totalCount: 213, onSelectAll, onClearSelection });

    expect(container.textContent).toContain('20selected');
    expect(buttons().map((button) => button.textContent)).toEqual([
      'Select all 213',
      'Clear Selection',
    ]);
    act(() => buttons()[0].click());
    act(() => buttons()[1].click());
    expect(onSelectAll).toHaveBeenCalledTimes(1);
    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  test('has no "Select all" without a handler', () => {
    render({ selectedCount: 213, totalCount: 213, onClearSelection: jest.fn() });

    expect(buttons().map((button) => button.textContent)).toEqual(['Clear Selection']);
  });
});
