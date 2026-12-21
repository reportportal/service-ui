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

import { fetchErrorAction, fetchSuccessAction } from 'controllers/fetch';
import { testCaseReducer } from './reducer';
import { NAMESPACE } from './constants';

describe('controllers/testCase/reducer: folders', () => {
  test('a failed folder refresh keeps the loaded tree', () => {
    const folders = [{ id: 1, name: 'Folder', countOfTestCases: 2 }];
    const loaded = testCaseReducer(undefined, fetchSuccessAction(NAMESPACE, { content: folders }));

    const afterError = testCaseReducer(loaded, fetchErrorAction(NAMESPACE, new Error('failed')));

    expect(afterError.folders.data).toEqual(folders);
  });
});
