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

import { FAILED, INTERRUPTED } from 'common/constants/testStatuses';
import { DEFAULT_FAILED_ITEM_TAB, FAILED_ITEM_TAB } from 'common/constants/logsSettings';

const FAILED_STATUSES = [FAILED, INTERRUPTED];
const REMEMBERED_TABS = Object.values(FAILED_ITEM_TAB);

export const isFailedItem = (item) => FAILED_STATUSES.includes(item?.status?.toUpperCase());

export const getDefaultTabId = (item, failedItemTab = DEFAULT_FAILED_ITEM_TAB) =>
  isFailedItem(item) ? failedItemTab : FAILED_ITEM_TAB.LOGS;

// attachments, details, history and plugin tabs are never opened by default
export const isRememberedTab = (tabId) => REMEMBERED_TABS.includes(tabId);
