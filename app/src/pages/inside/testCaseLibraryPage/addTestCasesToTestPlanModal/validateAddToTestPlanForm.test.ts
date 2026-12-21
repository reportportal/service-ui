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
import { AddToTestPlanMode } from './constants';

const milestone = buildMilestone(1, ['Smoke']);
const testPlan = { id: 100, name: 'Smoke' } as TestPlanDto;

const getInvalidFields = (errors: object): string[] =>
  Object.entries(errors).flatMap(([field, error]) => {
    if (error && typeof error === 'object') {
      return getInvalidFields(error as object).map((nested) => `${field}.${nested}`);
    }
    return error ? [field] : [];
  });

describe('validateAddToTestPlanForm', () => {
  test.each([
    { case: 'nothing', values: {}, invalid: ['milestone', 'selectedTestPlan'] },
    { case: 'only a Milestone', values: { milestone }, invalid: ['selectedTestPlan'] },
    { case: 'both fields', values: { milestone, selectedTestPlan: testPlan }, invalid: [] },
  ])('Add to existing test plan requires both fields: $case', ({ values, invalid }) => {
    const errors = validateAddToTestPlanForm({ ...values, mode: AddToTestPlanMode.EXISTING });

    expect(getInvalidFields(errors)).toEqual(invalid);
  });

  test.each([
    { case: 'nothing', newTestPlan: {}, invalid: ['newTestPlan.name', 'newTestPlan.milestone'] },
    { case: 'only a Name', newTestPlan: { name: 'Nightly' }, invalid: ['newTestPlan.milestone'] },
    { case: 'Milestone and Name', newTestPlan: { name: 'Nightly', milestone }, invalid: [] },
    {
      case: 'a Name used in the Milestone',
      newTestPlan: { name: ' smoke ', milestone },
      invalid: ['newTestPlan.name'],
    },
    {
      case: 'an incomplete attribute',
      newTestPlan: { name: 'Nightly', milestone, attributes: [{ key: 'k', value: '', new: true }] },
      invalid: ['newTestPlan.attributes'],
    },
  ])('Create new test plan needs a Milestone and a Name: $case', ({ newTestPlan, invalid }) => {
    const errors = validateAddToTestPlanForm({ mode: AddToTestPlanMode.CREATE, newTestPlan });

    expect(getInvalidFields(errors)).toEqual(invalid);
  });

  test('a Name used in the Milestone gets its own hint', () => {
    const errors = validateAddToTestPlanForm({
      mode: AddToTestPlanMode.CREATE,
      newTestPlan: { name: 'Smoke', milestone },
    });

    expect(errors).toEqual({
      newTestPlan: expect.objectContaining({ name: 'testPlanNameExistsHint' }),
    });
  });
});
