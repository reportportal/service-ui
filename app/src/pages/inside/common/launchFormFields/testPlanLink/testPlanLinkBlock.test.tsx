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
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { getFormValues, isValid, reducer as formReducer, reduxForm } from 'redux-form';

import { mockReactIntl } from 'pages/inside/common/testUtils/sectionTestMocks';
import { buildMilestone } from 'pages/inside/common/testUtils/milestoneFixtures';

import type { InitialTestPlanLink, LaunchFormData } from '../types';
import { TestPlanLinkMode } from './constants';
import { TestPlanLinkBlock } from './testPlanLinkBlock';

type MockNode = ReactNode;
type MockStubProps = Record<string, unknown>;

const mockStubs: Record<string, MockStubProps | undefined> = {};
let mockHasMilestones: boolean | null = true;

// Stubbed components record their props, so a test can read them and call their callbacks.
const mockRender = (key: string, props: MockStubProps): null => {
  mockStubs[key] = props;
  return null;
};

jest.mock('react-intl', () => mockReactIntl());

jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({
  MilestoneTestPlanPicker: (props: MockStubProps) => mockRender('picker', props),
  MilestoneField: (props: MockStubProps) => mockRender('milestoneField', props),
  useProjectHasMilestones: () => mockHasMilestones,
  milestoneTestPlanPickerMessages: jest.requireActual<{ messages: object }>(
    'pages/inside/common/milestoneTestPlanPicker/messages',
  ).messages,
}));

jest.mock('pages/inside/testPlansPage/testPlanModals/testPlanModal/testPlanAttributes', () => ({
  TestPlanAttributes: (props: MockStubProps) => mockRender('attributes', props),
}));

jest.mock('@reportportal/ui-kit', () => ({
  Toggle: ({
    value,
    disabled,
    onChange,
  }: {
    value: boolean;
    disabled: boolean;
    onChange: () => void;
  }) => (
    <input type="checkbox" data-toggle checked={value} disabled={disabled} onChange={onChange} />
  ),
  Tooltip: ({ content, children }: { content: string; children: MockNode }) => (
    <div data-tooltip={content}>{children}</div>
  ),
  SegmentedControl: (props: MockStubProps) => mockRender('modes', props),
  FieldText: (props: MockStubProps) => mockRender('name', props),
  FieldTextFlex: (props: MockStubProps) => mockRender('description', props),
}));

const FORM = 'test-plan-link-test-form';
const SELECT_TEST_PLAN = 'Select a test plan';
const NAME_TAKEN = 'A test plan with this name already exists in this milestone';

const sprint = buildMilestone(1, ['Smoke']);
const release = buildMilestone(2, ['Regression']);
const planA = { id: 100, name: 'Smoke' };
const planB = { id: 200, name: 'Regression' };

interface LinkFormProps {
  initialLink?: InitialTestPlanLink | null;
  // e.g. the "Add to existing launch" tab of Add to Launch, which has no Test plan block
  isBlockHidden?: boolean;
}

const LinkForm = reduxForm<LaunchFormData, LinkFormProps>({
  form: FORM,
})(({ initialLink, isBlockHidden }) =>
  isBlockHidden ? null : <TestPlanLinkBlock initialLink={initialLink} />,
);

describe('TestPlanLinkBlock', () => {
  let container: HTMLDivElement;
  let root: Root;
  let store: ReturnType<typeof createStore>;

  const values = () => getFormValues(FORM)(store.getState()) as LaunchFormData;
  const valid = () => isValid(FORM)(store.getState());
  const toggle = () => container.querySelector<HTMLInputElement>('[data-toggle]');
  const run = async (action: () => void) => {
    await act(async () => {
      action();
      await Promise.resolve();
    });
  };
  const prop = (key: string, name: string) => mockStubs[key]?.[name];
  const call = (key: string, name: string, value?: unknown) =>
    run(() => (prop(key, name) as (value?: unknown) => void)(value));

  const render = async (
    initialValues: Partial<LaunchFormData> = {},
    initialLink: InitialTestPlanLink | null = null,
    isBlockHidden = false,
  ) => {
    await run(() =>
      root.render(
        <Provider store={store}>
          <LinkForm
            initialValues={initialValues}
            initialLink={initialLink}
            isBlockHidden={isBlockHidden}
          />
        </Provider>,
      ),
    );
  };

  const switchMode = (mode: TestPlanLinkMode) => call('modes', 'onChange', mode);

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.keys(mockStubs).forEach((key) => delete mockStubs[key]);
    mockHasMilestones = true;
    store = createStore(combineReducers({ form: formReducer }));
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  test('is off by default: no plan fields, nothing to validate', async () => {
    await render();

    expect(toggle()?.checked).toBe(false);
    expect(mockStubs.picker).toBeUndefined();
    expect(valid()).toBe(true);
  });

  test('shows the title, then the toggle, then the description', async () => {
    await render();

    const [title, description] = Array.from(container.querySelectorAll('p'));
    const follows = (first: Node, second: Node) =>
      !!(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

    expect(title.textContent).toBe('Test plan');
    expect(description.textContent).toBe(
      'Test cases of this launch are added to the test plan, and all executions count toward its coverage.',
    );
    expect(follows(title, toggle())).toBe(true);
    expect(follows(toggle(), description)).toBe(true);
  });

  test.each([
    { case: 'a launch without a plan cannot be linked', initial: {}, disabled: true },
    {
      case: 'a linked launch can still be unlinked',
      initial: { linkToTestPlan: true },
      disabled: false,
    },
  ])('without Milestones in the project, $case', async ({ initial, disabled }) => {
    mockHasMilestones = false;
    await render(initial);

    expect(toggle()?.disabled).toBe(disabled);
    expect(toggle()?.closest('[data-tooltip]')?.getAttribute('data-tooltip') ?? null).toBe(
      disabled ? 'No milestones created yet' : null,
    );
  });

  test('Existing requires a Milestone and a Test plan, and asks for the plan once left empty', async () => {
    await render();
    await run(() => toggle()?.click());

    expect(prop('modes', 'options')).toEqual([
      { value: TestPlanLinkMode.EXISTING, label: 'Existing', selected: true },
      { value: TestPlanLinkMode.NEW, label: 'New', selected: false },
    ]);
    expect(valid()).toBe(false);
    expect(prop('picker', 'testPlanError')).toBeUndefined();

    await call('picker', 'onTestPlanBlur');
    expect(prop('picker', 'testPlanError')).toBe(SELECT_TEST_PLAN);

    await call('picker', 'onMilestoneChange', sprint);
    await call('picker', 'onTestPlanChange', planA);
    expect(valid()).toBe(true);
    expect(prop('picker', 'testPlanError')).toBeUndefined();
  });

  test('a hidden block does not block the form, and keeps its values', async () => {
    await render();
    await run(() => toggle()?.click());
    expect(valid()).toBe(false);

    await render({}, null, true);

    expect(valid()).toBe(true);
    expect(values().linkToTestPlan).toBe(true);
  });

  test('New validates the name in the Milestone and keeps the values across modes and the toggle', async () => {
    await render();
    await run(() => toggle()?.click());
    await call('picker', 'onMilestoneChange', sprint);
    await call('picker', 'onTestPlanChange', planA);
    await switchMode(TestPlanLinkMode.NEW);

    // the Milestone is shared: another one drops the plan of the previous Milestone
    expect(prop('milestoneField', 'value')).toBe(sprint);
    await call('milestoneField', 'onChange', release);
    expect(values().testPlan).toBeNull();

    await call('name', 'onChange', 'regression ');
    await call('name', 'onBlur');
    expect(prop('name', 'error')).toBe(NAME_TAKEN);
    expect(valid()).toBe(false);

    await call('name', 'onChange', 'Nightly');
    expect(prop('name', 'error')).toBeUndefined();
    expect(valid()).toBe(true);

    await run(() => toggle()?.click());
    await run(() => toggle()?.click());
    expect(prop('name', 'value')).toBe('Nightly');
    await switchMode(TestPlanLinkMode.EXISTING);
    expect(prop('picker', 'milestone')).toBe(release);
  });

  test('without Milestones in the project, a linked launch can be unlinked and linked back to its plan', async () => {
    mockHasMilestones = false;
    const planWithoutMilestone: InitialTestPlanLink = { milestone: null, testPlan: planA };
    await render(
      { linkToTestPlan: true, testPlanMode: TestPlanLinkMode.EXISTING, ...planWithoutMilestone },
      planWithoutMilestone,
    );

    await run(() => toggle()?.click());
    expect(values().linkToTestPlan).toBe(false);
    expect(toggle()?.disabled).toBe(false);

    await run(() => toggle()?.click());
    expect(values()).toEqual(expect.objectContaining({ linkToTestPlan: true, testPlan: planA }));
  });

  test('Edit Launch: turning the link on again restores the Milestone and Test Plan of the launch', async () => {
    const initialLink: InitialTestPlanLink = { milestone: sprint, testPlan: planA };
    await render(
      { linkToTestPlan: true, testPlanMode: TestPlanLinkMode.EXISTING, ...initialLink },
      initialLink,
    );

    await call('picker', 'onMilestoneChange', release);
    await call('picker', 'onTestPlanChange', planB);
    await switchMode(TestPlanLinkMode.NEW);
    await run(() => toggle()?.click());
    expect(values().linkToTestPlan).toBe(false);

    await run(() => toggle()?.click());
    expect(values()).toEqual(
      expect.objectContaining({
        linkToTestPlan: true,
        testPlanMode: TestPlanLinkMode.EXISTING,
        milestone: sprint,
        testPlan: planA,
      }),
    );
  });
});
