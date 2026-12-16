import type { TestPlanDto } from 'controllers/testPlan/types';

import type { TmsMilestoneRS, TmsTestPlanInMilestoneRS } from './constants';

export const milestoneTestPlansAsTestPlanDtos = (
  plans: TmsTestPlanInMilestoneRS[] | undefined,
  milestoneId: number,
): TestPlanDto[] =>
  (plans ?? []).map((plan) => ({
    id: plan.id,
    displayId: plan.displayId,
    name: plan.name,
    description: plan.description,
    milestoneId: plan.milestoneId ?? milestoneId,
    attributes: plan.attributes ?? [],
    executionStatistic: {
      covered: plan.executionStatistic?.covered ?? 0,
      total: plan.executionStatistic?.total ?? 0,
    },
  }));

/** Case-insensitive substring match, the same rule as the server `cnt` filter. */
export const isSearchMatch = (text: string | undefined, query: string): boolean =>
  (text ?? '').toLowerCase().includes(query.trim().toLowerCase()) && Boolean(text);

/**
 * Test Plans to show for a Milestone while searching: all of them when the Milestone name
 * matches, otherwise only the plans whose names match. No query: all plans.
 */
export const filterMilestoneTestPlansBySearch = (
  milestone: TmsMilestoneRS,
  query: string,
): TmsTestPlanInMilestoneRS[] => {
  const plans = milestone.testPlans ?? [];

  if (!query.trim() || isSearchMatch(milestone.name, query)) {
    return plans;
  }

  return plans.filter((plan) => isSearchMatch(plan.name, query));
};
