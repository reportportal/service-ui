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

import { act, ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';

import type { TestPlanDto } from 'controllers/testPlan/types';
import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import { mockCommonUtilsFetch } from 'pages/inside/common/testUtils/modalTestMocks';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import { MilestoneTestPlanPicker, MilestoneTestPlanPickerProps } from './milestoneTestPlanPicker';

type AutocompleteStubProps = {
  placeholder: string;
  value: { id: number; name: string } | null;
  disabled: boolean;
  isRequired: boolean;
  inputProps?: { clearable?: boolean };
  getURI: (search: string) => string;
  onChange: (value: unknown) => void;
  renderOption?: (
    option: unknown,
    index: number,
    isNew: boolean,
    getItemProps: () => object,
  ) => ReactElement;
};

const mockAutocompletes: Record<string, AutocompleteStubProps> = {};
const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();

jest.mock('componentLibrary/autocompletes/asyncAutocompleteV2', () => ({
  AsyncAutocompleteV2: (props: Record<string, unknown>) => {
    const stub = props as AutocompleteStubProps;
    mockAutocompletes[stub.placeholder] = stub;
    return <input placeholder={stub.placeholder} disabled={stub.disabled} readOnly />;
  },
}));

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  Tooltip: ({ content, children }: { content: string; children: ReactElement }) => (
    <div data-tooltip={content}>{children}</div>
  ),
  SystemMessage: ({ children }: { children: string }) => <div data-message>{children}</div>,
}));

jest.mock('react-intl', () => mockReactIntl());

let mockProjectKey = 'project';

jest.mock('react-redux', () => ({
  ...jest.requireActual<object>('react-redux'),
  useSelector: () => mockProjectKey,
}));

jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));

const MILESTONE_PLACEHOLDER = 'Select the Milestone';
const TEST_PLAN_PLACEHOLDER = 'Select the Test Plan';
const NO_TEST_PLANS = 'No test plans in this milestone';
const NO_MILESTONES = 'No milestones created yet';

const milestoneWithPlans = buildMilestone(1, ['Smoke', 'Regression']);
const milestoneWithoutPlans = buildMilestone(2);
const testPlan = { id: 100, name: 'Smoke' } as TestPlanDto;

describe('MilestoneTestPlanPicker', () => {
  let container: HTMLDivElement;
  let root: Root;
  let onMilestoneChange: jest.Mock;
  let onTestPlanChange: jest.Mock;

  const milestoneField = () => mockAutocompletes[MILESTONE_PLACEHOLDER];
  const testPlanField = () => mockAutocompletes[TEST_PLAN_PLACEHOLDER];
  const tooltipOf = (placeholder: string) =>
    container
      .querySelector(`input[placeholder="${placeholder}"]`)
      ?.closest('[data-tooltip]')
      ?.getAttribute('data-tooltip') ?? null;
  const message = () => container.querySelector('[data-message]')?.textContent ?? null;

  const render = async (props: Partial<MilestoneTestPlanPickerProps> = {}) => {
    await act(async () => {
      root.render(
        <MilestoneTestPlanPicker
          milestone={null}
          testPlan={null}
          onMilestoneChange={onMilestoneChange}
          onTestPlanChange={onTestPlanChange}
          {...props}
        />,
      );
      // let the Milestones count request settle
      await Promise.resolve();
    });
  };

  const mockMilestonesCount = (totalElements: number) =>
    mockFetch.mockResolvedValue({ content: [], page: { totalElements } });

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    jest.clearAllMocks();
    mockMilestonesCount(3);
    onMilestoneChange = jest.fn();
    onTestPlanChange = jest.fn();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  test('shows two required fields without a clear icon, Milestone first', async () => {
    await render();

    const placeholders = Array.from(container.querySelectorAll('input')).map(
      (input) => input.placeholder,
    );

    expect(placeholders).toEqual([MILESTONE_PLACEHOLDER, TEST_PLAN_PLACEHOLDER]);
    [milestoneField(), testPlanField()].forEach((field) => {
      expect(field.isRequired).toBe(true);
      expect(field.inputProps?.clearable).toBeFalsy();
    });
  });

  test('disables the Test Plan field until a Milestone is chosen', async () => {
    await render();

    expect(milestoneField().disabled).toBe(false);
    expect(testPlanField().disabled).toBe(true);
    expect(tooltipOf(TEST_PLAN_PLACEHOLDER)).toBeNull();
  });

  test('lists only the Test Plans of the chosen Milestone', async () => {
    await render({ milestone: milestoneWithPlans, testPlan });

    const uri = new URLSearchParams(testPlanField().getURI('').split('?')[1]);

    expect(testPlanField().disabled).toBe(false);
    expect(testPlanField().value).toBe(testPlan);
    expect(uri.get('filter.eq.milestoneId')).toBe(String(milestoneWithPlans.id));
  });

  test('shows the dates of a Milestone as a second line', async () => {
    await render();

    const optionContainer = document.createElement('ul');
    const optionRoot = createRoot(optionContainer);
    const option = milestoneField().renderOption?.(milestoneWithPlans, 0, false, () => ({}));

    act(() => optionRoot.render(option));

    expect(optionContainer.textContent).toContain(milestoneWithPlans.name);
    expect(optionContainer.textContent).toContain('03-10-2026 — 03-20-2026');
    act(() => optionRoot.unmount());
  });

  test.each([
    { notice: 'tooltip' as const, expectedTooltip: NO_TEST_PLANS, expectedMessage: null },
    { notice: 'message' as const, expectedTooltip: null, expectedMessage: NO_TEST_PLANS },
  ])(
    'reports a Milestone without Test Plans with a $notice',
    async ({ notice, expectedTooltip, expectedMessage }) => {
      await render({ milestone: milestoneWithoutPlans, noTestPlansNotice: notice });

      expect(testPlanField().disabled).toBe(true);
      expect(tooltipOf(TEST_PLAN_PLACEHOLDER)).toBe(expectedTooltip);
      expect(message()).toBe(expectedMessage);
    },
  );

  test('disables the Milestone field when the project has no Milestones', async () => {
    mockMilestonesCount(0);
    await render();

    expect(milestoneField().disabled).toBe(true);
    expect(tooltipOf(MILESTONE_PLACEHOLDER)).toBe(NO_MILESTONES);
    expect(new URLSearchParams(mockFetch.mock.calls[0][0].split('?')[1]).get('limit')).toBe('1');
  });

  test('another project does not reuse the previous answer while its own loads', async () => {
    mockMilestonesCount(0);
    await render();
    mockFetch.mockReturnValue(new Promise(() => {}));
    mockProjectKey = 'other';
    await render();
    mockProjectKey = 'project';

    expect(milestoneField().disabled).toBe(false);
  });

  test('keeps the Milestone field enabled while the Milestones are counted', async () => {
    mockFetch.mockReturnValue(new Promise(() => {}));
    await render();

    expect(milestoneField().disabled).toBe(false);
    expect(tooltipOf(MILESTONE_PLACEHOLDER)).toBeNull();
  });

  test.each([
    { case: 'another Milestone', next: milestoneWithoutPlans, clears: true },
    { case: 'no Milestone', next: null, clears: true },
    { case: 'the same Milestone', next: milestoneWithPlans, clears: false },
  ])('choosing $case clears the Test Plan: $clears', async ({ next, clears }) => {
    await render({ milestone: milestoneWithPlans, testPlan });

    act(() => milestoneField().onChange(next));

    expect(onMilestoneChange).toHaveBeenCalledWith(next);
    expect(onTestPlanChange).toHaveBeenCalledTimes(clears ? 1 : 0);
    if (clears) {
      expect(onTestPlanChange).toHaveBeenCalledWith(null);
    }
  });
});
