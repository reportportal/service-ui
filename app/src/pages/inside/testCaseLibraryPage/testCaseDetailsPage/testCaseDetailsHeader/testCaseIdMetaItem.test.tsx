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

import { copyToClipboard } from 'common/utils';

import { TestCaseIdMetaItem } from './testCaseIdMetaItem';

jest.mock('common/utils', () => ({
  ...jest.requireActual<object>('common/utils'),
  copyToClipboard: jest.fn(() => Promise.resolve()),
}));

const TEST_CASE_BUSINESS_ID = 'TC223528';

describe('TestCaseIdMetaItem', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
      root.render(
        <IntlProvider locale="en">
          <TestCaseIdMetaItem testCaseBusinessId={TEST_CASE_BUSINESS_ID} />
        </IntlProvider>,
      );
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllMocks();
  });

  const getCopyButton = () =>
    container.querySelector<HTMLButtonElement>('[data-automation-id="copy-test-case-id"]');

  test('should show the "ID:" label with the business ID', () => {
    const texts = Array.from(container.querySelectorAll('span'), (span) => span.textContent);

    expect(texts).toEqual(['ID:', TEST_CASE_BUSINESS_ID]);
  });

  test('should render the copy action as a keyboard-focusable button named "Copy ID"', () => {
    const button = getCopyButton();

    expect(button?.type).toBe('button');
    expect(button?.getAttribute('aria-label')).toBe('Copy ID');

    act(() => button?.focus());

    expect(document.activeElement).toBe(button);
  });

  test('should copy the business ID on click', () => {
    act(() => getCopyButton()?.click());

    expect(copyToClipboard).toHaveBeenCalledTimes(1);
    expect(copyToClipboard).toHaveBeenCalledWith(TEST_CASE_BUSINESS_ID);
  });
});
