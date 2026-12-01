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

import type { EntityWithDisplayId } from 'types/common';
import type { Attribute, ExtendedTestCase } from 'types/testCase';
import type { Folder } from 'controllers/testCase/types';

export interface PageInfo {
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export type TestPlanDto = EntityWithDisplayId & {
  name: string;
  executionStatistic: {
    covered: number;
    total: number;
  };
  description?: string;
  attributes?: Attribute[];
  milestoneId?: number;
};

export type TestPlanPageDto = {
  content: TestPlanDto[];
  page: PageInfo;
};

export type TestPlanFoldersDto = {
  content: Folder[];
  page: PageInfo;
};

export type TestPlanTestCaseDto = {
  content: ExtendedTestCase[];
  page: PageInfo;
};

// Body of the batch add endpoints of a test plan and of a manual launch: explicit test cases, whole
// folder subtrees resolved by the server, or both.
export interface BatchAddTestCasesRQ {
  testCaseIds?: number[];
  folderIds?: number[];
}
