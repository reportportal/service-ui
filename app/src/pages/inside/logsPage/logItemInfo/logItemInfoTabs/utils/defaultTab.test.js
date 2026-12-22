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

import { FAILED_ITEM_TAB } from 'common/constants/logsSettings';
import { getDefaultTabId, isFailedItem, isRememberedTab } from './defaultTab';

describe('isFailedItem', () => {
  test('should return true for failed and interrupted items', () => {
    expect(isFailedItem({ status: 'FAILED' })).toBe(true);
    expect(isFailedItem({ status: 'INTERRUPTED' })).toBe(true);
  });

  test('should return false for other items and for no item', () => {
    expect(isFailedItem({ status: 'PASSED' })).toBe(false);
    expect(isFailedItem({ status: 'SKIPPED' })).toBe(false);
    expect(isFailedItem(undefined)).toBe(false);
  });
});

describe('getDefaultTabId', () => {
  test('should return the chosen tab for a failed item', () => {
    expect(getDefaultTabId({ status: 'FAILED' }, FAILED_ITEM_TAB.STACK_TRACE)).toBe(
      FAILED_ITEM_TAB.STACK_TRACE,
    );
    expect(getDefaultTabId({ status: 'FAILED' }, FAILED_ITEM_TAB.LOGS)).toBe(FAILED_ITEM_TAB.LOGS);
  });

  test('should return all logs for a failed item when nothing is chosen', () => {
    expect(getDefaultTabId({ status: 'FAILED' })).toBe(FAILED_ITEM_TAB.LOGS);
  });

  test('should return all logs for a passed item whatever is chosen', () => {
    expect(getDefaultTabId({ status: 'PASSED' }, FAILED_ITEM_TAB.STACK_TRACE)).toBe(
      FAILED_ITEM_TAB.LOGS,
    );
  });
});

describe('isRememberedTab', () => {
  test('should return true only for stack trace and all logs', () => {
    expect(isRememberedTab(FAILED_ITEM_TAB.STACK_TRACE)).toBe(true);
    expect(isRememberedTab(FAILED_ITEM_TAB.LOGS)).toBe(true);
    expect(isRememberedTab('attachments')).toBe(false);
    expect(isRememberedTab('details')).toBe(false);
    expect(isRememberedTab('history')).toBe(false);
  });
});
