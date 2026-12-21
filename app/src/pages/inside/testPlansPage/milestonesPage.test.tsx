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

import { act, createElement, useEffect, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import { SEARCH_DELAY } from 'common/constants/delayTime';
import { PROJECT_MILESTONES_PAGE, UPDATE_PAGE_PROPERTIES } from 'controllers/pages/constants';

import { MilestonesPage } from './milestonesPage';

interface SearchFieldProps {
  isLoading: boolean;
  searchValue: string;
  setSearchValue: (value: string) => void;
  onFilterChange: (value: string) => void;
}

interface MilestonesTableProps {
  isLoading: boolean;
  milestoneExpandedState?: ReadonlyMap<number, boolean>;
  onMilestoneExpandedChange?: (milestoneId: number, isExpanded: boolean) => void;
}

interface MockState {
  milestone: { data: { content: unknown[] } | null; isLoading: boolean };
  location: {
    type: string;
    query: Record<string, string>;
    payload: { organizationSlug: string; projectSlug: string };
  };
  project: { info: { projectName: string } };
  auth: { authorized: boolean };
  user: Record<string, unknown>;
}

const mockCreateElement = createElement;
const mockUseEffect = useEffect;
const mockDispatch = jest.fn();
const mockSearchMounts = jest.fn();
const mockSearchUnmounts = jest.fn();
let mockState: MockState;
let mockSearchProps: SearchFieldProps | null = null;
let mockTableProps: MilestonesTableProps | null = null;

jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));
jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestPlans: true }),
}));
jest.mock('layouts/settingsLayout', () => ({
  SettingsLayout: ({ children }: { children: unknown }) => children,
}));
jest.mock('components/main/scrollWrapper', () => ({
  ScrollWrapper: ({ children }: { children: unknown }) => children,
}));
jest.mock('components/fields/searchField', () => ({
  SearchField: (props: SearchFieldProps) => {
    mockSearchProps = props;
    mockUseEffect(() => {
      mockSearchMounts();

      return () => {
        mockSearchUnmounts();
      };
    }, []);

    return mockCreateElement('div', { 'data-test': 'search-field' });
  },
}));
jest.mock('pages/common', () => ({
  EmptyPageState: ({ label }: { label: string }) =>
    mockCreateElement('div', { 'data-test': 'no-results' }, label),
}));
jest.mock('../common/betaBadge', () => ({ BetaBadge: () => null }));
jest.mock('../common/pageHeaderWithBreadcrumbsAndActions', () => ({
  PageHeaderWithBreadcrumbsAndActions: ({ actions }: { actions: ReactNode }) =>
    mockCreateElement('div', null, actions),
}));
jest.mock('./useInitialMilestonesFetch', () => ({ useInitialMilestonesFetch: jest.fn() }));
jest.mock('./milestones', () => ({
  MilestonesTable: (props: MilestonesTableProps) => {
    mockTableProps = props;

    return mockCreateElement('div', {
      'data-test': 'milestones-table',
      'data-loading': props.isLoading,
    });
  },
  EmptyMilestones: () => mockCreateElement('div', { 'data-test': 'empty-milestones' }),
  useCreateMilestoneModal: () => ({ openModal: jest.fn() }),
  useEditMilestoneModal: () => ({ openModal: jest.fn() }),
  useDuplicateMilestoneModal: () => ({ openModal: jest.fn() }),
  useChangeMilestoneStatusModal: () => ({ openModal: jest.fn() }),
  useDeleteMilestoneModal: () => ({ openModal: jest.fn() }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const milestone = { id: 7, name: 'Release Alpha', testPlans: [] };

const createState = ({
  searchQuery,
  content,
  isLoading = false,
}: {
  searchQuery?: string;
  content?: unknown[];
  isLoading?: boolean;
}): MockState => ({
  milestone: { data: content ? { content } : null, isLoading },
  location: {
    type: PROJECT_MILESTONES_PAGE,
    query: searchQuery ? { searchQuery } : {},
    payload: { organizationSlug: 'org', projectSlug: 'proj' },
  },
  project: { info: { projectName: 'proj' } },
  auth: { authorized: true },
  user: {},
});

const searchDispatches = (): unknown[][] =>
  (mockDispatch.mock.calls as [{ type?: string }][]).filter(
    ([action]) => action?.type === UPDATE_PAGE_PROPERTIES,
  );

describe('MilestonesPage search', () => {
  let container: HTMLDivElement;
  let root: Root;

  const render = (state: MockState) => {
    mockState = state;
    act(() => {
      root.render(createElement(IntlProvider, { locale: 'en' }, createElement(MilestonesPage)));
    });
  };

  const query = (selector: string) => container.querySelector(selector);

  beforeEach(() => {
    jest.useFakeTimers();
    mockDispatch.mockClear();
    mockSearchMounts.mockClear();
    mockSearchUnmounts.mockClear();
    mockSearchProps = null;
    mockTableProps = null;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  test('shows "No results found" in its own container when the search has no match', () => {
    render(createState({ searchQuery: 'shevchenko', content: [] }));

    const noResults = query('[data-test="no-results"]');

    expect(noResults).not.toBeNull();
    expect(noResults?.parentElement?.className).toBe('milestones-page__no-results');
    expect(query('[data-test="empty-milestones"]')).toBeNull();
    expect(query('[data-test="search-field"]')).not.toBeNull();
  });

  test('keeps the search field mounted while the list reloads after the search is cleared', () => {
    render(createState({ searchQuery: 'shevchenko', content: [] }));
    expect(mockSearchMounts).toHaveBeenCalledTimes(1);

    // the search is cleared: the URL has no query and the unfiltered list is loading
    render(createState({ content: [], isLoading: true }));

    expect(query('[data-test="search-field"]')).not.toBeNull();

    render(createState({ content: [milestone] }));

    expect(query('[data-test="search-field"]')).not.toBeNull();
    expect(mockSearchMounts).toHaveBeenCalledTimes(1);
    expect(mockSearchUnmounts).not.toHaveBeenCalled();
  });

  test('restores the expanded Milestones of before the search when the search is cleared', () => {
    render(createState({ content: [milestone] }));
    act(() => mockTableProps?.onMilestoneExpandedChange?.(milestone.id, true));

    // a search without a match unmounts the list
    render(createState({ searchQuery: 'shevchenko', content: [] }));
    expect(query('[data-test="milestones-table"]')).toBeNull();

    render(createState({ content: [], isLoading: true }));
    render(createState({ content: [milestone] }));

    expect([...(mockTableProps?.milestoneExpandedState ?? [])]).toEqual([[milestone.id, true]]);

    act(() => mockTableProps?.onMilestoneExpandedChange?.(milestone.id, false));

    expect([...(mockTableProps?.milestoneExpandedState ?? [])]).toEqual([[milestone.id, false]]);
  });

  test('writes the typed search into the URL after the debounce delay', () => {
    render(createState({ content: [milestone] }));

    act(() => {
      mockSearchProps?.onFilterChange(' Stage ');
      jest.advanceTimersByTime(SEARCH_DELAY);
    });

    expect(searchDispatches()).toEqual([
      [{ type: UPDATE_PAGE_PROPERTIES, payload: { searchQuery: 'Stage', offset: 0 } }],
    ]);
  });

  test('sends only the last value when a new one is typed within the debounce delay', () => {
    render(createState({ content: [milestone] }));

    act(() => {
      mockSearchProps?.onFilterChange('Sta');
      jest.advanceTimersByTime(SEARCH_DELAY / 2);
      mockSearchProps?.onFilterChange('Stage A');
      jest.advanceTimersByTime(SEARCH_DELAY);
    });

    expect(searchDispatches()).toEqual([
      [{ type: UPDATE_PAGE_PROPERTIES, payload: { searchQuery: 'Stage A', offset: 0 } }],
    ]);
  });

  test('drops a pending search when the page is left within the debounce delay', () => {
    render(createState({ content: [milestone] }));

    act(() => {
      mockSearchProps?.onFilterChange('Stage A');
    });
    // e.g. a click on a Test Plan opens another page before the delay ends
    act(() => root.unmount());
    act(() => {
      jest.advanceTimersByTime(SEARCH_DELAY * 2);
    });

    expect(searchDispatches()).toEqual([]);

    root = createRoot(container);
  });

  test('uses the trimmed URL search, as the request does', () => {
    render(createState({ searchQuery: ' shevchenko ', content: [] }));

    expect(mockSearchProps?.searchValue).toBe('shevchenko');
    expect(mockSearchProps?.isLoading).toBe(false);
  });

  test('drops a pending search when the URL search changes, e.g. on Back', () => {
    render(createState({ searchQuery: 'Alpha', content: [milestone] }));

    act(() => {
      mockSearchProps?.onFilterChange('Beta');
    });
    // Back to the page without a search before the delay ends
    render(createState({ content: [milestone] }));
    act(() => {
      jest.advanceTimersByTime(SEARCH_DELAY * 2);
    });

    expect(searchDispatches()).toEqual([]);
    expect(mockSearchProps?.searchValue).toBe('');
  });

  test('saves the expanded state of untouched Milestones when a search starts', () => {
    const scheduled = { ...milestone, status: 'SCHEDULED' };
    const completed = { ...milestone, id: 8, status: 'COMPLETED' };
    const toggled = { ...milestone, id: 9, status: 'TESTING' };

    render(createState({ content: [scheduled, completed, toggled] }));
    act(() => mockTableProps?.onMilestoneExpandedChange?.(toggled.id, false));

    act(() => {
      mockSearchProps?.onFilterChange('Alpha');
      jest.advanceTimersByTime(SEARCH_DELAY);
    });

    expect(new Map(mockTableProps?.milestoneExpandedState)).toEqual(
      new Map([
        [scheduled.id, true],
        [completed.id, false],
        [toggled.id, false],
      ]),
    );
  });
});
