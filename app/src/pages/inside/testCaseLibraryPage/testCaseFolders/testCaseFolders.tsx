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

import { useEffect, useMemo, useCallback, useRef, useState } from 'react';
import { useIntl } from 'react-intl';
import { useDispatch, useSelector } from 'react-redux';
import { useTracking } from 'react-tracking';
import { Button, PlusIcon } from '@reportportal/ui-kit';
import { noop, omit } from 'es-toolkit';
import { countBy } from 'es-toolkit/compat';

import {
  TEST_CASE_LIBRARY_EVENTS,
  type FolderTreeViewControlElementName,
} from 'analyticsEvents/testCaseLibraryPageEvents';

import { createClassnames, escapeHtml, getStorageItem } from 'common/utils';
import { buildFolderFilterParams } from 'pages/inside/common/testCaseList/filterSidePanel/utils';
import { buildFolderSearchParams } from 'pages/inside/common/testCaseList/filterSidePanel/searchConditions/utils';
import {
  transformedFoldersSelector,
  areFoldersLoadingSelector,
  getAllTestCasesAction,
  getTestCaseByFolderIdAction,
  isLoadingTestCasesSelector,
  testCasesSelector,
  foldersSelector,
  testCasesPageSelector,
  FolderWithFullPath,
  TestCaseSorting,
  getSavedTestCaseSorting,
  getTestCaseSortParam,
  resolveTestCaseSorting,
  saveTestCaseSorting,
  getUserSettingsKey,
  clearUnsavedTestCaseSorting,
} from 'controllers/testCase';
import {
  locationSelector,
  TEST_CASE_LIBRARY_PAGE,
  urlFolderIdSelector,
  urlOrganizationSlugSelector,
  urlProjectSlugSelector,
} from 'controllers/pages';
import {
  NOTIFICATION_TYPES,
  NOTIFICATION_TYPOGRAPHY_COLOR_TYPES,
  WARNING_NOTIFICATION_DURATION,
  showNotification,
} from 'controllers/notification';
import { useUserPermissions } from 'hooks/useUserPermissions';
import { useFolderTreeViewMode } from 'hooks/useFolderTreeViewMode';
import { FolderTreeViewMode } from 'common/utils/folderUtils';
import { TMS_INSTANCE_KEY } from 'pages/inside/common/constants';
import { TestCasePageDefaultValues } from 'pages/inside/common/testCaseList/constants';
import { userIdSelector } from 'controllers/user';
import { ExtendedTestCase } from 'types/testCase';
import type { TestCaseFolderActionOptions } from 'pages/inside/common/expandedOptions/types';
import { getTestCasesOutsideFolder } from 'pages/inside/common/expandedOptions/utils';
import { findFolderById } from 'pages/inside/common/hooks';

import { ExpandedOptions } from '../../common/expandedOptions';
import { commonMessages } from '../commonMessages';
import { useCreateFolderModal } from './modals/createFolderModal';
import { AllTestCasesPage } from '../allTestCasesPage';
import { useNavigateToFolder } from '../hooks/useNavigateToFolder';
import { useMoveFolder } from './modals/moveFolderModal/useMoveFolder';
import { useDuplicateFolder } from './modals/duplicateFolderModal/useDuplicateFolder';
import { useFolderDragDrop } from './useFolderDragDrop';
import { useTestCase } from '../hooks/useTestCase';
import { useBatchDuplicateTestCases } from '../allTestCasesPage/batchDuplicateTestCasesModal/useBatchDuplicateTestCases';

import styles from './testCaseFolders.scss';

const cx = createClassnames(styles);

export const TestCaseFolders = () => {
  const { formatMessage } = useIntl();
  const { trackEvent } = useTracking();
  const dispatch = useDispatch();
  const { openModal: openCreateFolderModal } = useCreateFolderModal();

  const handleCreateFolderClick = useCallback(() => {
    trackEvent(TEST_CASE_LIBRARY_EVENTS.CLICK_START_CREATE_FOLDER);
    openCreateFolderModal();
  }, [trackEvent, openCreateFolderModal]);

  const handleFolderTreeViewControl = useCallback(
    (elementName: FolderTreeViewControlElementName) => {
      trackEvent(TEST_CASE_LIBRARY_EVENTS.clickFolderTreeViewControl(elementName));
    },
    [trackEvent],
  );
  const { navigateToFolder, expandFoldersToLevel } = useNavigateToFolder();
  const urlFolderId = useSelector(urlFolderIdSelector);
  const { moveFolder } = useMoveFolder();
  const { duplicateFolder } = useDuplicateFolder();
  const { patchTestCase, batchMove } = useTestCase();
  const { batchDuplicateTestCases } = useBatchDuplicateTestCases({ onSuccess: noop });
  const isLoadingTestCases = useSelector(isLoadingTestCasesSelector);
  const testCases = useSelector(testCasesSelector);
  const testCasesPageData = useSelector(testCasesPageSelector);
  const organizationSlug = useSelector(urlOrganizationSlugSelector);
  const projectSlug = useSelector(urlProjectSlugSelector);
  const initialFolders = useSelector(foldersSelector);
  const folders = useSelector(transformedFoldersSelector);
  const areFoldersLoading = useSelector(areFoldersLoadingSelector);
  const { query } = useSelector(locationSelector);
  const userId = useSelector(userIdSelector) as string;
  const { canManageTestCases } = useUserPermissions();
  const { viewMode, setViewMode } = useFolderTreeViewMode({
    instanceKey: TMS_INSTANCE_KEY.TEST_CASE,
  });
  // Only the "All test cases within subfolders" mode changes the list of a folder.
  const isSubfoldersViewMode = viewMode === FolderTreeViewMode.SUBFOLDERS;

  const urlFolderIdNumber = Number(urlFolderId);
  const activeFolder = useMemo(
    () => initialFolders.find(({ id }) => id === Number(urlFolderId)),
    [urlFolderId, initialFolders],
  );
  const userSettings = getStorageItem(`${userId}_settings`) as Record<string, unknown> | undefined;
  const savedLimit = userSettings?.testCaseListPageSize as number;
  const [savedSorting, setSavedSorting] = useState<TestCaseSorting | null>(() =>
    getSavedTestCaseSorting(userId),
  );
  // The subfolders list is sorted like "All test cases": Custom order belongs to one folder only
  const sorting = resolveTestCaseSorting(
    savedSorting,
    Boolean(urlFolderId) && !isSubfoldersViewMode,
  );
  const sortParam = getTestCaseSortParam(sorting);

  const handleSortingChange = useCallback(
    (nextSorting: TestCaseSorting) => {
      saveTestCaseSorting(userId, nextSorting);
      setSavedSorting(nextSorting);
    },
    [userId],
  );

  // The list requests read the saved option, so follow the changes saved in another tab
  useEffect(() => {
    const handleStorageChange = ({ key }: StorageEvent) => {
      if (key === null || key === getUserSettingsKey(userId)) {
        clearUnsavedTestCaseSorting();
        setSavedSorting(getSavedTestCaseSorting(userId));
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => window.removeEventListener('storage', handleStorageChange);
  }, [userId]);

  const queryParams = useMemo(
    () => ({
      limit: Number(query?.limit) || savedLimit || TestCasePageDefaultValues.limit,
      offset: Number(query?.offset) || TestCasePageDefaultValues.offset,
      testCasesSearchParams: query?.testCasesSearchParams,
      filterPriorities: query?.filterPriorities,
      filterTags: query?.filterTags,
      filterRequirements: query?.filterRequirements,
      filterSearch: query?.filterSearch,
    }),
    [query, savedLimit],
  );

  const searchExtraFilters = useMemo(
    () => ({
      ...buildFolderFilterParams(
        queryParams.filterPriorities,
        queryParams.filterTags,
        queryParams.filterRequirements,
      ),
      ...buildFolderSearchParams(queryParams.filterSearch),
    }),
    [
      queryParams.filterPriorities,
      queryParams.filterTags,
      queryParams.filterRequirements,
      queryParams.filterSearch,
    ],
  );

  const currentQueryKey = useMemo(
    () =>
      [
        urlFolderId ?? '',
        urlFolderId ? isSubfoldersViewMode : '',
        queryParams.limit,
        queryParams.offset,
        queryParams.testCasesSearchParams ?? '',
        queryParams.filterPriorities ?? '',
        queryParams.filterTags ?? '',
        queryParams.filterRequirements ?? '',
        queryParams.filterSearch ?? '',
        sortParam,
      ].join('|'),
    [
      sortParam,
      urlFolderId,
      isSubfoldersViewMode,
      queryParams.limit,
      queryParams.offset,
      queryParams.testCasesSearchParams,
      queryParams.filterPriorities,
      queryParams.filterTags,
      queryParams.filterRequirements,
      queryParams.filterSearch,
    ],
  );
  const [loadedQueryKey, setLoadedQueryKey] = useState<string | null>(null);
  const prevIsLoadingRef = useRef(isLoadingTestCases);

  useEffect(() => {
    if (prevIsLoadingRef.current && !isLoadingTestCases) {
      setLoadedQueryKey(currentQueryKey);
    }
    prevIsLoadingRef.current = isLoadingTestCases;
  }, [isLoadingTestCases, currentQueryKey]);

  const isTestCasesQueryStale = loadedQueryKey !== currentQueryKey;

  const navigateToAllTestCases = useCallback(() => {
    dispatch({
      type: TEST_CASE_LIBRARY_PAGE,
      payload: {
        organizationSlug,
        projectSlug,
      },
      query: {
        ...(query?.testCasesSearchParams && { testCasesSearchParams: query.testCasesSearchParams }),
        ...(query?.filterPriorities && { filterPriorities: query.filterPriorities }),
        ...(query?.filterTags && { filterTags: query.filterTags }),
        ...(query?.filterRequirements && { filterRequirements: query.filterRequirements }),
        ...(query?.filterSearch && { filterSearch: query.filterSearch }),
      },
    });
  }, [
    dispatch,
    organizationSlug,
    projectSlug,
    query?.testCasesSearchParams,
    query?.filterPriorities,
    query?.filterTags,
    query?.filterRequirements,
    query?.filterSearch,
  ]);

  useEffect(() => {
    if (urlFolderId && !activeFolder) {
      navigateToAllTestCases();

      dispatch(
        showNotification({
          messageId: 'redirectWarningMessage',
          type: NOTIFICATION_TYPES.WARNING,
          typographyColor: NOTIFICATION_TYPOGRAPHY_COLOR_TYPES.BLACK,
          duration: WARNING_NOTIFICATION_DURATION,
        }),
      );
    }
  }, [activeFolder, urlFolderId, dispatch, navigateToAllTestCases]);

  useEffect(() => {
    if (urlFolderId) {
      dispatch(
        getTestCaseByFolderIdAction({
          folderId: urlFolderIdNumber,
          ...queryParams,
        }),
      );

      // Expand only the ancestors so the folder is visible; the folder itself keeps its state.
      if (activeFolder?.parentFolderId) {
        expandFoldersToLevel(activeFolder.parentFolderId);
      }
    } else if (!activeFolder && urlFolderId === '') {
      dispatch(getAllTestCasesAction(queryParams));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    urlFolderId,
    isSubfoldersViewMode,
    queryParams.limit,
    queryParams.offset,
    queryParams.testCasesSearchParams,
    queryParams.filterPriorities,
    queryParams.filterTags,
    queryParams.filterRequirements,
    queryParams.filterSearch,
    sortParam,
  ]);

  const handleViewModeChange = useCallback(
    (nextViewMode: FolderTreeViewMode) => {
      const isSubfoldersModeChanged =
        nextViewMode === FolderTreeViewMode.SUBFOLDERS || isSubfoldersViewMode;

      setViewMode(nextViewMode);

      // The list of the folder changes, so start again from the first page.
      if (urlFolderId && isSubfoldersModeChanged && queryParams.offset > 0) {
        const queryWithoutOffset = omit(query ?? {}, ['offset']);

        dispatch({
          type: TEST_CASE_LIBRARY_PAGE,
          payload: {
            testCasePageRoute: `folder/${urlFolderId}`,
            organizationSlug,
            projectSlug,
          },
          query: queryWithoutOffset,
        });
      }
    },
    [
      isSubfoldersViewMode,
      setViewMode,
      urlFolderId,
      queryParams.offset,
      query,
      dispatch,
      organizationSlug,
      projectSlug,
    ],
  );

  const handleFolderClick = (id: number) => {
    navigateToFolder({ folderId: id });
  };

  const renderCreateFolderButton = () =>
    canManageTestCases ? (
      <Button
        variant="text"
        icon={<PlusIcon />}
        className={cx('sidebar-actions__create')}
        adjustWidthOn="content"
        onClick={handleCreateFolderClick}
      >
        {formatMessage(commonMessages.createFolder)}
      </Button>
    ) : null;

  // The dragged folder shows a spinner and cannot be dragged again until its request finishes.
  const [pendingFolderIds, setPendingFolderIds] = useState<number[]>([]);
  const runFolderDrop = (folderId: number, operation: () => Promise<void>) => {
    if (pendingFolderIds.includes(folderId)) {
      return;
    }

    setPendingFolderIds((ids) => [...ids, folderId]);
    // Fire-and-forget: moveFolder/duplicateFolder report their own errors, and the catch below
    // swallows anything else so the returned promise never rejects.
    void operation()
      .catch(noop)
      .finally(() => setPendingFolderIds((ids) => ids.filter((id) => id !== folderId)));
  };

  const { handleMoveFolder, handleDuplicateFolder } = useFolderDragDrop({
    folders: initialFolders,
    onMove: (params) => {
      runFolderDrop(params.folderId, () =>
        moveFolder({ ...params, parentTestFolderId: params.parentFolderId }),
      );
    },
    onDuplicate: (params) => {
      runFolderDrop(params.folderId, () => duplicateFolder(params));
    },
  });

  const handleMoveTestCase = useCallback(
    async (
      testCase: ExtendedTestCase,
      targetFolderId: number,
      { testCases = [testCase], onMoved }: TestCaseFolderActionOptions = {},
    ) => {
      const destinationFolder = findFolderById(folders, targetFolderId);

      if (!destinationFolder) return;

      const destinationFolderPayload: FolderWithFullPath = {
        id: destinationFolder.id,
        name: destinationFolder.name,
        description: destinationFolder.description ?? '',
        fullPath: '',
      };
      // A drop of a selected block moves all its test cases; those already there stay in place
      const movedTestCases = getTestCasesOutsideFolder(testCases, targetFolderId);

      if (movedTestCases.length === 0) return;

      const movedTestCaseIds = movedTestCases.map(({ id }) => id);
      const handleMoved = () => onMoved?.(movedTestCaseIds);

      if (movedTestCases.length > 1) {
        await batchMove({
          testCaseIds: movedTestCaseIds,
          destinationFolder: destinationFolderPayload,
          sourceFolderDeltasMap: countBy(movedTestCases, ({ testFolder }) =>
            String(testFolder?.id),
          ),
          onSuccess: handleMoved,
        });

        return;
      }

      const [movedTestCase] = movedTestCases;

      await patchTestCase({
        testCaseId: movedTestCase.id,
        testCasesSourceFolderId: movedTestCase.testFolder?.id,
        destinationFolder: destinationFolderPayload,
        successMessageId: 'testCaseMovedSuccessWithDetails',
        successMessageValues: {
          testCaseName: escapeHtml(movedTestCase.name),
          folderName: escapeHtml(destinationFolder.name),
        },
        onSuccess: handleMoved,
      });
    },
    [folders, patchTestCase, batchMove],
  );

  const handleDuplicateTestCase = useCallback(
    async (
      testCase: ExtendedTestCase,
      targetFolderId: number,
      { testCases = [testCase] }: TestCaseFolderActionOptions = {},
    ) => {
      const destinationFolder = findFolderById(folders, targetFolderId);

      if (!destinationFolder) return;

      // A drop of a selected block copies all its test cases
      if (testCases.length > 1) {
        await batchDuplicateTestCases({
          testCaseIds: testCases.map(({ id }) => id),
          testFolderId: destinationFolder.id,
        });

        return;
      }

      await batchDuplicateTestCases({
        testCaseIds: [testCase.id],
        testFolderId: destinationFolder.id,
        successMessageId: 'testCaseDuplicatedSuccessWithDetails',
        successMessageValues: {
          testCaseName: escapeHtml(testCase.name),
          folderName: escapeHtml(destinationFolder.name),
        },
      });
    },
    [folders, batchDuplicateTestCases],
  );

  return (
    <ExpandedOptions
      activeFolderId={urlFolderIdNumber || null}
      folders={folders}
      instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
      viewMode={viewMode}
      onViewModeChange={handleViewModeChange}
      searchQuery={queryParams.testCasesSearchParams}
      searchExtraFilters={searchExtraFilters}
      setAllTestCases={navigateToAllTestCases}
      onFolderClick={handleFolderClick}
      renderCreateFolderButton={renderCreateFolderButton}
      onMoveFolder={canManageTestCases ? handleMoveFolder : undefined}
      onDuplicateFolder={canManageTestCases ? handleDuplicateFolder : undefined}
      onMoveTestCase={canManageTestCases ? handleMoveTestCase : undefined}
      onDuplicateTestCase={canManageTestCases ? handleDuplicateTestCase : undefined}
      onFolderTreeViewControl={handleFolderTreeViewControl}
      pendingFolderIds={pendingFolderIds}
    >
      <AllTestCasesPage
        testCases={testCases}
        testCasesPageData={testCasesPageData}
        instanceKey={TMS_INSTANCE_KEY.TEST_CASE}
        isLoading={isLoadingTestCases || isTestCasesQueryStale || areFoldersLoading}
        isSubfoldersList={Boolean(urlFolderId) && isSubfoldersViewMode}
        sorting={sorting}
        onSortingChange={handleSortingChange}
      />
    </ExpandedOptions>
  );
};
