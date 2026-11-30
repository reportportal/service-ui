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

import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';

import type { TmsMilestoneRS } from 'controllers/milestone';

import { MilestoneCard } from './milestoneCard';
import type { MilestoneCardProps } from './types';

const mockCreateElement = createElement;

jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestPlans: false }),
}));
jest.mock('./milestoneCardActionsMenu', () => ({ MilestoneCardActionsMenu: () => null }));
jest.mock('./milestoneCardStatusButton', () => ({ MilestoneCardStatusButton: () => null }));
jest.mock('../milestoneTypeIcon', () => ({ MilestoneTypeIcon: () => null }));
jest.mock('../../../testPlanModals', () => ({
  useCreateTestPlanModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('../../../testPlansTable', () => ({
  TestPlansTable: () => mockCreateElement('div', { 'data-test': 'test-plans' }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const milestone = {
  id: 7,
  name: 'Release Alpha',
  startDate: null,
  endDate: null,
  testPlans: [{ id: 1, name: 'Stage plan' }],
} as unknown as TmsMilestoneRS;

describe('MilestoneCard expanded state', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onExpandedWithoutSearchChange = jest.fn();

  const render = (props: Partial<MilestoneCardProps>) => {
    act(() => {
      root.render(
        createElement(
          IntlProvider,
          { locale: 'en' },
          createElement(MilestoneCard, {
            milestone,
            onExpandedWithoutSearchChange,
            ...props,
          }),
        ),
      );
    });
  };

  const toggle = () => container.querySelector<HTMLButtonElement>('button[aria-expanded]');
  const isExpanded = () => toggle()?.getAttribute('aria-expanded') === 'true';

  beforeEach(() => {
    onExpandedWithoutSearchChange.mockClear();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('reports a toggle made outside a search', () => {
    render({ searchQuery: '' });
    expect(isExpanded()).toBe(false);

    act(() => toggle()?.click());

    expect(isExpanded()).toBe(true);
    expect(onExpandedWithoutSearchChange).toHaveBeenCalledWith(7, true);
  });

  test('does not report a toggle made during a search', () => {
    render({ searchQuery: 'stage' });
    expect(isExpanded()).toBe(true);

    act(() => toggle()?.click());

    expect(isExpanded()).toBe(false);
    expect(onExpandedWithoutSearchChange).not.toHaveBeenCalled();
  });

  test.each([false, true])(
    'returns to the state before the search (expanded: %s) when the search is cleared',
    (isExpandedWithoutSearch) => {
      render({ searchQuery: '', isExpandedWithoutSearch });
      expect(isExpanded()).toBe(isExpandedWithoutSearch);

      render({ searchQuery: 'stage', isExpandedWithoutSearch });
      expect(isExpanded()).toBe(true);

      render({ searchQuery: '', isExpandedWithoutSearch });
      expect(isExpanded()).toBe(isExpandedWithoutSearch);
    },
  );

  test('a card mounted after the search is cleared starts in the state before the search', () => {
    render({ searchQuery: '', isExpandedWithoutSearch: true });

    expect(isExpanded()).toBe(true);
  });
});
