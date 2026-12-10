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
import { reducer as formReducer } from 'redux-form';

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

jest.mock('pages/inside/common/milestoneTestPlanPicker', () => ({ MilestoneField: () => null }));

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

  test('opens ready to submit and untouched once the preselected Milestone is loaded', async () => {
    mockFetch.mockResolvedValue(buildMilestone(1, ['Regression']));
    const store = createStore(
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

    expect(duplicateButton()?.disabled).toBe(false);
    expect(closesOutside()).toBe('true');
  });
});
