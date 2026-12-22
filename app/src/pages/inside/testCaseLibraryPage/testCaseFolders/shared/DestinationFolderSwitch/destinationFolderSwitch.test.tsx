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

import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { IntlProvider } from 'react-intl';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { reducer as formReducer, reduxForm } from 'redux-form';

import { ButtonSwitcherOption } from 'pages/inside/common/buttonSwitcher';

import { DestinationFolderSwitch } from './destinationFolderSwitch';

const mockFolders: unknown[] = [];

jest.mock('controllers/testCase', () => ({
  ...jest.requireActual<Record<string, unknown>>('controllers/testCase'),
  transformedFoldersWithFullPathSelector: () => mockFolders,
}));
jest.mock('../CreateFolderAutocomplete', () => ({
  CreateFolderAutocomplete: ({ label }: { label: string }) => (
    <span data-testid="folder-autocomplete">{label}</span>
  ),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const FORM_NAME = 'destinationFolderSwitchTestForm';

type SwitchLabels = { newFolderNameLabel?: string; newFolderParentLabel?: string };

const TestForm = reduxForm<object, SwitchLabels>({ form: FORM_NAME })((labels: SwitchLabels) => (
  <DestinationFolderSwitch
    formName={FORM_NAME}
    description="Description"
    existingFolderButtonLabel="Move to existing folder"
    newFolderButtonLabel="Create new folder"
    rootFolderToggleLabel="Create as root folder"
    currentMode={ButtonSwitcherOption.NEW}
    onModeChange={jest.fn()}
    change={jest.fn()}
    {...labels}
  />
));

describe('DestinationFolderSwitch in the "Create new folder" mode', () => {
  let root: Root;
  let container: HTMLDivElement;

  const render = (labels: SwitchLabels = {}) =>
    act(() => {
      root.render(
        <Provider store={createStore(combineReducers({ form: formReducer }))}>
          <IntlProvider locale="en">
            <TestForm {...labels} />
          </IntlProvider>
        </Provider>,
      );
    });
  const getNameLabel = () => container.querySelector('label, [class*="label"]')?.textContent;
  const getParentLabel = () =>
    container.querySelector('[data-testid="folder-autocomplete"]')?.textContent;

  beforeEach(() => {
    // the Name field passes form props on to the ui-kit input, and React reports them as
    // unknown DOM attributes; that is not what these tests check
    jest.spyOn(console, 'error').mockImplementation(() => {});
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.restoreAllMocks();
  });

  test('shows the default field labels', () => {
    render();

    expect(getNameLabel()).toBe('Name');
    expect(getParentLabel()).toBe('Parent folder');
  });

  test('shows the field labels given by the modal', () => {
    render({ newFolderNameLabel: 'New folder name', newFolderParentLabel: 'Folder destination' });

    expect(getNameLabel()).toBe('New folder name');
    expect(getParentLabel()).toBe('Folder destination');
  });
});
