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

import { locationQuerySelector } from 'controllers/pages';
import { buildTestPlanTestCasesFilterParams } from 'controllers/testPlan/fetchParams';
import { TestCase } from 'types/testCase';
import { SelectedTestCaseRow } from 'pages/inside/common/testCaseList/types';
import { useTestPlanActiveFolders } from 'pages/inside/common/hooks';
import { toSelectionFilter, useBulkSelection } from 'pages/inside/common/bulkSelection';

const toSelectedRow = (testCase: TestCase): SelectedTestCaseRow => ({
  id: testCase.id,
  folderId: testCase.testFolder?.id,
  name: testCase.name,
});

/**
 * Selection of the test case list of a Test Plan. "Select all" covers the test cases of the plan
 * that the list request matches (folder and search); the selection carries the plan, so that Add
 * to Launch resolves the same list. It is cleared when the folder or the search changes.
 */
export const useTestPlanListSelection = ({
  testCases,
  totalCount,
  totalPages,
  testPlanId,
}: {
  testCases: TestCase[];
  totalCount: number;
  totalPages: number;
  testPlanId: number;
}) => {
  const query = useSelector(locationQuerySelector);
  const { activeFolderId } = useTestPlanActiveFolders();
  const testCasesSearchParams = query?.testCasesSearchParams;

  const filter = useMemo(
    () =>
      toSelectionFilter(
        buildTestPlanTestCasesFilterParams({
          folderId: activeFolderId ?? undefined,
          testCasesSearchParams,
        }),
      ),
    [activeFolderId, testCasesSearchParams],
  );

  const bulkSelection = useBulkSelection({
    pageItems: testCases,
    toRow: toSelectedRow,
    totalCount,
    totalPages,
    filter,
    scopeKey: [testPlanId, activeFolderId, testCasesSearchParams].join('|'),
  });
  const { selection } = bulkSelection;
  const planSelection = useMemo(
    () => selection && { ...selection, testPlanId },
    [selection, testPlanId],
  );

  return { ...bulkSelection, selection: planSelection };
};
