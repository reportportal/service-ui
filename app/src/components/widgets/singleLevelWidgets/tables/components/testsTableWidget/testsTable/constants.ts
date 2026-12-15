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

export const TABLE_SIZE = {
  DEFAULT: 'default',
  COMPACT: 'compact',
  NARROW: 'narrow',
} as const;

export type TableSize = (typeof TABLE_SIZE)[keyof typeof TABLE_SIZE];

export const COMPACT_TABLE_WIDTH = 520;
export const NARROW_TABLE_WIDTH = 380;

export const getTableSize = (width: number): TableSize => {
  if (width < NARROW_TABLE_WIDTH) {
    return TABLE_SIZE.NARROW;
  }

  if (width < COMPACT_TABLE_WIDTH) {
    return TABLE_SIZE.COMPACT;
  }

  return TABLE_SIZE.DEFAULT;
};
