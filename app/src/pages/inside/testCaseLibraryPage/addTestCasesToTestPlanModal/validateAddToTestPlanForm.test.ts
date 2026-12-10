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

import type { TestPlanDto } from 'controllers/testPlan/types';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { validateAddToTestPlanForm } from './addTestCasesToTestPlanModal';

const milestone = buildMilestone(1, ['Smoke']);
const testPlan = { id: 100, name: 'Smoke' } as TestPlanDto;

describe('validateAddToTestPlanForm', () => {
  test.each([
    { case: 'nothing', values: {}, invalid: ['milestone', 'selectedTestPlan'] },
    { case: 'only a Milestone', values: { milestone }, invalid: ['selectedTestPlan'] },
    { case: 'both fields', values: { milestone, selectedTestPlan: testPlan }, invalid: [] },
  ])('requires both fields: $case', ({ values, invalid }) => {
    const errors = validateAddToTestPlanForm(values);
    const invalidFields = Object.entries(errors)
      .filter(([, error]) => Boolean(error))
      .map(([field]) => field);

    expect(invalidFields).toEqual(invalid);
  });
});
