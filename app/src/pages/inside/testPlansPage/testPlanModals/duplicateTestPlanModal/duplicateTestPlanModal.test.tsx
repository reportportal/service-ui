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

import { act, ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { TestPlanDto } from 'controllers/testPlan/types';
import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import {
  mockCommonUtilsFetch,
  mockSubmitHooks,
} from 'pages/inside/common/testUtils/modalTestMocks';
import { buildMilestone, buildTestPlan } from 'pages/inside/common/testUtils/milestoneFixtures';

import { validateTestPlanForm, type TestPlanFormValues } from '../testPlanModal/testPlanModal';
import { DuplicateTestPlanModal } from './duplicateTestPlanModal';
import { getNameForTargetMilestone, getNextCopyName } from './utils';
import type { TestCasesCopyValue } from './testCasesBlock';

interface TestPlanModalStubProps {
  isLoading: boolean;
  formName: string;
  initialValues: Partial<TestPlanFormValues>;
  milestoneField?: ReactNode;
  afterDescriptionFields?: ReactNode;
  onSubmit: (values: TestPlanFormValues) => Promise<void>;
}

const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();
const mockTestPlanModal = jest.fn<null, [TestPlanModalStubProps]>(() => null);

jest.mock('../testPlanModal', () => ({
  TestPlanModal: (props: TestPlanModalStubProps) => mockTestPlanModal(props),
}));

jest.mock('react-intl', () => mockReactIntl());

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useDispatch: () => jest.fn(),
  useSelector: () => 'project',
}));

jest.mock('common/hooks', () => mockSubmitHooks());

jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));

const SOURCE_MILESTONE_ID = 1;
const sourceMilestone = buildMilestone(SOURCE_MILESTONE_ID, ['Regression', 'Regression (Copy 1)']);
const otherMilestone = buildMilestone(2, ['Smoke']);
const sourcePlan = buildTestPlan(SOURCE_MILESTONE_ID);

describe('getNextCopyName', () => {
  test.each([
    { case: 'no Milestone', source: 'Plan', milestone: null, expected: 'Plan (Copy 1)' },
    {
      case: 'a free first number',
      source: 'Plan',
      milestone: buildMilestone(3, ['Plan', 'Other (Copy 1)']),
      expected: 'Plan (Copy 1)',
    },
    {
      case: 'taken numbers',
      source: 'Plan',
      milestone: buildMilestone(3, ['Plan (Copy 1)', 'Plan (Copy 2)']),
      expected: 'Plan (Copy 3)',
    },
    {
      case: 'a gap',
      source: 'Plan',
      milestone: buildMilestone(3, ['Plan (Copy 2)']),
      expected: 'Plan (Copy 1)',
    },
    {
      case: 'a copy as the source',
      source: 'Plan (Copy 1)',
      milestone: buildMilestone(3, ['Plan (Copy 1)']),
      expected: 'Plan (Copy 2)',
    },
  ])('gives a name unique in the Milestone: $case', ({ source, milestone, expected }) => {
    expect(getNextCopyName(source, milestone)).toBe(expected);
  });

  test('keeps the suffix within the maximum name length', () => {
    const name = getNextCopyName('a'.repeat(255), null);

    expect(name).toHaveLength(255);
    expect(name.endsWith(' (Copy 1)')).toBe(true);
  });
});

describe('getNameForTargetMilestone', () => {
  test.each([
    {
      case: 'follows the Milestone',
      current: 'Regression (Copy 2)',
      expected: 'Regression (Copy 1)',
    },
    { case: 'keeps a typed name', current: 'My copy', expected: 'My copy' },
  ])('generated name $case', ({ current, expected }) => {
    expect(getNameForTargetMilestone(current, 'Regression', sourceMilestone, otherMilestone)).toBe(
      expected,
    );
  });
});

describe('validateTestPlanForm', () => {
  const values = { name: 'Plan', description: '', attributes: [] };

  test.each([
    { case: 'is required with the field', field: 'x', milestone: null, hasError: true },
    { case: 'is set', field: 'x', milestone: otherMilestone, hasError: false },
    {
      case: 'is not checked without the field',
      field: undefined,
      milestone: null,
      hasError: false,
    },
  ])('Milestone $case', ({ field, milestone, hasError }) => {
    const errors = validateTestPlanForm({ ...values, milestone }, { milestoneField: field });

    expect(Boolean(errors.milestone)).toBe(hasError);
  });
});

describe('DuplicateTestPlanModal', () => {
  let root: Root;

  const lastProps = (): TestPlanModalStubProps => {
    const lastCall = mockTestPlanModal.mock.lastCall;

    if (!lastCall) {
      throw new Error('The modal was not rendered');
    }

    return lastCall[0];
  };

  const render = async (data: TestPlanDto) => {
    await act(async () => {
      root.render(<DuplicateTestPlanModal data={data} />);
      // let the source Milestone request settle
      await Promise.resolve();
    });
  };

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    root = createRoot(document.createElement('div'));
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('preselects the Milestone of the source plan and names the copy uniquely in it', async () => {
    mockFetch.mockResolvedValue(sourceMilestone);
    await render(sourcePlan);

    expect(mockFetch.mock.calls[0][0]).toContain(`/tms/milestone/${SOURCE_MILESTONE_ID}`);
    expect(lastProps().isLoading).toBe(false);
    expect(lastProps().milestoneField).toBeTruthy();
    // the Test cases block; its default is All test cases, so it is not an initial value
    expect(lastProps().afterDescriptionFields).toBeTruthy();
    expect(lastProps().initialValues).toEqual({
      milestone: sourceMilestone,
      name: 'Regression (Copy 2)',
      description: 'Nightly',
      attributes: [],
    });
  });

  test('waits for the source Milestone before the form can be used', async () => {
    mockFetch.mockReturnValue(new Promise(() => {}));
    await render(sourcePlan);

    expect(lastProps().isLoading).toBe(true);
  });

  test('leaves the Milestone empty when it cannot be loaded', async () => {
    mockFetch.mockRejectedValue(new Error('Not found'));
    await render(sourcePlan);

    expect(lastProps().isLoading).toBe(false);
    expect(lastProps().initialValues.milestone).toBeNull();
  });

  test.each<{ case: string; testCases?: TestCasesCopyValue; priorities?: string[] }>([
    { case: 'all test cases', testCases: undefined, priorities: undefined },
    {
      case: 'nothing checked: an empty plan',
      testCases: { mode: 'byPriority', priorities: [] },
      priorities: [],
    },
    {
      case: 'the checked priorities',
      testCases: { mode: 'byPriority', priorities: ['blocker', 'critical'] },
      priorities: ['BLOCKER', 'CRITICAL'],
    },
  ])('creates the copy in the chosen Milestone with $case', async ({ testCases, priorities }) => {
    mockFetch.mockResolvedValue(sourceMilestone);
    await render(sourcePlan);
    mockFetch.mockClear().mockResolvedValue({ id: 11 });

    await act(async () => {
      await lastProps().onSubmit({
        name: 'Regression (Copy 1)',
        description: 'Nightly',
        attributes: [],
        milestone: otherMilestone,
        testCases,
      });
    });

    expect(mockFetch.mock.calls[0][0]).toContain(`/tms/test-plan/${sourcePlan.id}/duplicate`);
    expect(mockFetch.mock.calls[0][1]?.data).toEqual(
      expect.objectContaining({ name: 'Regression (Copy 1)', milestoneId: otherMilestone.id }),
    );
    expect((mockFetch.mock.calls[0][1]?.data as { priorities?: string[] }).priorities).toEqual(
      priorities,
    );
  });
});
