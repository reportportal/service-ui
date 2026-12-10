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

import { times } from 'es-toolkit/compat';
import { URLS } from 'common/urls';
import { fetch } from 'common/utils';
import { MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY } from 'controllers/manualLaunch/constants';
import { FOLDER_FILTER_KEYS } from 'pages/inside/common/testCaseList/constants';

import { Folder } from '../types';

interface TestFolderDto {
  id: number;
  name: string;
  description?: string;
  count_of_test_cases: number;
  parent_folder_id?: number | null;
  index?: number;
}

interface TestFoldersPageDto {
  items: TestFolderDto[];
  offset: number;
  limit: number;
  total_count: number;
}

interface SearchCriterion {
  filter_key: string;
  operation: string;
  value: string;
}

const FOLDERS_PAGE_LIMIT = 1000;

const SEARCH_CRITERIA_BY_FILTER: Record<string, Omit<SearchCriterion, 'value'>> = {
  'filter.eq.testPlanId': { filter_key: 'test_plan_id', operation: 'EQ' },
  [MANUAL_LAUNCH_FOLDER_SEARCH_FILTER_KEY]: { filter_key: 'test_case_name', operation: 'CNT' },
  [FOLDER_FILTER_KEYS.priority]: { filter_key: 'test_case_priority', operation: 'IN' },
  [FOLDER_FILTER_KEYS.attributeKey]: { filter_key: 'test_case_attribute_keys', operation: 'HAS' },
  'filter.cnt.testCaseRequirement': { filter_key: 'test_case_requirement', operation: 'CNT' },
  'filter.cnt.testCaseDescription': { filter_key: 'test_case_description', operation: 'CNT' },
  'filter.cnt.testCasePrecondition': { filter_key: 'test_case_precondition', operation: 'CNT' },
  'filter.cnt.testCaseInstructions': { filter_key: 'test_case_instructions', operation: 'CNT' },
  'filter.cnt.testCaseExpectedResult': {
    filter_key: 'test_case_expected_result',
    operation: 'CNT',
  },
};

type FolderFilterValue = string | number | string[];

// An array value is sent as one criterion per value: the API joins repeated criteria of one key.
const toSearchCriteria = (filters: Record<string, FolderFilterValue>): SearchCriterion[] =>
  Object.entries(filters).flatMap(([filter, value]) => {
    const values = (Array.isArray(value) ? value : [value]).filter(
      (item) => item !== undefined && item !== '',
    );

    if (!values.length) {
      return [];
    }

    const criterion = SEARCH_CRITERIA_BY_FILTER[filter];

    if (!criterion) {
      throw new Error(`Unsupported test folder filter: ${filter}`);
    }

    return values.map((item) => ({ ...criterion, value: String(item) }));
  });

const toFolder = (folder: TestFolderDto): Folder => ({
  id: folder.id,
  name: folder.name,
  description: folder.description,
  countOfTestCases: folder.count_of_test_cases,
  parentFolderId: folder.parent_folder_id ?? null,
  index: folder.index,
});

export const fetchAllFolders = async ({
  projectKey,
  filters = {},
  signal,
}: {
  projectKey: string;
  filters?: Record<string, FolderFilterValue>;
  signal?: AbortSignal;
}): Promise<Folder[]> => {
  const searchCriteria = toSearchCriteria(filters);
  const fetchPage = (offset: number, limit: number) =>
    fetch<TestFoldersPageDto>(URLS.testFolderSearches(projectKey), {
      method: 'post',
      data: {
        offset,
        limit,
        sort: 'id',
        order: 'ASC',
        search_criteria: searchCriteria,
      },
      signal,
    });

  const firstPageResponse = await fetchPage(0, FOLDERS_PAGE_LIMIT);
  // the server lowers the requested limit when it exceeds the endpoint maximum
  const pageSize = firstPageResponse.limit || FOLDERS_PAGE_LIMIT;
  const totalPages = Math.ceil(firstPageResponse.total_count / pageSize);
  const allFolders = firstPageResponse.items.map(toFolder);

  if (totalPages <= 1 || signal?.aborted) {
    return allFolders;
  }

  const responses = await Promise.all(
    times(totalPages - 1, (index) => fetchPage((index + 1) * pageSize, pageSize)),
  );

  responses.forEach((response) => allFolders.push(...response.items.map(toFolder)));

  return allFolders;
};
