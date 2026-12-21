/*
 * Copyright 2025 EPAM Systems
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

export const LOGS_SIZE = {
  SMALL: 'small',
  MEDIUM: 'medium',
  LARGE: 'large',
};

export const DEFAULT_LOGS_SIZE = LOGS_SIZE.MEDIUM;

// the tab a failed test item opens on, the values are the tab ids of the log page
export const FAILED_ITEM_TAB = {
  LOGS: 'logs',
  STACK_TRACE: 'stack',
};

export const DEFAULT_FAILED_ITEM_TAB = FAILED_ITEM_TAB.LOGS;
