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

import { useCallback, useMemo, useEffect } from 'react';
import { useSelector, useDispatch, useStore } from 'react-redux';
import { isEmpty } from 'es-toolkit/compat';

import {
  manualLaunchFoldersSelector,
  manualLaunchTestCaseExecutionsSelector,
  manualLaunchTestCaseExecutionsPageSelector,
  isLoadingManualLaunchFoldersSelector,
  isLoadingManualLaunchTestCaseExecutionsSelector,
  urlManualLaunchFolderIdSelector,
  expandManualLaunchFoldersToLevelAction,
  defaultManualLaunchExecutionsQueryParams,
  normalizeExecutionStatusFilter,
  getManualLaunchTestCaseExecutionsAction,
  getManualLaunchDetailsFetchParams,
  buildGetManualLaunchTestCaseExecutionsParams,
} from 'controllers/manualLaunch';
import { MANUAL_LAUNCH_DETAILS_PAGE, locationSelector } from 'controllers/pages';
import { useManualLaunchId, useProjectDetails } from 'hooks/useTypedSelector';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import {
  transformFoldersToDisplay,
  filterEmptyFolders,
  FolderTreeViewMode,
} from 'common/utils/folderUtils';
import { useFolderTreeViewMode } from 'hooks/useFolderTreeViewMode';
import type { AppState } from 'types/store';
import { ExpandedOptions } from '../../../common/expandedOptions';
import { resetFolderTestsCount } from '../../../common/expandedOptions/utils';
import { ManualLaunchExecutions } from '../manualLaunchExecutions';
import { useManualLaunchSearchFilteredFolders } from './useManualLaunchSearchFilteredFolders';
import { useUnfilteredLaunchFolders } from './useUnfilteredLaunchFolders';

export const ManualLaunchFolders = () => {
  const dispatch = useDispatch();
  const store = useStore<AppState>();
  const launchId = useManualLaunchId();
  const { viewMode, setViewMode } = useFolderTreeViewMode({
    instanceKey: TMS_INSTANCE_KEY.MANUAL_LAUNCH,
    scopeId: launchId,
  });
  const { organizationSlug, projectSlug } = useProjectDetails();
  const folders = useSelector(manualLaunchFoldersSelector);
  const executions = useSelector(manualLaunchTestCaseExecutionsSelector);
  const pageInfo = useSelector(manualLaunchTestCaseExecutionsPageSelector);
  const isLoadingFolders = useSelector(isLoadingManualLaunchFoldersSelector);
  const isLoadingExecutions = useSelector(isLoadingManualLaunchTestCaseExecutionsSelector);

  const {
    searchQuery,
    filterPriorities,
    filterTags,
    statusFilter: queryStatusFilter,
  } = useSelector(locationSelector)?.query ?? {};
  const statusFilter = normalizeExecutionStatusFilter(queryStatusFilter);

  const urlFolderId = useSelector(urlManualLaunchFolderIdSelector);
  const urlFolderIdNumber = urlFolderId ? Number(urlFolderId) : null;

  // The folder list is requested with the execution filters: when it comes back empty, the tree
  // shows the launch folders without filters and with zero counters (EPMRPP-123508).
  const hasExecutionFilters = !!(filterPriorities || filterTags || statusFilter);
  const hasNoFilteredFolders = hasExecutionFilters && !isLoadingFolders && isEmpty(folders);
  const { folders: unfilteredFolders, isLoading: isLoadingUnfilteredFolders } =
    useUnfilteredLaunchFolders({ launchId, isEnabled: hasNoFilteredFolders });
  const treeFolders = hasNoFilteredFolders ? unfilteredFolders : folders;

  const activeFolder = useMemo(
    () => treeFolders.find(({ id }) => id === urlFolderIdNumber),
    [urlFolderIdNumber, treeFolders],
  );

  const transformedFolders = useMemo(() => {
    const displayFolders = filterEmptyFolders(transformFoldersToDisplay(treeFolders));

    return hasNoFilteredFolders ? resetFolderTestsCount(displayFolders) : displayFolders;
  }, [treeFolders, hasNoFilteredFolders]);

  // Expand only the ancestors so the open folder is visible; the folder itself keeps its state.
  const activeParentFolderId = activeFolder?.parentFolderId;

  useEffect(() => {
    if (activeParentFolderId && !isEmpty(treeFolders)) {
      dispatch(
        expandManualLaunchFoldersToLevelAction({
          folderId: activeParentFolderId,
          folders: treeFolders,
        }),
      );
    }
  }, [activeParentFolderId, treeFolders, dispatch]);

  const {
    searchFilteredFolders,
    searchFilteredExpandedIds,
    isSearchFilteredLoading,
    hasSearchFilteredFolders,
    handleToggleSearchFilteredFolder,
    setAllExpandedInFilter,
    setAllCollapsedInFilter,
    filteredTotalTestCases,
  } = useManualLaunchSearchFilteredFolders({
    searchQuery,
    launchId,
    filterPriorities,
    filterTags,
    statusFilter,
  });

  const navigateToFolder = useCallback(
    (folderId?: number) => {
      dispatch({
        type: MANUAL_LAUNCH_DETAILS_PAGE,
        payload: {
          organizationSlug,
          projectSlug,
          launchId,
          ...(folderId && { manualLaunchPageRoute: `folder/${folderId}` }),
        },
        meta: {
          query: {
            ...defaultManualLaunchExecutionsQueryParams,
            ...(searchQuery && { searchQuery }),
            ...(filterPriorities && { filterPriorities }),
            ...(filterTags && { filterTags }),
            ...(statusFilter && { statusFilter }),
            // Keep the selected page size, as the Test Case Library does.
            limit: getManualLaunchDetailsFetchParams(store.getState()).limit,
          },
        },
      });
    },
    [
      dispatch,
      organizationSlug,
      projectSlug,
      launchId,
      searchQuery,
      filterPriorities,
      filterTags,
      statusFilter,
      store,
    ],
  );

  const handleFolderClick = useCallback(
    (folderId: number) => {
      navigateToFolder(folderId);
    },
    [navigateToFolder],
  );

  const handleViewModeChange = useCallback(
    (nextViewMode: FolderTreeViewMode) => {
      const isSubfoldersModeChanged =
        nextViewMode === FolderTreeViewMode.SUBFOLDERS ||
        viewMode === FolderTreeViewMode.SUBFOLDERS;

      setViewMode(nextViewMode);

      // Only the list of a selected folder depends on the "All test cases within subfolders" mode.
      if (!urlFolderIdNumber || !isSubfoldersModeChanged) {
        return;
      }

      const fetchParams = getManualLaunchDetailsFetchParams(store.getState());

      // The list changes, so start again from the first page.
      if (Number(fetchParams.offset) > 0) {
        navigateToFolder(urlFolderIdNumber);

        return;
      }

      const executionsParams = buildGetManualLaunchTestCaseExecutionsParams(fetchParams);

      if (executionsParams) {
        dispatch(getManualLaunchTestCaseExecutionsAction(executionsParams));
      }
    },
    [viewMode, setViewMode, urlFolderIdNumber, store, dispatch, navigateToFolder],
  );

  const handleAllExecutionsClick = useCallback(() => {
    navigateToFolder();
  }, [navigateToFolder]);

  useEffect(() => {
    if (urlFolderId && !activeFolder && !isLoadingFolders && !isLoadingUnfilteredFolders) {
      navigateToFolder();
    }
  }, [
    urlFolderId,
    activeFolder,
    isLoadingFolders,
    isLoadingUnfilteredFolders,
    navigateToFolder,
    dispatch,
    filterPriorities,
    filterTags,
    statusFilter,
  ]);

  const searchFilteredData = useMemo(
    () => ({
      searchFilteredFolders,
      searchFilteredExpandedIds,
      isSearchFilteredLoading,
      hasSearchFilteredFolders,
      handleToggleSearchFilteredFolder,
      setAllExpandedInFilter,
      setAllCollapsedInFilter,
      filteredTotalTestCases,
    }),
    [
      searchFilteredFolders,
      searchFilteredExpandedIds,
      isSearchFilteredLoading,
      hasSearchFilteredFolders,
      handleToggleSearchFilteredFolder,
      setAllExpandedInFilter,
      setAllCollapsedInFilter,
      filteredTotalTestCases,
    ],
  );

  return (
    <ExpandedOptions
      activeFolderId={urlFolderIdNumber}
      folders={transformedFolders}
      instanceKey={TMS_INSTANCE_KEY.MANUAL_LAUNCH}
      viewMode={viewMode}
      onViewModeChange={handleViewModeChange}
      searchQuery={searchQuery}
      searchAllFolders={treeFolders}
      searchFilteredData={searchFilteredData}
      setAllTestCases={handleAllExecutionsClick}
      onFolderClick={handleFolderClick}
    >
      <ManualLaunchExecutions
        executions={executions}
        pageInfo={pageInfo}
        isLoading={isLoadingExecutions || isLoadingFolders}
        searchQuery={searchQuery}
      />
    </ExpandedOptions>
  );
};
