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

import { readBatchResult } from 'common/utils/apiResponse';

import { addTestCasesResultNotification } from './batchResult';

describe('addTestCasesResultNotification', () => {
  test.each`
    case                                | successCount | skippedCount | type         | messageId
    ${'single test case added'}         | ${1}         | ${0}         | ${'success'} | ${'testCaseAddedTo'}
    ${'all test cases added'}           | ${3}         | ${0}         | ${'success'} | ${'testCasesAddedTo'}
    ${'single test case already there'} | ${0}         | ${1}         | ${'info'}    | ${'testCaseAlreadyExistsIn'}
    ${'all test cases already there'}   | ${0}         | ${3}         | ${'info'}    | ${'testCasesAlreadyExistIn'}
    ${'test cases partially added'}     | ${2}         | ${1}         | ${'success'} | ${'testCasesPartiallyAddedTo'}
  `('$case: $type alert $messageId', ({ successCount, skippedCount, type, messageId }) => {
    const result = readBatchResult({
      totalCount: successCount + skippedCount,
      successCount,
      skippedCount,
      failureCount: 0,
      errors: [],
    });

    expect(addTestCasesResultNotification(result, 'Regression').payload).toEqual(
      expect.objectContaining({
        type,
        messageId,
        values: { name: 'Regression', addedCount: successCount, skippedCount },
      }),
    );
  });

  test('treats a response without skippedCount as all added', () => {
    const result = readBatchResult({ totalCount: 2, successCount: 2, failureCount: 0 });

    expect(addTestCasesResultNotification(result, 'Smoke').payload).toEqual(
      expect.objectContaining({ type: 'success', messageId: 'testCasesAddedTo' }),
    );
  });
});
