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

import { act, createElement, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { MANUAL_LAUNCHES_FILTER_URL_KEYS } from 'common/manualLaunches/manualLaunchesFilterUrl';
import { MANUAL_LAUNCHES_PAGE } from 'controllers/pages/constants';

import { ManualLaunchesPage } from './manualLaunchesPage';

interface MockState {
  manualLaunch: { data: { content: unknown[]; page: null }; isLoading: boolean };
  location: {
    type: string;
    query: Record<string, string>;
    payload: { organizationSlug: string; projectSlug: string };
  };
  project: { info: { projectName: string } };
  appInfo: Record<string, unknown>;
  user: Record<string, unknown>;
}

const mockCreateElement = createElement;
let mockState: MockState;

jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useStore: () => ({ getState: () => mockState }),
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canCreateManualLaunch: true }),
}));
jest.mock('layouts/settingsLayout', () => ({
  SettingsLayout: ({ children }: { children: unknown }) => children,
}));
jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }: { children: unknown }) => children,
}));
jest.mock('pages/common', () => ({
  EmptyPageState: ({ label }: { label: string }) => mockCreateElement('div', null, label),
}));
jest.mock('components/fields/searchField', () => ({ SearchField: () => null }));
jest.mock('../common/betaBadge', () => ({ BetaBadge: () => null }));
jest.mock('../common/pageHeaderWithBreadcrumbsAndActions', () => ({
  PageHeaderWithBreadcrumbsAndActions: ({ actions }: { actions: ReactNode }) =>
    mockCreateElement('div', null, actions),
}));
jest.mock('../common/testCaseList/useURLBoundPagination', () => ({
  useURLBoundPagination: () => ({}),
}));
jest.mock('./createManualLaunchModal', () => ({
  useCreateManualLaunchModal: () => ({ openModal: jest.fn() }),
  createManualLaunchMessages: { createLaunch: { id: 'createLaunch', defaultMessage: 'Create' } },
}));
jest.mock('./manualLaunchesFilterSidePanel/manualLaunchesFilterSidePanel', () => ({
  ManualLaunchesFilterSidePanel: () => null,
}));
jest.mock('./emptyState/manualLaunchesEmptyState', () => ({
  ManualLaunchesEmptyState: () => mockCreateElement('div', null, 'No Manual Launches yet'),
}));
jest.mock('./manualLaunchesList', () => ({
  ManualLaunchesList: () => mockCreateElement('div', null, 'Launches list'),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const createState = (query: Record<string, string> = {}): MockState => ({
  manualLaunch: { data: { content: [], page: null }, isLoading: false },
  location: {
    type: MANUAL_LAUNCHES_PAGE,
    query,
    payload: { organizationSlug: 'org', projectSlug: 'proj' },
  },
  project: { info: { projectName: 'proj' } },
  appInfo: {},
  user: {},
});

// EPMRPP-123037: the page decides whether a search or a filter is active (#5908),
// so these tests go through ManualLaunchesPage, not only ManualLaunchesPageContent.
describe('ManualLaunchesPage empty list (EPMRPP-123037)', () => {
  let container: HTMLDivElement;
  let root: Root;

  const renderText = (state: MockState) => {
    mockState = state;
    act(() => {
      root.render(createElement(IntlProvider, { locale: 'en' }, createElement(ManualLaunchesPage)));
    });

    return container.textContent;
  };

  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows "No Manual Launches yet" when there is no search and no filter', () => {
    const text = renderText(createState());

    expect(text).toContain('No Manual Launches yet');
    expect(text).not.toContain('No results found');
  });

  test('shows "No results found" when an active filter matches no launches', () => {
    const text = renderText(createState({ [MANUAL_LAUNCHES_FILTER_URL_KEYS.COMPLETION]: 'done' }));

    expect(text).toContain('No results found');
    expect(text).not.toContain('No Manual Launches yet');
  });

  test('shows "No results found" when the search matches no launches', () => {
    const text = renderText(createState({ searchQuery: 'shevchenko' }));

    expect(text).toContain('No results found');
    expect(text).not.toContain('No Manual Launches yet');
  });
});
