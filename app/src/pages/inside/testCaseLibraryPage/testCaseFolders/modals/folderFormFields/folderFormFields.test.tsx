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

import { FOLDER_NAME_MAX_LENGTH } from '../constants';
import { FolderNameField } from './folderFormFields';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const TestForm = reduxForm({ form: 'folderNameFieldTestForm' })(() => <FolderNameField />);

describe('FolderNameField', () => {
  let root: Root;
  let container: HTMLDivElement;

  beforeEach(() => {
    // the field passes form props on to the ui-kit input, and React reports them as unknown
    // DOM attributes; that is not what this test checks
    jest.spyOn(console, 'error').mockImplementation(() => {});
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.restoreAllMocks();
  });

  test('limits the folder name input to 48 symbols', () => {
    act(() => {
      root.render(
        <Provider store={createStore(combineReducers({ form: formReducer }))}>
          <IntlProvider locale="en">
            <TestForm />
          </IntlProvider>
        </Provider>,
      );
    });

    expect(FOLDER_NAME_MAX_LENGTH).toBe(48);
    expect(container.querySelector('input')?.maxLength).toBe(FOLDER_NAME_MAX_LENGTH);
  });
});
