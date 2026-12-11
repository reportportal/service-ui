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

import { buildTestCaseFilterParams } from './filterSidePanel/utils';
import {
  addSearchValue,
  buildTestCaseSearchParams,
} from './filterSidePanel/searchConditions/utils';

/**
 * Filter parameters of the Test Case Library list request: the folder (as the tree view mode
 * sends it), the filters, the search conditions and the page search. "Select all" sends the same
 * parameters, so the server selects the test cases the list shows.
 */
export const buildTestCaseListFilterParams = ({
  folderFilter,
  testCasesSearchParams,
  filterPriorities,
  filterTags,
  filterRequirements,
  filterSearch,
}: {
  folderFilter?: Record<string, string | number>;
  testCasesSearchParams?: string;
  filterPriorities?: string;
  filterTags?: string;
  filterRequirements?: string;
  filterSearch?: string;
}) =>
  addSearchValue<Record<string, string | number | string[]>>(
    {
      ...folderFilter,
      ...buildTestCaseFilterParams(filterPriorities, filterTags, filterRequirements),
      ...buildTestCaseSearchParams(filterSearch),
    },
    'filter.cnt.name',
    testCasesSearchParams,
  );
