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

const mockCreateElement = createElement;
let mockCanManageTestPlans = true;

jest.mock('react-tracking', () => ({ useTracking: () => ({ trackEvent: jest.fn() }) }));
jest.mock('hooks/useUserPermissions', () => ({
  useUserPermissions: () => ({ canManageTestPlans: mockCanManageTestPlans }),
}));
jest.mock('../../../testPlanModals', () => ({
  useCreateTestPlanModal: () => ({ openModal: jest.fn() }),
}));
jest.mock('../../../testPlansTable', () => ({
  TestPlansTable: ({ testPlans }: { testPlans: { id: number; name: string }[] }) =>
    mockCreateElement(
      'ul',
      { 'data-test': 'plans' },
      testPlans.map(({ id, name }) => mockCreateElement('li', { key: id }, name)),
    ),
}));
jest.mock('./milestoneCardActionsMenu', () => ({ MilestoneCardActionsMenu: () => null }));
jest.mock('./milestoneCardStatusButton', () => ({ MilestoneCardStatusButton: () => null }));
jest.mock('../milestoneTypeIcon', () => ({ MilestoneTypeIcon: () => null }));

const milestone = (status: TmsMilestoneRS['status'], plansCount: number): TmsMilestoneRS => ({
  id: 1,
  displayId: 'M-1',
  name: 'Release',
  type: 'RELEASE',
  status,
  startDate: '2026-11-01T00:00:00Z',
  endDate: '2026-12-31T00:00:00Z',
  testPlans: Array.from({ length: plansCount }, (_, index) => ({
    id: index + 1,
    displayId: `TP-${index + 1}`,
    name: `Plan ${index + 1}`,
    executionStatistic: { covered: 0, total: 0 },
  })),
});

let container: HTMLDivElement;
let root: Root;

const render = (props: TmsMilestoneRS) =>
  act(() => {
    root.render(
      mockCreateElement(
        IntlProvider,
        { locale: 'en', messages: {} },
        mockCreateElement(MilestoneCard, { milestone: props }),
      ),
    );
  });

const planNames = () =>
  Array.from(container.querySelectorAll('[data-test="plans"] li')).map((li) => li.textContent);
const footerButtons = () =>
  Array.from(container.querySelectorAll('[class*="test-plans-footer"] button')).map(
    (button) => button.textContent,
  );

describe('MilestoneCard', () => {
  beforeAll(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  });

  beforeEach(() => {
    mockCanManageTestPlans = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it('opens an unfinished Milestone expanded with its 10 newest Test Plans', () => {
    render(milestone('TESTING', 13));

    expect(planNames()).toEqual([
      'Plan 13',
      'Plan 12',
      'Plan 11',
      'Plan 10',
      'Plan 9',
      'Plan 8',
      'Plan 7',
      'Plan 6',
      'Plan 5',
      'Plan 4',
    ]);
    expect(footerButtons()).toEqual(['Show All 13', 'Create Test Plan']);
  });

  it('shows all Test Plans after Show All and goes back with Show Less', () => {
    render(milestone('SCHEDULED', 13));
    const toggle = () =>
      container.querySelector<HTMLButtonElement>(
        '[data-automation-id="milestoneShowAllTestPlans"]',
      );

    act(() => toggle()?.click());
    expect(planNames()).toHaveLength(13);
    expect(toggle()?.textContent).toBe('Show Less');

    act(() => toggle()?.click());
    expect(planNames()).toHaveLength(10);
  });

  it('keeps a Completed Milestone collapsed until the user expands it', () => {
    render(milestone('COMPLETED', 3));

    expect(container.querySelector('[data-test="plans"]')).toBeNull();

    act(() => container.querySelector<HTMLButtonElement>('button[aria-expanded]')?.click());
    expect(planNames()).toHaveLength(3);
  });

  it('shows only Create Test Plan for 10 plans and only Show All for a Viewer', () => {
    render(milestone('TESTING', 10));
    expect(footerButtons()).toEqual(['Create Test Plan']);

    mockCanManageTestPlans = false;
    render(milestone('TESTING', 11));
    expect(footerButtons()).toEqual(['Show All 11']);
  });
});
