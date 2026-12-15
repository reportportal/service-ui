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

import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { FolderTreeViewMode, getFolderFilterForViewMode } from 'common/utils/folderUtils';
import { locationQuerySelector, urlFolderIdSelector } from 'controllers/pages';
import { TestCase } from 'types/testCase';
import { Page } from 'types/common';
import { SelectedTestCaseRow } from 'pages/inside/common/testCaseList/types';
import { buildTestCaseListFilterParams } from 'pages/inside/common/testCaseList/listFilterParams';
import { toSelectionFilter, useBulkSelection } from 'pages/inside/common/bulkSelection';

const toSelectedRow = (testCase: TestCase): SelectedTestCaseRow => ({
  id: testCase.id,
  folderId: testCase.testFolder.id,
  name: testCase.name,
});

/**
 * Selection of the Test Case Library list. It is cleared when the folder, the subfolders list
 * mode, the search or the filters change, so a bulk action never applies to test cases that left
 * the list on screen. "Select all" covers the test cases the list request matches: the same
 * folder filter, filters and search conditions as the saga sends.
 */
export const useTestCaseListSelection = ({
  testCases,
  testCasesPageData,
  totalPages,
  isSubfoldersList = false,
}: {
  testCases: TestCase[];
  testCasesPageData: Page;
  totalPages: number;
  isSubfoldersList?: boolean;
}) => {
  const query = useSelector(locationQuerySelector);
  const folderId = useSelector(urlFolderIdSelector);
  const { testCasesSearchParams, filterPriorities, filterTags, filterRequirements, filterSearch } =
    query ?? {};

  const filter = useMemo(
    () =>
      toSelectionFilter(
        buildTestCaseListFilterParams({
          folderFilter: folderId
            ? getFolderFilterForViewMode(
                folderId,
                isSubfoldersList ? FolderTreeViewMode.SUBFOLDERS : FolderTreeViewMode.TREE,
              )
            : undefined,
          testCasesSearchParams,
          filterPriorities,
          filterTags,
          filterRequirements,
          filterSearch,
        }),
      ),
    [
      folderId,
      isSubfoldersList,
      testCasesSearchParams,
      filterPriorities,
      filterTags,
      filterRequirements,
      filterSearch,
    ],
  );

  return useBulkSelection({
    pageItems: testCases,
    toRow: toSelectedRow,
    totalCount: testCasesPageData?.totalElements ?? 0,
    totalPages,
    filter,
    // JSON keeps the fields apart: values with a delimiter in them cannot make two scopes equal
    scopeKey: JSON.stringify([
      folderId,
      isSubfoldersList,
      testCasesSearchParams,
      filterPriorities,
      filterTags,
      filterRequirements,
      filterSearch,
    ]),
  });
};
