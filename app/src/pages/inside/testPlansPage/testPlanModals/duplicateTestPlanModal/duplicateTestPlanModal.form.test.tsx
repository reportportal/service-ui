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
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { change, formValueSelector, reducer as formReducer } from 'redux-form';

import type { TmsMilestoneRS } from 'controllers/milestone';

import {
  mockCommonUtilsFetch,
  mockSubmitHooks,
} from 'pages/inside/common/testUtils/modalTestMocks';
import { buildMilestone, buildTestPlan } from 'pages/inside/common/testUtils/milestoneFixtures';

import { DuplicateTestPlanModal } from './duplicateTestPlanModal';

// The real redux-form with a minimal Modal: the Duplicate button and closing by an outside click
// follow the form state (invalid, dirty).
interface ModalStubProps {
  okButton: { disabled: boolean };
  allowCloseOutside: boolean;
  children: ReactNode;
}

const mockFetch = jest.fn<Promise<unknown>, [string, { data?: unknown }?]>();
// the target Milestone field, as the form hands it to the picker
let mockChooseMilestone: (milestone: TmsMilestoneRS | null) => void = () => {};

jest.mock('@reportportal/ui-kit', () => ({
  ...jest.requireActual<object>('@reportportal/ui-kit'),
  Modal: ({ okButton, allowCloseOutside, children }: ModalStubProps) => (
    <div data-close-outside={String(allowCloseOutside)}>
      <button type="button" data-ok disabled={okButton.disabled} />
      {children}
    </div>
  ),
}));

jest.mock('../testPlanModal/testPlanAttributes', () => ({ TestPlanAttributes: () => null }));

// the hint wrapper hands every redux-form prop to the input; only the form state matters here
jest.mock('components/fields', () => ({
  ...jest.requireActual<object>('components/fields'),
  FieldErrorHint: () => null,
}));

jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({
  MilestoneField: ({ onChange }: { onChange: typeof mockChooseMilestone }) => {
    mockChooseMilestone = onChange;
    return null;
  },
}));

jest.mock('common/hooks', () => mockSubmitHooks());

jest.mock('common/utils', () => mockCommonUtilsFetch(() => mockFetch));

describe('DuplicateTestPlanModal form', () => {
  let container: HTMLDivElement;
  let root: Root;

  const duplicateButton = () => container.querySelector<HTMLButtonElement>('[data-ok]');
  const closesOutside = () =>
    container.querySelector('[data-close-outside]')?.getAttribute('data-close-outside');

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
  });

  let store: ReturnType<typeof createStore>;

  const nameValue = () =>
    formValueSelector('duplicate-test-plan-modal-form')(store.getState(), 'name') as string;
  const typeName = (name: string) =>
    act(() => {
      store.dispatch(change('duplicate-test-plan-modal-form', 'name', name));
    });
  const chooseMilestone = (milestone: TmsMilestoneRS) =>
    act(() => {
      mockChooseMilestone(milestone);
    });

  const renderModal = async () => {
    mockFetch.mockResolvedValue(buildMilestone(1, ['Regression', 'Regression (Copy 1)']));
    store = createStore(
      combineReducers({
        form: formReducer,
        project: () => ({ info: { projectKey: 'project' } }),
      }),
    );

    await act(async () => {
      root.render(
        <Provider store={store}>
          <IntlProvider locale="en">
            <DuplicateTestPlanModal data={buildTestPlan(1)} />
          </IntlProvider>
        </Provider>,
      );
      await Promise.resolve();
    });
  };

  test('opens ready to submit and untouched once the preselected Milestone is loaded', async () => {
    await renderModal();

    expect(nameValue()).toBe('Regression (Copy 2)');
    expect(duplicateButton()?.disabled).toBe(false);
    expect(closesOutside()).toBe('true');
  });

  test('the generated name follows the Milestone until the user types a name', async () => {
    await renderModal();
    chooseMilestone(buildMilestone(2));

    expect(nameValue()).toBe('Regression (Copy 1)');

    typeName('Custom');
    chooseMilestone(buildMilestone(3));
    typeName('Regression (Copy 1)');
    chooseMilestone(buildMilestone(4, ['Regression (Copy 1)']));

    expect(nameValue()).toBe('Regression (Copy 1)');
  });
});
