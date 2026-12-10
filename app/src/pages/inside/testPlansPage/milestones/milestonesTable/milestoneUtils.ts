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

import type { TmsMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';

import { daysUntilIsoDate } from '../milestoneDateUtils';

export { milestoneTestPlansAsTestPlanDtos } from 'controllers/milestone';

export const aggregateMilestoneCoverage = (
  milestone: TmsMilestoneRS,
): { coveredPct: number; plansCount: number } => {
  const plans = milestone.testPlans ?? [];
  let covered = 0;
  let total = 0;

  plans.forEach((plan) => {
    covered += plan.executionStatistic?.covered ?? 0;
    total += plan.executionStatistic?.total ?? 0;
  });

  const coveredPct = total > 0 ? Math.round((covered / total) * 100) : 0;

  return { coveredPct, plansCount: plans.length };
};

export const daysLeftUntil = (endDateIso: string | null | undefined): number | null => {
  const days = daysUntilIsoDate(endDateIso, new Date());
  return days === null ? null : Math.max(0, days);
};

/** Number of Test Plans an expanded Milestone shows before "Show All N". */
export const MILESTONE_TEST_PLANS_PREVIEW_COUNT = 10;

export type MilestoneTestPlansSortKey = 'testPlanName' | 'coverage';
export type MilestoneTestPlansSortDirection = 'asc' | 'desc';

export interface MilestoneTestPlansSort {
  key: MilestoneTestPlansSortKey;
  direction: MilestoneTestPlansSortDirection;
}

type SortableTestPlan = Pick<TestPlanDto, 'id' | 'name' | 'executionStatistic'>;

const getCoverage = ({ executionStatistic }: SortableTestPlan) => {
  const total = executionStatistic?.total ?? 0;

  return total > 0 ? (executionStatistic?.covered ?? 0) / total : 0;
};

/** Newest first: ids grow with creation, and the API returns plans in no fixed order. */
const compareNewestFirst = (a: SortableTestPlan, b: SortableTestPlan) => b.id - a.id;

const compareByKey = (
  a: SortableTestPlan,
  b: SortableTestPlan,
  key: MilestoneTestPlansSortKey,
): number =>
  key === 'testPlanName'
    ? a.name.localeCompare(b.name, undefined, { sensitivity: 'base', numeric: true })
    : getCoverage(a) - getCoverage(b);

/**
 * Orders the Test Plans of a Milestone: by the chosen column, otherwise newest first.
 * Ties keep the newest-first order.
 */
export const sortMilestoneTestPlans = <T extends SortableTestPlan>(
  testPlans: T[],
  sort: MilestoneTestPlansSort | null,
): T[] =>
  [...testPlans].sort((a, b) => {
    if (sort) {
      const byKey = compareByKey(a, b, sort.key);

      if (byKey !== 0) {
        return sort.direction === 'asc' ? byKey : -byKey;
      }
    }

    return compareNewestFirst(a, b);
  });

/** A click on a column header: ascending, then descending, then back to the default order. */
export const getNextMilestoneTestPlansSort = (
  current: MilestoneTestPlansSort | null,
  key: MilestoneTestPlansSortKey,
): MilestoneTestPlansSort | null => {
  if (current?.key !== key) {
    return { key, direction: 'asc' };
  }

  return current.direction === 'asc' ? { key, direction: 'desc' } : null;
};
