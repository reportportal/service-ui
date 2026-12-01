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

import type { TmsMilestoneRS, TmsTestPlanInMilestoneRS } from './constants';
import { filterMilestoneTestPlansBySearch, isSearchMatch } from './utils';

const plan = (id: number, name: string): TmsTestPlanInMilestoneRS => ({
  id,
  displayId: `TP-${id}`,
  name,
  executionStatistic: { covered: 0, total: 0 },
});

const milestone = (name: string, testPlans?: TmsTestPlanInMilestoneRS[]): TmsMilestoneRS => ({
  id: 1,
  displayId: 'M-1',
  name,
  type: 'SPRINT',
  status: 'SCHEDULED',
  startDate: '2026-01-01',
  endDate: '2026-02-01',
  testPlans,
});

describe('isSearchMatch', () => {
  it('matches a case-insensitive substring of a trimmed query', () => {
    expect(isSearchMatch('Checkout Smoke', '  sMoKe ')).toBe(true);
  });

  it('treats % and _ literally, like the escaped server filter', () => {
    expect(isSearchMatch('Coverage 100%', '0%')).toBe(true);
    expect(isSearchMatch('Coverage 100', '%')).toBe(false);
    expect(isSearchMatch('plan_a', '_a')).toBe(true);
  });

  it('does not match an empty text', () => {
    expect(isSearchMatch(undefined, 'a')).toBe(false);
    expect(isSearchMatch('', 'a')).toBe(false);
  });
});

describe('filterMilestoneTestPlansBySearch', () => {
  const plans = [plan(1, 'Stage A'), plan(2, 'Payments'), plan(3, 'stage B')];

  it('returns all plans without a query', () => {
    expect(filterMilestoneTestPlansBySearch(milestone('Release', plans), ' ')).toEqual(plans);
  });

  it('returns all plans when the Milestone name matches', () => {
    expect(filterMilestoneTestPlansBySearch(milestone('Release 12.4', plans), 'release')).toEqual(
      plans,
    );
  });

  it('returns only the matching plans when only plan names match', () => {
    expect(
      filterMilestoneTestPlansBySearch(milestone('Release 12.4', plans), 'STAGE').map(
        ({ id }) => id,
      ),
    ).toEqual([1, 3]);
  });

  it('handles a Milestone without plans', () => {
    expect(filterMilestoneTestPlansBySearch(milestone('Sprint', undefined), 'x')).toEqual([]);
  });
});
