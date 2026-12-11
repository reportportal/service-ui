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

import { isEmpty } from 'es-toolkit/compat';

import { getApiErrorMessage } from 'common/utils/apiResponse';
import type { NotificationMessageKey } from 'common/hooks/useNotification';

import { BatchSelection } from './types';

type ListQueryValue = string | number | boolean | null | undefined | (string | number)[];

/**
 * Keeps the filter parameters of a list request ("filter.*" with a value), as the server expects
 * them in a selection.
 */
export const toSelectionFilter = (
  listQuery: Record<string, ListQueryValue>,
): Record<string, string[]> =>
  Object.entries(listQuery).reduce<Record<string, string[]>>((filter, [name, value]) => {
    const values = (Array.isArray(value) ? value : [value])
      .filter((item) => item !== undefined && item !== null && item !== '')
      .map(String);

    return name.startsWith('filter.') && !isEmpty(values) ? { ...filter, [name]: values } : filter;
  }, {});

/**
 * The test cases of a batch request: the selection when all items are selected, the IDs
 * otherwise.
 */
export const getTestCasesPayload = (
  testCaseIds: number[],
  selection?: BatchSelection,
): { testCaseIds: number[] } | { selection: BatchSelection } =>
  selection ? { selection } : { testCaseIds };

/**
 * A selection always covers more than one page, so it is plural.
 */
export const isPluralTarget = (testCaseIds: number[], selection?: BatchSelection) =>
  Boolean(selection) || testCaseIds.length > 1;

/**
 * The error notification of a failed batch request: the server message when there is one (for
 * example, a selection over the limit of the action), the fallback message otherwise.
 */
export const getBatchErrorNotification = (
  error: unknown,
  fallbackMessageId: NotificationMessageKey = 'errorOccurredTryAgain',
): { message?: string; messageId?: NotificationMessageKey } => {
  const message = getApiErrorMessage(error);

  return message ? { message } : { messageId: fallbackMessageId };
};
