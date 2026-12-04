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

import {
  fetchAllMilestoneTestPlans,
  filterTestPlansByNameOrMilestone,
  getTestPlanOptionLabel,
  getTestPlanSearch,
  hasMilestoneTestPlans,
} from './fetchMilestoneTestPlans';
import type { TestPlanWithMilestone } from './types';

const mockFetch = jest.fn<Promise<unknown>, [string, ...unknown[]]>();

jest.mock('common/utils', () => ({
  ...jest.requireActual<Record<string, unknown>>('common/utils'),
  fetch: (url: string, ...rest: unknown[]) => mockFetch(url, ...rest),
}));

const makePlan = (id: number, name: string, milestoneName?: string): TestPlanWithMilestone => ({
  id,
  displayId: `TP-${id}`,
  name,
  milestoneName,
  executionStatistic: { covered: 0, total: 0 },
});

const betaSmoke = makePlan(1, 'Smoke regression', 'Release 24.2 Beta');
const stageSmoke = makePlan(2, 'Smoke regression', 'Release 24.2 Stage');
const stageFull = makePlan(3, 'Full regression', 'Release 24.2 Stage');
const noMilestone = makePlan(4, 'Payments');

describe('getTestPlanOptionLabel', () => {
  it('joins the plan name and the milestone name', () => {
    expect(getTestPlanOptionLabel(stageSmoke)).toBe('Smoke regression, Release 24.2 Stage');
  });

  it('returns only the plan name when the plan has no milestone', () => {
    expect(getTestPlanOptionLabel(noMilestone)).toBe('Payments');
  });

  it('returns an empty string for no value', () => {
    expect(getTestPlanOptionLabel(null)).toBe('');
  });
});

describe('filterTestPlansByNameOrMilestone', () => {
  const plans = [betaSmoke, stageSmoke, stageFull, noMilestone];

  it('returns all plans for an empty search', () => {
    expect(filterTestPlansByNameOrMilestone(plans, '  ')).toEqual(plans);
  });

  it('matches the plan name', () => {
    expect(filterTestPlansByNameOrMilestone(plans, 'smoke')).toEqual([betaSmoke, stageSmoke]);
  });

  it('matches the milestone name', () => {
    expect(filterTestPlansByNameOrMilestone(plans, 'STAGE')).toEqual([stageSmoke, stageFull]);
  });

  it('matches the label shown in the field after selection', () => {
    expect(filterTestPlansByNameOrMilestone(plans, getTestPlanOptionLabel(stageSmoke))).toEqual([
      stageSmoke,
    ]);
  });
});

describe('getTestPlanSearch', () => {
  const plans = [betaSmoke, stageSmoke, stageFull, noMilestone];
  const listFor = (inputValue: string, selected: TestPlanWithMilestone | null) =>
    filterTestPlansByNameOrMilestone(plans, getTestPlanSearch(inputValue, selected));

  it('lists all plans when the field is reopened with the selected plan', () => {
    expect(listFor(getTestPlanOptionLabel(stageSmoke), stageSmoke)).toEqual(plans);
    expect(listFor(` ${getTestPlanOptionLabel(noMilestone)} `, noMilestone)).toEqual(plans);
  });

  it('filters by the typed text after a selection', () => {
    expect(listFor('full', stageSmoke)).toEqual([stageFull]);
    expect(listFor('Smoke regression, Release 24.2 St', stageSmoke)).toEqual([stageSmoke]);
  });

  it('filters by the typed text when nothing is selected', () => {
    expect(listFor('payments', null)).toEqual([noMilestone]);
    expect(listFor('', null)).toEqual(plans);
  });
});

describe('fetchAllMilestoneTestPlans', () => {
  afterEach(() => {
    mockFetch.mockReset();
  });

  it('adds the milestone name to every test plan of every page', async () => {
    mockFetch
      .mockResolvedValueOnce({
        content: [
          {
            id: 10,
            name: 'Release 24.2 Beta',
            testPlans: [{ id: 1, displayId: 'TP-1', name: 'Smoke regression' }],
          },
        ],
        page: { number: 1, totalPages: 2 },
      })
      .mockResolvedValueOnce({
        content: [
          {
            id: 20,
            name: 'Release 24.2 Stage',
            testPlans: [{ id: 2, displayId: 'TP-2', name: 'Smoke regression' }],
          },
        ],
        page: { number: 2, totalPages: 2 },
      });

    const plans = await fetchAllMilestoneTestPlans('project');

    expect(
      plans.map(({ id, milestoneId, milestoneName }) => [id, milestoneId, milestoneName]),
    ).toEqual([
      [1, 10, 'Release 24.2 Beta'],
      [2, 20, 'Release 24.2 Stage'],
    ]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });
});

const milestonePage = (number: number, totalPages: number, planIds: number[]) => ({
  content: [
    {
      id: number,
      testPlans: planIds.map((id) => ({ id, name: `Plan ${id}`, executionStatistic: {} })),
    },
  ],
  page: { number, totalPages },
});

describe('fetchMilestoneTestPlans', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  test('loads every milestone page and collects their test plans', async () => {
    mockFetch
      .mockResolvedValueOnce(milestonePage(1, 3, [1]))
      .mockResolvedValueOnce(milestonePage(2, 3, [2]))
      .mockResolvedValueOnce(milestonePage(3, 3, [3]));

    const plans = await fetchAllMilestoneTestPlans('proj');

    expect(plans.map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(mockFetch.mock.calls[2][0]).toContain('offset=200');
  });

  test('stops at the first page that has a linked test plan', async () => {
    mockFetch.mockResolvedValueOnce(milestonePage(1, 50, [1]));

    await expect(hasMilestoneTestPlans('proj')).resolves.toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  test('reports no test plans when no milestone has one', async () => {
    mockFetch
      .mockResolvedValueOnce(milestonePage(1, 2, []))
      .mockResolvedValueOnce(milestonePage(2, 2, []));

    await expect(hasMilestoneTestPlans('proj')).resolves.toBe(false);
  });
});
