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

import { getBatchErrorNotification, getTestCasesPayload, toSelectionFilter } from './utils';

describe('bulkSelection utils', () => {
  test('toSelectionFilter keeps the filter parameters that have a value', () => {
    expect(
      toSelectionFilter({
        'filter.eq.testFolderId': 4,
        'filter.cnt.name': 'login',
        'filter.in.priority': undefined,
        'filter.has.attributeKey': '',
        offset: 0,
        limit: 20,
      }),
    ).toEqual({ 'filter.eq.testFolderId': ['4'], 'filter.cnt.name': ['login'] });
  });

  test('getTestCasesPayload sends the selection instead of the IDs', () => {
    const selection = { selectAll: true as const, filter: {}, excludedIds: [2] };

    expect(getTestCasesPayload([1, 3], selection)).toEqual({ selection });
    expect(getTestCasesPayload([1, 3])).toEqual({ testCaseIds: [1, 3] });
  });

  test('getBatchErrorNotification shows the server message, the fallback otherwise', () => {
    const limitError = {
      errorCode: 40016,
      message: 'The selection contains more than 20000 test cases',
    };

    expect(getBatchErrorNotification(limitError)).toEqual({ message: limitError.message });
    expect(getBatchErrorNotification(undefined)).toEqual({ messageId: 'errorOccurredTryAgain' });
  });
});
