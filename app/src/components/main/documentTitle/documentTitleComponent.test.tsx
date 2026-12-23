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
import { createRoot, Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { useSelector } from 'react-redux';
import { NOT_FOUND } from 'redux-first-router';
import {
  PROJECT_DASHBOARD_PAGE,
  PROJECT_LAUNCHES_PAGE,
  PROJECT_LOG_PAGE,
  PROJECT_SETTINGS_TAB_PAGE,
} from 'controllers/pages/constants';
import { pageSelector } from 'controllers/pages';
import { contextNameSelector } from './contextNameSelector';
import { subPageTitleSelector } from './subPageTitleSelector';
import { DocumentTitle } from './documentTitle';

jest.mock('react-redux', () => ({ useSelector: jest.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const useSelectorMock = useSelector as unknown as jest.Mock;

describe('DocumentTitle', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderWith = (
    page: string | undefined,
    messages: Record<string, string> = {},
    contextName = '',
    entityNames: string[] = [],
    subPage: unknown = null,
  ) => {
    useSelectorMock.mockImplementation((selector) => {
      if (selector === pageSelector) return page;
      if (selector === contextNameSelector) return contextName;
      if (selector === subPageTitleSelector) return subPage;
      return entityNames;
    });
    act(() => {
      root.render(
        <IntlProvider locale="en" messages={messages}>
          <DocumentTitle />
        </IntlProvider>,
      );
    });
  };

  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
    document.title = '';
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('sets the title of the current page', () => {
    renderWith(PROJECT_LOG_PAGE);

    expect(document.title).toBe('Log · Automated Launches · ReportPortal');
  });

  test('updates the title on page change', () => {
    renderWith(PROJECT_LOG_PAGE);
    renderWith(NOT_FOUND);

    expect(document.title).toBe('Page not found · ReportPortal');
  });

  test('uses translated messages', () => {
    renderWith(NOT_FOUND, { 'DocumentTitle.notFound': 'Страница не найдена' });

    expect(document.title).toBe('Страница не найдена · ReportPortal');
  });

  test('adds project or organization name after the section', () => {
    renderWith(PROJECT_DASHBOARD_PAGE, {}, 'Quality Hub');

    expect(document.title).toBe('Project Dashboards · Quality Hub · ReportPortal');
  });

  test('puts opened entity first instead of the section name', () => {
    renderWith(PROJECT_LOG_PAGE, {}, 'Quality Hub', ['Test A', 'Smoke #5']);

    expect(document.title).toBe('Test A · Log · Smoke #5 · Quality Hub · ReportPortal');
  });

  test('puts filter name or settings tab before the section', () => {
    renderWith(PROJECT_LAUNCHES_PAGE, {}, 'Quality Hub', [], 'Smoke failures');

    expect(document.title).toBe('Smoke failures · Automated Launches · Quality Hub · ReportPortal');

    renderWith(PROJECT_SETTINGS_TAB_PAGE, {}, 'Quality Hub', [], {
      id: 'SettingsPage.notifications',
      defaultMessage: 'Notifications',
    });

    expect(document.title).toBe('Notifications · Project Settings · Quality Hub · ReportPortal');
  });

  test('falls back to the product name for an unknown page', () => {
    renderWith(undefined);

    expect(document.title).toBe('ReportPortal');
  });
});
