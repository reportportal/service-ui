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

import { pageNames } from 'controllers/pages/constants';
import { formatDocumentTitle } from './formatDocumentTitle';
import { PAGE_TITLES } from './pageTitles';

describe('formatDocumentTitle', () => {
  test('puts the most specific part first and the product name last', () => {
    expect(formatDocumentTitle(['Log', 'Automated Launches'])).toBe(
      'Log · Automated Launches · ReportPortal',
    );
  });

  test('returns the product name when there are no parts', () => {
    expect(formatDocumentTitle()).toBe('ReportPortal');
    expect(formatDocumentTitle([])).toBe('ReportPortal');
  });

  test('takes numeric parts from URL as text', () => {
    expect(formatDocumentTitle([5.14, 'Product versions'])).toBe(
      '5.14 · Product versions · ReportPortal',
    );
    expect(formatDocumentTitle([0, 2])).toBe('0 · 2 · ReportPortal');
  });

  test('skips empty parts', () => {
    expect(formatDocumentTitle(['', null, undefined, '  ', 'Filters'])).toBe(
      'Filters · ReportPortal',
    );
  });
});

describe('PAGE_TITLES', () => {
  test('has an entry for every page', () => {
    const missing = Object.values(pageNames).filter((page) => !(page in PAGE_TITLES));

    expect(missing).toEqual([]);
  });
});
