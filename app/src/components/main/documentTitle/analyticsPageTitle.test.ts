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

import { NOT_FOUND } from 'redux-first-router';
import { PROJECT_LOG_PAGE, TEST_ITEM_PAGE } from 'controllers/pages/constants';
import { analyticsPageTitleSelector, getAnalyticsPageTitle } from './analyticsPageTitle';

describe('getAnalyticsPageTitle', () => {
  test('uses static English section names', () => {
    expect(getAnalyticsPageTitle(PROJECT_LOG_PAGE)).toBe('Log · Automated Launches · ReportPortal');
    expect(getAnalyticsPageTitle(NOT_FOUND)).toBe('Page not found · ReportPortal');
  });

  test('falls back to the product name for an unknown page', () => {
    expect(getAnalyticsPageTitle(undefined)).toBe('ReportPortal');
    expect(getAnalyticsPageTitle('UNKNOWN_PAGE')).toBe('ReportPortal');
  });
});

describe('analyticsPageTitleSelector', () => {
  test('does not depend on the tab title', () => {
    document.title = 'nightly-tests #123 · Automated Launches · ReportPortal';
    const state = { location: { type: TEST_ITEM_PAGE } };

    expect(analyticsPageTitleSelector(state)).toBe('Automated Launches · ReportPortal');
  });
});
