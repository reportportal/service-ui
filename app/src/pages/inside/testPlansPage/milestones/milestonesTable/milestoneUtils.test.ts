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

import { getNextMilestoneTestPlansSort, sortMilestoneTestPlans } from './milestoneUtils';

const plan = (id: number, name: string, covered = 0, total = 0) => ({
  id,
  name,
  executionStatistic: { covered, total },
});

const plans = [
  plan(3, 'beta', 1, 4),
  plan(7, 'Alpha', 0, 0),
  plan(5, 'gamma 10', 3, 4),
  plan(9, 'gamma 9', 1, 4),
];

const ids = (list: { id: number }[]) => list.map(({ id }) => id);

describe('sortMilestoneTestPlans', () => {
  it('lists the newest Test Plans first by default', () => {
    expect(ids(sortMilestoneTestPlans(plans, null))).toEqual([9, 7, 5, 3]);
  });

  it('sorts by name A to Z and Z to A, case-insensitive with numbers in order', () => {
    expect(ids(sortMilestoneTestPlans(plans, { key: 'testPlanName', direction: 'asc' }))).toEqual([
      7, 3, 9, 5,
    ]);
    expect(ids(sortMilestoneTestPlans(plans, { key: 'testPlanName', direction: 'desc' }))).toEqual([
      5, 9, 3, 7,
    ]);
  });

  it('sorts by coverage, treats an empty plan as 0 % and keeps newest first on ties', () => {
    expect(ids(sortMilestoneTestPlans(plans, { key: 'coverage', direction: 'asc' }))).toEqual([
      7, 9, 3, 5,
    ]);
    expect(ids(sortMilestoneTestPlans(plans, { key: 'coverage', direction: 'desc' }))).toEqual([
      5, 9, 3, 7,
    ]);
  });

  it('does not change the given list', () => {
    const copy = [...plans];
    sortMilestoneTestPlans(plans, { key: 'coverage', direction: 'asc' });

    expect(plans).toEqual(copy);
  });
});

describe('getNextMilestoneTestPlansSort', () => {
  it('goes ascending, descending, then back to the default order', () => {
    const first = getNextMilestoneTestPlansSort(null, 'testPlanName');
    const second = getNextMilestoneTestPlansSort(first, 'testPlanName');

    expect(first).toEqual({ key: 'testPlanName', direction: 'asc' });
    expect(second).toEqual({ key: 'testPlanName', direction: 'desc' });
    expect(getNextMilestoneTestPlansSort(second, 'testPlanName')).toBeNull();
  });

  it('starts ascending on another column, so one column is sorted at a time', () => {
    expect(
      getNextMilestoneTestPlansSort({ key: 'testPlanName', direction: 'desc' }, 'coverage'),
    ).toEqual({ key: 'coverage', direction: 'asc' });
  });
});
