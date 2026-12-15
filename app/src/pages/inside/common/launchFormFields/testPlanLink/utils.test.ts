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
import { INCOMPLETE_ATTRIBUTE_ERROR } from 'common/utils/validation/constants';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { TestPlanChange, TestPlanLinkError, TestPlanLinkMode } from './constants';
import type { TestPlanLinkValues, TestPlanOption } from '../types';
import {
  getInitialTestPlanLinkValues,
  getTestPlanChange,
  getTestPlanLinkRQ,
  isNewTestPlanRQ,
  validateMilestone,
  validateNewTestPlanAttributes,
  validateNewTestPlanName,
  validateTestPlan,
} from './utils';

const { EXISTING, NEW } = TestPlanLinkMode;
const milestone = buildMilestone(1, ['Smoke', 'Regression']);
const planA = { id: 10, name: 'Plan A' };
const planB = { id: 20, name: 'Plan B' };

const linked = (values: TestPlanLinkValues = {}): TestPlanLinkValues => ({
  linkToTestPlan: true,
  testPlanMode: EXISTING,
  ...values,
});

describe('getTestPlanChange', () => {
  test.each([
    {
      case: 'off, launch with a plan',
      initial: planA,
      values: { linkToTestPlan: false },
      expected: TestPlanChange.REMOVED,
    },
    {
      case: 'off, launch without a plan',
      initial: null,
      values: { linkToTestPlan: false },
      expected: null,
    },
    { case: 'the same plan', initial: planA, values: linked({ testPlan: planA }), expected: null },
    {
      case: 'another plan',
      initial: planA,
      values: linked({ testPlan: planB }),
      expected: TestPlanChange.CHANGED,
    },
    {
      case: 'a plan for a launch without one',
      initial: null,
      values: linked({ testPlan: planB }),
      expected: TestPlanChange.CHANGED,
    },
    {
      case: 'a cleared plan (Milestone changed)',
      initial: planA,
      values: linked({ testPlan: null }),
      expected: null,
    },
    {
      case: 'New, launch with a plan',
      initial: planA,
      values: linked({ testPlanMode: NEW }),
      expected: TestPlanChange.CHANGED,
    },
    {
      case: 'New, launch without a plan',
      initial: undefined,
      values: linked({ testPlanMode: NEW }),
      expected: null,
    },
  ])('$case', ({ initial, values, expected }) => {
    expect(getTestPlanChange(initial, values)).toBe(expected);
  });
});

describe('getTestPlanLinkRQ', () => {
  const newTestPlan = {
    name: '  Sprint plan ',
    description: '  ',
    attributes: [
      { key: 'team', value: 'qa' },
      { key: 'env', value: '' },
    ],
  };

  test.each([
    {
      case: 'off: no plan, kept values ignored',
      values: { linkToTestPlan: false, testPlan: planA, newTestPlan },
      expected: null,
    },
    {
      case: 'Existing: the chosen plan',
      values: linked({ milestone, testPlan: planA, newTestPlan }),
      expected: { id: planA.id },
    },
    { case: 'Existing without a plan', values: linked({ milestone }), expected: null },
    {
      case: 'New without a Milestone',
      values: linked({ testPlanMode: NEW, newTestPlan }),
      expected: null,
    },
    {
      case: 'New: the new plan, trimmed, complete attributes only',
      values: linked({ testPlanMode: NEW, milestone, testPlan: planA, newTestPlan }),
      expected: {
        name: 'Sprint plan',
        description: undefined,
        milestoneId: milestone.id,
        attributes: [{ key: 'team', value: 'qa' }],
      },
    },
  ])('$case', ({ values, expected }) => {
    expect(getTestPlanLinkRQ(values)).toEqual(expected);
  });

  test('tells a new plan from an existing one', () => {
    expect(isNewTestPlanRQ({ id: 1 })).toBe(false);
    expect(isNewTestPlanRQ(null)).toBe(false);
    expect(isNewTestPlanRQ({ name: 'Plan', milestoneId: 1 })).toBe(true);
  });
});

interface MilestoneCase {
  case: string;
  milestone: TmsMilestoneRS | null;
  values: TestPlanLinkValues;
  props?: { initialValues?: TestPlanLinkValues };
  expected?: TestPlanLinkError;
}

interface TestPlanCase {
  case: string;
  testPlan: TestPlanOption | null;
  values: TestPlanLinkValues;
  expected?: TestPlanLinkError;
}

describe('validators of the Test plan block', () => {
  const editProps = { initialValues: { testPlan: planA } };

  test.each<MilestoneCase>([
    {
      case: 'off',
      milestone: null,
      values: { linkToTestPlan: false },
      props: undefined,
      expected: undefined,
    },
    {
      case: 'on without a Milestone',
      milestone: null,
      values: linked(),
      props: undefined,
      expected: TestPlanLinkError.SELECT_MILESTONE,
    },
    {
      case: 'on with a Milestone',
      milestone,
      values: linked(),
      props: undefined,
      expected: undefined,
    },
    {
      case: 'Edit Launch keeps a plan without a Milestone',
      milestone: null,
      values: linked({ testPlan: planA }),
      props: editProps,
      expected: undefined,
    },
    {
      case: 'Edit Launch, New mode needs a Milestone',
      milestone: null,
      values: linked({ testPlan: planA, testPlanMode: NEW }),
      props: editProps,
      expected: TestPlanLinkError.SELECT_MILESTONE,
    },
  ])('Milestone: $case', ({ milestone: value, values, props, expected }) => {
    expect(validateMilestone(value, values, props)).toBe(expected);
  });

  test.each<TestPlanCase>([
    { case: 'off', testPlan: null, values: { linkToTestPlan: false }, expected: undefined },
    {
      case: 'Existing without a plan',
      testPlan: null,
      values: linked(),
      expected: TestPlanLinkError.SELECT_TEST_PLAN,
    },
    { case: 'Existing with a plan', testPlan: planA, values: linked(), expected: undefined },
    {
      case: 'New mode',
      testPlan: null,
      values: linked({ testPlanMode: NEW }),
      expected: undefined,
    },
  ])('Test plan: $case', ({ testPlan, values, expected }) => {
    expect(validateTestPlan(testPlan, values)).toBe(expected);
  });

  test.each([
    { case: 'is required', name: '   ', expected: TestPlanLinkError.TEST_PLAN_NAME_REQUIRED },
    {
      case: 'is unique within the Milestone',
      name: ' smoke ',
      expected: TestPlanLinkError.TEST_PLAN_NAME_TAKEN,
    },
    { case: 'is free', name: 'Nightly', expected: undefined },
  ])('Test plan name $case', ({ name, expected }) => {
    expect(validateNewTestPlanName(name, linked({ testPlanMode: NEW, milestone }))).toBe(expected);
  });

  test('Test plan attributes must not be left in editing', () => {
    expect(validateNewTestPlanAttributes([{ key: 'k', value: 'v' }])).toBeUndefined();
    expect(validateNewTestPlanAttributes([{ value: '', edited: true }])).toBe(
      INCOMPLETE_ATTRIBUTE_ERROR,
    );
  });
});

describe('getInitialTestPlanLinkValues', () => {
  test.each([
    {
      case: 'a linked launch opens on, Existing, with its Milestone and plan',
      link: { milestone, testPlan: planA },
      expected: { linkToTestPlan: true, testPlanMode: EXISTING, milestone, testPlan: planA },
    },
    {
      case: 'a launch without a plan opens off',
      link: null,
      expected: { linkToTestPlan: false, testPlanMode: EXISTING, milestone: null, testPlan: null },
    },
  ])('$case', ({ link, expected }) => {
    expect(getInitialTestPlanLinkValues(link)).toEqual(expected);
  });
});
