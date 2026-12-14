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

import type { TmsMilestoneRS, TmsTestPlanInMilestoneRS } from 'controllers/milestone';
import type { TestPlanDto } from 'controllers/testPlan/types';

// Shared fixtures for the tests of the Milestone -> Test Plan picker and of the modals using it.

export const buildMilestoneTestPlan = (id: number, name: string): TmsTestPlanInMilestoneRS => ({
  id,
  displayId: `TP-${id}`,
  name,
  executionStatistic: { covered: 0, total: 0 },
});

export const buildMilestone = (
  id: number,
  planNames: string[] = [],
  overrides: Partial<TmsMilestoneRS> = {},
): TmsMilestoneRS => ({
  id,
  displayId: `MS-${id}`,
  name: `Milestone ${id}`,
  type: 'SPRINT',
  status: 'SCHEDULED',
  startDate: '2026-03-10T00:00:00Z',
  endDate: '2026-03-20T00:00:00Z',
  testPlans: planNames.map((name, index) => buildMilestoneTestPlan(id * 100 + index, name)),
  ...overrides,
});

export const buildTestPlan = (
  milestoneId: number,
  overrides: Partial<TestPlanDto> = {},
): TestPlanDto => ({
  id: 10,
  displayId: 'TP-10',
  name: 'Regression',
  description: 'Nightly',
  attributes: [],
  executionStatistic: { covered: 0, total: 0 },
  milestoneId,
  ...overrides,
});
