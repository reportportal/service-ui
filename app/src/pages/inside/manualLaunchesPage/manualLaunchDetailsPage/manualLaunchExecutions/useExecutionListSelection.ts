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

import {
  FolderTreeViewModeScope,
  getFolderFilterForViewMode,
  getFolderTreeViewMode,
} from 'common/utils/folderUtils';
import { locationSelector } from 'controllers/pages';
import { userIdSelector } from 'controllers/user';
import {
  buildManualLaunchExecutionFilterParams,
  normalizeExecutionStatusFilter,
} from 'controllers/manualLaunch';
import type { TestCaseExecution } from 'controllers/manualLaunch';
import { toSelectionFilter, useBulkSelection } from 'pages/inside/common/bulkSelection';

const toRow = ({ id }: TestCaseExecution) => ({ id });

/**
 * Selection of the executions of a manual launch. Rows checked one by one stay selected only
 * while they are on the page, as before. "Select all" covers the executions the list request
 * matches (folder, search, status, priority and tags) on every page. The selection is cleared
 * when the folder, the search or a filter changes.
 */
export const useExecutionListSelection = ({
  executions,
  totalCount,
  totalPages,
}: {
  executions: TestCaseExecution[];
  totalCount: number;
  totalPages: number;
}) => {
  const location = useSelector(locationSelector);
  const query = (location?.query ?? {}) as Record<string, string | undefined>;
  const { launchId, manualLaunchPageRoute } = (location?.payload ?? {}) as Record<
    string,
    string | undefined
  >;
  const folderId = manualLaunchPageRoute?.split('/')[1] || undefined;
  const userId = useSelector(userIdSelector) as string | undefined;
  // Read like the saga does when it loads the list: the mode is stored as soon as it changes
  const viewMode = getFolderTreeViewMode(userId, FolderTreeViewModeScope.MANUAL_LAUNCH, launchId);
  const statusFilter = normalizeExecutionStatusFilter(query.statusFilter);
  const { searchQuery, filterPriorities, filterTags } = query;

  const filter = useMemo(
    () =>
      toSelectionFilter(
        buildManualLaunchExecutionFilterParams({
          folderFilter: folderId ? getFolderFilterForViewMode(folderId, viewMode) : undefined,
          searchQuery,
          statusFilter,
          filterPriorities,
          filterTags,
        }),
      ),
    [folderId, viewMode, searchQuery, statusFilter, filterPriorities, filterTags],
  );

  return useBulkSelection({
    pageItems: executions,
    toRow,
    totalCount,
    totalPages,
    filter,
    // JSON keeps the fields apart: values with a delimiter in them cannot make two scopes equal
    scopeKey: JSON.stringify([
      launchId,
      folderId,
      viewMode,
      searchQuery,
      statusFilter,
      filterPriorities,
      filterTags,
    ]),
    keepRowsAcrossPages: false,
  });
};
